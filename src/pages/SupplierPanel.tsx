import React, { useState, useEffect } from 'react';
import { Users, Copy, Check, Loader2, DollarSign, TrendingUp, Search, Crown, Sparkles } from 'lucide-react';

interface ReferredUser {
    id: number;
    username: string;
    email: string;
    registrationDate: string;
}

interface CommissionTransaction {
    id: number;
    date: string;
    amount: number;
    sourceUser?: string;
    originalAmount?: number;
    isCommission?: boolean;
}

interface SupplierPanelProps {
    referralCode: string;
    userId: number;
    userRole?: string; // 🟢 Nuevo Prop: Rol del usuario
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export const SupplierPanel: React.FC<SupplierPanelProps> = ({ referralCode, userId, userRole }) => {
    const [referredUsers, setReferredUsers] = useState<ReferredUser[]>([]);
    const [commissions, setCommissions] = useState<CommissionTransaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [copied, setCopied] = useState(false);

    // Verificar si es Premium para ajustar estilos
    const isPremium = userRole === 'Distribuidor Premium' || userRole === 'Admin' || userRole === 'proveedor';
    const commissionRate = isPremium ? '10%' : '5%'; // 🟢 Visualización dinámica

    useEffect(() => {
        const fetchData = async () => {
            if (!referralCode || !userId) {
                setLoading(false);
                return;
            }
            try {
                const referralsRes = await fetch(`${API_URL}/admin/referrals/${referralCode}`);
                if (referralsRes.ok) {
                    setReferredUsers(await referralsRes.json());
                }
                const profileRes = await fetch(`${API_URL}/profile/${userId}`);
                if (profileRes.ok) {
                    const profileData = await profileRes.json();
                    const allTransactions = profileData.transactionsHistory || [];
                    const commissionHistory = allTransactions.filter((tx: any) => tx.isCommission === true);
                    setCommissions(commissionHistory);
                }
            } catch (err) {
                console.error(err);
                setError("Error al cargar datos.");
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [referralCode, userId]);

    const handleCopyCode = () => {
        navigator.clipboard.writeText(referralCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const filteredUsers = referredUsers.filter(user =>
        user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const totalEarnings = commissions.reduce((acc, curr) => acc + curr.amount, 0);

    return (
        <div className="container mx-auto px-4 py-12 min-h-[calc(100vh-160px)]">

            {/* Header del Panel (Diseño Diferente si es Premium) */}
            <div className={`rounded-3xl p-8 shadow-2xl border mb-8 flex flex-col md:flex-row justify-between items-center gap-6 relative overflow-hidden
                ${isPremium
                    ? 'bg-gradient-to-r from-[#1a1a1a] to-[#2a2a2a] border-yellow-500/30'
                    : 'bg-surface border-border'
                }
            `}>

                {isPremium && (
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-yellow-400 via-yellow-200 to-yellow-500 animate-pulse"></div>
                )}

                <div>
                    <h1 className="text-4xl font-extrabold text-text mb-2 flex items-center">
                        {isPremium ? (
                            <>
                                <Crown className="w-10 h-10 mr-3 text-yellow-400 fill-yellow-400 animate-pulse" />
                                <span className="bg-clip-text text-transparent bg-gradient-to-r from-yellow-400 to-yellow-200">
                                    Panel Premium
                                </span>
                            </>
                        ) : (
                            <>
                                <Users className="w-8 h-8 mr-3 text-textSecondary" />
                                Panel de Distribuidor
                            </>
                        )}
                    </h1>
                    <p className="text-textSecondary">
                        {isPremium
                            ? 'Disfruta de tus beneficios exclusivos y comisiones aumentadas.'
                            : 'Gestiona tu red y visualiza tus ganancias.'}
                    </p>
                </div>

                {/* Tarjeta de Ganancias y Código */}
                <div className="flex flex-wrap gap-4 justify-center">

                    {/* 🟢 INDICADOR DE COMISIÓN MEJORADO */}
                    <div className={`p-4 rounded-2xl border flex flex-col items-center justify-center min-w-[120px]
                        ${isPremium
                            ? 'bg-yellow-500/10 border-yellow-500/50 shadow-[0_0_15px_rgba(234,179,8,0.2)]'
                            : 'bg-surface border-border'
                        }
                    `}>
                        <span className={`text-xs font-bold uppercase tracking-widest mb-1 ${isPremium ? 'text-yellow-400' : 'text-textSecondary'}`}>
                            Tu Comisión
                        </span>
                        <div className="flex items-center gap-1">
                            {isPremium && <Sparkles className="w-4 h-4 text-yellow-400 animate-spin-slow" />}
                            <span className={`text-3xl font-black ${isPremium ? 'text-yellow-400' : 'text-white'}`}>
                                {commissionRate}
                            </span>
                        </div>
                    </div>

                    <div className="bg-surface p-4 rounded-2xl border border-success/30 flex flex-col items-center min-w-[150px]">
                        <span className="text-xs text-success font-bold uppercase tracking-widest mb-1">Ganancias</span>
                        <div className="flex items-center gap-2 text-success">
                            <DollarSign className="w-6 h-6" />
                            <span className="text-3xl font-mono font-bold">{totalEarnings.toFixed(2)}</span>
                        </div>
                    </div>

                    <div className="bg-black/30 p-4 rounded-2xl border border-white/10 flex flex-col items-center min-w-[200px]">
                        <span className="text-xs text-textSecondary font-bold uppercase tracking-widest mb-1">Tu Código</span>
                        <div className="flex items-center gap-3">
                            <code className="text-3xl font-mono font-bold text-white">{referralCode || '...'}</code>
                            <button onClick={handleCopyCode} className="p-2 hover:bg-white/10 rounded-full transition-colors text-textSecondary hover:text-white">
                                {copied ? <Check size={20} className="text-success" /> : <Copy size={20} />}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Tablas (Referidos y Comisiones) */}
            <div className="grid lg:grid-cols-2 gap-8">
                {/* TABLA 1: USUARIOS */}
                <div className="bg-surface p-6 rounded-2xl shadow-xl border border-border overflow-hidden flex flex-col h-[500px]">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold text-text flex items-center">
                            <Users className="w-5 h-5 mr-2 text-primary" /> Usuarios ({filteredUsers.length})
                        </h2>
                        <div className="relative w-40">
                            <input type="text" placeholder="Buscar..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-8 pr-3 py-1 bg-background text-text text-sm rounded-lg border border-border focus:ring-primary outline-none" />
                            <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-textSecondary" />
                        </div>
                    </div>
                    {loading ? <div className="flex-grow flex justify-center items-center"><Loader2 className="animate-spin" /></div> :
                        (filteredUsers.length === 0 ? <div className="flex-grow flex justify-center items-center text-textSecondary">Sin registros.</div> :
                            <div className="overflow-y-auto custom-scrollbar flex-grow"><table className="min-w-full divide-y divide-border"><thead className="bg-background/50 sticky top-0"><tr><th className="px-4 py-3 text-left text-xs font-medium text-textSecondary">Usuario</th><th className="px-4 py-3 text-right text-xs font-medium text-textSecondary">Registro</th></tr></thead><tbody className="divide-y divide-border/50">{filteredUsers.map(u => (<tr key={u.id} className="hover:bg-white/5"><td className="px-4 py-3 text-sm text-text">{u.username}</td><td className="px-4 py-3 text-right text-sm text-textSecondary">{u.registrationDate}</td></tr>))}</tbody></table></div>)}
                </div>

                {/* TABLA 2: COMISIONES */}
                <div className="bg-surface p-6 rounded-2xl shadow-xl border border-border overflow-hidden flex flex-col h-[500px]">
                    <h2 className="text-xl font-bold text-text mb-6 flex items-center">
                        <TrendingUp className="w-5 h-5 mr-2 text-success" /> Historial de Comisiones
                    </h2>
                    {loading ? <div className="flex-grow flex justify-center items-center"><Loader2 className="animate-spin" /></div> :
                        (commissions.length === 0 ? <div className="flex-grow flex justify-center items-center text-textSecondary">Sin comisiones aún.</div> :
                            <div className="overflow-y-auto custom-scrollbar flex-grow"><table className="min-w-full divide-y divide-border"><thead className="bg-background/50 sticky top-0"><tr><th className="px-4 py-3 text-left text-xs font-medium text-textSecondary">Origen</th><th className="px-4 py-3 text-center text-xs font-medium text-textSecondary">Recarga</th><th className="px-4 py-3 text-right text-xs font-bold text-success">Comisión</th><th className="px-4 py-3 text-right text-xs font-medium text-textSecondary">Fecha</th></tr></thead><tbody className="divide-y divide-border/50">{commissions.map(tx => (<tr key={tx.id} className="hover:bg-success/5"><td className="px-4 py-3 text-sm text-text">{tx.sourceUser}</td><td className="px-4 py-3 text-center text-sm text-textSecondary">${tx.originalAmount?.toFixed(2)}</td><td className="px-4 py-3 text-right text-sm font-bold text-success">+ ${tx.amount.toFixed(2)}</td><td className="px-4 py-3 text-right text-xs text-textSecondary">{tx.date}</td></tr>))}</tbody></table></div>)}
                </div>
            </div>
        </div>
    );
};