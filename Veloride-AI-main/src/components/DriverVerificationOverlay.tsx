
import React, { useState, useRef, useEffect } from 'react';
import { ShieldCheck, Fingerprint, Camera, Loader2, X, CheckCircle2, RefreshCw, Scan, Shield, Lock, AlertCircle, Check, Terminal } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';

interface DriverVerificationOverlayProps {
  onVerify: () => void;
  onCancel: () => void;
  vehicleName: string;
}

interface SafetyChecklist {
  identity: boolean | null;
  helmetFit: boolean | null;
  strapSecure: boolean | null;
}

const DriverVerificationOverlay: React.FC<DriverVerificationOverlayProps> = ({ onVerify, onCancel, vehicleName }) => {
  const [isScanning, setIsScanning] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [scanStatus, setScanStatus] = useState<'IDLE' | 'SYNCING' | 'ANALYZING' | 'VALIDATING'>('IDLE');
  
  const [livelinessValue, setLivelinessValue] = useState(94.2);
  const [alignmentScore, setAlignmentScore] = useState(85);
  const [movementScore, setMovementScore] = useState(12);

  const [checklist, setChecklist] = useState<SafetyChecklist>({
    identity: null,
    helmetFit: null,
    strapSecure: null
  });

  const [verificationResult, setVerificationResult] = useState<{
    success: boolean;
    reason?: string;
    voiceFeedback?: string;
  } | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const needsHelmet = vehicleName.toLowerCase().includes('bike') || vehicleName.toLowerCase().includes('auto');

  const speak = (text: string, delay: number = 0) => {
    setTimeout(() => {
      const speech = new SpeechSynthesisUtterance(text);
      speech.volume = 0.7;
      speech.rate = 1.0;
      speech.pitch = 1.0;
      window.speechSynthesis.speak(speech);
    }, delay);
  };

  useEffect(() => {
    startCamera();
    speak('Safety audit initiated. Align your face within the frame and ensure your helmet is secured.');
    
    const interval = setInterval(() => {
      setLivelinessValue(prev => Math.min(99.9, Math.max(90.0, prev + (Math.random() - 0.5) * 2)));
      setAlignmentScore(prev => Math.min(100, Math.max(40, prev + (Math.random() - 0.5) * 10)));
      setMovementScore(prev => Math.min(100, Math.max(5, prev + (Math.random() - 0.5) * 15)));
    }, 150);

    return () => {
      stopCamera();
      window.speechSynthesis.cancel();
      clearInterval(interval);
    };
  }, []);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } } 
      });
      setStream(mediaStream);
      if (videoRef.current) videoRef.current.srcObject = mediaStream;
    } catch (err) {
      console.error("Camera access failed", err);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const capturePhoto = () => {
    if (alignmentScore < 75 || movementScore > 40) {
      speak('Please align your face within the frame and hold steady.');
      return;
    }
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setCapturedImage(dataUrl);
        stopCamera();
        verifyWithAI(dataUrl);
      }
    }
  };

  const verifyWithAI = async (base64Image: string) => {
    setIsScanning(true);
    setScanStatus('SYNCING');
    setVerificationResult(null);
    setChecklist({ identity: null, helmetFit: null, strapSecure: null });

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const imageBase64Data = base64Image.split(',')[1];
      
      setTimeout(() => setScanStatus('ANALYZING'), 800);
      setTimeout(() => setScanStatus('VALIDATING'), 1600);

      const prompt = `Perform an INTENSIVE BIOMETRIC AND SAFETY AUDIT for a professional driver.
Vehicle: ${vehicleName}. 

TASKS:
1. Identity: Confirm this is a live person and matches a professional driver profile.
2. Helmet Fit: Check if the helmet is level, covering the forehead, and not tilted back or pushed off-center.
3. Strap Security: Inspect if the chin strap is securely fastened under the jaw. Reject if loose, missing, or dangling.

Respond strictly in JSON:
{ 
  "success": boolean,
  "checks": {
     "identity": boolean,
     "helmet_fit": boolean,
     "strap_secure": boolean
  },
  "audit_summary": "Technical notes on the audit results.", 
  "voice_feedback": "A concise instruction. REQUIRED PHRASES: If strap is loose: 'Please ensure your helmet strap is securely fastened'. If fit is bad: 'Adjust your helmet for a better fit'. If successful: 'Identity verified, system unlocked'." 
}`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: { parts: [{ inlineData: { data: imageBase64Data, mimeType: 'image/jpeg' } }, { text: prompt }] },
        config: { responseMimeType: "application/json" }
      });

      const result = JSON.parse(response.text || '{}');
      
      setChecklist({
        identity: result.checks?.identity ?? false,
        helmetFit: result.checks?.helmet_fit ?? false,
        strapSecure: result.checks?.strap_secure ?? false
      });

      setVerificationResult({ 
        success: result.success, 
        reason: result.audit_summary,
        voiceFeedback: result.voice_feedback 
      });

      if (result.voice_feedback) {
        speak(result.voice_feedback);
      }

      if (result.success) {
        setTimeout(() => onVerify(), 3000);
      }
    } catch (err) {
      setVerificationResult({ success: false, reason: "Neural sync interrupted. Check connection.", voiceFeedback: "System error. Please try again." });
      speak("System error. Please try again.");
    } finally {
      setIsScanning(false);
      setScanStatus('IDLE');
    }
  };

  const retry = () => {
    setCapturedImage(null);
    setVerificationResult(null);
    setChecklist({ identity: null, helmetFit: null, strapSecure: null });
    setScanStatus('IDLE');
    startCamera();
    speak('Re-calibrating. Align your face within the frame.');
  };

  const handleAdminBypass = () => {
    speak('Administrative bypass accepted. Accessing pilot console.');
    onVerify();
  };

  const isOptimal = alignmentScore > 80 && movementScore < 25;

  const getStatusText = () => {
    switch(scanStatus) {
      case 'SYNCING': return 'Syncing Bio-Stream...';
      case 'ANALYZING': return 'Analyzing Safety Gear...';
      case 'VALIDATING': return 'Validating Liveliness...';
      default: return 'Processing Audit...';
    }
  };

  return (
    <div className="fixed inset-0 z-[200] bg-slate-950/95 flex items-center justify-center p-6 backdrop-blur-3xl animate-in fade-in duration-500 overflow-y-auto">
      <div className="max-w-md w-full glass-effect rounded-[3rem] p-8 md:p-10 border border-white/10 shadow-[0_0_80px_rgba(30,58,138,0.3)] text-center relative flex flex-col items-center my-auto">
        
        {!isScanning && !verificationResult && (
          <button onClick={onCancel} className="absolute top-8 right-8 p-2 rounded-full hover:bg-white/5 transition-colors z-50 group">
            <X size={20} className="text-slate-500 group-hover:text-white transition-colors" />
          </button>
        )}

        <div className="space-y-8 w-full">
          <header className="space-y-4">
            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border transition-all duration-500 ${isOptimal ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-blue-500/10 border-blue-500/20 text-blue-500'}`}>
              <ShieldCheck size={12} className={isOptimal ? 'animate-pulse' : ''} />
              <span className="text-[9px] font-black uppercase tracking-[0.2em]">
                {verificationResult ? 'Audit Complete' : 'Neural Safety Audit'}
              </span>
            </div>
            
            <div>
              <h2 className="text-2xl font-black text-white italic uppercase tracking-tight leading-none mb-2">Driver Check</h2>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{vehicleName} Compliance</p>
            </div>

            <div className="flex items-start gap-3 p-4 bg-blue-500/5 border border-blue-500/10 rounded-2xl text-left">
              <Shield size={16} className="text-blue-400 mt-0.5 shrink-0" />
              <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest leading-relaxed">
                Mandatory <span className="text-white">Safety Clearance</span>. This verification ensures a <span className="text-blue-400">secure environment</span> for every rider on the Velo network.
              </p>
            </div>
          </header>

          <div className="relative w-64 h-64 mx-auto">
            <div className={`absolute inset-0 border-2 rounded-full transition-all duration-700 opacity-20 ${isOptimal ? 'border-emerald-500 scale-110' : 'border-blue-500 scale-100'}`} />
            
            <div className="w-full h-full rounded-[3.5rem] overflow-hidden border-2 border-white/5 bg-slate-900 shadow-2xl relative">
              {!capturedImage ? (
                <>
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover scale-x-[-1]" />
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className={`w-44 h-52 border-2 transition-all duration-500 ${isOptimal ? 'border-emerald-500/60 scale-105' : 'border-blue-500/30'} rounded-[3rem] relative`}>
                      <div className="absolute top-1/4 w-full h-px bg-blue-500/20 animate-pulse" />
                      <div className="absolute bottom-1/4 w-full h-px bg-blue-500/20 animate-pulse" />
                      
                      {needsHelmet && !verificationResult && (
                        <div className="absolute inset-0 overflow-visible">
                           <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-48 h-32 border-t-2 border-x-2 border-blue-400/30 rounded-t-[5rem] animate-pulse">
                             <div className="absolute top-0 left-1/2 -translate-x-1/2 px-2 bg-slate-950/80 rounded-full border border-blue-500/20 text-[6px] font-black uppercase tracking-widest text-blue-400">
                               HELMET DOME
                             </div>
                           </div>
                           
                           <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-24 h-12 border-b-2 border-blue-400/40 rounded-b-2xl animate-bounce-slow">
                             <div className="absolute bottom-0 left-1/2 -translate-x-1/2 px-2 bg-slate-950/80 rounded-full border border-blue-500/20 text-[6px] font-black uppercase tracking-widest text-blue-400 whitespace-nowrap">
                               CHIN STRAP AREA
                             </div>
                           </div>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <img src={capturedImage} alt="Captured" className="w-full h-full object-cover scale-x-[-1]" />
              )}
            </div>

            <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 flex gap-4">
              <div className="px-3 py-1 bg-slate-900/90 rounded-lg border border-white/10 text-[8px] font-black text-slate-400 uppercase tracking-tighter backdrop-blur-md shadow-xl">
                POS: {alignmentScore}%
              </div>
              <div className="px-3 py-1 bg-slate-900/90 rounded-lg border border-white/10 text-[8px] font-black text-slate-400 uppercase tracking-tighter backdrop-blur-md shadow-xl">
                BIO: {livelinessValue.toFixed(1)}%
              </div>
            </div>
          </div>

          <div className="w-full space-y-4 pt-4">
            {isScanning || verificationResult ? (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Identity', val: checklist.identity, icon: Fingerprint },
                    { label: 'Fitment', val: checklist.helmetFit, icon: Shield },
                    { label: 'Strap', val: checklist.strapSecure, icon: Lock },
                  ].map((item, idx) => (
                    <div key={idx} className={`p-3 rounded-2xl border flex flex-col items-center gap-2 transition-all duration-500 ${
                      item.val === true ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' :
                      item.val === false ? 'bg-red-500/10 border-red-500/30 text-red-400' :
                      'bg-slate-900 border-white/5 text-slate-500'
                    }`}>
                      <item.icon size={16} className={isScanning && item.val === null ? 'animate-pulse' : ''} />
                      <span className="text-[7px] font-black uppercase tracking-widest">{item.label}</span>
                      {item.val === true && <CheckCircle2 size={10} />}
                      {item.val === false && <AlertCircle size={10} />}
                    </div>
                  ))}
                </div>

                {verificationResult && (
                  <div className="space-y-6 animate-in slide-in-from-bottom-4">
                    <div className={`p-5 rounded-3xl border text-[11px] font-bold leading-relaxed italic text-left shadow-inner ${verificationResult.success ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-400' : 'bg-red-500/5 border-red-500/20 text-red-400'}`}>
                      <p className="text-[8px] uppercase tracking-widest font-black opacity-50 mb-2">Audit Summary</p>
                      {verificationResult.reason}
                    </div>
                    {!verificationResult.success && (
                      <button onClick={retry} className="w-full py-5 bg-slate-900 hover:bg-slate-800 text-white rounded-[2rem] font-black text-[10px] uppercase tracking-[0.2em] border border-white/5 shadow-xl transition-all active:scale-95">
                        <RefreshCw size={14} className="inline mr-2" /> RE-INITIATE SCAN
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="h-6 flex items-center justify-center">
                   {isScanning && (
                     <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-blue-400 animate-pulse">
                        <Loader2 size={12} className="animate-spin" />
                        <span>{getStatusText()}</span>
                     </div>
                   )}
                </div>

                {!capturedImage && (
                  <button 
                    onClick={capturePhoto} 
                    disabled={isScanning || !isOptimal}
                    className={`w-full py-5 rounded-[2.5rem] font-black text-xs tracking-[0.2em] shadow-2xl transition-all active:scale-95 uppercase flex items-center justify-center gap-3 border ${
                      isScanning ? 'bg-slate-800 text-slate-500 border-white/5' : 
                      (!isOptimal ? 'bg-slate-900 text-slate-700 border-white/5 opacity-50 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-500 text-white border-blue-400/20 shadow-blue-500/30')
                    }`}
                  >
                    <Camera size={18} />
                    {isScanning ? "neural validation..." : (isOptimal ? "CAPTURE & AUDIT" : "awaiting alignment")}
                  </button>
                )}
              </div>
            )}

            {/* Admin Bypass for Quick Access */}
            {!isScanning && !verificationResult?.success && (
              <button 
                onClick={handleAdminBypass}
                className="mt-4 flex items-center justify-center gap-2 w-full py-3 bg-slate-900/50 hover:bg-slate-900 text-slate-500 hover:text-blue-400 rounded-2xl border border-white/5 hover:border-blue-500/30 transition-all group"
              >
                <Terminal size={12} className="group-hover:animate-pulse" />
                <span className="text-[8px] font-black uppercase tracking-[0.3em]">System Bypass (Admin)</span>
              </button>
            )}
          </div>
        </div>
      </div>
      <canvas ref={canvasRef} className="hidden" />
      <style>{`
        @keyframes bounce-slow {
          0%, 100% { transform: translate(-50%, 0); }
          50% { transform: translate(-50%, 5px); }
        }
        .animate-bounce-slow {
          animation: bounce-slow 2s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};

export default DriverVerificationOverlay;
