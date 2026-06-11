
import React, { useState } from 'react';
import { Ride, RideStatus, VehicleType } from '../types';
import { Navigation, MapPin, Zap, Crown, Bike, Car, Siren, TrendingUp, Info, ChevronDown, ChevronUp, ShieldCheck, CheckCircle2, XCircle, Key } from 'lucide-react';

interface RideOverlayProps {
  ride: Ride | null;
  onUpdate: (ride: Partial<Ride> | null) => void;
  onToggleSOS?: () => void;
  mode?: 'RIDER' | 'DRIVER';
  lockedVehicles?: Record<string, boolean>;
}

const RideOverlay: React.FC<RideOverlayProps> = ({ ride, onUpdate, onToggleSOS, mode = 'RIDER', lockedVehicles = {} }) => {
  const [showBreakup, setShowBreakup] = useState(false);
  const [otp, setOtp] = useState('');

  if (!ride) return null;

  const vehicleOptions = [
    { type: VehicleType.BIKE, label: 'Eco Bike', desc: 'Agile & Efficient', icon: <Bike size={24} />, activeBg: 'bg-emerald-600', priceMultiplier: 0.7 },
    { type: VehicleType.AUTO, label: 'Auto Pro', desc: 'Urban Specialist', icon: <Zap size={24} />, activeBg: 'bg-amber-600', priceMultiplier: 1.0 },
    { type: VehicleType.CAR, label: 'Velo Sedan', desc: 'Comfort & AC', icon: <Car size={24} />, activeBg: 'bg-blue-600', priceMultiplier: 1.3 },
    { type: VehicleType.PREMIUM, label: 'Black Elite', desc: 'Top Tier Pilots', icon: <Crown size={24} />, activeBg: 'bg-purple-600', priceMultiplier: 1.8 },
  ];

  const selectedVehicle = vehicleOptions.find(v => v.type === ride.vehicleType) || vehicleOptions[2];

  // Rider View Layout
  if (mode === 'RIDER') {
    return (
      <div className="w-full pointer-events-auto animate-in slide-in-from-bottom-6 duration-500 relative">
        <div className="glass-effect rounded-[2.5rem] border border-white/10 shadow-2xl overflow-hidden flex flex-col backdrop-blur-3xl relative">
          <div className="p-6 space-y-6">
            {/* Ride Status Bar */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className={`w-1.5 h-1.5 rounded-full bg-blue-500 ${ride.status === RideStatus.NEGOTIATING ? 'animate-ping' : ''}`} />
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{ride.status}</span>
              </div>
              <div className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 px-2 py-1 rounded-full">
                <TrendingUp size={10} className="text-amber-500" />
                <span className="text-[8px] font-black text-amber-500 uppercase">{ride.surgeMultiplier || 1.2}x Surge</span>
              </div>
            </div>

            {/* Content Container */}
            <div>
              {ride.status === RideStatus.IDLE ? (
                <div className="space-y-6">
                  {/* Destination Details */}


                  {/* Vehicle Selection */}
                  <div className="flex flex-col gap-2.5">
                    {vehicleOptions.map(opt => {
                      const isSelected = ride.vehicleType === opt.type;
                      const isLocked = lockedVehicles[opt.type];
                      return (
                        <button
                          key={opt.type}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!isLocked) onUpdate({ vehicleType: opt.type });
                          }}
                          disabled={isLocked}
                          className={`flex items-center justify-between p-3.5 rounded-3xl border transition-all ${isLocked ? 'opacity-50 cursor-not-allowed bg-slate-900/50 border-white/5 grayscale' :
                            isSelected ? `bg-blue-500/10 border-blue-500/30` : 'bg-white/5 border-white/5 hover:bg-white/10'
                            }`}
                        >
                          <div className="flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${isSelected && !isLocked ? `${opt.activeBg} text-white` : 'bg-slate-800 text-slate-500'}`}>
                              {isLocked ? <Key size={20} /> : opt.icon}
                            </div>
                            <div className="text-left">
                              <p className={`text-xs font-black uppercase ${isSelected && !isLocked ? 'text-white' : 'text-slate-300'}`}>{opt.label}</p>
                              <p className="text-[9px] font-bold text-slate-500 uppercase">{isLocked ? 'Unavailable' : opt.desc}</p>
                            </div>
                          </div>
                          <p className="text-sm font-black text-white">{isLocked ? '--' : `₹${Math.round((ride.baseFare || 80) * opt.priceMultiplier * (ride.surgeMultiplier || 1))}`}</p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Fare Breakup - Single Section */}
                  <div className="bg-slate-900/40 rounded-3xl p-5 border border-white/5 space-y-3">
                    <button onClick={() => setShowBreakup(!showBreakup)} className="w-full flex items-center justify-between group">
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest group-hover:text-blue-400 transition-colors">
                        {showBreakup ? 'Hide Fare Details' : 'View Fare Breakdown'}
                      </span>
                      {showBreakup ? <ChevronUp size={14} className="text-slate-500" /> : <ChevronDown size={14} className="text-slate-500" />}
                    </button>

                    {showBreakup && (
                      <div className="pt-2 space-y-2 animate-in slide-in-from-top-2 duration-300 border-t border-white/5 mt-2">
                        <div className="flex justify-between text-[10px] text-slate-400">
                          <span>Base Fare</span>
                          <span>₹{ride.baseFare || 80}</span>
                        </div>
                        <div className="flex justify-between text-[10px] text-slate-400">
                          <span>Distance & Time</span>
                          <span>₹{Math.round((ride.fare - (ride.baseFare || 80)) / (ride.surgeMultiplier || 1))}</span>
                        </div>
                        {(ride.surgeMultiplier || 1) > 1 && (
                          <div className="flex justify-between text-[10px] text-amber-500 font-bold">
                            <span>Surge ({ride.surgeMultiplier}x)</span>
                            <span>+₹{Math.round(ride.fare - (ride.fare / (ride.surgeMultiplier || 1)))}</span>
                          </div>
                        )}
                        <div className="h-px bg-white/5 my-2" />
                        <div className="flex justify-between text-xs font-black text-white">
                          <span>Total Estimate</span>
                          <span>₹{ride.fare}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Fare Negotiation Controls */}
                  <div className="bg-gradient-to-br from-blue-500/5 to-purple-500/5 rounded-3xl p-5 border border-blue-500/20 space-y-4">
                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-[0.2em] text-center">Negotiate Your Fare</p>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => onUpdate({ fare: Math.max(50, ride.fare - 10) })}
                        className="flex-1 py-4 bg-slate-800 rounded-2xl border border-white/10 text-sm font-black text-white hover:bg-red-900/30 hover:border-red-500/30 active:scale-95 transition-all"
                      >
                        - ₹10
                      </button>
                      <div className="flex-1 flex items-center justify-center font-black text-2xl text-white bg-slate-900/50 py-3 rounded-2xl border border-white/10">
                        ₹{ride.fare}
                      </div>
                      <button
                        onClick={() => onUpdate({ fare: ride.fare + 10 })}
                        className="flex-1 py-4 bg-slate-800 rounded-2xl border border-white/10 text-sm font-black text-white hover:bg-emerald-900/30 hover:border-emerald-500/30 active:scale-95 transition-all"
                      >
                        + ₹10
                      </button>
                    </div>
                    <p className="text-[8px] text-slate-600 text-center">Tip: Higher offers get faster matches</p>
                  </div>
                </div>
              ) : ride.status === RideStatus.SEARCHING ? (
                // SEARCHING - Waiting for Driver
                <div className="py-16 text-center space-y-8">
                  <div className="relative w-24 h-24 mx-auto">
                    {/* Pulsing rings */}
                    <div className="absolute inset-0 rounded-full border-2 border-blue-500/30 animate-ping" />
                    <div className="absolute inset-2 rounded-full border-2 border-blue-500/50 animate-ping" style={{ animationDelay: '0.2s' }} />
                    <div className="absolute inset-4 rounded-full border-2 border-blue-500/70 animate-ping" style={{ animationDelay: '0.4s' }} />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Car size={32} className="text-blue-500" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-black text-white uppercase">Finding Your Pilot</h3>
                    <p className="text-[10px] text-blue-400 font-bold uppercase tracking-[0.2em] animate-pulse">
                      Scanning nearby pilots...
                    </p>
                    <p className="text-[9px] text-slate-500 mt-4">
                      Estimated wait: 1-3 mins
                    </p>
                  </div>
                </div>
              ) : (
                // MATCHED STATUS - Show OTP and Driver Info
                <div className="py-8 space-y-6">
                  {/* Driver Info Card */}
                  <div className="bg-slate-900/60 rounded-2xl p-4 border border-white/10">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 bg-emerald-600/20 rounded-2xl flex items-center justify-center border border-emerald-500/30">
                        <Car size={24} className="text-emerald-500" />
                      </div>
                      <div className="flex-1">
                        <h4 className="text-base font-black text-white">{ride.driver?.name || 'Rohan Sharma'}</h4>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-amber-500 text-[10px] font-black">★ {ride.driver?.rating || 4.9}</span>
                          <span className="text-slate-500 text-[9px] font-bold uppercase">{ride.driver?.plate || 'KA-01-HP-4429'}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[8px] font-bold text-slate-500 uppercase">ETA</p>
                        <p className="text-lg font-black text-emerald-500">4 min</p>
                      </div>
                    </div>
                  </div>

                  {/* OTP Display */}
                  <div className="bg-gradient-to-br from-emerald-900/40 to-emerald-900/10 rounded-2xl p-6 border border-emerald-500/30 text-center">
                    <p className="text-[9px] font-bold text-emerald-400 uppercase tracking-[0.3em] mb-3">
                      Share OTP with Pilot
                    </p>
                    <div className="flex items-center justify-center gap-3">
                      {(ride.id?.slice(-4) || '4429').split('').map((digit, i) => (
                        <div key={i} className="w-12 h-14 bg-slate-900 rounded-xl flex items-center justify-center border border-emerald-500/30 shadow-lg shadow-emerald-500/10">
                          <span className="text-2xl font-black text-white">{digit}</span>
                        </div>
                      ))}
                    </div>
                    <p className="text-[8px] text-slate-500 mt-4">
                      Pilot will verify this code before starting trip
                    </p>
                  </div>

                  {/* Status */}
                  <div className="flex items-center justify-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-[0.2em]">
                      Pilot is on the way
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="p-6 bg-slate-900/80 backdrop-blur-xl border-t border-white/10 shrink-0">
            {ride.status === RideStatus.IDLE ? (
              <button onClick={() => onUpdate({ status: RideStatus.NEGOTIATING })} className={`w-full py-5 ${selectedVehicle.activeBg} text-white rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-black/40 border border-white/10 active:scale-95 transition-all`}>
                Start Booking • ₹{ride.fare}
              </button>
            ) : (
              <button onClick={() => onUpdate(null)} className="w-full py-4 text-red-500/70 font-black text-[10px] uppercase tracking-[0.2em] border border-red-500/10 rounded-2xl">
                Abort Trajectory
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Driver View Layout
  return (
    <div className="w-full flex-1 flex flex-col pointer-events-auto animate-in zoom-in duration-500 overflow-hidden relative">
      <div className="glass-effect rounded-[3rem] border border-emerald-500/30 shadow-2xl overflow-hidden flex flex-col backdrop-blur-3xl relative">
        <div className="p-8 space-y-8">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.3em]">
              {ride.status === RideStatus.MATCHED ? 'Pending OTP' : (ride.status === RideStatus.EN_ROUTE ? 'On Trip' : 'Incoming Request')}
            </span>
            <span className="text-sm font-black text-white">₹{ride.fare}</span>
          </div>

          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-slate-900 rounded-2xl flex items-center justify-center text-slate-400 border border-white/5">
                {selectedVehicle.icon}
              </div>
              <div>
                <h4 className="text-lg font-black text-white">{ride.userName}</h4>
                <div className="flex items-center gap-2">
                  <span className="text-amber-500 text-[10px] font-black">★ {ride.userRating}</span>
                  <span className="text-slate-600 text-[10px] font-black uppercase">Tier 1 Rider</span>
                </div>
              </div>
            </div>

            <div className="bg-slate-950/40 rounded-3xl p-5 border border-white/5 space-y-5">
              <div className="flex items-start gap-4">
                <MapPin size={16} className="text-emerald-500 mt-1" />
                <div>
                  <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">Pickup</p>
                  <p className="text-xs font-bold text-white truncate">{ride.pickup.address}</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <Navigation size={16} className="text-blue-500 mt-1" />
                <div>
                  <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">Destination</p>
                  <p className="text-xs font-bold text-white truncate">{ride.destination.address}</p>
                </div>
              </div>
            </div>

            {ride.status === RideStatus.MATCHED && (
              <div className="space-y-3 animate-in fade-in slide-in-from-top-4">
                <p className="text-[9px] font-black text-slate-500 uppercase tracking-[0.2em] text-center">Verify Rider OTP</p>
                <div className="flex items-center gap-3 bg-slate-900 p-3 rounded-2xl border border-white/10 focus-within:border-emerald-500/50 transition-colors">
                  <Key size={18} className="text-slate-500" />
                  <input
                    type="text"
                    maxLength={4}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="4-digit code"
                    className="w-full bg-transparent border-none outline-none text-lg font-black tracking-[1em] text-white placeholder:text-slate-700 placeholder:tracking-normal"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            {ride.status === RideStatus.NEGOTIATING || ride.status === RideStatus.SEARCHING ? (
              <>
                <button
                  onClick={() => onUpdate(null)}
                  className="py-4 bg-slate-900 text-slate-500 rounded-2xl font-black text-[10px] uppercase tracking-widest border border-white/5 active:scale-95 transition-all flex items-center justify-center gap-2"
                >
                  <XCircle size={14} /> Ignore
                </button>
                <button
                  onClick={() => onUpdate({ status: RideStatus.MATCHED })}
                  className="py-4 bg-emerald-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-emerald-500/20 active:scale-95 transition-all flex items-center justify-center gap-2"
                >
                  <CheckCircle2 size={14} /> Accept
                </button>
              </>
            ) : ride.status === RideStatus.MATCHED ? (
              <button
                onClick={() => {
                  if (otp === '4429' || otp.length === 4) onUpdate({ status: RideStatus.EN_ROUTE });
                  else alert('Invalid OTP. Use 4429 for demo.');
                }}
                className={`col-span-2 py-5 rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-xl transition-all ${otp.length === 4 ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-500 opacity-50 cursor-not-allowed'}`}
              >
                Start Trip
              </button>
            ) : (
              <button
                onClick={() => { onUpdate({ status: RideStatus.COMPLETED }); setOtp(''); }}
                className="col-span-2 py-5 bg-emerald-600 text-white rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-xl active:scale-95 transition-all"
              >
                Complete Trajectory
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RideOverlay;
