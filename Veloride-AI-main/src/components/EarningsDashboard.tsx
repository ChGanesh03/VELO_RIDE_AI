
import React, { useState, useMemo } from 'react';
import { TrendingUp, Award, Calendar, ChevronRight, Wallet, ArrowUpRight, Star, TrendingDown, Target, Clock, Filter, BarChart3, Zap, ShieldCheck, Timer, Shield } from 'lucide-react';

type FilterType = 'WEEK' | 'MONTH' | 'YEAR';

interface DataPoint {
  label: string;
  amount: number;
  height: string;
}

const EarningsDashboard: React.FC = () => {
  const [activeFilter, setActiveFilter] = useState<FilterType>('WEEK');

  const dailyStats = [
    { label: 'Today\'s Total', value: '₹1,442', icon: <Wallet size={16} className="text-emerald-500" />, trend: '+12%', positive: true },
    { label: 'Tips Received', value: '₹220', icon: <Star size={16} className="text-blue-500" />, trend: '9 rides', positive: true },
    { label: 'Surge Bonus', value: '₹340', icon: <TrendingUp size={16} className="text-amber-500" />, trend: 'Peak hrs', positive: true },
  ];

  const fleetQuests = [
    { 
      id: 'q1', 
      title: 'Morning Rush Hero', 
      reward: '₹500', 
      progress: 2, 
      target: 3, 
      type: 'Ride Goal', 
      icon: <Timer size={18} />, 
      color: 'blue' 
    },
    { 
      id: 'q2', 
      title: 'Perfect Rating Streak', 
      reward: '₹200', 
      progress: 4, 
      target: 5, 
      type: 'Safety Goal', 
      icon: <ShieldCheck size={18} />, 
      color: 'emerald' 
    },
  ];

  const historicalData: Record<FilterType, { points: DataPoint[], total: string, growth: string }> = {
    WEEK: {
      total: '₹9,000',
      growth: '+15%',
      points: [
        { label: 'Mon', amount: 1200, height: '60%' },
        { label: 'Tue', amount: 1500, height: '75%' },
        { label: 'Wed', amount: 1100, height: '55%' },
        { label: 'Thu', amount: 1800, height: '90%' },
        { label: 'Fri', amount: 900, height: '45%' },
        { label: 'Sat', amount: 2100, height: '100%' },
        { label: 'Sun', amount: 400, height: '20%' },
      ]
    },
    MONTH: {
      total: '₹42,850',
      growth: '+8%',
      points: [
        { label: 'Wk 1', amount: 10200, height: '85%' },
        { label: 'Wk 2', amount: 11500, height: '95%' },
        { label: 'Wk 3', amount: 9800, height: '78%' },
        { label: 'Wk 4', amount: 11350, height: '92%' },
      ]
    },
    YEAR: {
      total: '₹4,82,400',
      growth: '+22%',
      points: [
        { label: 'Jan', amount: 35000, height: '65%' },
        { label: 'Feb', amount: 38000, height: '70%' },
        { label: 'Mar', amount: 42000, height: '78%' },
        { label: 'Apr', amount: 31000, height: '58%' },
        { label: 'May', amount: 45000, height: '82%' },
        { label: 'Jun', amount: 52000, height: '95%' },
        { label: 'Jul', amount: 48000, height: '88%' },
        { label: 'Aug', amount: 41000, height: '75%' },
        { label: 'Sep', amount: 39000, height: '72%' },
        { label: 'Oct', amount: 44000, height: '81%' },
        { label: 'Nov', amount: 55000, height: '100%' },
        { label: 'Dec', amount: 12000, height: '22%' }, // Partial month
      ]
    }
  };

  const currentData = useMemo(() => historicalData[activeFilter], [activeFilter]);

  const recentTrips = [
    { id: 1, time: '10:45 AM', fare: '₹185', tip: '₹20', location: 'Airport Terminal 3', status: 'Completed' },
    { id: 2, time: '09:20 AM', fare: '₹120', tip: '₹0', location: 'Cyber City Hub', status: 'Completed' },
    { id: 3, time: '08:15 AM', fare: '₹95', tip: '₹15', location: 'Central Metro', status: 'Completed' },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6 scrollbar-hide animate-in fade-in slide-in-from-bottom-4 duration-700 pb-24 md:pb-6">
      <div className="space-y-6 max-w-lg mx-auto">
        {/* Header Summary */}
        <div className="flex items-center justify-between px-2">
          <div>
            <div className="flex items-center gap-2 mb-1">
               <h2 className="text-2xl font-black uppercase tracking-tighter text-white">Earnings Hub</h2>
               <div className="px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-1">
                 <div className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
                 <span className="text-[6px] font-black text-emerald-500 uppercase tracking-widest">Real-time AI Sync</span>
               </div>
            </div>
            <p className="text-[10px] text-slate-500 font-black uppercase tracking-[0.2em]">Pilot ID: VELO-9912</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-white/5 flex items-center justify-center">
            <Clock size={20} className="text-slate-500" />
          </div>
        </div>

        {/* Fleet Quests Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2">
              <Zap size={12} className="text-amber-500 animate-pulse" /> Active Fleet Quests
            </h3>
            <span className="text-[9px] font-black text-blue-400 uppercase tracking-widest bg-blue-400/10 px-2 py-0.5 rounded-full">Boosted</span>
          </div>
          
          <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide -mx-4 px-4">
            {fleetQuests.map((quest) => (
              <div key={quest.id} className="min-w-[280px] glass-effect rounded-[2.5rem] p-5 border border-white/10 shadow-xl relative overflow-hidden group transition-all hover:scale-[1.02]">
                <div className={`absolute top-0 right-0 p-4 opacity-10 text-${quest.color}-500`}>
                  {quest.icon}
                </div>
                <div className="flex flex-col gap-3">
                   <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-lg ${quest.color === 'blue' ? 'bg-blue-600 shadow-blue-500/20' : 'bg-emerald-600 shadow-emerald-500/20'}`}>
                          {quest.icon}
                        </div>
                        <div>
                          <p className="text-xs font-black text-white leading-none mb-1">{quest.title}</p>
                          <p className={`text-[8px] font-black uppercase tracking-widest text-${quest.color}-400`}>{quest.type}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 opacity-40">
                         <Shield size={8} />
                         <span className="text-[6px] font-black uppercase tracking-widest">Neural Audit Verified</span>
                      </div>
                   </div>
                   <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-[10px] font-black">
                        <span className="text-slate-400 uppercase tracking-widest">Progress</span>
                        <span className="text-white">{quest.progress}/{quest.target}</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-1000 ${quest.color === 'blue' ? 'bg-blue-500' : 'bg-emerald-500'}`} 
                          style={{ width: `${(quest.progress/quest.target)*100}%` }} 
                        />
                      </div>
                   </div>
                   <div className="flex items-center justify-between pt-1">
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-tighter">Reward: <span className="text-emerald-500">{quest.reward}</span></p>
                      <button className="text-[9px] font-black text-white uppercase tracking-widest bg-slate-800 px-3 py-1 rounded-xl border border-white/5 transition-colors hover:bg-slate-700">Details</button>
                   </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Historical Earnings Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2">
              <BarChart3 size={12} className="text-emerald-500" /> Historical Performance
            </h3>
            <div className="flex bg-slate-900/80 p-1 rounded-xl border border-white/5 backdrop-blur-md">
              {(['WEEK', 'MONTH', 'YEAR'] as FilterType[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setActiveFilter(f)}
                  className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-tighter transition-all ${activeFilter === f ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  {f.charAt(0) + f.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="glass-effect rounded-[2.5rem] p-6 border border-white/10 shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
              <TrendingUp size={80} />
            </div>
            
            <div className="flex items-end justify-between h-40 gap-1.5 mb-6 px-2">
              {currentData.points.map((data, idx) => (
                <div key={`${activeFilter}-${idx}`} className="flex-1 flex flex-col items-center gap-2 group/bar h-full">
                  <div className="w-full bg-slate-800/30 rounded-lg relative overflow-hidden h-full flex items-end border border-white/5">
                    <div 
                      className={`w-full bg-gradient-to-t from-emerald-600 to-emerald-400 rounded-lg transition-all duration-700 ease-out origin-bottom animate-in slide-in-from-bottom-full group-hover/bar:from-blue-500 group-hover/bar:to-blue-300`} 
                      style={{ height: data.height, animationDelay: `${idx * 50}ms` }}
                    >
                      <div className="absolute top-0 left-0 right-0 h-1 bg-white/20" />
                    </div>
                  </div>
                  <span className="text-[8px] font-black text-slate-500 uppercase tracking-tighter truncate w-full text-center">{data.label}</span>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center border-t border-white/5 pt-4">
               <div>
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                    {activeFilter === 'WEEK' ? 'Weekly' : activeFilter === 'MONTH' ? 'Monthly' : 'Annual'} Total
                  </p>
                  <p className="text-2xl font-black text-white">{currentData.total}</p>
               </div>
               <div className="text-right">
                  <p className={`text-[10px] font-black text-emerald-500 uppercase flex items-center gap-1 justify-end`}>
                    <ArrowUpRight size={12} /> {currentData.growth} vs prev period
                  </p>
                  <p className="text-[8px] font-bold text-slate-500 uppercase tracking-tighter">Verified by Audit AI</p>
               </div>
            </div>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-1 gap-3">
          {dailyStats.map((stat, idx) => (
            <div key={idx} className="glass-effect p-5 rounded-3xl border border-white/5 flex items-center justify-between group hover:border-white/20 transition-all cursor-default">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-slate-900 flex items-center justify-center border border-white/5 group-hover:scale-110 transition-transform">
                  {stat.icon}
                </div>
                <div>
                  <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">{stat.label}</p>
                  <p className="text-xl font-black text-slate-100">{stat.value}</p>
                </div>
              </div>
              <div className="text-right">
                <span className={`text-[9px] font-black uppercase px-2.5 py-1 rounded-full ${stat.positive ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/10' : 'bg-amber-500/10 text-amber-500'}`}>
                  {stat.trend}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Incentive Target */}
        <div className="glass-effect p-6 rounded-[2.5rem] border border-blue-500/20 space-y-5 relative overflow-hidden bg-blue-500/5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-600/20 flex items-center justify-center text-blue-500">
                <Target size={20} />
              </div>
              <div>
                <p className="text-sm font-bold text-white">Incentive Goal</p>
                <p className="text-[10px] text-slate-500 font-black uppercase">₹12,000 Target</p>
              </div>
            </div>
            <div className="text-right">
               <span className="text-sm font-black text-blue-400">75%</span>
            </div>
          </div>
          <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden p-0.5 border border-white/5">
            <div className="h-full bg-gradient-to-r from-blue-600 to-indigo-500 rounded-full shadow-[0_0_15px_rgba(59,130,246,0.3)] animate-[grow_2s_ease-out_forwards]" style={{ width: '75%' }} />
          </div>
          <div className="space-y-2">
            <p className="text-[9px] text-center text-slate-500 font-bold uppercase tracking-tight italic">
              "Only ₹3,000 away from the Platinum Tier bonus of ₹1,500!"
            </p>
            <p className="text-[6px] text-center text-blue-400 font-black uppercase tracking-[0.3em] opacity-50">Demand-Weighted Projection</p>
          </div>
        </div>

        {/* Recent Ledger */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
             <div className="flex flex-col">
               <h3 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2">
                 <Calendar size={12} /> Transaction Ledger
               </h3>
               <span className="text-[6px] font-black text-slate-700 uppercase tracking-[0.2em] mt-1 ml-5">Blockchain Secured</span>
             </div>
             <button className="text-[10px] font-black text-blue-500 uppercase tracking-tighter hover:underline">View History</button>
          </div>
          
          <div className="space-y-2">
            {recentTrips.map((trip) => (
              <div key={trip.id} className="glass-effect p-4 rounded-3xl border border-white/5 flex items-center justify-between group hover:bg-white/5 transition-all">
                <div className="flex items-center gap-4">
                   <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center text-slate-600 group-hover:text-blue-400 transition-colors">
                      <ArrowUpRight size={18} />
                   </div>
                   <div>
                      <p className="text-sm font-bold text-slate-200">{trip.location}</p>
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] font-black text-slate-600 uppercase">{trip.time}</span>
                        {trip.tip !== '₹0' && (
                          <span className="text-[9px] font-black text-blue-400 uppercase bg-blue-400/10 px-1.5 py-0.5 rounded-lg border border-blue-400/10">+ {trip.tip} tip</span>
                        )}
                      </div>
                   </div>
                </div>
                <div className="text-right">
                   <p className="text-md font-black text-emerald-500">{trip.fare}</p>
                   <ChevronRight size={14} className="text-slate-800 ml-auto mt-0.5" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      
      <style>{`
        @keyframes grow { from { width: 0%; } }
      `}</style>
    </div>
  );
};

export default EarningsDashboard;
