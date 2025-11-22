import { useState, useMemo } from 'react';
import { Search, Filter, Sparkles, Package, X, Menu, Zap, Layers, AlertCircle } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { Product } from '../types/product';

interface ProductsProps {
    categoryFilter: string;
    setCategoryFilter: (category: string) => void;
    onProductSelect: (product: Product) => void;
    onOpenCreationModal: () => void;
    userRole: string;
    userId: number;
    products: Product[];
    isLoading: boolean;
    categories: any[]; // 🟢 Recibe las categorías dinámicas
}

// --- ESTILOS ANIMADOS E INYECCIÓN CSS ---
const animatedStyles = `
@keyframes float {
    0% { transform: translate(0px, 0px) scale(1); }
    33% { transform: translate(30px, -50px) scale(1.1); }
    66% { transform: translate(-20px, 20px) scale(0.9); }
    100% { transform: translate(0px, 0px) scale(1); }
}

.animate-float-slow { animation: float 7s ease-in-out infinite; }
.animate-float-medium { animation: float 5s ease-in-out infinite; animation-delay: 1s; }
.animate-float-fast { animation: float 4s ease-in-out infinite; animation-delay: 2s; }

@keyframes fadeInUp {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
}
.animate-fadeInUp { animation: fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }

.custom-scrollbar::-webkit-scrollbar { width: 4px; }
.custom-scrollbar::-webkit-scrollbar-track { background: rgba(255,255,255,0.02); }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.2); }

.premium-glass {
    background: linear-gradient(145deg, rgba(30, 30, 30, 0.7) 0%, rgba(20, 20, 20, 0.4) 100%);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border: 1px solid rgba(255, 255, 255, 0.08);
    box-shadow: 
        0 4px 24px -1px rgba(0, 0, 0, 0.2),
        inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

.glass-panel {
    background: rgba(20, 20, 20, 0.6);
    backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 255, 255, 0.08);
}
`;

const ProductSkeleton = () => (
    <div className="relative h-full bg-surface/40 rounded-2xl overflow-hidden border border-white/5 animate-pulse">
        <div className="h-56 bg-white/5" />
        <div className="p-5 space-y-3">
            <div className="h-6 bg-white/10 rounded w-3/4" />
            <div className="flex gap-2">
                <div className="h-4 bg-white/10 rounded w-16" />
                <div className="h-4 bg-white/10 rounded w-16" />
            </div>
            <div className="space-y-2 pt-2">
                <div className="h-3 bg-white/5 rounded w-full" />
                <div className="h-3 bg-white/5 rounded w-5/6" />
            </div>
            <div className="flex justify-between items-end pt-4">
                <div className="h-8 bg-white/10 rounded w-24" />
                <div className="h-10 bg-white/10 rounded-xl w-12" />
            </div>
        </div>
    </div>
);

const CategoryItem = ({
    name,
    isActive,
    onClick,
    iconUrl
}: {
    name: string,
    isActive: boolean,
    onClick: () => void,
    iconUrl?: string
}) => (
    <button
        onClick={onClick}
        className={`w-full flex items-center justify-between p-3.5 rounded-2xl transition-all duration-300 group relative overflow-hidden mb-1.5
        ${isActive
                ? 'bg-primary/15 border border-primary/30 text-white shadow-[0_4px_15px_rgba(0,0,0,0.1)]'
                : 'bg-transparent border border-transparent hover:bg-white/5 hover:border-white/5 text-gray-400 hover:text-gray-100'
            }`}
    >
        <div className={`absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-6 rounded-r-full bg-primary transition-all duration-300 ${isActive ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-2'}`} />

        <div className="flex items-center gap-3.5 relative z-10 pl-2">
            {iconUrl ? (
                <div className={`relative p-1 rounded-lg transition-all duration-300 ${isActive ? 'bg-white/10' : 'bg-transparent'}`}>
                    <img src={iconUrl} alt={name} className={`w-5 h-5 object-contain transition-transform duration-300 ${isActive ? 'scale-110 drop-shadow' : 'grayscale group-hover:grayscale-0'}`} />
                </div>
            ) : (
                <div className={`p-1.5 rounded-lg transition-colors ${isActive ? 'bg-primary text-white' : 'bg-white/5 group-hover:bg-white/10'}`}>
                    <Layers className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-gray-400 group-hover:text-white'}`} />
                </div>
            )}

            <span className={`text-sm font-medium tracking-wide transition-all ${isActive ? 'text-white font-semibold translate-x-0.5' : ''}`}>
                {name || 'Todo el Catálogo'}
            </span>
        </div>

        {isActive && (
            <Sparkles className="w-3.5 h-3.5 text-primary animate-pulse mr-1" />
        )}
    </button>
);

