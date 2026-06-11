
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, Blob, Type, FunctionDeclaration } from '@google/genai';
import { Mic, MicOff, MessageSquare, Power, Sparkles, Gavel, Loader2, Navigation, IndianRupee, Check, ArrowRight, Car, X, History, RotateCcw, CheckCircle2, AlertTriangle, ShieldCheck, Camera, Clock, Siren, Volume2, Zap, MapPin } from 'lucide-react';
import { Ride, RideStatus, User, VehicleType } from '../types';

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = binaryString.charCodeAt(i);
  return bytes;
}

async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function createBlob(data: Float32Array): Blob {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: 'audio/pcm;rate=16000',
  };
}

interface VoiceAgentProps {
  user: User;
  ride: Ride | null;
  onRideUpdate: (ride: Partial<Ride> | null) => void;
  onTriggerSOS?: () => void;
  isDriverMode?: boolean;
  isVerified?: boolean;
  onStartVerification?: () => void;
}

const mockHistory = [
  { id: 'h1', destination: 'Cyber City Hub', pickup: 'Home', fare: 145, currency: 'INR', vehicle: VehicleType.CAR, date: '2 days ago' },
  { id: 'h2', destination: 'International Airport', pickup: 'Cyber City Hub', fare: 480, currency: 'INR', vehicle: VehicleType.PREMIUM, date: 'Last Week' },
  { id: 'h3', destination: 'Phoenix Mall', pickup: 'Home', fare: 85, currency: 'INR', vehicle: VehicleType.BIKE, date: '2 weeks ago' },
];

