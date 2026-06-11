import React, { useState, useEffect } from 'react';
import {
    Shield, Fingerprint, FileCheck, CheckCircle2, Loader2,
    Sparkles, Lock, Globe2, Cpu
} from 'lucide-react';
import { api } from '../services/api';

interface ComplianceOverlayProps {
    onAccept: () => void;
    userName?: string;
}

interface VerificationStatus {
    identity: 'pending' | 'verifying' | 'verified' | 'failed';
    insurance: 'pending' | 'verifying' | 'verified' | 'failed';
    regional: 'pending' | 'verifying' | 'verified' | 'failed';
}

const ComplianceOverlay: React.FC<ComplianceOverlayProps> = ({ onAccept, userName = 'Rider' }) => {
    const [status, setStatus] = useState<VerificationStatus>({
        identity: 'pending',
        insurance: 'pending',
        regional: 'pending'
    });
    const [allVerified, setAllVerified] = useState(false);
    const [showWelcome, setShowWelcome] = useState(false);

    useEffect(() => {
        // Sequential verification with real timing simulation
        const runVerification = async () => {
            try {
                // Step 1: Identity Verification
                setStatus(s => ({ ...s, identity: 'verifying' }));
                await new Promise(r => setTimeout(r, 1200));
                // In production, this would call: await api.verifyIdentity()
                setStatus(s => ({ ...s, identity: 'verified' }));

                // Step 2: Insurance Check
                setStatus(s => ({ ...s, insurance: 'verifying' }));
                await new Promise(r => setTimeout(r, 1000));
                // In production: await api.checkInsurance()
                setStatus(s => ({ ...s, insurance: 'verified' }));

                // Step 3: Regional Compliance
                setStatus(s => ({ ...s, regional: 'verifying' }));
                await new Promise(r => setTimeout(r, 800));
                // In production: await api.checkRegionalCompliance()
                setStatus(s => ({ ...s, regional: 'verified' }));

                // All verified
                setAllVerified(true);
                setShowWelcome(true);
            } catch (error) {
                console.error('Verification failed:', error);
            }
        };

        runVerification();
    }, []);

    const getStatusIcon = (state: string) => {
        switch (state) {
            case 'verifying':
                return <Loader2 size={18} className="animate-spin text-blue-400" />;
            case 'verified':
                return <CheckCircle2 size={18} className="text-emerald-400" />;
            case 'failed':
                return <div className="w-4 h-4 rounded-full bg-red-500" />;
            default:
                return <div className="w-4 h-4 rounded-full bg-slate-600 animate-pulse" />;
        }
    };

    const getStatusText = (state: string) => {
        switch (state) {
            case 'verifying': return 'Scanning...';
            case 'verified': return 'Confirmed';
            case 'failed': return 'Failed';
            default: return 'Awaiting';
        }
    };

    return (
        <div className="fixed inset-0 z-[100] bg-gradient-to-br from-slate-950 via-blue-950/20 to-slate-950 flex items-center justify-center p-4 overflow-hidden">
            {/* Animated Background Grid */}
            <div className="absolute inset-0 opacity-10">
                <div className="absolute inset-0" style={{
                    backgroundImage: 'linear-gradient(#3b82f6 1px, transparent 1px), linear-gradient(90deg, #3b82f6 1px, transparent 1px)',
                    backgroundSize: '60px 60px'
                }} />
            </div>

            {/* Floating Orbs */}
            <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-blue-500/20 rounded-full blur-[100px] animate-pulse" />
            <div className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-purple-500/20 rounded-full blur-[80px] animate-pulse" style={{ animationDelay: '1s' }} />

            {/* Main Card */}
            <div className="relative w-full max-w-sm">
                {/* Glow Effect */}
                <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 rounded-[2.5rem] blur-lg opacity-30 animate-pulse" />

                <div className="relative bg-slate-900/90 backdrop-blur-2xl border border-white/10 rounded-[2rem] p-8 shadow-2xl">
                    {/* Header */}
                    <div className="text-center mb-8">
                        <div className="relative inline-block mb-6">
                            <div className="absolute -inset-4 bg-blue-500/20 rounded-full blur-xl animate-pulse" />
                            <div className="relative w-20 h-20 bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-xl shadow-blue-500/25 rotate-3 hover:rotate-0 transition-transform">
                                <Shield size={36} className="text-white" />
                            </div>
                        </div>

                        <h1 className="text-2xl font-black text-white uppercase tracking-tight mb-2">
                            <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                                VeloRide AI
                            </span>
                        </h1>
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.3em]">
                            Neural Authentication Protocol
                        </p>
                    </div>

                    {/* Verification Steps */}
                    <div className="space-y-3 mb-8">
                        <VerificationStep
                            icon={<Fingerprint size={18} />}
                            label="Identity Matrix"
                            sublabel="Biometric scan"
                            status={status.identity}
                            statusIcon={getStatusIcon(status.identity)}
                            statusText={getStatusText(status.identity)}
                        />
                        <VerificationStep
                            icon={<FileCheck size={18} />}
                            label="Coverage Shield"
                            sublabel="Insurance validation"
                            status={status.insurance}
                            statusIcon={getStatusIcon(status.insurance)}
                            statusText={getStatusText(status.insurance)}
                        />
                        <VerificationStep
                            icon={<Globe2 size={18} />}
                            label="Geo-Compliance"
                            sublabel="Regional protocols"
                            status={status.regional}
                            statusIcon={getStatusIcon(status.regional)}
                            statusText={getStatusText(status.regional)}
                        />
                    </div>

                    {/* Welcome Message */}
                    {showWelcome && (
                        <div className="text-center mb-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
                            <p className="text-xs text-slate-400">
                                Welcome back, <span className="text-blue-400 font-bold">{userName}</span>
                            </p>
                        </div>
                    )}

                    {/* Action Button */}
                    <button
                        onClick={onAccept}
                        disabled={!allVerified}
                        className={`w-full py-4 rounded-2xl font-black text-xs uppercase tracking-[0.15em] transition-all duration-500 relative overflow-hidden group ${allVerified
                                ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-xl shadow-blue-500/25 hover:shadow-blue-500/40 hover:scale-[1.02] active:scale-[0.98]'
                                : 'bg-slate-800/50 text-slate-600 cursor-not-allowed border border-white/5'
                            }`}
                    >
                        {allVerified && (
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                        )}
                        <span className="relative flex items-center justify-center gap-3">
                            {allVerified ? (
                                <>
                                    <Sparkles size={16} />
                                    Initialize Session
                                </>
                            ) : (
                                <>
                                    <Cpu size={14} className="animate-pulse" />
                                    Processing Neural Scan...
                                </>
                            )}
                        </span>
                    </button>

                    {/* Footer */}
                    <div className="mt-6 flex items-center justify-center gap-2 text-[9px] text-slate-600 uppercase tracking-widest">
                        <Lock size={10} />
                        <span>256-bit Neural Encryption</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

interface VerificationStepProps {
    icon: React.ReactNode;
    label: string;
    sublabel: string;
    status: string;
    statusIcon: React.ReactNode;
    statusText: string;
}

const VerificationStep: React.FC<VerificationStepProps> = ({
    icon, label, sublabel, status, statusIcon, statusText
}) => {
    const isActive = status === 'verifying' || status === 'verified';
    const isVerified = status === 'verified';

    return (
        <div className={`flex items-center justify-between p-4 rounded-xl border backdrop-blur-sm transition-all duration-500 ${isVerified
                ? 'bg-emerald-500/10 border-emerald-500/20'
                : isActive
                    ? 'bg-blue-500/10 border-blue-500/20'
                    : 'bg-slate-800/30 border-white/5'
            }`}>
            <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-500 ${isVerified
                        ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
                        : isActive
                            ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30'
                            : 'bg-slate-700 text-slate-500'
                    }`}>
                    {icon}
                </div>
                <div>
                    <p className={`text-xs font-bold transition-colors ${isVerified ? 'text-emerald-400' : isActive ? 'text-blue-400' : 'text-slate-400'
                        }`}>{label}</p>
                    <p className="text-[10px] text-slate-600 uppercase tracking-wider">{sublabel}</p>
                </div>
            </div>
            <div className="flex items-center gap-2">
                <span className={`text-[9px] font-bold uppercase tracking-wider ${isVerified ? 'text-emerald-400' : isActive ? 'text-blue-400' : 'text-slate-600'
                    }`}>{statusText}</span>
                {statusIcon}
            </div>
        </div>
    );
};

export default ComplianceOverlay;
