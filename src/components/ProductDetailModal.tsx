import React, { useState } from 'react';
import { Product } from '../types/product';
import {
    X, Tag, Clock, Truck, User, Package, DollarSign,
    CheckCircle, XCircle, Search, Crown, Sparkles, Minus, Plus,
    Music, Tv, Film, Shield, Smartphone, Globe, Gamepad2,
    RefreshCw, Layers, Calendar, Info, FileText
} from 'lucide-react';
import { formatCurrency } from '../utils/currency';
import { useScrollLock } from '../hooks/useScrollLock';

interface ProductDetailModalProps {
    product: Product;
    onClose: () => void;
    userRole: string;
    onOpenPremiumModal: () => void;
    isLoggedIn: boolean;
    onAuthRequired: () => void;
    onBuyRequest: (data: {
        productName: string,
        planType: string,
        price: number,
        platform: string,
        provider: string,
        duration: string,
        terms: string,
        quantity: number,
        delivery: string // 🟢 Agregado para que App.tsx sepa qué tipo es
    }) => void;
}

const iconMap: Record<string, React.ElementType> = {
    'Package': Package, 'Music': Music, 'Tv': Tv, 'Film': Film, 'Shield': Shield,
    'Smartphone': Smartphone, 'Globe': Globe, 'Game': Gamepad2, 'default': Package
};