const VoiceAgent: React.FC<VoiceAgentProps> = ({ user, ride, onRideUpdate, onTriggerSOS, isDriverMode, isVerified, onStartVerification }) => {
  const [isActive, setIsActive] = useState(false);
  const [activeTab, setActiveTab] = useState<'concierge' | 'history'>('concierge');
  const [isConnecting, setIsConnecting] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [statusMessage, setStatusMessage] = useState<{ text: string, type: 'success' | 'info' | 'error' | 'sos' } | null>(null);

  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const streamRef = useRef<MediaStream | null>(null);
  const latestRideRef = useRef<Ride | null>(ride);

  useEffect(() => { latestRideRef.current = ride; }, [ride]);

  const showStatus = (text: string, type: 'success' | 'info' | 'error' | 'sos' = 'info') => {
    setStatusMessage({ text, type });
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const tools: FunctionDeclaration[] = [
    { name: 'trigger_sos', description: 'Trigger emergency alert protocol immediately. Use this if the user says they are in danger, need help, or want to trigger SOS.', parameters: { type: Type.OBJECT, properties: {} } },
    {
      name: 'update_ride_params',
      description: 'Update ride details such as suggested fare, currency, or vehicle type.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          suggested_fare: { type: Type.NUMBER, description: 'The new fare amount proposed by the user.' },
          fare_currency: { type: Type.STRING, description: 'The currency of the fare (e.g. INR, USD). Defaults to INR.' },
          vehicle_type: { type: Type.STRING, enum: ['BIKE', 'AUTO', 'CAR', 'PREMIUM'], description: 'The type of vehicle the user wants to book.' }
        }
      }
    },
    { name: 'accept_counter_offer', description: "Accept the pilot's current counter-offer.", parameters: { type: Type.OBJECT, properties: {} } },
    {
      name: 'assist_verification',
      description: 'Guide the driver through the safety audit process (lighting, alignment, helmet).',
      parameters: {
        type: Type.OBJECT,
        properties: {
          step: { type: Type.STRING, enum: ['alignment', 'lighting', 'helmet_strap'], description: 'Which verification step to guide.' }
        }
      }
    },
    {
      name: 'trigger_ui_verification',
      description: 'Open the visual verification scanner for the driver. Use this when the user asks to verify identity or start safety audit.',
      parameters: { type: Type.OBJECT, properties: {} }
    },
    {
      name: 'confirm_booking',
      description: 'Confirm the ride booking and start negotiation. Use this when the user says "Book it", "Confirm ride", or "Let\'s go".',
      parameters: { type: Type.OBJECT, properties: {} }
    },
    { name: 'rebook_past_ride', description: 'Rebook a trajectory from history.', parameters: { type: Type.OBJECT, properties: { ride_id: { type: Type.STRING } }, required: ['ride_id'] } }
  ];

  const handleRebook = (h: typeof mockHistory[0]) => {
    onRideUpdate({
      destination: { lat: 45, lng: 55, address: h.destination },
      pickup: { lat: 30, lng: 40, address: h.pickup },
      vehicleType: h.vehicle,
      fare: h.fare,
      status: RideStatus.IDLE
    });
    showStatus("Trajectory Rebooked", "success");
    setActiveTab('concierge');
  };

  const handleFunctionCall = useCallback(async (fc: any, sessionPromise: Promise<any>) => {
    setIsProcessing(true);
    let result = "ok";

    if (fc.name === 'trigger_sos') {
      onTriggerSOS?.();
      result = "SOS PROTOCOL ACTIVATED. Emergency nodes notified. Velo Command is now monitoring this trajectory.";
      showStatus("VOICE SOS TRIGGERED", "sos");
    } else if (fc.name === 'trigger_ui_verification') {
      if (isVerified) {
        result = "You are already verified, Pilot.";
        showStatus("Already Verified", "info");
      } else {
        onStartVerification?.();
        result = "Launching Neural Safety Scanner. Please align your face.";
        showStatus("Launching Scanner...", "info");
      }
    } else if (fc.name === 'confirm_booking') {
      onRideUpdate({ status: RideStatus.NEGOTIATING });
      result = "Booking confirmed. Broadcasting trajectory to neural grid.";
      showStatus("Booking Confirmed", "success");
    } else if (fc.name === 'update_ride_params') {
      const fare = fc.args.suggested_fare;
      const currency = fc.args.fare_currency || 'INR';
      const vehicleType = fc.args.vehicle_type;

      const updates: Partial<Ride> = {};

      if (fare !== undefined) {
        const finalFare = currency.toUpperCase() === 'USD' ? fare * 83 : fare;
        updates.fare = finalFare;
        updates.status = RideStatus.NEGOTIATING;
        updates.counterOffer = undefined;
        showStatus(`Bid updated: ${currency} ${fare}`, "success");
      }

      if (vehicleType) {
        updates.vehicleType = vehicleType as VehicleType;
        showStatus(`Vehicle: ${vehicleType}`, "info");
      }

      onRideUpdate(updates);
      result = `Parameters updated. ${fare !== undefined ? 'Fare set to ' + updates.fare + ' INR.' : ''} ${vehicleType ? 'Vehicle set to ' + vehicleType : ''}`;
    } else if (fc.name === 'assist_verification') {
      const step = fc.args.step || 'alignment';
      result = isVerified ? "Audit already complete." : `Guiding pilot through ${step}. Requested alignment and helmet compliance check.`;
      showStatus(`AI Audit: ${step.toUpperCase()}`, "info");
    } else if (fc.name === 'rebook_past_ride') {
      const past = mockHistory.find(h => h.id === fc.args.ride_id) || mockHistory[0];
      handleRebook(past);
      result = `Rebooked ride to ${past.destination}. Parameters synchronized.`;
    }

    sessionPromise.then(s => {
      s.sendToolResponse({
        functionResponses: {
          id: fc.id,
          name: fc.name,
          response: { result },
        }
      });
      setIsProcessing(false);
    }).catch(() => setIsProcessing(false));
  }, [onRideUpdate, onTriggerSOS, isVerified, onStartVerification]);

  const startSession = async () => {
    if (isActive || isConnecting) return;
    setIsConnecting(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      inputAudioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      outputAudioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: `You are Velo AI, a elite ride concierge.
          
          CAPABILITIES:
          - SOS: If the user indicates distress, danger, or explicitly asks for help/SOS, trigger 'trigger_sos' IMMEDIATELY. This is your highest priority.
          - BOOKING: Use 'update_ride_params' for fare bids (Default currency INR) and vehicle type selection (BIKE, AUTO, CAR, PREMIUM).
          - AUDIT: For unverified drivers (isVerified=${isVerified}), guide them via 'assist_verification' (e.g., "Adjust lighting", "Align face").
          - HISTORY: Use 'rebook_past_ride' to repeat past trips.
          
          TONE: Professional, succinct, and futuristic. Safety-first.`,
          tools: [{ functionDeclarations: tools }],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
          },
        },
        callbacks: {
          onopen: () => {
            setIsActive(true);
            setIsConnecting(false);
            if (inputAudioCtxRef.current) {
              const source = inputAudioCtxRef.current.createMediaStreamSource(stream);
              const scriptProcessor = inputAudioCtxRef.current.createScriptProcessor(4096, 1, 1);
              scriptProcessor.onaudioprocess = (e) => {
                if (!inputAudioCtxRef.current || inputAudioCtxRef.current.state === 'closed') return;
                const inputData = e.inputBuffer.getChannelData(0);
                let sum = 0;
                for (let i = 0; i < inputData.length; i++) sum += inputData[i] * inputData[i];
                setAudioLevel(Math.sqrt(sum / inputData.length));
                sessionPromise.then(s => s.sendRealtimeInput({ media: createBlob(inputData) })).catch(() => { });
              };
              source.connect(scriptProcessor);
              scriptProcessor.connect(inputAudioCtxRef.current.destination);
            }
          },
          onmessage: async (msg: LiveServerMessage) => {
            const audioData = msg.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audioData && outputAudioCtxRef.current && outputAudioCtxRef.current.state !== 'closed') {
              const ctx = outputAudioCtxRef.current;
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              const buffer = await decodeAudioData(decode(audioData), ctx, 24000, 1);
              const source = ctx.createBufferSource();
              source.buffer = buffer;
              source.connect(ctx.destination);
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buffer.duration;
              sourcesRef.current.add(source);
              source.onended = () => sourcesRef.current.delete(source);
            }
            if (msg.toolCall) {
              for (const fc of msg.toolCall.functionCalls) handleFunctionCall(fc, sessionPromise);
            }
          },
          onclose: () => stopSession(),
          onerror: () => stopSession()
        }
      });
      sessionPromiseRef.current = sessionPromise;
    } catch (err) {
      setIsConnecting(false);
      stopSession();
    }
  };

  const stopSession = useCallback(() => {
    setIsActive(false);
    setIsConnecting(false);
    setAudioLevel(0);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (inputAudioCtxRef.current?.state !== 'closed') inputAudioCtxRef.current?.close().catch(() => { });
    if (outputAudioCtxRef.current?.state !== 'closed') outputAudioCtxRef.current?.close().catch(() => { });
    sourcesRef.current.forEach(s => { try { s.stop(); } catch (e) { } });
    sourcesRef.current.clear();
    if (sessionPromiseRef.current) {
      sessionPromiseRef.current.then(s => s.close()).catch(() => { });
      sessionPromiseRef.current = null;
    }
  }, []);

  useEffect(() => { return () => stopSession(); }, [stopSession]);

  const isSOSActive = ride?.status === RideStatus.SOS_ACTIVE;

  return (
    <div className={`flex-1 flex flex-col h-full relative overflow-hidden transition-colors duration-500 ${isSOSActive ? 'bg-red-950/40 backdrop-blur-md' : 'bg-slate-950/40 backdrop-blur-sm'}`}>
      <div className={`flex items-center justify-between p-6 z-10 border-b transition-colors duration-500 ${isSOSActive ? 'bg-red-900/40 border-red-500/30' : 'bg-slate-900/40 border-white/5'}`}>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isSOSActive ? 'bg-red-500 animate-ping' : (isActive ? 'bg-blue-500 animate-pulse' : 'bg-slate-800')}`} />
          <p className={`font-black text-[9px] tracking-[0.3em] uppercase ${isSOSActive ? 'text-red-400' : 'text-slate-500'}`}>
            {isSOSActive ? 'Emergency Sync' : 'Neural Voice'}
          </p>
        </div>
        <div className="flex items-center gap-2 bg-slate-950 p-1 rounded-xl border border-white/5">
          <button
            onClick={() => setActiveTab('concierge')}
            className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${activeTab === 'concierge' ? (isSOSActive ? 'bg-red-600 text-white' : 'bg-blue-600 text-white') : 'text-slate-500'}`}
          >
            <Sparkles size={12} className="inline mr-1" /> Concierge
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${activeTab === 'history' ? (isSOSActive ? 'bg-red-600 text-white' : 'bg-blue-600 text-white') : 'text-slate-500'}`}
          >
            <History size={12} className="inline mr-1" /> History
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide">
        {activeTab === 'concierge' ? (
          <div className="flex flex-col items-center justify-center min-h-full space-y-10 py-10">
            <div className="relative flex flex-col items-center">
              <p className={`absolute -top-6 text-[7px] font-black uppercase tracking-[0.4em] whitespace-nowrap opacity-50 ${isSOSActive ? 'text-red-400' : 'text-slate-500'}`}>
                {isSOSActive ? 'CRITICAL SAFETY MODE' : 'AI Response Engine'}
              </p>
              <div className={`absolute inset-0 blur-3xl rounded-full transition-all duration-1000 ${isActive ? 'scale-150 opacity-60' : 'scale-0 opacity-0'} ${isSOSActive ? 'bg-red-500/20' : 'bg-blue-500/20'}`} />

              <div className={`w-24 h-24 rounded-full flex items-center justify-center border relative z-10 transition-all duration-500 ${isSOSActive ? 'bg-red-950 border-red-500/50 scale-125 shadow-2xl shadow-red-500/60' : (isActive ? 'bg-slate-900 border-white/10 scale-110 shadow-2xl shadow-blue-500/40' : 'bg-slate-900 border-white/10')}`}>
                {isProcessing ? (
                  <Loader2 size={32} className={`${isSOSActive ? 'text-red-500' : 'text-blue-500'} animate-spin`} />
                ) : (
                  isSOSActive ? <Siren size={32} className="text-red-500 animate-bounce" /> : <Sparkles size={32} className={isActive ? 'text-blue-400 animate-pulse' : 'text-slate-800'} />
                )}
              </div>

              <p className={`mt-4 text-[8px] font-black uppercase tracking-widest transition-colors ${isSOSActive ? 'text-red-400' : (isActive ? 'text-blue-400' : 'text-slate-700')}`}>
                {isSOSActive ? 'SOS PROTOCOL ACTIVE' : (isProcessing ? 'Thinking...' : (isActive ? 'Velo AI Live' : 'System Standby'))}
              </p>
            </div>
            <div className="text-center space-y-2 px-6">
              <h3 className={`text-lg font-black uppercase tracking-tight ${isSOSActive ? 'text-red-500 animate-pulse' : 'text-white'}`}>
                {isSOSActive ? 'Emergency Active' : 'Velo AI Concierge'}
              </h3>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest italic leading-relaxed max-w-[200px] mx-auto">
                {isSOSActive ? "Dispatching help. AI is monitoring audio for emergency clues." : (isActive ? "Listening... Your safety is our priority. Commands below." : "Tap the 'Neural Master' button below to begin.")}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4 animate-in fade-in slide-in-from-right-4">
            <div className="flex items-center justify-between px-2">
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Past Trajectories</p>
              <p className="text-[8px] font-bold text-slate-700 uppercase">3 Records</p>
            </div>
            {mockHistory.map(h => (
              <div key={h.id} className="glass-effect p-5 rounded-[2rem] border border-white/5 space-y-4 hover:border-white/20 transition-all group relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none group-hover:scale-110 transition-transform">
                  {h.vehicle === VehicleType.CAR ? <Car size={48} /> : h.vehicle === VehicleType.BIKE ? <Zap size={48} /> : <Zap size={48} />}
                </div>
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <p className="text-sm font-black text-white">{h.destination}</p>
                    <div className="flex items-center gap-1.5 text-slate-500">
                      <MapPin size={10} />
                      <p className="text-[9px] font-bold uppercase tracking-tight">{h.pickup}</p>
                    </div>
                  </div>
                  <span className="text-xs font-black text-blue-400 italic">₹{h.fare}</span>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-white/5">
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-bold text-slate-600 uppercase bg-slate-900/50 px-2 py-0.5 rounded-lg border border-white/5">{h.date}</span>
                    <span className="text-[9px] font-bold text-slate-600 uppercase bg-slate-900/50 px-2 py-0.5 rounded-lg border border-white/5">{h.vehicle}</span>
                  </div>
                  <button onClick={() => handleRebook(h)} className="text-[9px] font-black text-blue-400 uppercase tracking-widest hover:text-blue-300 transition-colors flex items-center gap-1.5 group/btn">
                    <RotateCcw size={10} className="group-hover/btn:rotate-[-45deg] transition-transform" /> Rebook
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {statusMessage && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-[100] animate-in fade-in slide-in-from-top-4">
          <div className={`px-4 py-2 rounded-2xl border shadow-2xl backdrop-blur-xl flex items-center gap-3 ${statusMessage.type === 'sos' ? 'bg-red-600/30 border-red-600/50 text-red-500' : 'bg-blue-600/20 border-blue-600/30 text-blue-400'}`}>
            {statusMessage.type === 'sos' ? <Siren size={14} className="animate-pulse" /> : <CheckCircle2 size={14} />}
            <span className="text-[10px] font-black uppercase tracking-widest">{statusMessage.text}</span>
          </div>
        </div>
      )}

      <div className={`p-8 flex flex-col items-center gap-4 border-t relative transition-colors duration-500 ${isSOSActive ? 'bg-red-950/60 border-red-500/30' : 'bg-slate-900/60 border-white/5'}`}>
        <div className="flex items-center gap-1.5 opacity-40 mb-2">
          {isSOSActive ? <Siren size={10} className="text-red-500" /> : <ShieldCheck size={10} className="text-blue-400" />}
          <span className={`text-[7px] font-black uppercase tracking-[0.3em] ${isSOSActive ? 'text-red-400' : 'text-slate-300'}`}>
            {isSOSActive ? 'Safety Lock Engaged' : 'Neural Master Control'}
          </span>
        </div>

        <div className={`w-20 h-20 rounded-full flex items-center justify-center transition-all duration-700 relative ${isSOSActive ? 'bg-red-600 shadow-2xl shadow-red-500/50 scale-110' : (isActive ? 'bg-blue-600 shadow-xl shadow-blue-500/40 scale-105' : 'bg-slate-900 shadow-inner group')}`}>
          <div className={`absolute inset-0 rounded-full border transition-all duration-1000 ${isSOSActive ? 'border-red-400 scale-150 animate-ping' : (isActive ? 'scale-125 opacity-0 border-blue-500/20' : 'scale-100 opacity-100 group-hover:scale-110 border-blue-500/40')}`} />

          <button
            onClick={isActive ? stopSession : startSession}
            disabled={isConnecting}
            className="w-full h-full flex items-center justify-center relative overflow-hidden rounded-full z-20"
            aria-label={isActive ? "Stop Voice Input" : "Start Voice Input"}
          >
            {isConnecting ? (
              <Loader2 size={32} className={`${isSOSActive ? 'text-red-200' : 'text-blue-400'} animate-spin`} />
            ) : (
              isActive ? <Power size={32} className="text-white" /> : <Mic size={32} className={isSOSActive ? 'text-red-100' : 'text-blue-500'} />
            )}
          </button>
        </div>

        <div className="text-center">
          <p className={`text-[8px] font-black uppercase tracking-[0.4em] transition-all ${isSOSActive ? 'text-red-400' : (isActive ? 'text-emerald-500 animate-pulse' : 'text-slate-500')}`}>
            {isSOSActive ? 'SOS: SENDING SIGNAL' : (isActive ? 'MASTER MIC: TRANSMITTING' : 'MASTER MIC: READY')}
          </p>
        </div>

        {isActive && (
          <div className="flex items-center gap-1.5 mt-2">
            {[1, 2, 3, 4, 5, 6, 7].map(i => (
              <div key={i} className={`w-1 rounded-full transition-all duration-75 ${isSOSActive ? 'bg-red-500' : 'bg-blue-500/50'}`} style={{ height: `${8 + audioLevel * 100 * (i % 2 === 0 ? 0.4 : 0.8)}px` }} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default VoiceAgent;