export const ProductsPage = ({
    categoryFilter,
    setCategoryFilter,
    onProductSelect,
    userRole,
    userId,
    products,
    isLoading,
    categories // 🟢 Usamos la prop
}: ProductsProps) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);

    const filteredSubscriptions = useMemo(() => {
        const filtered = products.filter(sub => {
            let matchesCategory = true;

            if (categoryFilter === 'mis_productos') {
                matchesCategory = sub.creatorUserId === userId;
            } else if (categoryFilter) {
                matchesCategory = sub.platform === categoryFilter;
            }

            const matchesSearch = sub.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                sub.platform.toLowerCase().includes(searchQuery.toLowerCase());

            const isAvailable = sub.delivery === 'A pedido' || sub.stock > 0;

            return matchesCategory && matchesSearch && isAvailable;
        });

        return filtered.sort((a, b) => {
            if (a.isOffer && !b.isOffer) return -1;
            if (!a.isOffer && b.isOffer) return 1;
            return 0;
        });

    }, [searchQuery, categoryFilter, products, userId]);

    const canSeeCreatorTools = userRole === 'Admin' || userRole === 'proveedor' || userRole === 'distribuidor';

    const handleCategoryClick = (catName: string) => {
        setCategoryFilter(catName);
        setIsMobileFiltersOpen(false);
    };

    return (
        <div className="relative min-h-screen w-full overflow-hidden bg-background font-sans">
            <style>{animatedStyles}</style>

            <div className="fixed inset-0 z-0 pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-primary/10 rounded-full blur-[100px] animate-float-slow" />
                <div className="absolute top-[20%] right-[-10%] w-[40vw] h-[40vw] bg-secondary/10 rounded-full blur-[120px] animate-float-medium" />
                <div className="absolute bottom-[-10%] left-[20%] w-[60vw] h-[60vw] bg-accent/5 rounded-full blur-[100px] animate-float-fast" />
                <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'url("https://grainy-gradients.vercel.app/noise.svg")' }}></div>
            </div>

            <div className="container mx-auto px-4 py-8 md:py-12 relative z-10">

                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-10 gap-6 animate-fadeInUp">
                    <div className="relative">
                        <h1 className="text-4xl md:text-6xl font-black text-white mb-3 tracking-tight flex items-center gap-3 drop-shadow-2xl">
                            <span className="bg-clip-text text-transparent bg-gradient-to-r from-white via-white to-gray-400">
                                Catálogo de
                            </span>
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-purple-400 to-secondary animate-pulse">
                                Cuentas
                            </span>
                        </h1>
                        <p className="text-gray-400 text-sm md:text-lg max-w-xl font-medium leading-relaxed flex items-center gap-2">
                            <Zap className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                            Entrega inmediata y garantía total garantizada.
                        </p>
                    </div>

                    <div className="lg:hidden w-full flex gap-3 z-20">
                        <button
                            onClick={() => setIsMobileFiltersOpen(!isMobileFiltersOpen)}
                            className={`flex-shrink-0 p-3 rounded-xl border transition-all duration-300 shadow-lg flex items-center justify-center glass-panel
                            ${isMobileFiltersOpen ? 'border-primary text-primary' : 'border-white/10 text-white'}`}
                        >
                            {isMobileFiltersOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                        </button>

                        <div className="relative flex-grow group">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 group-focus-within:text-primary transition-colors z-10" />
                            <input
                                type="text"
                                placeholder="Buscar..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-12 pr-4 py-3 glass-panel rounded-xl text-white placeholder-gray-500 focus:ring-2 focus:ring-primary/50 focus:border-primary/50 outline-none transition-all"
                            />
                        </div>
                    </div>
                </div>

                <div className="flex flex-col lg:flex-row gap-8 relative">

                    <aside className={`
                        w-full lg:w-72 flex-shrink-0 z-30 transition-all duration-500 ease-out
                        ${isMobileFiltersOpen
                            ? 'opacity-100 translate-y-0 relative'
                            : 'hidden lg:block lg:opacity-100 lg:translate-y-0'
                        }
                    `}>
                        <div className="lg:sticky lg:top-24 space-y-6">

                            <div className="relative group hidden lg:block">
                                <div className="absolute -inset-0.5 bg-gradient-to-r from-primary to-secondary rounded-xl opacity-20 group-hover:opacity-60 blur transition duration-500"></div>
                                <div className="relative flex items-center bg-[#121212] rounded-xl border border-white/10">
                                    <Search className="absolute left-4 w-5 h-5 text-gray-500 group-focus-within:text-primary transition-colors" />
                                    <input
                                        type="text"
                                        placeholder="¿Qué buscas hoy?"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="w-full py-3.5 pl-12 pr-4 bg-transparent text-white placeholder-gray-600 font-medium focus:outline-none"
                                    />
                                </div>
                            </div>

                            <div className="premium-glass rounded-[2rem] p-6 relative overflow-hidden group/sidebar">

                                <div className="absolute -top-20 -right-20 w-40 h-40 bg-primary/10 rounded-full blur-[60px] pointer-events-none group-hover/sidebar:bg-primary/20 transition-all duration-700" />

                                <div className="relative z-10 mb-5 flex items-center justify-between px-1">
                                    <div>
                                        <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                                            <Filter className="w-4 h-4 text-primary" />
                                            Explorar
                                        </h2>
                                        <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase mt-0.5">Filtros</p>
                                    </div>
                                </div>

                                <div className="h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent mb-4" />

                                <div className="space-y-1 max-h-[60vh] overflow-y-auto custom-scrollbar pr-1 pb-2">
                                    <CategoryItem
                                        name=""
                                        isActive={categoryFilter === ''}
                                        onClick={() => handleCategoryClick('')}
                                    />

                                    {canSeeCreatorTools && (
                                        <>
                                            <div className="mt-5 mb-2 px-2 text-[10px] font-bold text-gray-500 uppercase tracking-widest flex items-center gap-2">
                                                <span className="w-1 h-1 rounded-full bg-gray-600"></span>
                                                Gestión
                                            </div>
                                            <CategoryItem
                                                name="Mis Productos"
                                                isActive={categoryFilter === 'mis_productos'}
                                                onClick={() => handleCategoryClick('mis_productos')}
                                            />
                                            <div className="h-px w-full bg-white/5 my-3" />
                                        </>
                                    )}

                                    <div className="mt-4 mb-2 px-2 text-[10px] font-bold text-gray-500 uppercase tracking-widest flex items-center gap-2">
                                        <span className="w-1 h-1 rounded-full bg-gray-600"></span>
                                        Plataformas
                                    </div>

                                    {/* 🟢 Renderizado de Categorías Dinámicas */}
                                    {categories.map(cat => (
                                        <CategoryItem
                                            key={cat.id}
                                            name={cat.name}
                                            isActive={categoryFilter === cat.name}
                                            onClick={() => handleCategoryClick(cat.name)}
                                            iconUrl={cat.logo_url || cat.logoUrl} // Compatibilidad con ambos formatos
                                        />
                                    ))}
                                </div>
                            </div>

                            {!canSeeCreatorTools && (
                                <div className="relative p-5 rounded-2xl overflow-hidden group cursor-pointer border border-white/5 bg-gradient-to-b from-white/5 to-transparent hover:border-white/10 transition-all">
                                    <div className="absolute inset-0 bg-gradient-to-br from-accent/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                                    <div className="relative z-10 flex items-center gap-4">
                                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent to-pink-600 flex items-center justify-center shadow-lg shadow-accent/20">
                                            <Package className="w-5 h-5 text-white" />
                                        </div>
                                        <div>
                                            <p className="text-white font-bold text-sm leading-tight">¿Quieres vender?</p>
                                            <p className="text-[10px] text-gray-400 mt-0.5">Precios mayoristas</p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </aside>

                    <div className="flex-grow min-h-[500px]">
                        {isLoading ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
                                {[...Array(8)].map((_, i) => (
                                    <ProductSkeleton key={i} />
                                ))}
                            </div>
                        ) : filteredSubscriptions.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5 md:gap-6">
                                {filteredSubscriptions.map((product, index) => (
                                    <div
                                        key={product.id}
                                        className="animate-fadeInUp"
                                        style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'both' }}
                                    >
                                        <ProductCard
                                            product={product}
                                            userRole={userRole}
                                            onClick={() => onProductSelect(product)}
                                        />
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-[50vh] premium-glass rounded-[2rem] text-center px-4 animate-fadeInUp">
                                <div className="relative mb-6">
                                    <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full"></div>
                                    <AlertCircle className="relative w-16 h-16 text-gray-600" />
                                </div>
                                <h3 className="text-2xl font-bold text-white mb-2">Sin resultados</h3>
                                <p className="text-gray-400 max-w-md mx-auto mb-8 text-sm">
                                    No encontramos productos disponibles en esta categoría.
                                </p>
                                <button
                                    onClick={() => { setSearchQuery(''); setCategoryFilter(''); }}
                                    className="px-6 py-2.5 bg-white text-black rounded-xl text-sm font-bold hover:bg-gray-200 transition-all hover:scale-105 flex items-center gap-2 shadow-lg"
                                >
                                    <X className="w-4 h-4" />
                                    Limpiar filtros
                                </button>
                            </div>
                        )}
                    </div>

                </div>
            </div>
        </div>
    );
};