const DetailItem: React.FC<{ icon: React.ReactNode, label: string, value: string | number }> = ({ icon, label, value }) => (
    <div className="flex items-center p-3 bg-background/50 border border-border/50 rounded-xl hover:border-primary/30 transition-colors duration-300 group/item">
        <div className="mr-3 text-primary p-2 bg-primary/10 rounded-lg group-hover/item:bg-primary/20 transition-colors">{icon}</div>
        <div>
            <p className="text-xs font-medium text-textSecondary uppercase tracking-wider">{label}</p>
            <p className="text-sm font-bold text-text">{value}</p>
        </div>
    </div>
);

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
    product, onClose, userRole, onOpenPremiumModal, isLoggedIn, onAuthRequired, onBuyRequest
}) => {
    useScrollLock(true);

    const canBuyPremiumPrice = ['Distribuidor Premium', 'Admin', 'proveedor'].includes(userRole);
    const isAnyDistributor = ['distribuidor', 'Distribuidor Premium', 'Admin', 'proveedor'].includes(userRole);

    const IconComponent = iconMap[product.iconName] || iconMap['default'];
    const [quantity, setQuantity] = useState(1);

    // 🟢 LÓGICA DE STOCK CORREGIDA
    // Si el método de entrega es "A pedido", ignoramos que el stock sea 0.
    const isOrderRequest = product.delivery === 'A pedido';
    const stockStatus = isOrderRequest || product.stock > 0;

    // Precios
    const priceDistributorStandard = product.pricePremium || 0;
    const priceDistributorPremium = priceDistributorStandard * 0.90;
    const priceClient = product.priceStandard || 0;

    const totalClient = priceClient * quantity;
    const totalDistributorStandard = priceDistributorStandard * quantity;
    const totalDistributorPremium = priceDistributorPremium * quantity;

    const displayClientUSD = formatCurrency(totalClient, 'USD');
    const displayClientPEN = formatCurrency(totalClient, 'PEN');
    const displayPremiumUSD = formatCurrency(totalDistributorPremium, 'USD');
    const displayPremiumPEN = formatCurrency(totalDistributorPremium, 'PEN');
    const savingsDisplay = formatCurrency((priceClient - priceDistributorPremium) * quantity, 'USD');

    const handleIncrement = (e: React.MouseEvent) => {
        e.stopPropagation();
        // Si es "A pedido", permitimos aumentar infinitamente
        if (isOrderRequest || quantity < product.stock) {
            setQuantity(prev => prev + 1);
        }
    };

    const handleDecrement = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (quantity > 1) setQuantity(prev => prev + 1);
    };

    const handleBuy = (plan: 'client' | 'distribuidor_std' | 'distribuidor_prem') => {
        if (!isLoggedIn) { onAuthRequired(); return; }

        // 🟢 Bloqueamos solo si NO es a pedido y NO hay stock
        if (!stockStatus) return;

        let finalPrice = 0;
        let planName = '';

        if (plan === 'client') {
            finalPrice = totalClient;
            planName = 'Plan Cliente';
        } else if (plan === 'distribuidor_std') {
            finalPrice = totalDistributorStandard;
            planName = 'Plan Distribuidor';
        } else if (plan === 'distribuidor_prem') {
            finalPrice = totalDistributorPremium;
            planName = 'Plan Distribuidor Premium';
        }

        onBuyRequest({
            productName: product.name,
            planType: planName,
            price: finalPrice,
            platform: product.platform,
            provider: product.provider,
            duration: product.duration,
            terms: product.description,
            quantity: quantity,
            delivery: product.delivery // 🟢 IMPORTANTE: Pasamos el tipo de entrega
        });
        onClose();
    };

    const handlePremiumCardClick = () => {
        if (!isLoggedIn) {
            onAuthRequired();
            return;
        }
        if (canBuyPremiumPrice) {
            handleBuy('distribuidor_prem');
        } else {
            onOpenPremiumModal();
        }
    };

    return (
        <div className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-xl flex justify-center items-center p-4 animate-fadeIn" onClick={onClose}>
            <div className="relative max-w-6xl w-full h-[90vh] md:max-h-[95vh] rounded-[32px] overflow-hidden p-[2px] shadow-2xl animate-fadeIn group" onClick={(e) => e.stopPropagation()}>
                <div className="absolute inset-0 bg-gradient-to-br from-border via-border to-primary/20 rounded-[32px]"></div>
                <div className="relative h-full w-full bg-surface rounded-[30px] flex flex-col md:flex-row overflow-hidden border border-white/5">
                    {/* HEADER */}
                    <div className="absolute top-0 left-0 w-full z-20 flex justify-between items-center px-6 py-5 bg-gradient-to-b from-black/80 via-black/40 to-transparent pointer-events-none">
                        <div className="flex items-center gap-3 pointer-events-auto opacity-80 hover:opacity-100 transition-opacity">
                            <div className="w-2 h-2 rounded-full bg-primary shadow-[0_0_10px_#9E7FFF] animate-pulse"></div>
                            <span className="text-xs font-bold text-white tracking-[0.2em] uppercase shadow-black drop-shadow-md">
                                MeluStreaming <span className="text-textSecondary mx-2">/</span> {product.platform}
                            </span>
                        </div>
                        <button onClick={onClose} className="pointer-events-auto group/close flex items-center justify-center w-10 h-10 rounded-full bg-black/40 border border-white/10 backdrop-blur-md text-white hover:bg-error/20 hover:border-error/50 hover:text-error transition-all duration-300 shadow-lg">
                            <X className="w-5 h-5 group-hover/close:rotate-90 transition-transform duration-300" />
                        </button>
                    </div>

                    {/* COLUMNA IZQUIERDA (Imagen) */}
                    <div className="relative w-full md:w-[60%] h-48 sm:h-64 md:h-auto flex-shrink-0 overflow-hidden group-image">
                        <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover transition-transform duration-[2s] ease-in-out hover:scale-110" />
                        <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/20 to-transparent md:bg-gradient-to-r md:from-surface md:via-transparent md:to-transparent opacity-90 md:opacity-100" />
                        <div className="absolute bottom-0 left-0 p-8 w-full z-10 pb-10 hidden md:block">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/20 border border-primary/30 backdrop-blur-md mb-4 shadow-lg shadow-primary/10">
                                <IconComponent className="w-4 h-4 text-primary" />
                                <span className="text-xs font-bold text-primary tracking-wide">{product.platform}</span>
                            </div>
                        </div>
                    </div>

                    {/* COLUMNA DERECHA (Info y Planes) */}
                    <div className="w-full md:w-[40%] flex-1 min-h-0 p-6 md:p-8 overflow-y-auto custom-scrollbar bg-surface/95 backdrop-blur-xl flex flex-col pt-4 md:pt-20 relative">

                        <div className="mb-4 mt-2">
                            <h2 className="text-3xl md:text-4xl font-black text-white leading-tight drop-shadow-xl">
                                {product.name}
                            </h2>
                        </div>

                        {/* CAJA DETALLES + TÉRMINOS */}
                        <div className="mb-6 p-5 bg-background/40 rounded-2xl border border-border/50 space-y-5">
                            <div>
                                <h3 className="text-sm font-bold text-primary mb-2 flex items-center">
                                    <Info className="w-4 h-4 mr-2" /> Detalles del Producto
                                </h3>
                                <p className="text-sm text-textSecondary leading-relaxed whitespace-pre-line">
                                    {product.productDetails || "Sin detalles adicionales."}
                                </p>
                            </div>
                            <div className="h-px w-full bg-white/5"></div>
                            <div>
                                <h3 className="text-sm font-bold text-text mb-2 flex items-center">
                                    <FileText className="w-4 h-4 mr-2 text-textSecondary" /> Términos y Garantía
                                </h3>
                                <p className="text-xs text-textSecondary leading-relaxed whitespace-pre-line opacity-80">
                                    {product.description}
                                </p>
                            </div>
                        </div>

                        {/* Grid de Stats */}
                        <div className="grid grid-cols-2 gap-3 mb-6">
                            <DetailItem icon={<Clock className="w-5 h-5" />} label="Duración" value={`${product.duration} Días`} />
                            <DetailItem icon={<Truck className="w-5 h-5" />} label="Entrega" value={product.delivery} />
                            {/* 🟢 VISUALIZACIÓN DE STOCK MEJORADA */}
                            <DetailItem
                                icon={stockStatus ? <CheckCircle className="w-5 h-5 text-success" /> : <XCircle className="w-5 h-5 text-error" />}
                                label="Stock"
                                value={isOrderRequest ? '♾️ Ilimitado' : (stockStatus ? `${product.stock} Disp.` : 'Agotado')}
                            />
                        </div>

                        {/* Selector Cantidad (Visible si hay stock o es a pedido) */}
                        {stockStatus && (
                            <div className="mb-6 bg-background/40 p-3 rounded-xl border border-border flex items-center justify-between">
                                <span className="text-sm font-bold text-textSecondary flex items-center"><Tag className="w-4 h-4 mr-2" /> Cantidad:</span>
                                <div className="flex items-center gap-4 bg-surface rounded-lg p-1 border border-border">
                                    <button onClick={handleDecrement} disabled={quantity <= 1} className="p-1.5 rounded-md hover:bg-white/10 text-text disabled:opacity-30 transition-colors"><Minus className="w-4 h-4" /></button>
                                    <span className="w-6 text-center font-bold text-white">{quantity}</span>
                                    {/* 🟢 Botón + solo se bloquea si NO es a pedido y se alcanza el stock real */}
                                    <button onClick={handleIncrement} disabled={!isOrderRequest && quantity >= product.stock} className="p-1.5 rounded-md hover:bg-white/10 text-text disabled:opacity-30 transition-colors"><Plus className="w-4 h-4" /></button>
                                </div>
                            </div>
                        )}

                        <div className="space-y-4 mb-8 flex-grow">
                            <h3 className="text-xs font-bold text-textSecondary uppercase tracking-wider mb-3">Elige tu plan</h3>

                            {/* PLAN PREMIUM DISTRIBUIDOR */}
                            {priceDistributorStandard > 0 && (
                                <div
                                    onClick={handlePremiumCardClick}
                                    className={`relative rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 group/plan p-[2px] animate-heartbeat
                                        ${canBuyPremiumPrice
                                            ? 'scale-[1.02] shadow-[0_0_25px_rgba(251,191,36,0.6)] z-10 hover:scale-[1.03]'
                                            : 'hover:scale-[1.01] opacity-100 hover:shadow-[0_0_15px_rgba(251,191,36,0.3)]'
                                        }`}
                                >
                                    <span className="absolute inset-[-1000%] animate-[spin_3s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#FFD700_0%,#F59E0B_25%,#FFF8DC_50%,#F59E0B_75%,#FFD700_100%)]" />

                                    <div className={`relative h-full w-full rounded-[14px] p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 overflow-hidden backdrop-blur-xl transition-colors ${canBuyPremiumPrice ? 'bg-surface/90' : 'bg-surface/95'}`}>
                                        <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/15 to-transparent pointer-events-none"></div>

                                        <div className="flex items-center gap-4 z-10 w-full sm:w-auto">
                                            <div className="p-3 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 text-white shadow-lg shadow-orange-500/30">
                                                <Crown className="w-6 h-6 animate-pulse" />
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <p className="font-bold text-lg text-[#FFD700] drop-shadow-sm">Plan Premium</p>
                                                    <span className="text-[10px] font-bold bg-gradient-to-r from-success to-emerald-400 text-black px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
                                                        AHORRA {savingsDisplay}
                                                    </span>
                                                </div>
                                                {!canBuyPremiumPrice && (
                                                    <p className="text-[10px] text-warning flex items-center mt-1 font-bold animate-pulse">
                                                        <Sparkles className="w-3 h-3 mr-1" /> Haz clic para desbloquear 10% OFF
                                                    </p>
                                                )}
                                                {canBuyPremiumPrice && (
                                                    <p className="text-[10px] text-success flex items-center mt-1 font-bold">
                                                        <CheckCircle className="w-3 h-3 mr-1" /> Precio exclusivo aplicado
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                        <div className="text-right z-10 flex flex-row sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto mt-2 sm:mt-0 border-t sm:border-t-0 border-white/10 pt-2 sm:pt-0">
                                            <p className="text-2xl font-black text-[#FFD700] drop-shadow-sm">{displayPremiumUSD}</p>
                                            <p className="text-xs text-textSecondary sm:mt-1">~ {displayPremiumPEN}</p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* PLAN DISTRIBUIDOR ESTÁNDAR */}
                            {isAnyDistributor && !canBuyPremiumPrice && (
                                <div
                                    onClick={() => handleBuy('distribuidor_std')}
                                    className="relative rounded-2xl cursor-pointer transition-all duration-300 border border-primary/30 bg-primary/5 hover:bg-primary/10 hover:border-primary/60 hover:shadow-lg hover:shadow-primary/10 group/dist"
                                >
                                    <div className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                                        <div className="flex items-center gap-4">
                                            <div className="p-3 rounded-full bg-primary/20 text-primary">
                                                <Package className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <p className="font-bold text-lg text-primary">Plan Distribuidor</p>
                                                <p className="text-xs text-textSecondary">Precio Estándar</p>
                                            </div>
                                        </div>
                                        <div className="text-right flex flex-row sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto mt-2 sm:mt-0 border-t sm:border-t-0 border-white/10 pt-2 sm:pt-0">
                                            <p className="text-2xl font-extrabold text-primary">{formatCurrency(totalDistributorStandard, 'USD')}</p>
                                            <p className="text-xs text-textSecondary sm:mt-1">~ {formatCurrency(totalDistributorStandard, 'PEN')}</p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* PLAN CLIENTE */}
                            <div
                                onClick={() => handleBuy('client')}
                                className="relative rounded-2xl cursor-pointer transition-all duration-300 border border-border bg-background/40 hover:bg-background/60 hover:border-white/30 group/standard"
                            >
                                <div className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                                    <div className="flex items-center gap-4">
                                        <div className="p-3 rounded-full bg-border text-textSecondary group-hover/standard:text-white transition-colors">
                                            <DollarSign className="w-6 h-6" />
                                        </div>
                                        <div>
                                            <p className="font-bold text-lg text-textSecondary group-hover/standard:text-white transition-colors">Plan Cliente</p>
                                            <p className="text-xs text-textSecondary">Pago único</p>
                                        </div>
                                    </div>
                                    <div className="text-right flex flex-row sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto mt-2 sm:mt-0 border-t sm:border-t-0 border-white/10 pt-2 sm:pt-0">
                                        <p className="text-2xl font-extrabold text-textSecondary group-hover/standard:text-white transition-colors">{displayClientUSD}</p>
                                        <p className="text-xs text-textSecondary sm:mt-1">~ {displayClientPEN}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};