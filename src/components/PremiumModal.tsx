import React, { useState, useMemo } from 'react';
import { X, Crown, Sparkles, Percent, Tag, ArrowRight, CheckCircle, AlertCircle } from 'lucide-react';

interface PremiumModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAction: (months: number, totalAmount: number) => void;
}

export const PremiumModal: React.FC<PremiumModalProps> = ({ isOpen, onClose, onAction }) => {
    if (!isOpen) return null;

    const [selectedMonths, setSelectedMonths] = useState(1);
    const [step, setStep] = useState<'select' | 'confirm'>('select'); // 🟢 Estado para pasos

    // 💰 CONFIGURACIÓN DE PRECIOS
    const PRICE_USD_PER_MONTH = 8.00;
    const PRICE_PEN_PER_MONTH = 30.00;

    const totalUSD = useMemo(() => selectedMonths * PRICE_USD_PER_MONTH, [selectedMonths]);
    const totalPEN = useMemo(() => selectedMonths * PRICE_PEN_PER_MONTH, [selectedMonths]);

    const formattedPEN = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN', minimumFractionDigits: 2 }).format(totalPEN);
    const formattedUSD = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(totalUSD);

    // Resetear al cerrar
    const handleClose = () => {
        setStep('select');
        onClose();
    };

    const handleConfirmClick = () => {
        setStep('confirm');
    };

    const handleFinalAction = () => {
        onAction(selectedMonths, totalUSD);
        setStep('select');
    };

    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/90 backdrop-blur-md transition-opacity duration-500" onClick={handleClose} />

            <div className="relative w-full max-w-lg animate-bounce-in group/modal">
                <div className="absolute -inset-1 bg-gradient-to-r from-yellow-600 via-yellow-400 to-yellow-600 rounded-[35px] opacity-30 blur-2xl group-hover/modal:opacity-50 transition-opacity duration-500" />
                <div className="absolute inset-0 rounded-[32px] p-[2px] overflow-hidden">
                    <span className="absolute inset-[-1000%] animate-[spin_4s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#FFD700_0%,#78350f_25%,#FFF8DC_50%,#78350f_75%,#FFD700_100%)]" />
                </div>

                <div className="relative bg-[#0F0F0F] w-full rounded-[30px] overflow-hidden shadow-2xl flex flex-col min-h-[600px]">
                    <button onClick={handleClose} className="absolute top-5 right-5 z-20 p-2 rounded-full bg-white/5 text-white/50 hover:bg-white/10 hover:text-white transition-all hover:rotate-90">
                        <X size={24} />
                    </button>

                    {/* 🟢 VISTA 1: SELECCIÓN (Original) */}
                    {step === 'select' && (
                        <>
                            <div className="relative pt-12 pb-6 px-8 flex flex-col items-center text-center overflow-hidden">
                                <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-yellow-500/10 via-transparent to-transparent pointer-events-none" />
                                <div className="relative mb-6 group/icon cursor-default">
                                    <div className="absolute inset-0 bg-yellow-500 blur-[40px] opacity-20 group-hover/icon:opacity-40 transition-opacity duration-500" />
                                    <div className="relative bg-gradient-to-br from-[#FFD700] to-[#B45309] p-5 rounded-3xl shadow-[0_10px_30px_rgba(234,179,8,0.3)] transform group-hover/icon:scale-110 transition-transform duration-500">
                                        <Crown size={48} className="text-white drop-shadow-md" strokeWidth={2.5} />
                                    </div>
                                    <Sparkles className="absolute -top-4 -right-4 text-yellow-200 w-8 h-8 animate-pulse" />
                                </div>
                                <h2 className="text-3xl md:text-4xl font-black text-white tracking-tight mb-1">
                                    Membresía <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FFD700] via-[#FDB931] to-[#FFD700]">PREMIUM</span>
                                </h2>
                            </div>

                            <div className="px-8 pb-8 text-center relative z-10 flex-grow flex flex-col">
                                <div className="mb-6">
                                    <label htmlFor="months" className="block text-sm font-medium text-textSecondary mb-2 text-left">Selecciona la duración:</label>
                                    <select id="months" value={selectedMonths} onChange={(e) => setSelectedMonths(parseInt(e.target.value))} className="w-full py-3 px-4 rounded-xl bg-surface border border-white/10 text-white text-lg font-semibold focus:ring-primary focus:border-primary transition-all appearance-none cursor-pointer">
                                        {[...Array(12)].map((_, i) => (
                                            <option key={i + 1} value={i + 1}>{i + 1} Mes{i + 1 > 1 ? 'es' : ''} (S/ {PRICE_PEN_PER_MONTH.toFixed(2)} / $ {PRICE_USD_PER_MONTH.toFixed(2)} mes)</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="bg-white/[0.03] border border-white/[0.05] rounded-2xl p-4 mb-8 backdrop-blur-sm">
                                    <div className="flex flex-col items-center">
                                        <span className="text-6xl font-black text-white tracking-tighter drop-shadow-[0_0_20px_rgba(250,204,21,0.3)]">{formattedPEN}</span>
                                        <div className="flex items-center gap-2 mt-2 px-3 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/20">
                                            <span className="text-yellow-400 font-bold text-sm tracking-wide">{formattedUSD} USD</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-4 mb-8 flex-grow">
                                    <div className="group/card relative overflow-hidden rounded-2xl bg-gradient-to-br from-white/5 to-transparent border border-white/10 p-4 hover:border-yellow-500/40 transition-all flex items-start gap-4">
                                        <div className="bg-gradient-to-br from-yellow-400 to-orange-500 p-2 rounded-xl text-white"><Tag size={20} /></div>
                                        <div className="text-left"><h4 className="text-md font-bold text-white">Precios de Locura</h4><p className="text-xs text-textSecondary">Costo más bajo del catálogo.</p></div>
                                    </div>
                                </div>

                                <button onClick={handleConfirmClick} className="w-full relative group overflow-hidden rounded-2xl py-5 bg-gradient-to-r from-[#FFD700] to-[#FF8C00] shadow-[0_0_40px_rgba(255,165,0,0.3)] hover:shadow-[0_0_60px_rgba(255,165,0,0.5)] transition-all duration-300 active:scale-[0.98]">
                                    <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-500 rounded-2xl" />
                                    <div className="relative flex items-center justify-center gap-3">
                                        <span className="text-black font-black text-lg tracking-wide uppercase">Lo quiero ahora</span>
                                        <ArrowRight className="text-black w-6 h-6 group-hover:translate-x-2 transition-transform" strokeWidth={3} />
                                    </div>
                                </button>
                            </div>
                        </>
                    )}

                    {/* 🟢 VISTA 2: CONFIRMACIÓN */}
                    {step === 'confirm' && (
                        <div className="flex flex-col items-center justify-center h-full p-10 text-center animate-fadeIn">
                            <div className="mb-6 p-6 rounded-full bg-yellow-500/20 border border-yellow-500/50 shadow-[0_0_30px_rgba(234,179,8,0.2)]">
                                <AlertCircle className="w-16 h-16 text-yellow-400" />
                            </div>

                            <h3 className="text-2xl font-bold text-white mb-4">Confirma tu Compra</h3>

                            <p className="text-textSecondary text-lg mb-8 leading-relaxed">
                                ¿Confirmas la compra de la membresía Premium por <strong className="text-white">{selectedMonths} mes{selectedMonths > 1 ? 'es' : ''}</strong>?
                            </p>

                            <div className="bg-white/5 rounded-2xl p-6 border border-white/10 w-full mb-8">
                                <p className="text-sm text-textSecondary mb-2 uppercase tracking-widest">Monto a debitar</p>
                                <p className="text-5xl font-black text-white mb-1">{formattedUSD}</p>
                                <p className="text-sm text-textSecondary">({formattedPEN})</p>
                            </div>

                            <div className="grid grid-cols-2 gap-4 w-full">
                                <button
                                    onClick={() => setStep('select')}
                                    className="py-4 rounded-xl font-bold text-textSecondary border border-white/10 hover:bg-white/5 transition-all"
                                >
                                    Volver
                                </button>
                                <button
                                    onClick={handleFinalAction}
                                    className="py-4 rounded-xl font-bold text-black bg-gradient-to-r from-[#FFD700] to-[#FF8C00] shadow-lg hover:shadow-yellow-500/20 hover:scale-105 transition-all flex items-center justify-center gap-2"
                                >
                                    <CheckCircle size={20} />
                                    Confirmar
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};