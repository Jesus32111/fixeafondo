import { useRef, useState, useMemo } from 'react';
import {
  ArrowRight, Zap, ShieldCheck, Clock, Users, Star, HelpCircle, ChevronDown, Play, TrendingUp, Sparkles,
  Package, Music, Tv, Film, Shield, Smartphone, Globe, Gamepad2
} from 'lucide-react';
import { CategoryCard } from '../components/CategoryCard';
import { ImageCarousel } from '../components/ImageCarousel';
import { TypewriterText } from '../components/TypewriterText';
import { useOnScreen } from '../hooks/useOnScreen';
import { Product } from '../types/product';

interface HomeProps {
  setActivePage: (page: string) => void;
  setCategoryFilter: (filter: string) => void;
  userRole: string;
  onProductSelect: (product: Product) => void;
  products: Product[];
  categories: any[]; // 🟢 Recibe las categorías dinámicas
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

const Reveal = ({ children, delay = 0 }: { children: React.ReactNode, delay?: number }) => {
  const ref = useRef<HTMLDivElement>(null);
  const isVisible = useOnScreen(ref, 0.1);

  return (
    <div
      ref={ref}
      className={`transition-all duration-1000 ease-out transform ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-20'
        }`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
};

// --- COMPONENTES UI (Stats, Features, FAQ) ---

const StatItem = ({ value, label, icon: Icon, delay }: { value: string; label: string; icon: any, delay: number }) => (
  <div className={`relative group p-4 md:p-6 rounded-2xl border border-white/5 bg-surface/30 backdrop-blur-lg overflow-hidden hover:-translate-y-2 transition-transform duration-500 animate-fadeIn`} style={{ animationDelay: `${delay}ms` }}>
    <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-xl"></div>
    <div className="relative z-10 flex flex-col items-center text-center">
      <div className="p-3 md:p-4 bg-black/40 rounded-full mb-3 border border-white/10 shadow-[0_0_15px_rgba(158,127,255,0.2)] group-hover:shadow-[0_0_25px_rgba(158,127,255,0.5)] transition-all duration-500">
        <Icon className="w-6 h-6 md:w-8 md:h-8 text-primary group-hover:text-white transition-colors" />
      </div>
      <span className="text-2xl md:text-4xl font-black text-white mb-1 tracking-tight drop-shadow-lg">{value}</span>
      <span className="text-[10px] md:text-xs text-textSecondary uppercase tracking-[0.2em] font-bold group-hover:text-primary transition-colors">{label}</span>
    </div>
  </div>
);

const FeatureCard = ({ title, desc, icon: Icon, color }: { title: string; desc: string; icon: any; color: string }) => (
  <div className="group relative h-full">
    <div className={`absolute inset-0 bg-gradient-to-r ${color} rounded-3xl opacity-0 group-hover:opacity-100 blur transition-opacity duration-500 -z-10`}></div>
    <div className="h-full bg-surface/80 backdrop-blur-xl border border-white/5 p-6 md:p-8 rounded-3xl hover:bg-black/80 transition-colors duration-500 flex flex-col shadow-2xl">
      <div className={`w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-gradient-to-br ${color} flex items-center justify-center mb-6 shadow-lg transform group-hover:scale-110 group-hover:rotate-3 transition-all duration-500`}>
        <Icon className="w-6 h-6 md:w-7 md:h-7 text-white" />
      </div>
      <h3 className="text-xl md:text-2xl font-bold text-white mb-4 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-white group-hover:to-gray-400 transition-all">
        {title}
      </h3>
      <p className="text-sm md:text-base text-textSecondary leading-relaxed group-hover:text-gray-300 transition-colors">
        {desc}
      </p>
    </div>
  </div>
);

const FaqItem = ({ question, answer }: { question: string; answer: string }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="group border-b border-white/10 last:border-0">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full py-4 md:py-6 flex justify-between items-center text-left focus:outline-none"
      >
        <span className={`text-base md:text-lg font-bold transition-colors duration-300 pr-4 ${isOpen ? 'text-primary' : 'text-white group-hover:text-primary/80'}`}>
          {question}
        </span>
        <div className={`p-2 rounded-full bg-white/5 transition-all duration-300 flex-shrink-0 ${isOpen ? 'bg-primary text-white rotate-180' : 'text-textSecondary group-hover:bg-white/10'}`}>
          <ChevronDown className="w-4 h-4 md:w-5 md:h-5" />
        </div>
      </button>
      <div className={`grid transition-all duration-500 ease-in-out ${isOpen ? 'grid-rows-[1fr] opacity-100 pb-6' : 'grid-rows-[0fr] opacity-0'}`}>
        <div className="overflow-hidden">
          <p className="text-textSecondary text-sm md:text-base leading-relaxed pl-4 border-l-2 border-primary/30">
            {answer}
          </p>
        </div>
      </div>
    </div>
  );
};

// 🟢 Se agrega default value `categories = []` para evitar crashes
export const HomePage = ({ setActivePage, setCategoryFilter, userRole, onProductSelect, products, categories = [] }: HomeProps) => {

  const trendingProducts = useMemo(() => {
    return products
      .filter(p => p.isBestSeller)
      .slice(0, 3);
  }, [products]);

  return (
    <div className="pb-0 overflow-hidden bg-background w-full">

      {/* ================= 1. HERO SECTION ================= */}
      <section className="relative w-full min-h-[950px] md:min-h-[600px] md:h-[90vh]">
        <div className="absolute inset-0 z-0">
          <ImageCarousel
            setActivePage={setActivePage}
            setCategoryFilter={setCategoryFilter}
            userRole={userRole}
            onProductSelect={onProductSelect}
          />
          <div className="absolute bottom-0 left-0 w-full h-32 md:h-64 bg-gradient-to-t from-background via-background/90 to-transparent z-10 pointer-events-none"></div>
        </div>

        <div className="hidden md:flex absolute inset-0 z-20 flex-col justify-end items-center pb-24 md:pb-32 px-4 pointer-events-none">
          <div className="pointer-events-auto animate-fadeInUp">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/40 border border-white/10 backdrop-blur-xl shadow-lg shadow-black/50">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              <span className="text-[10px] md:text-xs font-bold text-white tracking-widest uppercase">Sistema Automatizado 24/7</span>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 2. STATS BAR ================= */}
      <section className="container mx-auto px-4 mt-0 md:-mt-20 relative z-30 mb-20 md:mb-32">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-8">
          <StatItem icon={Users} value="+5k" label="Clientes" delay={0} />
          <StatItem icon={ShieldCheck} value="100%" label="Garantía" delay={100} />
          <StatItem icon={Clock} value="24/7" label="Soporte" delay={200} />
          <StatItem icon={Star} value="4.9" label="Rating" delay={300} />
        </div>
      </section>

      {/* ================= 3. FEATURES ================= */}
      <section className="container mx-auto px-4 mb-24 md:mb-40 relative">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] md:w-[800px] h-[300px] md:h-[800px] bg-primary/5 rounded-full blur-[80px] md:blur-[120px] pointer-events-none animate-pulse"></div>

        <Reveal>
          <div className="text-center mb-12 md:mb-20 px-2">
            <h2 className="text-4xl md:text-7xl font-black text-white mb-4 md:mb-6 tracking-tight">
              Streaming <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-purple-400 to-secondary animate-ctaPulseGlow">Evolucionado</span>
            </h2>
            <p className="text-base md:text-xl text-textSecondary max-w-2xl mx-auto leading-relaxed">
              Hemos redefinido la forma en que consumes entretenimiento. Más rápido, más barato y 100% seguro.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 relative z-10">
          <Reveal delay={100}>
            <FeatureCard
              title="Entrega Flash"
              desc="Nuestro bot entrega tus credenciales en menos de 30 segundos tras el pago. Sin esperas humanas."
              icon={Zap}
              color="from-yellow-400 to-orange-600"
            />
          </Reveal>
          <Reveal delay={200}>
            <FeatureCard
              title="Ahorro Masivo"
              desc="Deja de pagar precio completo. Nuestras cuentas compartidas y familiares te ahorran hasta un 70% mensual."
              icon={TrendingUp}
              color="from-primary to-indigo-600"
            />
          </Reveal>
          <Reveal delay={300}>
            <FeatureCard
              title="Garantía Blindada"
              desc="Si algo falla, lo solucionamos. Cuentas con garantía de reposición durante todo tu periodo contratado."
              icon={ShieldCheck}
              color="from-emerald-400 to-cyan-600"
            />
          </Reveal>
        </div>
      </section>

      {/* ================= 4. TRENDING NOW ================= */}
      <section className="py-16 md:py-24 bg-surface/30 border-y border-white/5 relative overflow-hidden mb-24 md:mb-32">
        <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%239C92AC\' fill-opacity=\'1\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")' }}></div>

