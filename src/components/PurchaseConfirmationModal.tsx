import React, { useState, useEffect } from 'react';
import { X, ShoppingCart, AlertCircle, CheckCircle, Loader2, Wallet, User, Package, ChevronRight } from 'lucide-react';
import { formatCurrency } from '../utils/currency';

interface PurchaseConfirmationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (buyerType: 'me' | 'client') => void;
    productName: string;
    planType: string;
    price: number;
    userBalance: number;
    isProcessing: boolean;
    // 🟢 NUEVO: Propiedad opcional para fijar el tipo de compra y ocultar los botones
    fixedBuyerType?: 'me' | 'client';
}

export const PurchaseConfirmationModal: React.FC<PurchaseConfirmationModalProps> = ({
    isOpen, onClose, onConfirm, productName, planType, price, userBalance, isProcessing, fixedBuyerType
}) => {
    // Inicializamos el estado con el valor fijo si existe, o null si no
    const [buyerType, setBuyerType] = useState<'me' | 'client' | null>(fixedBuyerType || null);
    const hasBalance = userBalance >= price;

    // Efecto para resetear o fijar el valor cuando se abre el modal
    useEffect(() => {
        if (isOpen) {
            if (fixedBuyerType) {
                setBuyerType(fixedBuyerType); // Si hay tipo fijo, lo usamos
            } else {
                setBuyerType(null); // Si no, reseteamos para que el usuario elija
            }
        }
    }, [isOpen, fixedBuyerType]);

    if (!isOpen) return null;

    const handleInternalConfirm = () => {
        if (buyerType) {
            onConfirm(buyerType);
        }
    };

    return (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity" onClick={isProcessing ? undefined : onClose}></div>

            <div className="relative bg-surface p-6 md:p-8 rounded-3xl border border-border w-full max-w-md shadow-2xl animate-bounce-in">

                <div className="text-center mb-6">
                    <div className="inline-flex p-4 rounded-full bg-primary/10 text-primary mb-4 shadow-[0_0_15px_rgba(158,127,255,0.3)]">
                        <ShoppingCart size={32} />
                    </div>
                    <h2 className="text-2xl font-bold text-white">Confirmar Compra</h2>
                    <p className="text-textSecondary text-sm mt-2">Estás a un paso de obtener tu producto.</p>
                </div>

                <div className="bg-black/30 p-4 rounded-xl border border-white/5 mb-6 space-y-3">
                    <div className="flex justify-between text-sm">
                        <span className="text-textSecondary">Producto:</span>
                        <span className="text-white font-bold">{productName}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-textSecondary">Plan:</span>
                        <span className="text-primary font-bold">{planType}</span>
                    </div>
                    <div className="h-px bg-white/10 my-2"></div>
                    <div className="flex justify-between text-lg font-bold">
                        <span className="text-white">Total a pagar:</span>
                        <span className="text-white">{formatCurrency(price, 'USD')}</span>
                    </div>
                </div>

                {/* 🟢 SECCIÓN DE SELECCIÓN: Solo se muestra si NO hay un tipo fijo (fixedBuyerType es undefined) */}
                {!fixedBuyerType && (
                    <div className="mb-6">
                        <h3 className="text-sm font-bold text-textSecondary mb-2 flex items-center">
                            <User className="w-4 h-4 mr-2 text-accent" /> ¿Para quién es esta compra?
                        </h3>
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                onClick={() => setBuyerType('me')}
                                className={`py-3 rounded-xl font-bold border-2 transition-all flex items-center justify-center gap-2 
                            ${buyerType === 'me'
                                        ? 'bg-primary/20 border-primary text-primary shadow-lg shadow-primary/20'
                                        : 'bg-surface border-border text-textSecondary hover:border-white/50'
                                    }`}
                            >
                                <User size={20} /> Para Mí
                            </button>
                            <button
                                type="button"
                                onClick={() => setBuyerType('client')}
                                className={`py-3 rounded-xl font-bold border-2 transition-all flex items-center justify-center gap-2 
                            ${buyerType === 'client'
                                        ? 'bg-warning/20 border-warning text-warning shadow-lg shadow-warning/20'
                                        : 'bg-surface border-border text-textSecondary hover:border-white/50'
                                    }`}
                            >
                                <Package size={20} /> Para Cliente
                            </button>
                        </div>
                        {!buyerType && <p className="text-xs text-error mt-2 text-center flex items-center justify-center animate-pulse"><AlertCircle size={12} className="mr-1" />Debes seleccionar una opción para continuar.</p>}
                    </div>
                )}

                {/* Verificación de saldo */}
                <div className={`p-4 rounded-xl mb-6 flex flex-col items-center gap-2 border ${hasBalance ? 'bg-success/10 border-success/20' : 'bg-error/10 border-error/20'}`}>
                    <div className="flex items-center gap-2">
                        <Wallet size={20} className={hasBalance ? 'text-success' : 'text-error'} />
                        <span className="text-textSecondary text-sm">Tu saldo actual:</span>
                    </div>
                    <span className={`text-2xl font-black ${hasBalance ? 'text-success' : 'text-error'}`}>
                        {formatCurrency(userBalance, 'USD')}
                    </span>
                    {!hasBalance && (
                        <span className="text-xs text-error font-bold flex items-center mt-1">
                            <AlertCircle size={12} className="mr-1" /> Saldo insuficiente
                        </span>
                    )}
                </div>

                <div className="flex gap-3">
                    <button
                        onClick={onClose}
                        disabled={isProcessing}
                        className="flex-1 py-3 rounded-xl font-semibold border border-white/10 text-textSecondary hover:bg-white/5 transition-colors disabled:opacity-50"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={handleInternalConfirm}
                        // Deshabilitado si no hay balance, está procesando, O si no hay buyerType seleccionado (esto último se cumple auto si es fixed)
                        disabled={!hasBalance || isProcessing || !buyerType}
                        className={`flex-1 py-3 rounded-xl font-bold text-white shadow-lg flex items-center justify-center gap-2 transition-all
                    ${(!hasBalance || !buyerType)
                                ? 'bg-gray-600 cursor-not-allowed'
                                : 'bg-primary hover:bg-primary/90 hover:scale-105 shadow-primary/30'
                            }`}
                    >
                        {isProcessing ? <Loader2 className="animate-spin" size={20} /> : <ChevronRight size={20} />}
                        {isProcessing ? 'Procesando...' : 'Confirmar Compra'}
                    </button>
                </div>

            </div>
        </div>
    );
};