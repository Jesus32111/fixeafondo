import React, { useState, useEffect, useCallback } from 'react';
import { Package, Search, Trash2, Star, Zap, LayoutTemplate, Loader2, Images, Check, X, AlertCircle, Grid } from 'lucide-react';
import { io } from 'socket.io-client';
import { Product } from '../../types/product';
import { CategoryManagementModal } from './CategoryManagementModal'; // 🟢 Importar el modal de categorías

const API_URL = import.meta.env.VITE_API_URL;

// --- MODAL DE SELECCIÓN DE CARRUSEL ---
const CarouselSelectionModal = ({
    isOpen,
    onClose,
    products,
    onSave,
    isSaving
}: {
    isOpen: boolean;
    onClose: () => void;
    products: Product[];
    onSave: (ids: number[]) => void;
    isSaving: boolean;
}) => {
    // Estado local para los IDs seleccionados
    const [selectedIds, setSelectedIds] = useState<number[]>([]);

    // Al abrir, cargar los que ya son trending
    useEffect(() => {
        if (isOpen) {
            setSelectedIds(products.filter(p => p.isTrending).map(p => p.id));
        }
    }, [isOpen, products]);

    // Solo mostrar productos PUBLICADOS (Disponibles)
    const availableProducts = products.filter(p => p.isPublished);

    const handleToggle = (id: number) => {
        if (selectedIds.includes(id)) {
            setSelectedIds(prev => prev.filter(pid => pid !== id));
        } else {
            if (selectedIds.length >= 4) return; // Límite de 4
            setSelectedIds(prev => [...prev, id]);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[300] bg-black/90 backdrop-blur-sm flex justify-center items-center p-4">
            <div className="bg-surface w-full max-w-2xl rounded-2xl shadow-2xl border border-primary/30 flex flex-col max-h-[90vh] animate-fadeIn">

                {/* Header */}
                <div className="p-6 border-b border-border flex justify-between items-center bg-background/50 rounded-t-2xl">
                    <div>
                        <h3 className="text-xl font-bold text-white flex items-center gap-2">
                            <Images className="text-primary" /> Configurar Carrusel
                        </h3>
                        <p className="text-textSecondary text-sm mt-1">
                            Selecciona hasta 4 productos destacados para el inicio.
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold border ${selectedIds.length === 4 ? 'bg-success/10 text-success border-success' : 'bg-primary/10 text-primary border-primary'}`}>
                            {selectedIds.length} / 4 Seleccionados
                        </span>
                        <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full text-textSecondary transition">
                            <X size={20} />
                        </button>
                    </div>
                </div>

                {/* Lista de Productos */}
                <div className="flex-grow overflow-y-auto p-6 custom-scrollbar space-y-3">
                    {availableProducts.length === 0 ? (
                        <div className="text-center py-10 text-textSecondary border border-dashed border-border rounded-xl">
                            <AlertCircle className="mx-auto mb-2 opacity-50" />
                            <p>No hay productos publicados disponibles.</p>
                            <p className="text-xs">Publica productos primero para añadirlos aquí.</p>
                        </div>
                    ) : (
                        availableProducts.map(product => {
                            const isSelected = selectedIds.includes(product.id);
                            const isDisabled = !isSelected && selectedIds.length >= 4;

                            return (
                                <div
                                    key={product.id}
                                    onClick={() => !isDisabled && handleToggle(product.id)}
                                    className={`flex items-center justify-between p-4 rounded-xl border transition-all cursor-pointer
                                    ${isSelected
                                            ? 'bg-primary/20 border-primary shadow-[0_0_15px_rgba(158,127,255,0.1)]'
                                            : isDisabled
                                                ? 'bg-surface/50 border-border opacity-50 cursor-not-allowed'
                                                : 'bg-surface border-border hover:border-white/30'
                                        }
                                    `}
                                >
                                    <div className="flex items-center gap-4">
                                        <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors
                                            ${isSelected ? 'bg-primary border-primary' : 'border-textSecondary'}
                                        `}>
                                            {isSelected && <Check size={14} className="text-white" />}
                                        </div>
                                        <img src={product.imageUrl} alt="" className="w-10 h-10 rounded object-cover bg-black/50" />
                                        <div>
                                            <p className={`font-bold text-sm ${isSelected ? 'text-white' : 'text-textSecondary'}`}>
                                                {product.name}
                                            </p>
                                            <p className="text-xs text-textSecondary opacity-70">{product.platform}</p>
                                        </div>
                                    </div>

                                    {isSelected && (
                                        <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-1 rounded">
                                            SELECCIONADO
                                        </span>
                                    )}
                                </div>
                            )
                        })
                    )}
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-border bg-surface rounded-b-2xl flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        disabled={isSaving}
                        className="px-6 py-3 rounded-xl font-semibold text-textSecondary hover:bg-white/5 border border-transparent transition"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={() => onSave(selectedIds)}
                        disabled={isSaving}
                        className="px-8 py-3 bg-primary text-white rounded-xl font-bold shadow-lg shadow-primary/20 hover:bg-primary/90 hover:scale-105 transition-all flex items-center gap-2 disabled:opacity-50 disabled:scale-100"
                    >
                        {isSaving ? <Loader2 className="animate-spin" size={20} /> : <LayoutTemplate size={20} />}
                        Guardar Carrusel
                    </button>
                </div>

            </div>
        </div>
    );
};


