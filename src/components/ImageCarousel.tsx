import React, { useState, useEffect } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Play, Star, Loader2, Zap } from 'lucide-react';
import { formatCurrency } from '../utils/currency';

interface ImageCarouselProps {
  setActivePage: (page: string) => void;
  setCategoryFilter: (filter: string) => void;
  userRole: string;
  onProductSelect: (product: any) => void;
}

// --- 1. DEFINICIÓN DE DATOS POR DEFECTO (Fallback) ---
const defaultSlides = [
  {
    id: 1,
    url: '/Netflix.mp4',
    type: 'video',
    alt: 'Netflix Preview',
    name: 'Netflix Premium',
    description: 'Disfruta de tus series favoritas en 4K UHD sin interrupciones.',
    logoUrl: '/icono1.png',
    priceStandard: 4.00,
    pricePremium: 3.00
  },
  {
    id: 2,
    url: '/Hbo.mp4',
    type: 'video',
    alt: 'HBO Max Preview',
    name: 'HBO Max',
    description: 'Estrenos exclusivos de Warner Bros, DC y más.',
    logoUrl: '/icono2.png',
    priceStandard: 3.50,
    pricePremium: 2.50
  },
  {
    id: 3,
    url: '/disney.mp4',
    type: 'video',
    alt: 'Disney+ Preview',
    name: 'Disney Plus',
    description: 'Las mejores historias de Disney, Pixar, Marvel y Star Wars.',
    logoUrl: '/icono4.png',
    priceStandard: 3.50,
    pricePremium: 2.50
  },
  {
    id: 4,
    url: '/amazon.mp4',
    type: 'video',
    alt: 'Prime Video Preview',
    name: 'Amazon Prime Video',
    description: 'Series originales y películas de éxito mundial.',
    logoUrl: '/icono5.png',
    priceStandard: 3.00,
    pricePremium: 2.00
  },
  {
    id: 5,
    url: '/crunchy.mp4',
    type: 'video',
    alt: 'Crunchyroll Preview',
    name: 'Crunchyroll',
    description: 'El catálogo de anime más grande del mundo.',
    logoUrl: '/icono7.png',
    priceStandard: 3.00,
    pricePremium: 2.00
  },
  {
    id: 6,
    url: '/youtube.mp4',
    type: 'video',
    alt: 'Youtube Premium Preview',
    name: 'YouTube Premium',
    description: 'Videos sin anuncios y música en segundo plano.',
    logoUrl: '/icono3.png',
    priceStandard: 2.50,
    pricePremium: 1.50
  }
];

// 🔑 URL del Backend
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

// --- 2. COMPONENTE DE FONDO ---
const MediaRenderer = ({ slide, isCurrent }: { slide: any, isCurrent: boolean }) => {
  const baseClasses = `absolute inset-0 w-full h-full object-cover transition-opacity duration-[2500ms] ease-in-out 
    ${isCurrent ? 'opacity-100 z-10' : 'opacity-0 z-0'}`;

  const mediaStyle = {
    filter: 'brightness(0.3) blur(4px)',
    transform: 'scale(1.05)'
  };

  if (slide.type === 'video') {
    return (
      <video
        src={slide.url}
        title={slide.alt}
        className={baseClasses}
        autoPlay
        loop
        muted
        playsInline
        style={mediaStyle}
      />
    );
  }

  return (
    <img
      src={slide.url}
      alt={slide.alt}
      className={baseClasses}
      style={mediaStyle}
    />
  );
};

