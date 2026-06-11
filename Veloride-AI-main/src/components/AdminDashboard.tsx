
import React, { useEffect, useState, useMemo } from 'react';
import {
   Activity, Users, AlertTriangle, TrendingUp, DollarSign, MapPin, Car, Zap, Bike,
   Crown, ShieldCheck, Terminal, ArrowUpRight, History, Check, Globe, Server,
   Cpu, Power, Sliders, Radio, ShieldAlert, Navigation, Siren, Search, ShieldX,
   UserCheck, Fingerprint, BarChart, Filter as FilterIcon, List, Shield, UserMinus,
   Info, Loader2, Globe2, Ghost, Trash2, FastForward, RotateCcw, Ban, XCircle,
   TrendingDown, Database, PieChart, Star
} from 'lucide-react';
import { Ride, RideStatus, User, VehicleType } from '../types';

interface AdminDashboardProps {
   ride: Ride | null;
   user: User;
   onClearSOS?: () => void;
   globalSurge?: number; // Surge value from parent
   onUpdateGlobalSurge?: (multiplier: number) => void;
   lockedVehicles?: Record<string, boolean>;
   onUpdateLockedVehicles?: (updates: Record<string, boolean>) => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({
   ride, user, onClearSOS,
   globalSurge = 1.2, // Use prop with default
   onUpdateGlobalSurge,
   lockedVehicles = { BIKE: false, AUTO: false, CAR: false, PREMIUM: false },
   onUpdateLockedVehicles,
   isMaintenanceMode = false,
   onUpdateMaintenance,
   isMasterLockdown = false,
   onUpdateLockdown,
   logs = [],
   onAddLog
}) => {
   // Removed local logs state in favor of props for persistence

   // Log Filtering State
   const [logSearch, setLogSearch] = useState('');
   const [logFilter, setLogFilter] = useState<'ALL' | 'sos' | 'warn' | 'success'>('ALL');

   // Master System Controls state lifted to App.tsx

   // Multi-Node Pulse State (Geo-Spatial, AI, Auth)
   const [nodeData, setNodeData] = useState({
      geo: Array.from({ length: 12 }, () => Math.floor(Math.random() * 20) + 15),
      ai: Array.from({ length: 12 }, () => Math.floor(Math.random() * 40) + 60),
      auth: Array.from({ length: 12 }, () => Math.floor(Math.random() * 10) + 8)
   });

   // globalSurge now comes from props - removed local state

   // Pilot Security Hub State
   const [lookupQuery, setLookupQuery] = useState('');
   const [isSearchingPilot, setIsSearchingPilot] = useState(false);
   const [foundPilot, setFoundPilot] = useState<{
      id: string,
      name: string,
      status: 'VERIFIED' | 'PENDING' | 'BLOCKED',
      reason?: string,
      plate: string,
      vehicle: string,
      trustScore: number,
      lastActive: string,
      rating: number,
      totalRides?: number,
      earnings?: number
   } | null>(null);

   // Aggregated Insight Data (Mocked for Demo)
   const fleetInsights = {
      avgRating: 4.82,
      onlineDrivers: 412,
      offlineDrivers: 154,
      topVehicle: 'Velo Sedan (EV)',
      activeUtilization: 82.1
   };

   useEffect(() => {
      const interval = setInterval(() => {
         setNodeData(prev => ({
            geo: [...prev.geo.slice(1), Math.floor(Math.random() * 25) + 20],
            ai: [...prev.ai.slice(1), Math.floor(Math.random() * 40) + 60],
            auth: [...prev.auth.slice(1), Math.floor(Math.random() * 15) + 10]
         }));
      }, 2000);
      return () => clearInterval(interval);
   }, []);

   useEffect(() => {
      // Fetch real audit events from server
      let lastEventTime: string | null = null;

      const fetchAuditEvents = async () => {
         try {
            const url = lastEventTime
               ? `http://localhost:3001/api/audit?limit=5&since=${encodeURIComponent(lastEventTime)}`
               : 'http://localhost:3001/api/audit?limit=5';

            const response = await fetch(url);
            const events = await response.json();

            // Add new events to logs (avoiding duplicates)
            events.reverse().forEach((event: any) => {
               onAddLog?.(event.message, event.type);
            });

            if (events.length > 0) {
               lastEventTime = events[0].timestamp;
            }
         } catch (error) {
            console.error('Failed to fetch audit events:', error);
         }
      };

      // Initial fetch
      fetchAuditEvents();

      // Poll for new events every 5 seconds
      const interval = setInterval(fetchAuditEvents, 5000);
      return () => clearInterval(interval);
   }, []);

   useEffect(() => {
      if (!ride) return;

      let newMsg = "";
      let logType: 'info' | 'success' | 'warn' | 'sos' = 'info';

      switch (ride.status) {
         case RideStatus.IDLE:
            newMsg = `Booking node initialized for ${user.name}. Fleet: ${ride.vehicleType}.`;
            break;
         case RideStatus.NEGOTIATING:
            newMsg = `Negotiation protocol active at ₹${ride.fare}. Surge: ${globalSurge}x.`;
            logType = 'warn';
            break;
         case RideStatus.SOS_ACTIVE:
            newMsg = `CRITICAL: SOS signal relaying from ${user.name}'s trajectory. Dispatching node-9.`;
            logType = 'sos';
            break;
         case RideStatus.COMPLETED:
            newMsg = `Trajectory finalized. Settlement of ₹${ride.fare} confirmed by Node: 0x8849F.`;
            logType = 'success';
            break;
      }

      if (newMsg) {
         onAddLog?.(newMsg, logType);
      }
   }, [ride?.status, ride?.vehicleType, ride?.fare, globalSurge, onAddLog, user.name]);

   // Filter Logic
   const filteredLogs = useMemo(() => {
      return logs.filter(log => {
         const matchesSearch = log.msg.toLowerCase().includes(logSearch.toLowerCase()) || log.id.includes(logSearch);
         const matchesFilter = logFilter === 'ALL' || log.type === logFilter;
         return matchesSearch && matchesFilter;
      });
   }, [logs, logSearch, logFilter]);

   const toggleService = (type: VehicleType) => {
      // If it's currently locked (true), we unlock it (false) -> Service Enabled
      // If it's currently unlocked (false), we lock it (true) -> Service Disabled
      const isCurrentlyLocked = lockedVehicles[type];
      const newLockedState = !isCurrentlyLocked;

      onUpdateLockedVehicles?.({ ...lockedVehicles, [type]: newLockedState });

      const status = !newLockedState ? 'ENABLED' : 'DISABLED';
      onAddLog?.(`Master Override: ${type} fleet operational status: ${status}.`, 'warn');
   };

   const handlePilotSearch = async () => {
      if (!lookupQuery) return;
      setIsSearchingPilot(true);
      setFoundPilot(null);

      try {
         const response = await fetch(`http://localhost:3001/api/pilots/lookup?q=${encodeURIComponent(lookupQuery)}`);
         const data = await response.json();

         if (data.found) {
            setFoundPilot({
               id: data.id,
               name: data.name,
               status: data.status,
               plate: data.plate,
               vehicle: data.vehicle,
               trustScore: data.trustScore,
               rating: data.rating,
               lastActive: data.lastActive,
               reason: data.reason,
               totalRides: data.totalRides,
               earnings: data.earnings
            });
            onAddLog?.(`Pilot lookup: ${data.name} [${data.status}]`, data.status === 'VERIFIED' ? 'success' : data.status === 'BLOCKED' ? 'sos' : 'warn');
         } else {
            onAddLog?.(`Pilot lookup failed: No match for "${lookupQuery}"`, 'warn');
         }
      } catch (error) {
         console.error('Pilot lookup error:', error);
         onAddLog?.(`Pilot lookup error: Network issue`, 'warn');
      }

      setIsSearchingPilot(false);
   };

   const vehicleIcon = (type: VehicleType) => {
      switch (type) {
         case VehicleType.BIKE: return <Bike size={18} />;
         case VehicleType.AUTO: return <Zap size={18} />;
         case VehicleType.CAR: return <Car size={18} />;
         case VehicleType.PREMIUM: return <Crown size={18} />;
         default: return <Car size={18} />;
      }
   };

   const isSOSActive = ride?.status === RideStatus.SOS_ACTIVE;

   const Sparkline = ({ points, color }: { points: number[], color: string }) => (
      <div className="flex items-end gap-1 h-12 w-32">
         {points.map((p, i) => (
            <div
               key={i}
               className={`w-1 rounded-t-sm ${color} transition-all duration-500`}
               style={{ height: `${(p / 120) * 100}%`, opacity: 0.3 + (i / points.length) * 0.7 }}
            />
         ))}
      </div>
   );

   return (
      <div className="flex-1 h-full flex flex-col bg-[#020617] overflow-hidden">
         {/* Master Controls Header - Static */}
         <div className="shrink-0 p-6 md:px-8 border-b border-white/5 bg-slate-900/20 backdrop-blur-xl z-20">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 max-w-7xl mx-auto">
               <div>
                  <h2 className="text-2xl font-black tracking-tighter uppercase italic text-white flex items-center gap-3">
                     <ShieldCheck className="text-blue-500" size={24} />
                     Global Command
                  </h2>
                  <p className="text-slate-500 text-[9px] font-black tracking-[0.4em] uppercase">Velo Neural Grid Control • Alpha-9</p>
               </div>

               <div className="flex items-center gap-4">
                  <div className="flex bg-slate-900/80 p-1 rounded-xl border border-white/5 shadow-inner">
                     <button
                        onClick={() => onUpdateMaintenance?.(!isMaintenanceMode)}
                        className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${isMaintenanceMode ? 'bg-amber-600 text-white shadow-lg shadow-amber-900/40' : 'text-slate-500 hover:text-slate-300'}`}
                     >
                        <Ban size={14} /> Maint. Mode
                     </button>
                     <button
                        onClick={() => onUpdateLockdown?.(!isMasterLockdown)}
                        className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${isMasterLockdown ? 'bg-red-600 text-white shadow-lg shadow-red-900/40' : 'text-slate-500 hover:text-slate-300'}`}
                     >
                        <ShieldAlert size={14} /> Lockdown
                     </button>
                  </div>
                  <div className="h-8 w-px bg-white/5 mx-2 hidden md:block" />
                  <div className="flex items-center gap-3 bg-slate-900 px-4 py-2 rounded-xl border border-white/5">
                     <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                     <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Network Operational</span>
                  </div>
               </div>
            </div>
         </div>

         {/* Main Scrollable Dashboard Content */}
         <div className="flex-1 overflow-y-auto custom-scrollbar p-6 md:p-8 space-y-8">
            <div className="max-w-7xl mx-auto space-y-8">

               {/* Fleet Intelligence Analytics - Aggregated Insights */}
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="glass-effect p-6 rounded-[2.5rem] border border-blue-500/10 relative overflow-hidden group hover:border-blue-500/30 transition-all">
                     <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:scale-110 transition-transform"><Star size={48} /></div>
                     <div className="flex items-center gap-2 text-blue-500 mb-2">
                        <TrendingUp size={14} />
                        <span className="text-[9px] font-black uppercase tracking-widest">Global Rating</span>
                     </div>
                     <p className="text-4xl font-black text-white">{fleetInsights.avgRating} <span className="text-lg opacity-40">★</span></p>
                     <p className="text-[10px] text-slate-500 font-bold uppercase mt-2 tracking-widest">Network Average</p>
                  </div>

                  <div className="glass-effect p-6 rounded-[2.5rem] border border-emerald-500/10 relative overflow-hidden group hover:border-emerald-500/30 transition-all">
                     <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:scale-110 transition-transform"><Users size={48} /></div>
                     <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2 text-emerald-500">
                           <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                           <span className="text-[9px] font-black uppercase tracking-widest">Utilization</span>
                        </div>
                        <span className="text-[10px] font-black text-white">{fleetInsights.activeUtilization}%</span>
                     </div>
                     <p className="text-4xl font-black text-white">{fleetInsights.onlineDrivers}</p>
                     <p className="text-[10px] text-slate-500 font-bold uppercase mt-2 tracking-widest">Online Pilots</p>
                  </div>

                  <div className="glass-effect p-6 rounded-[2.5rem] border border-indigo-500/10 relative overflow-hidden group hover:border-indigo-500/30 transition-all">
                     <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:scale-110 transition-transform"><PieChart size={48} /></div>
                     <div className="flex items-center gap-2 text-indigo-500 mb-2">
                        <Car size={14} />
                        <span className="text-[9px] font-black uppercase tracking-widest">Top Vehicle</span>
                     </div>
                     <p className="text-lg font-black text-white truncate">{fleetInsights.topVehicle}</p>
                     <p className="text-[10px] text-slate-500 font-bold uppercase mt-2 tracking-widest">38.4% of Network</p>
                  </div>

                  <div className={`glass-effect p-6 rounded-[2.5rem] border transition-all duration-700 ${isSOSActive ? 'bg-red-500/10 border-red-500/50 shadow-[0_0_40px_rgba(239,68,68,0.2)]' : 'border-white/10'}`}>
                     <div className="flex justify-between items-start mb-2">
                        <AlertTriangle size={24} className={isSOSActive ? 'text-red-500 animate-bounce' : 'text-slate-700'} />
                        {isSOSActive && <span className="text-[8px] font-black text-red-500 uppercase animate-pulse">Critical Signal</span>}
                     </div>
                     <p className={`text-4xl font-black ${isSOSActive ? 'text-red-500' : 'text-white'}`}>
                        {isSOSActive ? '1' : '0'}
                     </p>
                     <p className="text-[10px] text-slate-500 font-bold uppercase mt-2 tracking-widest">Active SOS Protocols</p>
                  </div>
               </div>

               <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                  {/* Left Column: Command Panels */}
                  <div className="space-y-8 flex flex-col">

                     {/* Global Surge Commander */}
                     <div className="glass-effect rounded-[2.5rem] p-8 border border-amber-500/20 bg-amber-500/5">
                        <div className="flex items-center justify-between mb-6">
                           <h3 className="font-black text-xs uppercase flex items-center gap-3 tracking-widest text-amber-500">
                              <Sliders size={18} /> Surge Commander
                           </h3>
                           <span className="text-2xl font-black text-white">{globalSurge}x</span>
                        </div>
                        <div className="space-y-6">
                           <input
                              type="range"
                              min="1.0"
                              max="4.0"
                              step="0.1"
                              value={globalSurge}
                              onChange={(e) => {
                                 const val = parseFloat(e.target.value);
                                 onUpdateGlobalSurge?.(val);
                              }}
                              className="w-full h-2 bg-slate-800 rounded-full appearance-none cursor-pointer accent-amber-500"
                           />
                           <div className="flex justify-between text-[8px] font-black text-slate-600 uppercase tracking-widest">
                              <span>Baseline</span>
                              <span>Tactical Spike</span>
                              <span>Peak Flux</span>
                           </div>
                           <button
                              onClick={() => {
                                 onUpdateGlobalSurge?.(1.2);
                              }}
                              className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-slate-400 rounded-2xl border border-white/5 text-[10px] font-black uppercase tracking-[0.2em] transition-all"
                           >
                              Recalibrate to Node Average
                           </button>
                        </div>
                     </div>

                     {/* Service Availability Matrix - Refined with status icons */}
                     <div className="glass-effect rounded-[2.5rem] p-8 border border-white/5">
                        <h3 className="font-black text-xs uppercase mb-8 flex items-center gap-3 tracking-widest text-blue-400">
                           <Power size={18} /> Fleet Availability Matrix
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                           {(Object.keys(VehicleType) as Array<keyof typeof VehicleType>).map(type => {
                              const isLocked = lockedVehicles[type];
                              const isServiceOnline = !isLocked; // Locked = Offline

                              return (
                                 <button
                                    key={type}
                                    onClick={() => toggleService(type as VehicleType)}
                                    className={`p-4 rounded-[1.5rem] border flex flex-col items-center gap-3 transition-all relative group ${isServiceOnline
                                       ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
                                       : 'bg-red-500/5 border-red-500/20 text-red-500 opacity-60'
                                       }`}
                                 >
                                    <div className="absolute top-3 right-3">
                                       {isServiceOnline ? (
                                          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                                       ) : (
                                          <XCircle size={10} className="text-red-500" />
                                       )}
                                    </div>
                                    <div className="p-3 bg-slate-950/50 rounded-xl group-hover:scale-110 transition-transform">
                                       {vehicleIcon(type as VehicleType)}
                                    </div>
                                    <span className="text-[10px] font-black uppercase tracking-widest">{type}</span>
                                    <span className="text-[8px] font-bold uppercase opacity-50">{isServiceOnline ? 'Online' : 'Grounded'}</span>
                                 </button>
                              )
                           })}
                        </div>
                     </div>

                     {/* Network Node Pulse - Refined detailed sparklines */}
                     <div className="glass-effect rounded-[2.5rem] p-8 border border-white/5 bg-slate-900/20">
                        <div className="flex justify-between items-center mb-8">
                           <h3 className="font-black text-xs uppercase flex items-center gap-3 tracking-widest text-indigo-400">
                              <Cpu size={18} /> Neural Node Latency (ms)
                           </h3>
                        </div>

                        <div className="space-y-6">
                           <div className="flex items-center justify-between p-4 bg-slate-950/40 rounded-2xl border border-white/5">
                              <div>
                                 <p className="text-[8px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1">Geo-Spatial Relay</p>
                                 <p className="text-lg font-black text-white">{nodeData.geo[nodeData.geo.length - 1]}ms</p>
                              </div>
                              <Sparkline points={nodeData.geo} color="bg-emerald-400" />
                           </div>
                           <div className="flex items-center justify-between p-4 bg-slate-950/40 rounded-2xl border border-white/5">
                              <div>
                                 <p className="text-[8px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1">AI Orchestration</p>
                                 <p className="text-lg font-black text-white">{nodeData.ai[nodeData.ai.length - 1]}ms</p>
                              </div>
                              <Sparkline points={nodeData.ai} color="bg-blue-400" />
                           </div>
                           <div className="flex items-center justify-between p-4 bg-slate-950/40 rounded-2xl border border-white/5">
                              <div>
                                 <p className="text-[8px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1">Auth-Sync Service</p>
                                 <p className="text-lg font-black text-white">{nodeData.auth[nodeData.auth.length - 1]}ms</p>
                              </div>
                              <Sparkline points={nodeData.auth} color="bg-purple-400" />
                           </div>
                        </div>
                     </div>
                  </div>

                  {/* Right Column: Live Ops, SOS & Log */}
                  <div className="lg:col-span-2 space-y-8">

                     {/* Pilot Security Hub - Refined with detailed lookup */}
                     <div className="glass-effect rounded-[2.5rem] p-8 border border-blue-500/20 bg-blue-500/5 relative overflow-hidden flex flex-col">
                        <div className="flex justify-between items-center mb-6">
                           <h3 className="font-black text-xs uppercase flex items-center gap-3 tracking-widest text-blue-400">
                              <ShieldCheck size={18} /> Pilot Verification Hub
                           </h3>
                           <div className="px-3 py-1 bg-blue-500/10 rounded-full border border-blue-500/20 text-[8px] font-black text-blue-400 uppercase tracking-widest">Master Auth</div>
                        </div>

                        <div className="space-y-6">
                           <div className="flex items-center gap-3 bg-slate-950/80 p-4 rounded-2xl border border-white/10 group focus-within:border-blue-500/50 transition-all shadow-inner">
                              <Search size={18} className="text-slate-500" />
                              <input
                                 type="text"
                                 value={lookupQuery}
                                 onChange={(e) => setLookupQuery(e.target.value)}
                                 placeholder="Enter Pilot ID or Vehicle Plate..."
                                 className="flex-1 bg-transparent border-none outline-none text-xs font-bold text-slate-100 placeholder:text-slate-700 uppercase tracking-widest"
                              />
                              <button
                                 onClick={handlePilotSearch}
                                 disabled={isSearchingPilot}
                                 className="px-6 py-2 bg-blue-600 rounded-xl text-white hover:bg-blue-500 transition-colors disabled:opacity-50 font-black text-[10px] uppercase tracking-widest"
                              >
                                 {isSearchingPilot ? <Loader2 size={12} className="animate-spin" /> : 'Lookup'}
                              </button>
                           </div>

                           {foundPilot ? (
                              <div className="p-6 bg-slate-950/60 rounded-[2rem] border border-blue-500/20 animate-in zoom-in duration-300 space-y-6">
                                 <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                       <div className="w-16 h-16 rounded-2xl bg-blue-600/20 flex items-center justify-center text-blue-400">
                                          <Users size={32} />
                                       </div>
                                       <div>
                                          <h4 className="text-xl font-black text-white italic leading-none mb-1">{foundPilot.name}</h4>
                                          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{foundPilot.id} • {foundPilot.plate}</p>
                                       </div>
                                    </div>
                                    <div className="text-right">
                                       <div className={`px-4 py-1.5 rounded-full border text-[9px] font-black uppercase tracking-widest mb-2 inline-block ${foundPilot.status === 'VERIFIED' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
                                          foundPilot.status === 'BLOCKED' ? 'bg-red-500/10 border-red-500/20 text-red-400' :
                                             'bg-amber-500/10 border-amber-500/20 text-amber-400'
                                          }`}>
                                          {foundPilot.status}
                                       </div>
                                       <div className="flex items-center gap-1 justify-end">
                                          <Star size={10} className="text-amber-500 fill-amber-500" />
                                          <span className="text-xs font-black text-white">{foundPilot.rating}</span>
                                       </div>
                                    </div>
                                 </div>

                                 <div className="grid grid-cols-3 gap-4 py-4 border-y border-white/5">
                                    <div>
                                       <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest mb-1">Vehicle Class</p>
                                       <p className="text-xs font-bold text-slate-300">{foundPilot.vehicle}</p>
                                    </div>
                                    <div>
                                       <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest mb-1">Trust Multiplier</p>
                                       <p className="text-xs font-black text-blue-400">{foundPilot.trustScore}% <span className="text-[8px] opacity-40">/ 100</span></p>
                                    </div>
                                    <div>
                                       <p className="text-[8px] font-black text-slate-600 uppercase tracking-widest mb-1">Active State</p>
                                       <p className="text-xs font-bold text-slate-300">{foundPilot.lastActive}</p>
                                    </div>
                                 </div>

                                 <div className="flex items-start gap-3 bg-slate-900/50 p-4 rounded-xl border border-white/5">
                                    <Info size={14} className="text-slate-500 shrink-0 mt-0.5" />
                                    <p className="text-[10px] font-bold text-slate-400 italic leading-relaxed">"{foundPilot.reason}"</p>
                                 </div>

                                 <div className="flex gap-4">
                                    <button
                                       onClick={() => setFoundPilot({ ...foundPilot, status: 'VERIFIED', reason: 'Admin Manual Override: ID Cleared.' })}
                                       className="flex-1 py-4 bg-emerald-600/10 hover:bg-emerald-600 text-emerald-500 hover:text-white rounded-2xl border border-emerald-500/20 transition-all text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-3"
                                    >
                                       <UserCheck size={16} /> Neural Verify
                                    </button>
                                    <button
                                       onClick={() => setFoundPilot({ ...foundPilot, status: 'BLOCKED', reason: 'Admin Manual Block: Security Concern.' })}
                                       className="flex-1 py-4 bg-red-600/10 hover:bg-red-600 text-red-500 hover:text-white rounded-2xl border border-red-500/20 transition-all text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-3"
                                    >
                                       <ShieldX size={16} /> Block Pilot
                                    </button>
                                 </div>
                              </div>
                           ) : (
                              <div className="text-center py-12 opacity-20 border border-dashed border-white/10 rounded-[2rem] bg-slate-900/20">
                                 <Fingerprint size={48} className="mx-auto mb-4" />
                                 <p className="text-[10px] font-black uppercase tracking-[0.4em]">Initialize Pilot Identity Scan</p>
                              </div>
                           )}
                        </div>
                     </div>

                     {/* ACTIVE SOS PANEL - High Priority */}
                     {isSOSActive && (
                        <div className="bg-red-600/10 rounded-[3rem] p-8 border-2 border-red-500/50 shadow-[0_0_60px_rgba(220,38,38,0.4)] animate-in slide-in-from-top-4 duration-500 relative overflow-hidden">
                           <div className="absolute top-0 right-0 p-8 opacity-10 animate-pulse"><ShieldAlert size={100} className="text-red-500" /></div>
                           <div className="relative z-10 space-y-8">
                              <div className="flex items-center gap-6">
                                 <div className="w-20 h-20 bg-red-600 rounded-[2rem] flex items-center justify-center text-white shadow-2xl shadow-red-500/60 animate-bounce">
                                    <Siren size={40} />
                                 </div>
                                 <div>
                                    <p className="text-[12px] font-black text-red-500 uppercase tracking-[0.4em] mb-1">Active Incident Protocol</p>
                                    <h3 className="text-3xl font-black text-white italic uppercase tracking-tighter">Emergency Signal Relay</h3>
                                 </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                 <div className="bg-slate-950/80 p-6 rounded-3xl border border-white/5">
                                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-3">Telemetry Context</p>
                                    <p className="text-md font-black text-white">{user.name}</p>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">Biometrics: STRESSED • Node-Alpha</p>
                                 </div>
                                 <div className="bg-slate-950/80 p-6 rounded-3xl border border-white/5">
                                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-3">Live Geospatial Fix</p>
                                    <p className="text-xs font-bold text-white flex items-center gap-2"><Navigation size={14} className="text-blue-500" /> Sector 4 Industrial Park</p>
                                    <p className="text-[10px] text-emerald-400 font-bold uppercase mt-1 animate-pulse">Unit Relay Confirmed</p>
                                 </div>
                              </div>

                              <div className="flex gap-4">
                                 <button
                                    onClick={onClearSOS}
                                    className="flex-1 py-5 bg-red-600 hover:bg-red-500 text-white rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-2xl transition-all active:scale-95"
                                 >
                                    Force Resolve SOS Node
                                 </button>
                                 <button className="flex-1 py-5 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-[2rem] font-black text-xs uppercase tracking-widest border border-white/5 transition-all">
                                    Broadcast Area Alert
                                 </button>
                              </div>
                           </div>
                        </div>
                     )}

                     {/* Live Operations & Force Controls */}
                     <div className="glass-effect rounded-[2.5rem] p-8 border border-white/5 bg-slate-900/20 relative flex flex-col">
                        <div className="flex justify-between items-center mb-8">
                           <h3 className="font-black text-xs uppercase flex items-center gap-3 tracking-widest text-blue-400">
                              <Activity size={18} /> Live Operational Feed
                           </h3>
                           <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              Live Stream
                           </span>
                        </div>

                        {ride ? (
                           <div className="animate-in fade-in zoom-in duration-500 space-y-6">
                              <div className="flex flex-col md:flex-row items-start md:items-center justify-between p-6 bg-slate-950/80 rounded-[2rem] border border-white/5 group hover:border-blue-500/30 transition-all gap-6 shadow-inner">
                                 <div className="flex items-center gap-6">
                                    <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-2xl shadow-blue-500/20 group-hover:scale-105 transition-transform">
                                       {vehicleIcon(ride.vehicleType)}
                                    </div>
                                    <div>
                                       <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Trajectory Segment</p>
                                       <h4 className="text-2xl font-black text-white italic">{ride.vehicleType} • ₹{ride.fare}</h4>
                                       <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight mt-1">{user.name} • {ride.status}</p>
                                    </div>
                                 </div>

                                 <div className="flex flex-wrap gap-2">
                                    <button className="p-4 bg-slate-900 hover:bg-amber-600/20 text-slate-500 hover:text-amber-500 rounded-xl border border-white/5 hover:border-amber-500/40 transition-all" title="Force Reroute">
                                       <RotateCcw size={18} />
                                    </button>
                                    <button className="p-4 bg-slate-900 hover:bg-emerald-600/20 text-slate-500 hover:text-emerald-500 rounded-xl border border-white/5 hover:border-emerald-500/40 transition-all" title="Force Finalize">
                                       <FastForward size={18} />
                                    </button>
                                    <button className="p-4 bg-slate-900 hover:bg-red-600/20 text-slate-500 hover:text-red-500 rounded-xl border border-white/5 hover:border-red-500/40 transition-all" title="Hard Termination">
                                       <Trash2 size={18} />
                                    </button>
                                 </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                 <div className="p-6 bg-white/5 rounded-[2rem] border border-white/5 hover:bg-white/10 transition-all">
                                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-4">Spatial Context</p>
                                    <div className="flex items-center gap-4">
                                       <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 border border-emerald-500/10"><MapPin size={18} /></div>
                                       <p className="text-xs font-bold text-slate-200 truncate">{ride.pickup.address || 'Scanning Node...'}</p>
                                    </div>
                                    <div className="w-px h-6 bg-slate-800 ml-5 my-2" />
                                    <div className="flex items-center gap-4">
                                       <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 border border-blue-500/10"><Navigation size={18} /></div>
                                       <p className="text-xs font-bold text-slate-200 truncate">{ride.destination.address || 'Searching Grid...'}</p>
                                    </div>
                                 </div>
                                 <div className="p-6 bg-white/5 rounded-[2rem] border border-white/5 flex flex-col justify-between">
                                    <div>
                                       <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-4">Neural Analytics</p>
                                       <div className="flex flex-wrap gap-2">
                                          <span className="text-[9px] font-black bg-blue-500/10 text-blue-400 px-3 py-1 rounded-lg border border-blue-500/10 uppercase">Surge {globalSurge}x</span>
                                          <span className="text-[9px] font-black bg-slate-800 text-slate-400 px-3 py-1 rounded-lg border border-white/5 uppercase">Node-Alpha-9</span>
                                       </div>
                                    </div>
                                    <div className="flex items-center justify-between mt-6 pt-4 border-t border-white/5">
                                       <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Biometric Check</span>
                                       <ShieldCheck size={18} className="text-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.3)]" />
                                    </div>
                                 </div>
                              </div>
                           </div>
                        ) : (
                           <div className="flex flex-col items-center justify-center py-24 opacity-10">
                              <Terminal size={64} className="mb-6" />
                              <p className="text-[10px] font-black uppercase tracking-[0.5em]">Awaiting Trajectory Uplink...</p>
                           </div>
                        )}
                     </div>

                     {/* Neural Audit Log - Enhanced Search & Filtering */}
                     <div className="glass-effect rounded-[2.5rem] p-8 border border-white/5 bg-slate-900/20 flex flex-col">
                        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-6">
                           <h3 className="font-black text-xs uppercase flex items-center gap-3 tracking-widest text-slate-500">
                              <Terminal size={18} /> Neural Audit Log
                           </h3>

                           <div className="flex flex-wrap items-center gap-3">
                              <div className="flex items-center gap-3 bg-slate-950 p-2.5 rounded-xl border border-white/5 shadow-inner">
                                 <Search size={16} className="text-slate-500" />
                                 <input
                                    type="text"
                                    placeholder="Search packets..."
                                    value={logSearch}
                                    onChange={(e) => setLogSearch(e.target.value)}
                                    className="bg-transparent border-none outline-none text-[10px] font-bold text-slate-300 uppercase w-40"
                                 />
                              </div>
                              <div className="flex bg-slate-950 p-1 rounded-xl border border-white/5">
                                 {(['ALL', 'sos', 'warn', 'success'] as const).map(type => (
                                    <button
                                       key={type}
                                       onClick={() => setLogFilter(type)}
                                       className={`px-4 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${logFilter === type ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-600 hover:text-slate-300'}`}
                                    >
                                       {type}
                                    </button>
                                 ))}
                              </div>
                           </div>
                        </div>

                        <div className="space-y-3 overflow-y-auto max-h-[600px] pr-2 custom-scrollbar">
                           {filteredLogs.length > 0 ? filteredLogs.map(log => (
                              <div key={log.id} className="flex items-start gap-5 p-5 bg-slate-950/40 rounded-[1.5rem] border border-white/5 hover:bg-slate-950/80 transition-all group relative overflow-hidden">
                                 <div className={`absolute top-0 left-0 bottom-0 w-1 ${log.type === 'sos' ? 'bg-red-500' :
                                    log.type === 'warn' ? 'bg-amber-500' :
                                       log.type === 'success' ? 'bg-emerald-500' :
                                          'bg-blue-500'
                                    }`} />
                                 <span className="text-[10px] font-black text-slate-700 tabular-nums py-1 uppercase">{log.time}</span>
                                 <p className={`text-[11px] font-bold flex-1 leading-relaxed ${log.type === 'sos' ? 'text-red-400' :
                                    log.type === 'warn' ? 'text-amber-400' :
                                       log.type === 'success' ? 'text-emerald-400' :
                                          'text-slate-300'
                                    }`}>
                                    {log.msg}
                                 </p>
                                 <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button className="p-2 hover:bg-white/5 rounded-lg text-slate-500 hover:text-white transition-colors" title="Trace Path"><History size={16} /></button>
                                    <button className="p-2 hover:bg-white/5 rounded-lg text-slate-500 hover:text-white transition-colors" title="Export Segment"><Database size={16} /></button>
                                 </div>
                              </div>
                           )) : (
                              <div className="text-center py-24 opacity-10">
                                 <Ghost size={64} className="mx-auto mb-4" />
                                 <p className="text-[10px] font-black uppercase tracking-widest">No matching telemetry packets found</p>
                              </div>
                           )}
                        </div>
                     </div>
                  </div>
               </div>
            </div>
         </div>

         {/* Footer System Status Bar */}
         <div className="shrink-0 h-10 bg-[#05070a] border-t border-white/5 flex items-center justify-between px-8 text-[9px] text-slate-600 z-30">
            <div className="flex items-center gap-6 font-black uppercase tracking-[0.2em]">
               <span className="flex items-center gap-2"><Globe2 size={12} className="text-blue-500" /> Multi-Region Sync: Active</span>
               <span className="flex items-center gap-2"><Server size={12} className="text-emerald-500" /> Database Shards: 0x8849F</span>
            </div>
            <div className="flex items-center gap-4">
               <span className="bg-slate-900 px-2 py-0.5 rounded border border-white/5 font-mono">NODE_9_CONNECTED</span>
               <span className="text-slate-800">Uptime: 99.998%</span>
            </div>
         </div>
      </div>
   );
};

export default AdminDashboard;