// --- COMPONENTE PRINCIPAL ---

export const ProductManagement: React.FC = () => {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [processingId, setProcessingId] = useState<number | null>(null);

    // Estados para modales
    const [isCarouselModalOpen, setIsCarouselModalOpen] = useState(false);
    const [isSavingCarousel, setIsSavingCarousel] = useState(false);

    // 🟢 Estado para Categorías
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
    const [categories, setCategories] = useState<any[]>([]);

    const fetchProducts = useCallback(async () => {
        try {
            const res = await fetch(`${API_URL}/admin/products-management`);
            if (res.ok) setProducts(await res.json());
        } catch (error) {
            console.error("Error fetching products:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    // 🟢 Función para cargar categorías
    const fetchCategories = useCallback(async () => {
        try {
            const res = await fetch(`${API_URL}/categories`);
            if (res.ok) setCategories(await res.json());
        } catch (e) { console.error(e); }
    }, []);

    useEffect(() => {
        fetchProducts();
        fetchCategories(); // Cargar categorías al inicio

        const socket = io(API_URL);
        socket.on('productsUpdated', fetchProducts);
        socket.on('categoriesUpdated', fetchCategories); // Escuchar cambios en categorías

        return () => { socket.disconnect(); };
    }, [fetchProducts, fetchCategories]);

    // Handler para tags individuales (Mantener funcionalidad de tabla)
    const handleToggleTag = async (product: Product, tag: 'isBestSeller' | 'isOffer') => {
        setProcessingId(product.id);
        const newTags = {
            isBestSeller: tag === 'isBestSeller' ? !product.isBestSeller : product.isBestSeller,
            isOffer: tag === 'isOffer' ? !product.isOffer : product.isOffer,
            isTrending: product.isTrending, // No cambiar trending desde aquí
        };

        try {
            await fetch(`${API_URL}/admin/product/update-tags`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ productId: product.id, tags: newTags }),
            });
        } catch (error) { console.error(error); }
        finally { setProcessingId(null); }
    };

    // Handler para guardar el carrusel desde el Modal
    const handleSaveCarousel = async (ids: number[]) => {
        setIsSavingCarousel(true);
        try {
            const res = await fetch(`${API_URL}/admin/products/set-carousel`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ productIds: ids }),
            });
            if (res.ok) {
                setIsCarouselModalOpen(false);
                // El socket actualizará la tabla
            } else {
                const data = await res.json();
                alert(data.message);
            }
        } catch (error) {
            console.error(error);
            alert("Error de conexión.");
        } finally {
            setIsSavingCarousel(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm("¿Estás seguro? Esto eliminará el producto y todo su stock permanentemente.")) return;
        setProcessingId(id);
        try {
            await fetch(`${API_URL}/admin/product/delete`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ productId: id }),
            });
        } catch (error) { console.error(error); }
        finally { setProcessingId(null); }
    };

    const filteredProducts = products.filter(p =>
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.platform.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const trendingCount = products.filter(p => p.isTrending).length;

    return (
        <div className="bg-surface p-6 rounded-xl shadow-2xl border border-border overflow-hidden">
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-text flex items-center">
                        <Package className="w-6 h-6 mr-2 text-primary" />
                        Gestión de Productos
                    </h2>
                    <p className="text-sm text-textSecondary mt-1">
                        Productos en Carrusel: <span className={trendingCount === 4 ? 'text-success font-bold' : 'text-warning font-bold'}>{trendingCount}/4</span>
                    </p>
                </div>

                <div className="flex items-center gap-3 w-full md:w-auto">

                    {/* 🟢 BOTÓN GESTIONAR CATEGORÍAS */}
                    <button
                        onClick={() => setIsCategoryModalOpen(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-secondary/10 text-secondary border border-secondary/30 rounded-lg hover:bg-secondary/20 transition-colors font-bold text-sm whitespace-nowrap"
                    >
                        <Grid size={18} />
                        Categorías
                    </button>

                    {/* BOTÓN PARA ABRIR EL MODAL DE CARRUSEL */}
                    <button
                        onClick={() => setIsCarouselModalOpen(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary border border-primary/30 rounded-lg hover:bg-primary/20 transition-colors font-bold text-sm whitespace-nowrap"
                    >
                        <Images size={18} />
                        Gestionar Carrusel
                    </button>

                    <div className="relative w-full md:w-64">
                        <input
                            type="text"
                            placeholder="Buscar producto..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-surface/50 border border-border rounded-lg text-text focus:ring-primary focus:border-primary"
                        />
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-textSecondary" />
                    </div>
                </div>
            </div>

            {loading ? <div className="flex justify-center p-10"><Loader2 className="animate-spin" /></div> : (
                <div className="overflow-x-auto custom-scrollbar">
                    <table className="min-w-full divide-y divide-border">
                        <thead className="bg-background/50">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-medium text-textSecondary uppercase">Producto</th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-textSecondary uppercase">Stock</th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-textSecondary uppercase">Más Vendido</th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-textSecondary uppercase">Oferta</th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-textSecondary uppercase">Estado</th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-textSecondary uppercase">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                            {filteredProducts.map((p) => (
                                <tr key={p.id} className="hover:bg-white/5 transition">
                                    <td className="px-4 py-3 whitespace-nowrap">
                                        <div className="flex items-center">
                                            <img src={p.imageUrl} alt="" className="w-10 h-10 rounded object-cover mr-3 border border-border" />
                                            <div>
                                                <div className="text-sm font-medium text-text flex items-center gap-2">
                                                    {p.name}
                                                    {/* Indicador visual de si está en carrusel */}
                                                    {p.isTrending && <span className="text-[10px] bg-primary/20 text-primary px-1.5 py-0.5 rounded border border-primary/30">CARRUSEL</span>}
                                                </div>
                                                <div className="text-xs text-textSecondary">{p.platform}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-center font-mono text-sm text-text">{p.stock}</td>

                                    <td className="px-4 py-3 text-center">
                                        <button
                                            onClick={() => handleToggleTag(p, 'isBestSeller')}
                                            disabled={processingId === p.id}
                                            className={`p-2 rounded-lg transition ${p.isBestSeller ? 'bg-yellow-500/20 text-yellow-500' : 'bg-white/5 text-gray-500 hover:bg-white/10'}`}
                                            title="Marcar como Más Vendido (Aparece en Home)"
                                        >
                                            <Star size={18} className={p.isBestSeller ? 'fill-yellow-500' : ''} />
                                        </button>
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        <button
                                            onClick={() => handleToggleTag(p, 'isOffer')}
                                            disabled={processingId === p.id}
                                            className={`p-2 rounded-lg transition ${p.isOffer ? 'bg-accent/20 text-accent' : 'bg-white/5 text-gray-500 hover:bg-white/10'}`}
                                            title="Marcar como Oferta (Prioridad en Productos + Badge)"
                                        >
                                            <Zap size={18} className={p.isOffer ? 'fill-accent' : ''} />
                                        </button>
                                    </td>

                                    <td className="px-4 py-3 text-center">
                                        <span className={`px-2 py-1 text-xs rounded-full ${p.isPublished ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'}`}>
                                            {p.isPublished ? 'Público' : 'Oculto'}
                                        </span>
                                    </td>

                                    <td className="px-4 py-3 text-center">
                                        <button
                                            onClick={() => handleDelete(p.id)}
                                            disabled={processingId === p.id}
                                            className="p-2 rounded-lg bg-error/10 text-error hover:bg-error/20 transition"
                                            title="Eliminar Producto"
                                        >
                                            {processingId === p.id ? <Loader2 size={18} className="animate-spin" /> : <Trash2 size={18} />}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Renderizar Modal Carrusel */}
            <CarouselSelectionModal
                isOpen={isCarouselModalOpen}
                onClose={() => setIsCarouselModalOpen(false)}
                products={products}
                onSave={handleSaveCarousel}
                isSaving={isSavingCarousel}
            />

            {/* 🟢 Renderizar Modal Categorías */}
            <CategoryManagementModal
                isOpen={isCategoryModalOpen}
                onClose={() => setIsCategoryModalOpen(false)}
                categories={categories}
            />
        </div>
    );
};