export const ImageCarousel = ({ setActivePage, setCategoryFilter, userRole, onProductSelect }: ImageCarouselProps) => {
  const [slides, setSlides] = useState<any[]>(defaultSlides);
  const [cardIndex, setCardIndex] = useState(0);
  const [bgIndex, setBgIndex] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasRealProducts, setHasRealProducts] = useState(false);

  // 🔑 CARGAR TENDENCIAS
  useEffect(() => {
    const fetchTrending = async () => {
      try {
        const res = await fetch(`${API_URL}/products/trending-carousel`);
        if (res.ok) {
          const products = await res.json();
          if (products.length > 0) {
            const mappedSlides = products.map((p: any) => ({
              ...p,
              id: p.id,
              url: p.imageUrl,
              type: 'image',
              alt: p.name,
              name: p.name,
              description: p.description || 'El mejor entretenimiento al mejor precio.',
              platform: p.platform,
              logoUrl: p.imageUrl,
              priceStandard: p.priceStandard,
              pricePremium: p.pricePremium
            }));
            setSlides(mappedSlides);
            setHasRealProducts(true);
            setCardIndex(0);
          }
        }
      } catch (e) {
        console.error("Error loading carousel:", e);
      } finally {
        setIsLoaded(true);
      }
    };
    fetchTrending();
  }, []);

  // Rotaciones
  useEffect(() => {
    const interval = setInterval(() => setCardIndex((prev) => (prev + 1) % slides.length), 11000);
    return () => clearInterval(interval);
  }, [slides.length]);

  useEffect(() => {
    const interval = setInterval(() => setBgIndex((prev) => (prev + 1) % defaultSlides.length), 8000);
    return () => clearInterval(interval);
  }, []);

  const nextCard = () => setCardIndex((prev) => (prev + 1) % slides.length);
  const prevCard = () => setCardIndex((prev) => (prev - 1 + slides.length) % slides.length);

  const currentCard = slides[cardIndex];

  // 🟢 LÓGICA DE PRECIO VISUAL
  const getPriceDisplay = () => {
    const isPremiumRole = userRole === 'Distribuidor Premium' || userRole === 'Admin' || userRole === 'proveedor';
    const isDistributor = userRole === 'distribuidor';

    const standard = currentCard.priceStandard || 0;
    const premiumBase = currentCard.pricePremium || 0;

    let finalPrice = standard;
    let label = "Precio Estándar";

    if (isPremiumRole) {
      finalPrice = premiumBase * 0.9; // 10% OFF
      label = "Precio Premium";
    } else if (isDistributor) {
      finalPrice = premiumBase;
      label = "Precio Distribuidor";
    }

    return {
      usd: formatCurrency(finalPrice, 'USD'),
      pen: formatCurrency(finalPrice, 'PEN'),
      label,
      isOffer: isPremiumRole || isDistributor
    };
  };

  const priceData = getPriceDisplay();

  // 🟢 HANDLER PARA LA TARJETA (Abre el modal del producto específico)
  const handleCardClick = () => {
    if (hasRealProducts) {
      setActivePage('products');
      setTimeout(() => {
        onProductSelect(currentCard);
      }, 50);
    } else {
      if (currentCard.platform) setCategoryFilter(currentCard.platform);
      setActivePage('products');
    }
  };

  // 🟢 HANDLER PARA EL BOTÓN (Va a productos y muestra TODO el catálogo)
  const handleButtonClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCategoryFilter(''); // Limpia el filtro para mostrar todo
    setActivePage('products');
  };

  if (!isLoaded) return <div className="h-[750px] bg-black flex items-center justify-center"><Loader2 className="animate-spin text-primary w-10 h-10" /></div>;

  return (
    <div className="relative w-full min-h-[850px] md:min-h-[750px] md:h-[750px] overflow-hidden bg-background group/carousel">

      {/* 1. FONDO (Siempre usa los videos por defecto) */}
      <div className="absolute inset-0 w-full h-full pointer-events-none fixed-bg">
        {defaultSlides.map((slide, index) => (
          <MediaRenderer key={`bg-${slide.id}`} slide={slide} isCurrent={index === bgIndex} />
        ))}
      </div>

      <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-black/50 to-transparent z-10 pointer-events-none"></div>
      <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-transparent to-black/70 z-10 pointer-events-none"></div>

      {/* 2. CONTENIDO PRINCIPAL */}
      <div className="absolute inset-0 z-20 container mx-auto px-6 md:px-12 flex flex-col md:flex-row items-center justify-start md:justify-center pt-24 md:pt-0 gap-6 md:gap-16">

        {/* --- TEXTO IZQUIERDA (ESTÁTICO) --- */}
        <div className="order-1 md:order-2 flex-1 max-w-3xl text-center md:text-right animate-fadeInRight z-30">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-md mb-4 md:mb-6 shadow-lg">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
            </span>
            <span className="text-[10px] md:text-xs font-bold text-white tracking-widest uppercase">
              Sistema Automatizado 24/7
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-6xl font-black text-white leading-[0.95] tracking-tighter mb-4 md:mb-6 drop-shadow-2xl">
            TU ENTRETENIMIENTO<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-purple-300 to-secondary animate-pulse">
              A OTRO NIVEL
            </span>
          </h1>

          <p className="text-sm md:text-xl text-gray-200 mb-6 md:mb-10 max-w-xl ml-auto leading-relaxed font-light drop-shadow-md text-right">
            Accede a las mejores plataformas de streaming del mercado. Garantía total, soporte inmediato y precios que no podrás creer
          </p>

          <div className="max-w-xl ml-auto flex flex-col sm:flex-row gap-3 md:gap-4 justify-center items-center mb-6 md:mb-0">
            <button
              onClick={handleButtonClick} // 🟢 Usa el nuevo handler
              className="w-full sm:w-auto group relative overflow-hidden bg-primary text-white text-base md:text-lg font-bold py-3 md:py-4 px-10 md:px-12 rounded-full shadow-[0_0_40px_rgba(124,58,237,0.5)] transition-all hover:scale-105"
            >
              <span className="relative z-10 flex items-center justify-center gap-2">
                {hasRealProducts ? 'Comprar Ahora' : 'Ver productos'} <ArrowRight className="w-5 h-5" />
              </span>
            </button>
          </div>
        </div>

        {/* --- TARJETA (CARD) --- */}
        <div
          key={cardIndex}
          onClick={handleCardClick} // 🟢 Click en tarjeta abre detalle
          className="order-2 md:order-1 relative w-[240px] h-[340px] sm:w-[280px] sm:h-[380px] md:w-80 md:h-[420px] group/card animate-fadeInLeft z-20 pb-4 md:pb-0 cursor-pointer hover:scale-[1.02] transition-transform duration-300"
        >
          {/* 🟢 Borde RGB Animado */}
          <div className="relative h-full w-full rounded-2xl overflow-hidden p-[3px] shadow-2xl">

            <span className="absolute inset-[-1000%] animate-[spin_1s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#FF0000_0%,#FFFF00_16%,#00FF00_33%,#00FFFF_50%,#0000FF_66%,#FF00FF_83%,#FF0000_100%)]" />

            <div className="relative h-full w-full bg-[#0F0F0F] rounded-[13px] overflow-hidden border border-white/10">

              {currentCard.type === 'video' ? (
                <video src={currentCard.url} className="absolute inset-0 w-full h-full object-cover opacity-90" autoPlay loop muted playsInline />
              ) : (
                <img src={currentCard.url} alt={currentCard.name} className="absolute inset-0 w-full h-full object-cover opacity-90 transition-transform duration-700 group-hover/card:scale-110" />
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent"></div>

              <div className="absolute bottom-0 left-0 w-full p-6 md:p-8">
                <div className="absolute top-4 right-4">
                  {priceData.isOffer ? (
                    <span className="bg-accent/90 text-white text-[9px] md:text-[10px] font-bold px-2 py-1 rounded backdrop-blur-md shadow-lg uppercase tracking-wider animate-pulse flex items-center gap-1">
                      <Zap size={10} fill="white" /> Oferta
                    </span>
                  ) : (
                    <span className="bg-primary/90 text-white text-[9px] md:text-[10px] font-bold px-2 py-1 rounded backdrop-blur-md shadow-lg uppercase tracking-wider">
                      Más Vendido
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 mb-3">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={14} className="fill-yellow-400 text-yellow-400 drop-shadow-sm" />
                  ))}
                </div>

                <h3 className="text-2xl md:text-4xl font-black text-white mb-4 drop-shadow-lg leading-none tracking-tight uppercase italic">
                  {currentCard.name}
                </h3>

                {(hasRealProducts || currentCard.priceStandard) && (
                  <div className="mt-2 pt-4 border-t border-white/20">
                    <p className="text-[10px] text-gray-300 uppercase tracking-wider font-bold mb-1">{priceData.label}</p>
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl font-black text-yellow-400 drop-shadow-[0_2px_10px_rgba(250,204,21,0.6)] leading-none">
                        {priceData.usd}
                      </span>
                      <span className="text-sm font-bold text-white/70">
                        ({priceData.pen})
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* 3. CONTROLES */}
      <button onClick={prevCard} className="absolute left-2 md:left-8 top-1/2 -translate-y-1/2 z-30 p-3 rounded-full border border-white/10 bg-black/20 hover:bg-primary/80 text-white transition-all backdrop-blur-md hidden md:block">
        <ChevronLeft className="w-6 h-6" />
      </button>
      <button onClick={nextCard} className="absolute right-2 md:right-8 top-1/2 -translate-y-1/2 z-30 p-3 rounded-full border border-white/10 bg-black/20 hover:bg-primary/80 text-white transition-all backdrop-blur-md hidden md:block">
        <ChevronRight className="w-6 h-6" />
      </button>

      <div className="absolute bottom-4 w-full z-30 flex justify-center gap-3">
        {slides.map((_, index) => (
          <button key={index} onClick={() => setCardIndex(index)} className={`h-1.5 rounded-full transition-all duration-500 ${index === cardIndex ? 'bg-white w-8 shadow-[0_0_15px_rgba(255,255,255,0.8)]' : 'bg-white/30 w-2 hover:bg-white/60'}`} />
        ))}
      </div>

      <style>{`
        .animate-fadeInLeft { animation: fadeInLeft 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-fadeInRight { animation: fadeInRight 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        @keyframes fadeInLeft { from { opacity: 0; transform: translateX(-20px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes fadeInRight { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }
      `}</style>
    </div>
  );
};