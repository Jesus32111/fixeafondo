import React, { useState, useEffect } from 'react';
import { X, Crown, Check, Loader2, Tag, Wallet, Info } from 'lucide-react';
import { WaitApprovalModal } from './WaitApprovalModal';
import { PurchaseConfirmationModal } from './PurchaseConfirmationModal'; // 🟢 Importar Modal Confirmación

interface SupplierModalProps {
    isOpen: boolean;
    onClose: () => void;
    onLogout: () => void;
    userBalance: number; // 🟢 Recibimos el saldo
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
const SUPPLIER_COST = 7.50; // Costo fijo

export const SupplierModal: React.FC<SupplierModalProps> = ({ isOpen, onClose, onLogout, userBalance }) => {
    if (!isOpen) return null;

    const [referralCode, setReferralCode] = useState(() => localStorage.getItem('supplierReferralCode') || '');
    const [isPendingApproval, setIsPendingApproval] = useState(() => localStorage.getItem('supplierPending') === 'true');
    const [userId, setUserId] = useState<number | null>(null);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    // 🟢 Estado para controlar el modal de confirmación de pago
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);

    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            try {
                const user = JSON.parse(storedUser);
                setUserId(user.id);
            } catch (e) {
                console.error("Error parsing user data:", e);
            }
        }
    }, []);

    const handleReset = async () => {
        if (!userId) return;
        try {
            await fetch(`${API_URL}/user/cancel-supplier-application`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId }),
            });
            setIsPendingApproval(false);
            setSuccess(false);
            setError(null);
            setIsSubmitting(false);
            setReferralCode('');
            localStorage.removeItem('supplierPending');
            localStorage.removeItem('supplierReferralCode');
        } catch (err) {
            console.error("Error al cancelar solicitud:", err);
            setIsPendingApproval(false);
            setIsSubmitting(false);
        }
    };

    // 1. Paso previo: Validar código y abrir modal de pago
    const handlePreConfirm = () => {
        if (isSubmitting || success || isPendingApproval) return;
        setError(null);
        const code = referralCode.trim().toUpperCase();

        if (code.length === 0) {
            setError("Por favor, ingresa un código de referido válido.");
            return;
        }
        if (!userId) {
            setError("Error de usuario. Recarga la página.");
            return;
        }

        // Abrir modal de confirmación de pago
        setIsConfirmModalOpen(true);
    };

    // 2. Paso final: Ejecutar el pago y la solicitud (Llamado desde el modal)
    const handleFinalPayment = async () => {
        setIsConfirmModalOpen(false); // Cerrar modal de pago
        setIsSubmitting(true); // Mostrar loading en el modal principal mientras procesa

        const code = referralCode.trim().toUpperCase();

        try {
            const response = await fetch(`${API_URL}/user/apply-supplier`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId, referralCode: code }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Error al procesar el pago.');
            }

            // Éxito: Pasamos a estado de espera
            setIsPendingApproval(true);
            localStorage.setItem('supplierPending', 'true');
            localStorage.setItem('supplierReferralCode', code);

        } catch (err) {
            setError(err instanceof Error ? err.message : "Error de conexión.");
            setIsSubmitting(false);
        }
    };

    if (isPendingApproval) {
        return (
            <WaitApprovalModal
                onLogout={onLogout}
                onClose={onClose}
                onReset={handleReset}
                referralCode={referralCode}
            />
        );
    }

    const primaryColor = success ? 'success' : 'warning';
    const primaryGradient = success
        ? 'bg-gradient-to-r from-success via-[#D1FAE5] to-success'
        : 'bg-gradient-to-r from-[#FFD700] via-[#FFF8DC] to-[#FFD700]';
    const shadowColor = success ? 'shadow-success/30' : 'shadow-warning/20';
    const borderColor = success
        ? 'bg-[conic-gradient(from_90deg_at_50%_50%,#10b981_0%,#34d399_50%,#10b981_100%)]'
        : 'bg-[conic-gradient(from_90deg_at_50%_50%,#FF0000_0%,#FFFF00_16%,#00FF00_33%,#00FFFF_50%,#0000FF_66%,#FF00FF_83%,#FF0000_100%)]';


    return (
        <>
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity" onClick={onClose}></div>

                <div className={`relative max-w-md w-full rounded-3xl overflow-hidden p-[3px] animate-fadeIn shadow-2xl ${shadowColor} group`}>
                    <span className={`absolute inset-[-1000%] animate-[spin_3s_linear_infinite] ${borderColor}`} />
                    <div className="relative h-full w-full bg-surface rounded-[21px] p-8 overflow-hidden">

                        <div className={`absolute top-0 left-1/2 -translate-x-1/2 w-32 h-32 bg-${primaryColor}/20 blur-[60px] rounded-full pointer-events-none transition-colors`}></div>

                        <button onClick={onClose} className="absolute top-4 right-4 p-2 text-textSecondary hover:text-white hover:bg-white/10 rounded-full transition-colors z-20">
                            <X size={24} />
                        </button>

                        <div className="flex flex-col items-center text-center relative z-10">
                            <div className="relative mb-4 group/icon">
                                <div className={`absolute inset-0 bg-${primaryColor} blur-xl opacity-50 animate-pulse group-hover/icon:opacity-70 transition-opacity`}></div>
                                {success ? (
                                    <Check size={72} className={`text-${primaryColor} relative z-10 drop-shadow-[0_0_15px_rgba(16,185,129,0.5)] animate-bounce`} />
                                ) : (
                                    <Crown size={72} className={`text-${primaryColor} relative z-10 drop-shadow-[0_0_15px_rgba(245,158,11,0.5)]`} />
                                )}
                            </div>

                            <h2 className={`text-4xl font-extrabold mb-2 bg-clip-text text-transparent animate-pulse tracking-wide drop-shadow-sm ${primaryGradient}`}>
                                {success ? '¡ACTIVADO!' : 'DISTRIBUIDOR'}
                            </h2>
                            <p className="text-textSecondary mb-6 text-sm font-medium">
                                {success ? 'Tu código ha sido validado con éxito. ¡Bienvenido!' : 'Desbloquea el máximo potencial de tu negocio.'}
                            </p>

                            {/* 🟢 SECCIÓN DE PRECIO */}
                            {!success && (
                                <div className="w-full mb-6 p-3 bg-warning/10 border border-warning/30 rounded-xl flex items-center justify-center gap-3 shadow-inner">
                                    <Wallet className="w-5 h-5 text-warning shrink-0" />
                                    <p className="text-xs font-bold text-warning text-left">
                                        Costo: ${SUPPLIER_COST.toFixed(2)} USD
                                        <span className="block text-[10px] font-normal opacity-80">Se debita de tu saldo de cuenta</span>
                                    </p>
                                </div>
                            )}

                            <div className="w-full space-y-3 mb-6 text-left">
                                <div className="flex items-center space-x-4 p-3 rounded-2xl bg-white/5 border border-white/10 hover:border-warning/30 transition-colors group/item">
                                    <div className="p-2 bg-success/20 rounded-full text-success group-hover/item:scale-110 transition-transform"><Check size={18} strokeWidth={3} /></div>
                                    <span className="text-text font-semibold text-sm">Precios mayoristas exclusivos</span>
                                </div>
                                <div className="flex items-center space-x-4 p-3 rounded-2xl bg-white/5 border border-white/10 hover:border-warning/30 transition-colors group/item">
                                    <div className="p-2 bg-success/20 rounded-full text-success group-hover/item:scale-110 transition-transform"><Check size={18} strokeWidth={3} /></div>
                                    <span className="text-text font-semibold text-sm">5% de tus referidos</span>
                                </div>
                            </div>

                            {!success && (
                                <div className="w-full mb-6 relative">
                                    {/* 🟢 TEXTO DE AYUDA */}
                                    <p className="text-[11px] text-textSecondary mb-2 font-medium flex items-center justify-center gap-1">
                                        <Info size={12} className="text-primary" />
                                        Si no tienes código referencial pon <span className="text-primary font-bold cursor-pointer hover:underline" onClick={() => setReferralCode('BLD231')}>BLD231</span>
                                    </p>

                                    <div className="relative group/input">
                                        <div className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-300 ${error ? 'text-error' : 'text-textSecondary group-focus-within/input:text-primary'}`}>
                                            <Tag size={20} />
                                        </div>
                                        <input
                                            id="referral-code"
                                            type="text"
                                            value={referralCode}
                                            onChange={(e) => { setReferralCode(e.target.value); setError(null); }}
                                            placeholder="CÓDIGO REFERIDO"
                                            className={`w-full pl-12 pr-4 py-4 text-text bg-black/30 border-2 rounded-2xl transition-all duration-300 outline-none font-bold text-lg tracking-widest uppercase text-center placeholder-textSecondary/40 ${error ? 'border-error/50 focus:border-error' : 'border-white/5 focus:border-primary/60'}`}
                                            disabled={isSubmitting}
                                        />
                                    </div>
                                    {error && <p className="mt-2 text-sm text-error text-center flex items-center justify-center animate-fadeIn"><X size={14} className="inline mr-1" /> {error}</p>}
                                </div>
                            )}

                            <button
                                className={`w-full py-4 rounded-2xl font-bold text-lg text-black transition-all relative overflow-hidden group/btn shadow-lg ${isSubmitting ? 'bg-gray-500 cursor-not-allowed' : 'bg-gradient-to-r from-warning to-[#FFD700] hover:scale-[1.02]'}`}
                                onClick={handlePreConfirm}
                                disabled={isSubmitting}
                            >
                                <span className="relative z-10 flex items-center justify-center">
                                    {isSubmitting && <Loader2 size={20} className="animate-spin mr-2" />}
                                    {success ? 'CÓDIGO APLICADO' : 'COMPRAR RANGO'}
                                </span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* 🟢 MODAL DE CONFIRMACIÓN DE PAGO (REUTILIZADO) */}
            <PurchaseConfirmationModal
                isOpen={isConfirmModalOpen}
                onClose={() => setIsConfirmModalOpen(false)}
                onConfirm={handleFinalPayment} // Al confirmar, ejecuta la compra real
                productName="Rango Distribuidor"
                planType="Membresía Vitalicia"
                price={SUPPLIER_COST}
                userBalance={userBalance}
                isProcessing={isSubmitting}
                fixedBuyerType="me"
            />
        </>
    );
};