
import React, { useState, useEffect } from 'react';
import { Navigation, Zap, X, Siren, HeartPulse, Shield, Power, DollarSign, UserCheck, BellRing, BarChart3, Map as MapIcon, Lock } from 'lucide-react';
import MapView from './components/MapView';
import VoiceAgent from './components/VoiceAgent';
import RideOverlay from './components/RideOverlay';
import LocationSearch from './components/LocationSearch';
import ComplianceOverlay from './components/ComplianceOverlay';
import AdminDashboard from './components/AdminDashboard';
import DriverVerificationOverlay from './components/DriverVerificationOverlay';
import EarningsDashboard from './components/EarningsDashboard';
import { RideStatus, Ride, User as UserType, ViewMode, VehicleType } from './types';

import { api } from './services/api';

const App: React.FC = () => {
  const [viewMode, setViewMode] = useState<ViewMode>('RIDER');
  const [driverSubView, setDriverSubView] = useState<'MAP' | 'EARNINGS'>('MAP');
  const [currentRide, setCurrentRide] = useState<Ride | null>(null);
  const [showCompliance, setShowCompliance] = useState(true);
  const [isVoiceSidebarOpen, setIsVoiceSidebarOpen] = useState(true);
  const [isDriverVerified, setIsDriverVerified] = useState(false);
  const [showVerificationOverlay, setShowVerificationOverlay] = useState(false);
  const [isDriverOnline, setIsDriverOnline] = useState(false);
  const [driverEarnings, setDriverEarnings] = useState(1442);
  const [globalSurge, setGlobalSurge] = useState(1.2);

  const [user, setUser] = useState<UserType>({
    id: 'usr_temp',
    name: 'Loading...',
    phone: '',
    rating: 0,
    authStatus: 'authenticated',
    numberMasking: true,
    insuranceEnabled: true,
    isSubscriptionActive: true,
    trustedContacts: []
  });

  const [globalConfig, setGlobalConfig] = useState<any>({
    surgeMultiplier: 1.2,
    lockedVehicles: { BIKE: false, AUTO: false, CAR: false, PREMIUM: false },
    maintenanceMode: false,
    masterLockdown: false
  });

  // Admin Logs State (Lifted for persistence)
  const [adminLogs, setAdminLogs] = useState<{ id: string; time: string; msg: string; type: 'info' | 'success' | 'warn' | 'sos' }[]>([]);

  const addAdminLog = (msg: string, type: 'info' | 'success' | 'warn' | 'sos' = 'info') => {
    setAdminLogs(prev => [{
      id: Math.random().toString(),
      time: new Date().toLocaleTimeString(),
      msg,
      type
    }, ...prev].slice(0, 50));
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Only fetch user if we don't have a valid ID (or initial load)
        if (user.id === 'usr_temp') {
          const userData = await api.getUser();
          setUser(prev => prev.id !== userData.id ? userData : prev);
          // Sync Driver Status from Server on Load
          if (userData.isDriverOnline !== undefined) {
            setIsDriverOnline(userData.isDriverOnline);
          }
        }

        const activeRide = await api.getActiveRide();

        // Prevent overwriting local draft (IDLE) with null from server
        // Logic: 
        // 1. If server has a ride => Always sync (overwrites local)
        // 2. If server has NO ride (null) => Only overwrite if local is NOT IDLE (i.e. we thought we were active but server says no)
        if (activeRide) {
          if (activeRide.id !== currentRide?.id) setCurrentRide(activeRide);
        } else {
          // Server says null. If we are IDLE, keep local state. If we are MATCHED/etc, sync to null (cancelled).
          if (currentRide && currentRide.status !== RideStatus.IDLE) {
            setCurrentRide(null);
          }
        }

        const config = await api.getConfig();
        // Deep comparison or just specific fields to avoid loops
        if (JSON.stringify(config) !== JSON.stringify(globalConfig)) {
          setGlobalConfig(config);

          // RBAC Enforcement: Immediate Lockdown
          if (config.masterLockdown && viewMode === 'DRIVER') {
            setIsDriverOnline(false);
            api.updateDriverStatus(user.id, false); // Force update server
          }
        }
      } catch (err) {
        console.error("Failed to fetch data", err);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 2000); // Poll every 2 seconds for sync

    return () => clearInterval(interval);
  }, [globalConfig, currentRide?.id]); // Dep array checks

  // Enforce Driver Verification
  useEffect(() => {
    if (viewMode === 'DRIVER' && !isDriverVerified) {
      setShowVerificationOverlay(true);
    }
  }, [viewMode, isDriverVerified]);

  // Sync Surge to Draft/Idle Ride
  useEffect(() => {
    if (currentRide && currentRide.status === RideStatus.IDLE) {
      const newFare = calculateFare(currentRide.vehicleType, currentRide.baseFare);
      setCurrentRide(prev => prev ? { ...prev, surgeMultiplier: globalSurge, fare: newFare } : null);
    }
  }, [globalSurge]);

  const calculateFare = (type: VehicleType, baseFare: number = 80): number => {
    const multipliers: Record<VehicleType, number> = {
      [VehicleType.BIKE]: 1.0,
      [VehicleType.AUTO]: 1.6,
      [VehicleType.CAR]: 2.4,
      [VehicleType.PREMIUM]: 4.2
    };
    return Math.round(baseFare * multipliers[type] * globalSurge);
  };

  const handleRideUpdate = async (updatedRide: Partial<Ride> | null) => {
    if (updatedRide === null) {
      // Cancel/Abort ride - update server if ride exists
      if (currentRide && currentRide.id && currentRide.id.startsWith('ride_')) {
        try {
          await api.updateRide(currentRide.id, { status: RideStatus.CANCELLED });
        } catch (e) {
          console.warn("Failed to cancel ride on server", e);
        }
      }
      setCurrentRide(null);
      return;
    }

    // Check if we are creating a new ride (Transitioning from IDLE/Draft to NEGOTIATING)
    if (updatedRide.status === RideStatus.NEGOTIATING && (!currentRide || !currentRide.id || !currentRide.id.startsWith('ride_'))) {
      try {
        // Create ride on backend
        // Merge current local state with updates - start with SEARCHING status
        const ridePayload = { ...currentRide, ...updatedRide, status: RideStatus.SEARCHING };
        const newRide = await api.createRide(ridePayload);
        setCurrentRide(newRide);
      } catch (e: any) {
        console.error("Failed to create ride", e);
        // Simple alert for now, could be a toast
        alert(e.message || "Failed to create ride. Bike might be locked or network issue.");
        // Reset to IDLE or handle error state
      }
      return;
    }

    // optimizing optimistic updates
    if (currentRide && currentRide.id && currentRide.id.startsWith('ride_')) {
      // Optimistic Update
      setCurrentRide(prev => prev ? { ...prev, ...updatedRide } : null);

      try {
        // Only call API if it's not a local draft (or handling creation differently)
        // For now, fire-and-forget to sync, but don't block UI
        await api.updateRide(currentRide.id, updatedRide);
      } catch (e) {
        console.warn("Failed to sync ride update (likely draft)", e);
        // We don't revert state here to keep UI responsive for drafts
      }
    } else {
      // Local only fallback for "draft" rides
      setCurrentRide(prev => {
        const base = prev ? prev : {
          id: Math.random().toString(36).substr(2, 9),
          userId: user.id,
          userName: user.name,
          userPhone: user.phone,
          userRating: user.rating,
          status: RideStatus.IDLE,
          safetyAlertSent: false,
          co2Saved: 0,
          pickup: { lat: 12.9716, lng: 77.5946, address: 'Current Location' },
          destination: { lat: 12.9352, lng: 77.6245, address: '' },
          baseFare: 80,
          fare: 80,
          // Updated default: Find first unlocked vehicle or fallback to AUTO
          vehicleType: (globalConfig.lockedVehicles && globalConfig.lockedVehicles[VehicleType.BIKE]) ? VehicleType.AUTO : VehicleType.BIKE,
          isNegotiable: true,
          surgeMultiplier: globalSurge
        };

        const combined = { ...base, ...updatedRide } as Ride;
        // If they try to switch to a locked vehicle (e.g. from old state), force it to an unlocked one (e.g. AUTO)
        // This is a simple fallback; a more robust one would search for the first available.
        if (globalConfig.lockedVehicles && globalConfig.lockedVehicles[combined.vehicleType]) {
          combined.vehicleType = VehicleType.AUTO; // Fallback
        }

        if (updatedRide.vehicleType || updatedRide.baseFare || globalSurge) {
          combined.fare = calculateFare(combined.vehicleType, combined.baseFare);
          combined.surgeMultiplier = globalSurge;
        }
        return combined;
      });
    }
  };

  const updateGlobalSurge = async (val: number) => {
    try {
      await api.updateConfig({ ...globalConfig, surgeMultiplier: val });
      setGlobalSurge(val);
      setGlobalConfig((prev: any) => ({ ...prev, surgeMultiplier: val }));
    } catch (e) {
      console.error("Failed to update surge", e);
    }
  };

  const toggleSOS = () => {
    const isDeactivating = currentRide?.status === RideStatus.SOS_ACTIVE;
    handleRideUpdate({
      status: isDeactivating ? RideStatus.EN_ROUTE : RideStatus.SOS_ACTIVE,
      safetyAlertSent: !isDeactivating
    });
  };

  const clearSOSFromAdmin = () => {
    if (currentRide?.status === RideStatus.SOS_ACTIVE) {
      handleRideUpdate({ status: RideStatus.EN_ROUTE, safetyAlertSent: false });
    }
  };

  const isSOSActive = currentRide?.status === RideStatus.SOS_ACTIVE;
  const isRideActive = currentRide && [RideStatus.MATCHED, RideStatus.PICKUP, RideStatus.EN_ROUTE].includes(currentRide.status);

  return (
    <div className={`h-screen w-screen flex flex-col bg-[#05070a] text-slate-100 overflow-hidden font-sans transition-colors duration-1000 ${isSOSActive ? 'bg-red-950/20' : ''}`}>
      {showCompliance && <ComplianceOverlay onAccept={() => setShowCompliance(false)} />}

      {showVerificationOverlay && (
        <DriverVerificationOverlay
          vehicleName="Velo Pro Bike (EV)"
          onVerify={() => { setIsDriverVerified(true); setShowVerificationOverlay(false); setIsDriverOnline(true); }}
          onCancel={() => setShowVerificationOverlay(false)}
        />
      )}

      {isSOSActive && (
        <div className="fixed inset-0 z-[100] bg-red-600/5 pointer-events-none flex items-center justify-center p-6">
          <div className="absolute inset-0 border-[20px] border-red-600/20 animate-pulse" />
          <div className="glass-effect bg-red-950/90 rounded-[3rem] p-10 border border-red-500/50 shadow-[0_0_80px_rgba(220,38,38,0.5)] text-center space-y-8 max-w-sm pointer-events-auto">
            <div className="w-24 h-24 bg-red-600 rounded-full flex items-center justify-center mx-auto shadow-2xl animate-bounce">
              <Siren size={48} className="text-white" />
            </div>
            <h2 className="text-3xl font-black text-white uppercase italic">SOS Active</h2>
            <p className="text-[10px] text-red-400 font-bold uppercase tracking-widest">Emergency services & trusted contacts notified</p>
            <button onClick={toggleSOS} className="w-full py-4 bg-red-800 text-white rounded-2xl font-black text-xs uppercase tracking-widest border border-red-500/30 active:scale-95 transition-all">Cancel Alert</button>
          </div>
        </div>
      )}

      {/* System Lockdown Overlay (Blocks non-Admin users) */}
      {globalConfig.masterLockdown && viewMode !== 'ADMIN' && (
        <div className="fixed inset-0 z-[90] bg-slate-950 flex items-center justify-center p-6">
          <div className="text-center space-y-8 relative">
            <div className="absolute inset-0 bg-red-500/20 blur-[100px] animate-pulse" />
            <div className="relative">
              <Shield size={80} className="text-red-500 mx-auto animate-pulse" />
              <h1 className="text-4xl md:text-6xl font-black text-white uppercase italic tracking-tighter mt-6">
                System Lockdown
              </h1>
              <p className="text-red-500 font-bold tracking-[0.3em] uppercase mt-4">
                Security Protocol Alpha-9 Active
              </p>
              <div className="mt-8 p-4 bg-red-950/50 border border-red-500/20 rounded-2xl">
                <p className="text-xs text-red-300">All fleet operations successfully grounded.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Maintenance Mode Overlay (Blocks non-Admin users) */}
      {globalConfig.maintenanceMode && !globalConfig.masterLockdown && viewMode !== 'ADMIN' && (
        <div className="fixed inset-0 z-[90] bg-slate-950/95 backdrop-blur-xl flex items-center justify-center p-6">
          <div className="text-center space-y-6 max-w-md">
            <div className="w-20 h-20 bg-amber-500/10 rounded-3xl flex items-center justify-center mx-auto border border-amber-500/20">
              <Power size={40} className="text-amber-500" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-white uppercase italic">System Maintenance</h2>
              <p className="text-slate-400 text-xs mt-2 leading-relaxed">
                VeloRide Neural Grid is currently undergoing scheduled optimization updates.
                Service will resume shortly.
              </p>
            </div>
            <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
              <div className="h-full bg-amber-500 w-1/3 animate-[shimmer_2s_infinite]" />
            </div>
          </div>
        </div>
      )}

      <header className="h-16 flex items-center justify-between px-6 border-b border-white/5 bg-slate-900/40 backdrop-blur-xl z-[60] shrink-0">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Navigation className="text-white fill-current" size={24} />
            </div>
            <div className="hidden lg:block">
              <h1 className="font-bold text-lg tracking-tight leading-none mb-1 text-white">VeloRide AI</h1>
              <div className="flex items-center gap-2">
                <p className="text-[9px] text-slate-500 uppercase tracking-widest font-black">L-4 Autonomy</p>
                <span className="text-slate-700">|</span>
                <p className="text-[9px] text-blue-400 uppercase tracking-widest font-black">Hello, {user.name}</p>
              </div>
            </div>
          </div>

          {viewMode === 'DRIVER' && isDriverVerified && (
            <div className="hidden md:flex items-center gap-4 animate-in fade-in slide-in-from-left-4">
              <div className="h-8 w-px bg-white/5 mx-2" />
              <div className="flex bg-slate-800/50 p-1 rounded-xl border border-slate-700 shadow-inner">
                <button onClick={() => setDriverSubView('MAP')} className={`px-3 py-1.5 rounded-lg flex items-center gap-2 text-[9px] font-black uppercase tracking-widest transition-all ${driverSubView === 'MAP' ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-500'}`}>
                  <MapIcon size={12} /> Map
                </button>
                <button onClick={() => setDriverSubView('EARNINGS')} className={`px-3 py-1.5 rounded-lg flex items-center gap-2 text-[9px] font-black uppercase tracking-widest transition-all ${driverSubView === 'EARNINGS' ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-500'}`}>
                  <BarChart3 size={12} /> Stats
                </button>
              </div>

              <button
                onClick={() => {
                  const newStatus = !isDriverOnline;
                  setIsDriverOnline(newStatus);
                  api.updateDriverStatus(user.id, newStatus);
                }}
                disabled={globalConfig.maintenanceMode || globalConfig.masterLockdown}
                className={`
                  h-9 px-4 rounded-xl flex items-center gap-2 text-[10px] font-black uppercase tracking-widest transition-all
                  ${isDriverOnline
                    ? 'bg-emerald-500 text-white shadow-[0_0_20px_rgba(16,185,129,0.4)] hover:bg-emerald-600'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700 border border-white/5'
                  }
                  ${(globalConfig.maintenanceMode || globalConfig.masterLockdown) ? 'opacity-50 cursor-not-allowed grayscale' : ''}
                `}
              >
                <Power size={14} className={isDriverOnline ? "fill-current" : ""} />
                {isDriverOnline ? 'Online' : 'Go Online'}
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-4">
          <div className="flex bg-slate-800/50 p-1 rounded-xl border border-slate-700 shadow-inner">
            {(['RIDER', 'DRIVER', 'ADMIN'] as ViewMode[]).map(mode => (
              <button key={mode} onClick={() => { setViewMode(mode); if (mode === 'DRIVER' && !isDriverVerified) setShowVerificationOverlay(true); }} className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${viewMode === mode ? (mode === 'RIDER' ? 'bg-blue-600' : mode === 'DRIVER' ? 'bg-emerald-600' : 'bg-purple-600') + ' text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}>
                {mode}
              </button>
            ))}
          </div>

          {viewMode === 'DRIVER' && isDriverVerified && (
            <div className="flex items-center gap-2 mr-2">
              {(Object.keys(VehicleType) as Array<keyof typeof VehicleType>).map((type) => {
                const isLocked = globalConfig.lockedVehicles && globalConfig.lockedVehicles[type];
                return (
                  <div
                    key={type}
                    className={`px-2 py-1 rounded-lg border text-[8px] font-black uppercase tracking-wider flex items-center gap-1 transition-all ${isLocked
                      ? 'bg-red-500/10 border-red-500/20 text-red-500'
                      : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
                      }`}
                    title={isLocked ? `${type} Locked by Admin` : `${type} Active`}
                  >
                    {isLocked ? <Lock size={10} /> : <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />}
                    {type}
                  </div>
                )
              })}
            </div>
          )}

          <button
            onClick={toggleSOS}
            className={`p-2.5 rounded-xl transition-all shadow-xl border ${isSOSActive ? 'bg-red-600 border-red-400 text-white animate-pulse' : 'bg-slate-800 border-white/5 text-red-500 hover:bg-red-900/20'} ${isRideActive ? 'ring-2 ring-red-500/20' : ''}`}
            title="Emergency SOS"
          >
            <Siren size={20} />
          </button>

          <button onClick={() => setIsVoiceSidebarOpen(!isVoiceSidebarOpen)} className={`p-2.5 rounded-xl transition-all shadow-xl ${isVoiceSidebarOpen ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-500 hover:bg-slate-700'}`}>
            <Zap size={20} />
          </button>
        </div>
      </header >

      <main className="flex-1 relative overflow-hidden flex flex-col md:flex-row">
        <div className="flex-1 relative overflow-hidden h-full bg-slate-950">
          {viewMode === 'ADMIN' ? (
            <AdminDashboard
              ride={currentRide}
              user={user}
              onClearSOS={() => toggleSOS()}
              globalSurge={globalSurge}
              onUpdateGlobalSurge={updateGlobalSurge}
              lockedVehicles={globalConfig.lockedVehicles}
              onUpdateLockedVehicles={(updatedLockedVehicles) => {
                // Optimistic Update
                setGlobalConfig((prev: any) => ({ ...prev, lockedVehicles: updatedLockedVehicles }));
                api.updateConfig({ ...globalConfig, lockedVehicles: updatedLockedVehicles });
              }}
              isMaintenanceMode={globalConfig.maintenanceMode}
              isMasterLockdown={globalConfig.masterLockdown}
              onUpdateMaintenance={(val) => {
                setGlobalConfig((prev: any) => ({ ...prev, maintenanceMode: val }));
                api.updateConfig({ ...globalConfig, maintenanceMode: val });
              }}
              onUpdateLockdown={(val) => {
                setGlobalConfig((prev: any) => ({ ...prev, masterLockdown: val }));
                api.updateConfig({ ...globalConfig, masterLockdown: val });
                addAdminLog(`Master Lockdown ${val ? 'INITIATED' : 'LIFTED'}`, 'warn');
              }}
              logs={adminLogs}
              onAddLog={addAdminLog}
            />
          ) : viewMode === 'DRIVER' && isDriverVerified && driverSubView === 'EARNINGS' ? (
            <EarningsDashboard />
          ) : (
            <>
              <MapView
                ride={currentRide}
                mode={viewMode}
                driverVerified={isDriverVerified}
                isVerifying={showVerificationOverlay}
                isSidebarOpen={isVoiceSidebarOpen}
                onToggleSOS={toggleSOS}
                onStartVerification={() => setShowVerificationOverlay(true)}
              />

              <div className="absolute inset-0 z-50 pointer-events-none flex flex-col h-full">
                {viewMode === 'RIDER' && !isSOSActive && (
                  <div className="w-full h-full pointer-events-none flex flex-col items-center justify-start pt-6 md:pt-8 overflow-y-auto">
                    {/* Unified Scrollable Container */}
                    <div className="w-full max-w-xl pointer-events-auto flex flex-col gap-4 px-4 pb-32 md:pr-4">

                      {/* 1. Location Search */}
                      <div className="shrink-0 relative z-[60]">
                        <LocationSearch currentRide={currentRide} onUpdate={handleRideUpdate} />
                      </div>

                      {/* 2. Ride Overlay (Vehicle Selection / Status) */}
                      {/* Only show if we have a ride state (even IDLE) and destination is set */}
                      {currentRide && currentRide.destination && currentRide.destination.address && (
                        <div className="animate-in slide-in-from-bottom-10 fade-in duration-700">
                          <RideOverlay
                            ride={currentRide}
                            onUpdate={handleRideUpdate}
                            onToggleSOS={toggleSOS}
                            mode="RIDER"
                            lockedVehicles={globalConfig.lockedVehicles}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}


                {viewMode === 'DRIVER' && isDriverVerified && isDriverOnline && driverSubView === 'MAP' && (
                  <div className="absolute inset-0 z-50 pointer-events-none flex items-center justify-center p-6">
                    {!currentRide || currentRide.status === RideStatus.IDLE ? (
                      <div className="glass-effect p-8 rounded-[3rem] border border-emerald-500/30 text-center space-y-4 max-w-xs pointer-events-auto shadow-2xl animate-in zoom-in">
                        <div className="w-16 h-16 bg-emerald-600/10 rounded-2xl flex items-center justify-center mx-auto text-emerald-500 animate-bounce">
                          <BellRing size={32} />
                        </div>
                        <h3 className="text-xl font-black text-white uppercase italic">Awaiting Fare</h3>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Scanning network for high-GMV trajectories...</p>
                      </div>
                    ) : (
                      <div className="w-full max-w-sm pointer-events-auto">
                        <RideOverlay
                          ride={currentRide}
                          onUpdate={handleRideUpdate}
                          onToggleSOS={toggleSOS}
                          mode="DRIVER"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {
                viewMode === 'DRIVER' && isDriverVerified && (
                  <div className="absolute top-6 left-6 z-[40] animate-in slide-in-from-left-4">
                    <div className="glass-effect px-4 py-2 rounded-2xl border border-emerald-500/30 flex items-center gap-3 shadow-2xl">
                      <UserCheck size={16} className="text-emerald-500" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-emerald-500">Authorized Pilot</span>
                    </div>
                  </div>
                )
              }
            </>
          )}
        </div >

        <div className={`
          fixed md:relative inset-y-0 right-0 z-[70] md:z-20
          transition-all duration-500 ease-in-out
          ${isVoiceSidebarOpen ? 'w-full md:w-[400px] translate-x-0' : 'w-0 translate-x-full invisible md:hidden'}
          bg-slate-950 border-l border-white/5 flex flex-col shadow-2xl
        `}>
          <VoiceAgent
            user={user}
            ride={currentRide}
            onRideUpdate={handleRideUpdate}
            onTriggerSOS={toggleSOS}
            isDriverMode={viewMode === 'DRIVER'}
            isVerified={isDriverVerified}
            onStartVerification={() => setShowVerificationOverlay(true)}
          />
          <button onClick={() => setIsVoiceSidebarOpen(false)} className="md:hidden absolute top-6 right-6 p-2 bg-slate-900 border border-white/10 rounded-full text-slate-500"><X size={20} /></button>
        </div>
      </main >

      <footer className="h-10 bg-[#05070a] border-t border-white/5 flex items-center justify-between px-6 text-[10px] text-slate-500 z-[60] shrink-0">
        <div className="flex items-center gap-4 font-bold uppercase tracking-widest">
          <span className="flex items-center gap-1.5"><HeartPulse size={12} className="text-blue-500" /> Biometrics: Secure</span>
          <span className="flex items-center gap-1.5"><Shield size={12} className="text-emerald-500" /> Encryption: AES-256</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-slate-700 font-mono tracking-tighter">NODE_ID: 0x8849F</span>
        </div>
      </footer>
    </div >
  );
};

export default App;
