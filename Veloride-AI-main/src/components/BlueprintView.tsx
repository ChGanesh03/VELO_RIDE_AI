import React from 'react';
import { Network, Database, Cpu, Activity } from 'lucide-react';

const BlueprintView: React.FC = () => {
    return (
        <div className="h-full w-full bg-slate-950 p-8 overflow-y-auto">
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-black text-white uppercase italic tracking-tighter">System Blueprint</h2>
                    <div className="px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-full text-[10px] font-bold text-blue-400 uppercase">Architecture V2.1</div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card title="Neural Core" icon={<Cpu size={20} />} status="Active">
                        <p className="text-xs text-slate-400 leading-relaxed">
                            Processing 1.2M trajectory calculations per second.
                            Maintains real-time synchronization across rider/driver nodes.
                        </p>
                    </Card>
                    <Card title="Data Grid" icon={<Database size={20} />} status="Synced">
                        <p className="text-xs text-slate-400 leading-relaxed">
                            Distributed ledger for ride logs and transactional integrity.
                            Latency: 12ms (Mumbai Region).
                        </p>
                    </Card>
                    <Card title="Traffic Mesh" icon={<Network size={20} />} status="Optimized">
                        <p className="text-xs text-slate-400 leading-relaxed">
                            AI-driven congestion avoidance routing enabled.
                            Currently updating map layers for metro construction zones.
                        </p>
                    </Card>
                    <Card title="System Health" icon={<Activity size={20} />} status="99.9%">
                        <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden mt-2">
                            <div className="h-full bg-emerald-500 w-[99.9%]" />
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
};

const Card = ({ title, icon, status, children }: { title: string, icon: React.ReactNode, status: string, children: React.ReactNode }) => (
    <div className="bg-slate-900/50 border border-white/5 p-6 rounded-3xl hover:bg-slate-900 hover:border-blue-500/30 transition-all group">
        <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    {icon}
                </div>
                <h3 className="font-bold text-slate-200">{title}</h3>
            </div>
            <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">{status}</span>
        </div>
        {children}
    </div>
);

export default BlueprintView;