        <div className="container mx-auto px-4 relative z-10">
          <Reveal>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 md:mb-12 gap-6">
              <div>
                <div className="flex items-center gap-2 text-yellow-400 font-bold mb-2 uppercase tracking-widest text-xs md:text-sm">
                  <Sparkles className="w-4 h-4" /> Lo más vendido
                </div>
                <h2 className="text-3xl md:text-5xl font-extrabold text-white">Tendencias de la Semana</h2>
              </div>

              <button
                onClick={() => setActivePage('products')}
                className="w-full md:w-auto group flex items-center justify-center gap-3 px-6 py-3 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 hover:border-primary/50 transition-all duration-300"
              >
                <span className="text-white font-semibold group-hover:text-primary transition-colors">Ver Catálogo Completo</span>
                <ArrowRight className="w-5 h-5 text-primary group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </Reveal>

          {trendingProducts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
              {trendingProducts.map((product, index) => {
                const IconComponent = iconMap[product.iconName] || Package;
                return (
                  <Reveal key={product.id} delay={index * 100}>
                    <div
                      onClick={() => { onProductSelect(product); }}
                      className="group cursor-pointer relative h-[400px] md:h-[500px] rounded-[2rem] overflow-hidden shadow-2xl border border-white/5 hover:border-primary/50 transition-all duration-500 hover:-translate-y-2"
                    >
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-90 group-hover:opacity-70 transition-opacity duration-500"></div>

                      <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md border border-white/10 px-3 py-1 rounded-full flex items-center gap-2">
                        <IconComponent className="w-3 h-3 text-white" />
                        <span className="text-xs font-bold text-white uppercase tracking-wider">{product.platform}</span>
                      </div>

                      <div className="absolute bottom-0 left-0 w-full p-6 md:p-8 transform transition-transform duration-500">
                        <h3 className="text-2xl md:text-3xl font-black text-white mb-2 leading-none drop-shadow-lg">{product.name}</h3>

                        <div className="h-0 group-hover:h-20 overflow-hidden transition-all duration-500 opacity-0 group-hover:opacity-100 hidden md:block">
                          <p className="text-gray-200 text-sm line-clamp-2 mb-4">{product.description}</p>
                          <div className="flex items-center gap-3 text-accent font-bold">
                            <span>¡Consíguelo Ahora!</span>
                            <ArrowRight className="w-4 h-4" />
                          </div>
                        </div>

                        <div className="flex items-end justify-between mt-2 md:mt-0 md:group-hover:border-t md:group-hover:border-white/10 md:group-hover:pt-4 transition-all">
                          <div className="flex flex-col">
                            <span className="text-xs md:text-sm text-gray-400 line-through">USD ${product.priceStandard}</span>
                            <span className="text-xl md:text-2xl font-bold text-white">USD ${product.pricePremium}</span>
                          </div>
                          <div className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-white text-black flex items-center justify-center hover:scale-110 transition-transform shadow-[0_0_20px_rgba(255,255,255,0.3)]">
                            <Play className="w-4 h-4 md:w-5 md:h-5 fill-current ml-1" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-10 text-textSecondary">
              <p>No hay productos destacados esta semana.</p>
            </div>
          )}
        </div>
      </section>

      {/* ================= 5. CATEGORÍAS (Dinámicas) ================= */}
      <section className="container mx-auto px-4 mb-24 md:mb-40">
        <Reveal>
          <div className="text-center mb-10 md:mb-16">
            <TypewriterText
              text="Tu Universo de Streaming"
              delay={80}
              className="text-3xl md:text-6xl font-black text-white mb-4 md:mb-6"
            />
            <div className="w-16 md:w-24 h-1 bg-gradient-to-r from-primary to-secondary mx-auto rounded-full"></div>
          </div>
        </Reveal>

        {/* 🟢 Renderizado de Categorías Dinámicas con protección */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          {(categories || []).map((category, index) => {
            // Mapeamos el objeto de BD al formato que espera CategoryCard si es necesario
            // CategoryCard espera: { id, name, logoUrl }
            // La DB nos da: { id, name, logo_url }
            const mappedCat = {
              id: category.id,
              name: category.name,
              logoUrl: category.logo_url || category.logoUrl // Compatibilidad
            };

            return (
              <CategoryCard
                key={mappedCat.id}
                category={mappedCat}
                index={index}
                onClick={() => {
                  setCategoryFilter(mappedCat.name);
                  setActivePage('products');
                }}
              />
            );
          })}
        </div>
      </section>

      {/* ================= 6. FINAL CTA & FAQ ================= */}
      <section className="container mx-auto px-4 pb-12 md:pb-20">
        <Reveal>
          <div className="relative rounded-[2rem] md:rounded-[3rem] overflow-hidden border border-white/10 bg-surface/30 backdrop-blur-3xl">
            <div className="absolute top-0 right-0 w-[200px] md:w-[500px] h-[200px] md:h-[500px] bg-primary/20 blur-[80px] md:blur-[120px] rounded-full pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-[200px] md:w-[400px] h-[200px] md:h-[400px] bg-secondary/20 blur-[80px] md:blur-[100px] rounded-full pointer-events-none"></div>

            <div className="grid lg:grid-cols-2 relative z-10">
              <div className="p-8 md:p-16 flex flex-col justify-center border-b lg:border-b-0 lg:border-r border-white/5">
                <div className="inline-flex items-center gap-2 text-accent font-bold uppercase tracking-widest text-xs md:text-sm mb-4 md:mb-6">
                  <HelpCircle className="w-4 h-4 md:w-5 md:h-5" /> Soporte 24/7
                </div>
                <h2 className="text-3xl md:text-6xl font-black text-white mb-4 md:mb-8 leading-[1] md:leading-[0.9]">
                  ¿Listo para el <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">Siguiente Nivel?</span>
                </h2>
                <p className="text-base md:text-xl text-textSecondary mb-8 md:mb-10 max-w-md">
                  Únete a más de 5,000 usuarios que ya ahorran dinero mientras disfrutan del mejor contenido.
                </p>

                <div className="flex flex-col sm:flex-row gap-4">
                  <button
                    onClick={() => setActivePage('products')}
                    className="w-full sm:w-auto px-8 py-4 bg-white text-black text-lg font-bold rounded-2xl hover:bg-gray-200 hover:scale-105 transition-all shadow-[0_0_30px_rgba(255,255,255,0.2)] text-center"
                  >
                    Comenzar Ahora
                  </button>
                  <button className="w-full sm:w-auto px-8 py-4 bg-white/5 border border-white/10 text-white text-lg font-bold rounded-2xl hover:bg-white/10 transition-all backdrop-blur-md text-center">
                    Ver Planes
                  </button>
                </div>
              </div>

              <div className="p-6 md:p-16 bg-black/20">
                <h3 className="text-xl md:text-2xl font-bold text-white mb-6 md:mb-8 flex items-center gap-3">
                  <Sparkles className="w-5 h-5 md:w-6 md:h-6 text-yellow-400" /> Preguntas Frecuentes
                </h3>
                <div className="space-y-2">
                  <FaqItem question="¿La entrega es inmediata?" answer="¡Sí! Nuestro sistema automatizado procesa tu pedido y envía las credenciales a tu correo o panel de usuario en cuestión de segundos tras confirmar el pago." />
                  <FaqItem question="¿Qué pasa si la cuenta falla?" answer="Tienes Garantía Total. Si ocurre algún inconveniente durante tu periodo contratado, te reponemos la cuenta o solucionamos el problema en tiempo récord." />
                  <FaqItem question="¿Son cuentas originales?" answer="Absolutamente. Son suscripciones legales gestionadas a través de planes familiares o corporativos para ofrecerte el mejor precio del mercado." />
                  <FaqItem question="¿Puedo usarla en mi Smart TV?" answer="Depende del plan. El plan Estándar suele ser para 1 dispositivo móvil/PC, mientras que el Premium 4K permite Smart TVs. Revisa los detalles de cada producto." />
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
};