import React from 'react';
import { Product } from '../types/product';
import {
    Tag, Clock, ShoppingCart, Star,
    // Iconos para mapear dinámicamente
    Package, Music, Tv, Film, Shield, Smartphone, Globe, Gamepad2
} from 'lucide-react';
import { formatCurrency } from '../utils/currency';

interface ProductCardProps {
    product: Product;
    userRole: string; // 🔑 Reemplazamos 'isPremium' por el rol del usuario
    onClick: () => void;
}

const iconMap: Record<string, React.ElementType> = {
    'Package': Package,
    'Music': Music,
    'Tv': Tv,
    'Film': Film,
    'Shield': Shield,
    'Smartphone': Smartphone,
    'Globe': Globe,
    'Game': Gamepad2,
    'default': Package
};

export const ProductCard: React.FC<ProductCardProps> = ({ product, userRole, onClick }) => {

    // --- 1. Definición de Precios Base ---
    const standardPrice = product.priceStandard || 0;
    const distributorPrice = product.pricePremium || 0; // Precio Premium del producto = Precio Distribuidor
    // 🔑 Precio Distribuidor Premium: 10% de descuento sobre el precio distribuidor
    const distributorPremiumPrice = distributorPrice * 0.90;

    // --- 2. Lógica de Roles ---
    const isGuest = userRole === 'Invitado' || !userRole;
    const isStandardUser = userRole === 'Usuario'; // 👈 Nuestro foco de cambio
    // Consideramos Admin y Proveedor como Distribuidores para fines de precio
    const isDistributor = userRole === 'distribuidor' || userRole === 'proveedor' || userRole === 'Admin';

    // --- 3. Determinación de Precios a Mostrar ---
    let mainDisplayPrice: number; // El precio principal (USD/PEN grandes)
    let secondaryDisplayPrice: number | null = null; // El precio de referencia (Línea superior)
    let secondaryPriceLabel = ''; // Etiqueta para el precio de referencia
    let mainPriceLabel = ''; // Etiqueta para el precio principal

    // El precio de referencia es el "Precio Cliente"
    const clientPrice = standardPrice;

    if (isGuest) {
        // 1. Invitado: Solo Precio Estándar (Principal)
        mainDisplayPrice = clientPrice;
        secondaryDisplayPrice = null;
        mainPriceLabel = 'Precio Estándar';
    } else if (isStandardUser) {
        // 2. Usuario Estándar: Muestra Distribuidor (principal) y Cliente (referencia)
        mainDisplayPrice = distributorPrice;
        secondaryDisplayPrice = clientPrice;
        secondaryPriceLabel = 'Precio Cliente';
        mainPriceLabel = 'Precio distribuidor';
    } else if (isDistributor) {
        // 3. Distribuidor: Muestra Distribuidor Premium (principal) y Distribuidor (referencia)
        mainDisplayPrice = distributorPremiumPrice;
        secondaryDisplayPrice = distributorPrice;
        secondaryPriceLabel = 'Tu Precio Distribuidor';
        mainPriceLabel = 'Tu Precio Premium'; // Nueva etiqueta para el rol superior
    } else {
        // Fallback
        mainDisplayPrice = clientPrice;
        mainPriceLabel = 'Precio';
    }

    // --- 4. Formateo de Moneda ---
    const mainPriceUSD = formatCurrency(mainDisplayPrice, 'USD');
    const mainPricePEN = formatCurrency(mainDisplayPrice, 'PEN');

    const secondaryPriceUSD = secondaryDisplayPrice ? formatCurrency(secondaryDisplayPrice, 'USD') : null;
    const secondaryPricePEN = secondaryDisplayPrice ? formatCurrency(secondaryDisplayPrice, 'PEN') : null;

    // --- 5. Lógica de Stock y Componentes ---
    // 🟢 Verificamos si el producto es "A pedido"
    const isOrderRequest = product.delivery === 'A pedido';

    // 🟢 FIX: Solo está agotado si NO es a pedido Y el stock es 0
    const isOutOfStock = !isOrderRequest && product.stock === 0;
    const isLowStock = !isOrderRequest && product.stock > 0 && product.stock < 10;

    // 🟢 FIX: Barra de progreso y colores para "A pedido"
    const stockPercent = isOrderRequest ? 100 : Math.min((product.stock / 50) * 100, 100);

    const stockColor = isOrderRequest
        ? 'bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.6)]' // Azul brillante para pedidos
        : (isOutOfStock ? 'bg-error' : isLowStock ? 'bg-warning' : 'bg-success');

    const IconComponent = iconMap[product.iconName] || iconMap['default'];

    const handleClick = () => {
        if (isOutOfStock) {
            alert('Producto agotado. ¡Vuelve pronto!');
        } else {
            onClick();
        }
    };

    const isDistributorPremiumPrice = isDistributor; // Usado para el estilo llamativo (Premium)

    // 🟢 CORRECCIÓN: Definir la variable faltante
    const isDiscountedBadge = product.isOffer;

    return (
        <div
            className={`relative rounded-2xl overflow-hidden cursor-pointer group
             transition-all duration-500 hover:-translate-y-2
             ${isOutOfStock ? 'opacity-60 grayscale pointer-events-none' : ''}`}
            onClick={handleClick}
        >
            {/* Borde RGB (Hover) */}
            <span className="absolute inset-[-1000%] bg-[conic-gradient(from_90deg_at_50%_50%,#FF0000_0%,#FFFF00_16%,#00FF00_33%,#00FFFF_50%,#0000FF_66%,#FF00FF_83%,#FF0000_100%)] opacity-0 group-hover:opacity-100 animate-[spin_2s_linear_infinite] transition-opacity duration-500" />

            {/* Contenedor Principal */}
            <div className="relative h-full bg-surface rounded-[14px] m-[2px] overflow-hidden border border-border group-hover:border-transparent transition-colors">

                {/* IMAGEN DE FONDO */}
                <div className="h-56 overflow-hidden relative">
                    <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                        loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-transparent to-transparent opacity-60" />

                    {/* Badges Flotantes */}
                    <div className="absolute top-3 left-3 flex flex-col gap-2">
                        <span className="inline-flex items-center px-2 py-1 rounded-md bg-black/60 backdrop-blur-md border border-white/10 text-xs font-bold text-white">
                            <IconComponent className="w-3 h-3 mr-1 text-primary" />
                            {product.platform}
                        </span>

                        {/* 🟢 BADGE "MÁS VENDIDO" activado por el "Rayo" (isOffer) */}
                        {product.isOffer && (
                            <span className="inline-flex items-center px-2 py-1 rounded-md bg-primary/90 backdrop-blur-md border border-white/10 text-xs font-bold text-white shadow-lg animate-pulse">
                                <Star className="w-3 h-3 mr-1 fill-white" />
                                MÁS VENDIDO
                            </span>
                        )}
                    </div>

                    <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/80 to-transparent opacity-80 group-hover:opacity-90 transition-opacity duration-300" />
                </div>

                {/* CONTENIDO */}
                <div className="relative p-5 -mt-20">
                    <h3 className="text-xl font-extrabold text-white mb-1 leading-tight drop-shadow-lg group-hover:text-primary transition-colors">
                        {product.name}
                    </h3>

                    <div className="flex items-center text-xs text-textSecondary mb-4 space-x-3">
                        <span className="flex items-center bg-black/30 px-2 py-0.5 rounded border border-white/5">
                            <Clock className="w-3 h-3 mr-1" /> {product.duration}
                        </span>
                        <span className="flex items-center bg-black/30 px-2 py-0.5 rounded border border-white/5">
                            <Tag className="w-3 h-3 mr-1" /> {product.type}
                        </span>
                    </div>

                    <div className="mb-5">
                        <div className="flex justify-between items-end mb-1">
                            {/* 🟢 Etiquetas dinámicas */}
                            <span className={`text-[10px] font-bold uppercase ${isOrderRequest ? 'text-blue-400' : isLowStock ? 'text-warning' : 'text-textSecondary'}`}>
                                {isOrderRequest
                                    ? 'Disponible Bajo Pedido'
                                    : (isOutOfStock ? 'Agotado' : isLowStock ? '¡Últimas unidades!' : 'Stock Disponible')}
                            </span>
                            {/* 🟢 Stock visual */}
                            <span className={`text-[10px] ${isOrderRequest ? 'text-blue-400 font-bold' : 'text-textSecondary'}`}>
                                {isOrderRequest ? '∞ Ilimitado' : `${product.stock} disp.`}
                            </span>
                        </div>
                        <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                            <div
                                className={`h-full ${stockColor} shadow-[0_0_10px_currentColor] transition-all duration-500`}
                                style={{ width: `${stockPercent}%` }}
                            />
                        </div>
                    </div>

                    <div className="flex items-end justify-between">
                        <div className="flex flex-col">

                            {/* 🔑 PRECIO SECUNDARIO (Referencia - Arriba) - ESTILIZADO EN AZUL CLARO */}
                            {(isStandardUser || isDistributor) && secondaryPriceUSD && (
                                <p className={`text-xs mb-1 font-bold ${isStandardUser
                                    ? 'text-sky-400 drop-shadow-[0_0_5px_rgba(56,189,248,0.5)]' // 🟢 Azul claro con estilo neón
                                    : 'text-white opacity-80'
                                    }`}>
                                    {secondaryPriceLabel}: {secondaryPriceUSD} ({secondaryPricePEN})
                                </p>
                            )}

                            {/* 🔑 LÍNEA MEDIA (Etiqueta Principal) */}
                            <span className={`text-base font-extrabold tracking-widest uppercase mb-1 drop-shadow-lg 
                                ${isDistributorPremiumPrice
                                    ? 'text-primary' // Color primario para Distribuidor Premium
                                    : isStandardUser
                                        ? 'text-yellow-400' // Mantenemos amarillo para el precio principal del usuario
                                        : 'text-white'
                                }`}>
                                {mainPriceLabel}
                            </span>

                            {/* 🔑 PRECIOS GRANDES (USD Grande y PEN pequeño a la derecha) */}
                            <div className="flex items-baseline space-x-2">
                                {/* USD GRANDE */}
                                <span className={`text-3xl font-black leading-none 
                                    ${isDistributorPremiumPrice
                                        ? 'text-accent drop-shadow-[0_0_10px_rgba(244,114,182,0.6)] animate-pulse-slow' // Distribuidor Premium (Pink, Animación Fuerte)
                                        : isStandardUser
                                            ? 'text-yellow-400 drop-shadow-[0_0_8px_rgba(252,211,77,0.5)] animate-pulse' // Usuario Estándar (Amarillo)
                                            : isDiscountedBadge // 🟢 AHORA SÍ ESTÁ DEFINIDO
                                                ? 'text-accent drop-shadow-[0_0_8px_rgba(244,114,182,0.4)]' // Descuento General (Pink)
                                                : 'text-white'
                                    }`}
                                >
                                    {mainPriceUSD}
                                </span>
                                {/* PEN PEQUEÑO A LA DERECHA */}
                                <span className="text-sm font-bold text-textSecondary leading-none">
                                    ({mainPricePEN})
                                </span>
                            </div>

                        </div>

                        <button className="w-12 h-12 group-hover:w-28 rounded-xl bg-primary text-white flex items-center justify-center shadow-lg shadow-primary/30 transition-all duration-300 overflow-hidden relative">
                            <ShoppingCart className="w-5 h-5 absolute transition-all duration-300 group-hover:opacity-0 group-hover:scale-50" />
                            <span className="text-xs font-bold uppercase opacity-0 group-hover:opacity-100 transition-all duration-300 whitespace-nowrap translate-y-4 group-hover:translate-y-0">
                                Comprar
                            </span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};