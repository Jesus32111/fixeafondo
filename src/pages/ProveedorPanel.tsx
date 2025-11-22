import React, { useState, useEffect, useCallback } from 'react';
import {
    Users, Search as SearchIcon, Copy, Check, Loader2, DollarSign, Package, Briefcase,
    BarChart, FileText, LayoutDashboard, Plus, AlertTriangle, Pencil, X, Zap, Minus,
    Wallet, Clock, Tag, Search, MessageCircle, User, ShoppingCart, ClipboardList,
    Box, ChevronDown, ChevronRight, Save, Trash2, AlertCircle, RotateCcw, Lock
} from 'lucide-react';
import { useProducts } from '../hooks/useProducts';
import { Product } from '../types/product';
import { formatCurrency } from '../utils/currency';
import { ProductCreationModal } from '../components/ProductCreationModal';
import { StockManagementModal } from '../components/StockManagementModal';
import { categories } from '../data/subscriptions';
import { io } from 'socket.io-client';

interface ProveedorPanelProps {
    userId: number;
    onOpenCreationModal: () => void; // Nota: Ahora usamos el modal local, pero mantenemos la prop por compatibilidad si se usa en otro lado
    userBalance: number;
    onProductSelect: (product: Product) => void; /* Para la vista previa */
    onPublicationPayment: (productId: number, amount: number, months: number) => Promise<{ newBalance: number }>;
    categories: any[];
}

interface InventoryItem {
    id: number;
    productId: number;
    productName: string;
    platform: string;
    data: any; // Credenciales
    isSold: boolean;
    soldAt: string | null;
    isPublished: boolean;
    publicationEndDate: string | null;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
const PUBLICATION_COST_PER_MONTH = 3.00; // $3 USD por mes


interface Order {
    id: number;
    purchaseId: string;
    productName: string;
    buyerName: string;
    buyerRole: string;
    buyerPhone: string;
    quantity: number;
    date: string;
}

// --- MODAL DE COMPRA DE PUBLICACIÓN/RENOVACIÓN ---
interface PublicationPurchaseModalProps {
    isOpen: boolean;
    onClose: () => void;
    products: Product[];
    userBalance: number;
    onConfirm: (productId: number, amount: number, months: number) => void;
    isProcessing: boolean;
}

const PublicationPurchaseModal: React.FC<PublicationPurchaseModalProps> = ({
    isOpen, onClose, products, userBalance, onConfirm, isProcessing
}) => {
    const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
    const [months, setMonths] = useState(1);
    const selectedProduct = products.find(p => p.id === selectedProductId);

    const totalCost = PUBLICATION_COST_PER_MONTH * months;
    const hasBalance = userBalance >= totalCost;
    const canSelect = products.length > 0;
    const isRenewalMode = products.length === 1 && products[0].isPublished;

    useEffect(() => {
        if (!isOpen) {
            setSelectedProductId(null);
            setMonths(1);
        } else {
            if (products.length > 0) {
                setSelectedProductId(products[0].id);
            }
        }
    }, [isOpen, products]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={isProcessing ? undefined : onClose}></div>

            <div className="relative bg-surface p-6 rounded-3xl border border-primary/50 w-full max-w-lg shadow-2xl animate-bounce-in">

                <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
                    <DollarSign className="w-6 h-6 text-warning" />
                    {isRenewalMode ? `Renovar Publicación: ${selectedProduct?.name || ''}` : 'Comprar Publicación'}
                </h2>

                {/* 1. Selección de Producto */}
                <div className="mb-4">
                    <label className="block text-sm font-bold text-textSecondary mb-2">Producto a {isRenewalMode ? 'Renovar' : 'Publicar'}</label>
                    <select
                        value={selectedProductId || ''}
                        onChange={(e) => setSelectedProductId(parseInt(e.target.value))}
                        className="w-full p-3 bg-background border border-border rounded-lg text-white focus:ring-primary focus:border-primary transition"
                        disabled={isProcessing || !canSelect || isRenewalMode}
                    >
                        <option value="" disabled>Selecciona uno de tus productos...</option>
                        {products.map(p => (
                            <option key={p.id} value={p.id}>
                                {p.name} ({p.platform}) - Stock: {p.stock}
                            </option>
                        ))}
                    </select>
                    {!canSelect && (
                        <p className="text-xs text-error mt-2">No tienes productos disponibles para publicar.</p>
                    )}
                </div>

                {/* 2. Selección de Meses */}
                <div className="mb-6">
                    <label className="block text-sm font-bold text-textSecondary mb-2">Duración (Meses)</label>
                    <div className="flex items-center gap-4 bg-background border border-border rounded-lg p-2">
                        <button
                            type="button"
                            onClick={() => setMonths(m => Math.max(1, m - 1))}
                            disabled={isProcessing || months <= 1 || !selectedProductId}
                            className="p-1.5 rounded-md hover:bg-white/10 text-text disabled:opacity-30 transition-colors"
                        >
                            <Minus size={20} />
                        </button>
                        <input
                            type="number"
                            min="1"
                            max="12"
                            value={months}
                            onChange={(e) => setMonths(parseInt(e.target.value) || 1)}
                            disabled={isProcessing || !selectedProductId}
                            className="w-16 text-center bg-transparent text-white font-bold text-lg focus:outline-none"
                        />
                        <button
                            type="button"
                            onClick={() => setMonths(m => Math.min(12, m + 1))}
                            disabled={isProcessing || months >= 12 || !selectedProductId}
                            className="p-1.5 rounded-md hover:bg-white/10 text-text disabled:opacity-30 transition-colors"
                        >
                            <Plus size={20} />
                        </button>
                    </div>
                    <p className="text-xs text-textSecondary mt-2">Costo: {formatCurrency(PUBLICATION_COST_PER_MONTH, 'USD')} por mes.</p>
                </div>

                {/* 3. Resumen y Pago */}
                <div className="bg-black/30 p-4 rounded-xl border border-white/5 mb-6 space-y-3">
                    <div className="flex justify-between text-lg font-bold">
                        <span className="text-white">Total a Cobrar:</span>
                        <span className="text-white text-3xl font-mono">{formatCurrency(totalCost, 'USD')}</span>
                    </div>
                </div>

                {/* 4. Verificación de Saldo */}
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
                            <AlertTriangle size={12} className="mr-1" /> Saldo insuficiente
                        </span>
                    )}
                </div>

                {/* 5. Botones de Acción */}
                <div className="flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        disabled={isProcessing}
                        className="py-3 px-6 rounded-xl font-semibold border border-white/10 text-textSecondary hover:bg-white/5 transition-colors disabled:opacity-50"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={() => selectedProductId && onConfirm(selectedProductId, totalCost, months)}
                        disabled={!selectedProductId || !hasBalance || isProcessing || !canSelect}
                        className={`py-3 px-6 rounded-xl font-bold text-white shadow-lg flex items-center justify-center gap-2 transition-all
                    ${(!selectedProductId || !hasBalance || isProcessing || !canSelect)
                                ? 'bg-gray-600 cursor-not-allowed'
                                : 'bg-warning hover:bg-warning/90 hover:scale-105 shadow-warning/30'
                            }`}
                    >
                        {isProcessing ? <Loader2 className="animate-spin" size={20} /> : <Zap size={20} />}
                        {isProcessing ? 'Procesando...' : (isRenewalMode ? 'Confirmar Renovación' : 'Pagar y Publicar')}
                    </button>
                </div>
            </div>
        </div>
    );
};


/**
 * Muestra los productos creados por el proveedor con acciones (Editar/Eliminar/Vista Previa).
 */
const MisProductosTable: React.FC<{
    createdProducts: Product[];
    onOpenCreationModal: () => void;
    onEdit: (product: Product) => void;
    onDelete: (product: Product) => void;
    onPreview: (product: Product) => void;
}> = ({ createdProducts, onOpenCreationModal, onEdit, onDelete, onPreview }) => {

    const formatPublicationDate = (dateString: string | null) => {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString('es-ES', { year: 'numeric', month: 'short', day: 'numeric' });
    };

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-border/50">
                <h3 className="text-xl font-bold text-text flex items-center">
                    <Package className="w-5 h-5 mr-2 text-primary" /> Productos Creados ({createdProducts.length})
                </h3>
                <button
                    onClick={onOpenCreationModal}
                    className="px-4 py-2 bg-primary text-white font-semibold rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2"
                >
                    <Plus size={18} /> Añadir Producto
                </button>
            </div>

            {createdProducts.length === 0 ? (
                <div className="p-8 bg-black/30 rounded-xl text-center border border-dashed border-border">
                    <Package className="w-12 h-12 mx-auto mb-4 text-primary/50" />
                    <p className="text-xl font-bold text-text">Aún no has creado productos.</p>
                    <p className="text-textSecondary mt-2">Comienza a publicar tu stock para que los distribuidores puedan comprar.</p>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-border">
                        <thead className="bg-background/50 sticky top-0">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-medium text-textSecondary uppercase">Nombre</th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-textSecondary uppercase">Stock</th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-textSecondary uppercase">Precio Estándar</th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-textSecondary uppercase">Estado Publicación</th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-textSecondary uppercase">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                            {createdProducts.map((p) => {
                                const isPublished = p.isPublished && (p.publicationEndDate && new Date(p.publicationEndDate) > new Date());
                                const statusText = isPublished ? 'PUBLICADO' : (p.publicationEndDate && new Date(p.publicationEndDate) <= new Date() ? 'EXPIRADO' : 'PENDIENTE');
                                const statusClasses = isPublished ? 'bg-success/10 text-success' : (p.publicationEndDate && new Date(p.publicationEndDate) <= new Date() ? 'bg-error/10 text-error' : 'bg-warning/10 text-warning');

                                return (
                                    <tr key={p.id} className="hover:bg-white/5 transition-colors">
                                        <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-text">
                                            {p.name}
                                            <span className="block text-xs text-textSecondary">{p.platform}</span>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap text-center text-sm font-bold text-warning">
                                            {p.delivery === 'A pedido' ? <span className="text-blue-400 font-bold">A PEDIDO</span> : p.stock}
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap text-center text-sm font-bold text-success">${p.priceStandard.toFixed(2)}</td>

                                        <td className="px-4 py-3 whitespace-nowrap text-center">
                                            <span className={`inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-full ${statusClasses}`}>
                                                {statusText}
                                            </span>
                                            {(isPublished || statusText === 'EXPIRADO') && p.publicationEndDate && (
                                                <span className="block text-[10px] text-textSecondary">
                                                    Hasta: {formatPublicationDate(p.publicationEndDate)}
                                                </span>
                                            )}
                                        </td>

                                        <td className="px-4 py-3 whitespace-nowrap text-center">
                                            <div className="flex justify-center space-x-2">
                                                <button
                                                    title="Editar Producto"
                                                    onClick={() => onEdit(p)}
                                                    className="p-2 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                                                >
                                                    <Pencil size={16} />
                                                </button>
                                                <button
                                                    title="Eliminar Producto"
                                                    onClick={() => onDelete(p)}
                                                    className="p-2 rounded-full bg-error/10 text-error hover:bg-error/20 transition-colors"
                                                >
                                                    <X size={16} />
                                                </button>
                                                <button
                                                    title="Vista Previa"
                                                    onClick={() => onPreview(p)}
                                                    className="p-2 rounded-full bg-secondary/10 text-secondary hover:bg-secondary/20 transition-colors"
                                                >
                                                    <Search size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};


/**
 * Muestra la tabla de productos publicados con opción a renovar.
 */
const PublicacionesStockTable: React.FC<{
    createdProducts: Product[];
    onOpenPublicationModal: () => void;
    onOpenRenewalModal: (product: Product) => void;
}> = ({ createdProducts, onOpenPublicationModal, onOpenRenewalModal }) => {

    // 🟢 CAMBIO CRÍTICO: Usamos TODOS los productos creados.
    // Eliminamos el .filter(...) para que no desaparezcan de la lista
    // ni cuando se acaba el stock ni cuando expira la publicación.
    const publishedItems = createdProducts;

    const formatPublicationDate = (dateString: string | null) => {
        if (!dateString) return 'Sin Publicar';
        const date = new Date(dateString);
        return date.toLocaleDateString('es-ES', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    };

    const renderTableContent = () => {
        if (publishedItems.length === 0) {
            return (
                <div className="p-8 bg-black/30 rounded-xl text-center border border-dashed border-border">
                    <FileText className="w-12 h-12 mx-auto mb-4 text-warning/50" />
                    <p className="text-xl font-bold text-text">Aún no tienes productos.</p>
                    <p className="text-textSecondary mt-2">Crea productos en la pestaña "Mis Productos" para verlos aquí.</p>
                </div>
            );
        }

        return (
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-border">
                    <thead className="bg-background/50 sticky top-0">
                        <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-textSecondary uppercase">Producto</th>
                            {/* 🟢 Encabezado Stock */}
                            <th className="px-4 py-3 text-center text-xs font-medium text-textSecondary uppercase">Stock</th>
                            <th className="px-4 py-3 text-center text-xs font-medium text-textSecondary uppercase">Costo Mensual</th>
                            <th className="px-4 py-3 text-center text-xs font-medium text-textSecondary uppercase">Estado / Finaliza</th>
                            <th className="px-4 py-3 text-center text-xs font-medium text-textSecondary uppercase">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                        {publishedItems.map((p) => {
                            const isExpired = p.publicationEndDate && new Date(p.publicationEndDate) <= new Date();
                            // Si no tiene fecha de fin, asumimos que nunca se publicó
                            const isNotPublished = !p.publicationEndDate;

                            // Color del estado (Rojo si expiró o no está publicado)
                            const statusColor = isExpired || isNotPublished ? 'text-error' : 'text-success';

                            return (
                                <tr key={p.id} className={`hover:bg-white/5 transition-colors ${isExpired ? 'opacity-70' : ''}`}>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-text">
                                        {p.name}
                                        <span className="block text-xs text-textSecondary">{p.platform}</span>
                                    </td>

                                    {/* 🟢 CAMBIO: Lógica visual de Stock (0 = Texto Rojo) */}
                                    <td className="px-4 py-3 whitespace-nowrap text-center text-sm font-bold">
                                        {/* 🟢 CAMBIO: Lógica visual del Stock */}
                                        {p.delivery === 'A pedido' ? (
                                            <span className="text-blue-400 bg-blue-400/10 px-2 py-1 rounded text-xs font-bold">A PEDIDO</span>
                                        ) : p.stock > 0 ? (
                                            <span className="text-warning">{p.stock}</span>
                                        ) : (
                                            <span className="text-error text-[10px] font-extrabold uppercase border border-error/30 bg-error/10 px-2 py-1 rounded">
                                                No tienes stock
                                            </span>
                                        )}
                                    </td>

                                    <td className="px-4 py-3 whitespace-nowrap text-center text-sm font-bold text-text">
                                        {formatCurrency(PUBLICATION_COST_PER_MONTH, 'USD')}
                                    </td>

                                    <td className={`px-4 py-3 whitespace-nowrap text-center text-xs font-bold ${statusColor}`}>
                                        <Clock size={12} className={`inline mr-1 ${statusColor}`} />
                                        {formatPublicationDate(p.publicationEndDate)}

                                        {/* Etiquetas de estado explícitas */}
                                        {isExpired && !isNotPublished && <span className="block text-[10px] text-error font-extrabold mt-1">¡EXPIRADO!</span>}
                                        {isNotPublished && <span className="block text-[10px] text-warning font-extrabold mt-1">BORRADOR</span>}
                                    </td>

                                    <td className="px-4 py-3 whitespace-nowrap text-center">
                                        {/* Botón dinámico: Publicar (si es nuevo/borrador) o Renovar (si ya existe) */}
                                        <button
                                            onClick={() => onOpenRenewalModal(p)}
                                            className={`px-4 py-2 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2 mx-auto
                                                ${isExpired || isNotPublished
                                                    ? 'bg-success/20 text-success hover:bg-success/30' // Verde para invitar a publicar/renovar
                                                    : 'bg-primary/20 text-primary hover:bg-primary/30'
                                                }`}
                                        >
                                            <Zap size={16} /> {isNotPublished ? 'Publicar' : 'Renovar'}
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-border/50">
                <h3 className="text-xl font-bold text-text flex items-center">
                    <FileText className="w-5 h-5 mr-2 text-warning" /> Gestión de Publicaciones ({publishedItems.length})
                </h3>
                <button
                    onClick={onOpenPublicationModal}
                    className="px-4 py-2 bg-warning text-black font-semibold rounded-lg hover:bg-warning/90 transition-colors flex items-center gap-2 shadow-md shadow-warning/30"
                >
                    <Zap size={18} /> Publicar Nuevo
                </button>
            </div>

            <p className="text-textSecondary text-sm mb-4">
                Aquí puedes ver todos tus productos. Los que no tienen stock siguen apareciendo para que puedas reponerlos fácilmente.
            </p>

            {renderTableContent()}
        </div>
    );
};

// 🟢 INTERFAZ DE VENTA
interface Sale {
    productName: string;
    platform: string;
    buyerName: string;
    buyerPhone: string;
    buyerRole: string;
    quantity: number;
    total: number;
    date: string;
}

// 🟢 TABLA DE VENTAS
const VentasClientesTable: React.FC<{ userId: number }> = ({ userId }) => {
    const [sales, setSales] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    // Estados para devolución
    const [expandedRow, setExpandedRow] = useState<number | null>(null);
    const [details, setDetails] = useState<any[]>([]);
    const [loadingDetails, setLoadingDetails] = useState(false);
    const [refundingId, setRefundingId] = useState<number | null>(null);

    const fetchSales = useCallback(async () => {
        try {
            const response = await fetch(`${API_URL}/supplier/sales/${userId}`);
            if (response.ok) setSales(await response.json());
        } catch (e) { console.error(e); } finally { setLoading(false); }
    }, [userId]);

    useEffect(() => {
        fetchSales();
        const socket = io(API_URL);
        socket.on('transactionsUpdated', fetchSales);
        return () => { socket.disconnect(); };
    }, [fetchSales]);

    const handleExpand = async (index: number, sale: any) => {
        if (expandedRow === index) {
            setExpandedRow(null);
            return;
        }
        setExpandedRow(index);
        setLoadingDetails(true);
        try {
            const res = await fetch(`${API_URL}/supplier/sales/details`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    providerId: userId,
                    buyerId: sale.buyerId,
                    productId: sale.productId,
                    soldAt: sale.fullDate
                })
            });
            if (res.ok) setDetails(await res.json());
        } catch (e) { console.error(e); } finally { setLoadingDetails(false); }
    };

    const handleRefund = async (stockId: number, amount: number) => {
        if (!confirm(`¿Reembolsar $${amount.toFixed(2)} y recuperar el stock?`)) return;
        setRefundingId(stockId);
        try {
            const res = await fetch(`${API_URL}/supplier/refund`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ stockId, amountToRefund: amount })
            });
            if (res.ok) {
                alert('Reembolso exitoso. Stock recuperado.');
                setExpandedRow(null); // Cerrar para refrescar vista
                fetchSales();
            } else {
                alert('Error al procesar reembolso.');
            }
        } catch (e) { alert('Error de conexión.'); } finally { setRefundingId(null); }
    };

    const filteredSales = sales.filter(s =>
        s.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.buyerName.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (loading) return <Loader2 className="animate-spin mx-auto" />;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center border-b border-border/50 pb-4">
                <h3 className="text-xl font-bold text-text flex items-center">
                    <BarChart className="w-6 h-6 mr-2 text-success" /> Registro de Ventas
                </h3>
                <div className="relative w-64">
                    <input
                        type="text"
                        placeholder="Buscar..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-black/20 border border-border rounded-xl text-white focus:ring-success outline-none"
                    />
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-textSecondary" />
                </div>
            </div>

            <div className="overflow-x-auto custom-scrollbar rounded-xl border border-border">
                <table className="min-w-full divide-y divide-border">
                    <thead className="bg-background/80 sticky top-0 backdrop-blur-md">
                        <tr>
                            <th className="w-10"></th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-textSecondary uppercase">Producto</th>
                            <th className="px-6 py-4 text-center text-xs font-bold text-textSecondary uppercase">Comprador</th>
                            <th className="px-6 py-4 text-center text-xs font-bold text-textSecondary uppercase">Cant.</th>
                            <th className="px-6 py-4 text-right text-xs font-bold text-textSecondary uppercase">Total</th>
                            <th className="px-6 py-4 text-center text-xs font-bold text-textSecondary uppercase">Fecha</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50 bg-surface/30">
                        {filteredSales.map((sale, idx) => (
                            <React.Fragment key={idx}>
                                <tr onClick={() => handleExpand(idx, sale)} className={`cursor-pointer hover:bg-white/5 transition-colors ${expandedRow === idx ? 'bg-white/5' : ''}`}>
                                    <td className="pl-4 text-textSecondary">
                                        {expandedRow === idx ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                                    </td>
                                    <td className="px-6 py-4">
                                        <p className="font-bold text-white text-sm">{sale.productName}</p>
                                        <p className="text-xs text-textSecondary">{sale.platform}</p>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <div className="flex flex-col items-center">
                                            <span className="font-bold text-white text-sm flex items-center gap-1">
                                                <User size={12} /> {sale.buyerName}
                                            </span>
                                            <span className="text-[9px] uppercase text-textSecondary border border-white/10 px-1 rounded">{sale.buyerRole}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/10 font-bold text-white">
                                            {sale.quantity}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right text-success font-bold">
                                        {formatCurrency(sale.total, 'USD')}
                                    </td>
                                    <td className="px-6 py-4 text-center text-xs text-textSecondary">
                                        {sale.displayDate}
                                    </td>
                                </tr>
                                {expandedRow === idx && (
                                    <tr>
                                        <td colSpan={6} className="p-0">
                                            <div className="bg-black/40 border-y border-border/50 p-4 animate-fadeIn">
                                                <div className="mb-3 flex items-center gap-2 text-xs font-bold text-textSecondary uppercase">
                                                    <AlertCircle size={14} />
                                                    Items de esta venta (Selecciona para devolver)
                                                </div>
                                                {loadingDetails ? (
                                                    <div className="flex justify-center py-4"><Loader2 className="animate-spin text-primary" /></div>
                                                ) : (
                                                    <div className="grid gap-2">
                                                        {details.map(item => (
                                                            <div key={item.id} className="flex items-center justify-between bg-surface p-3 rounded-lg border border-white/5">
                                                                <div className="flex items-center gap-3 overflow-hidden">
                                                                    <div className="p-2 bg-primary/10 rounded text-primary"><User size={16} /></div>
                                                                    <div className="flex flex-col overflow-hidden">
                                                                        <span className="text-xs text-textSecondary font-mono">ID Stock: {item.id}</span>
                                                                        <span className="text-sm text-white truncate font-bold">
                                                                            {Object.values(item.data)[0] as string}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                                <button
                                                                    onClick={(e) => { e.stopPropagation(); handleRefund(item.id, sale.unitPrice); }}
                                                                    disabled={refundingId === item.id}
                                                                    className="flex items-center gap-2 px-3 py-1.5 bg-error/10 text-error border border-error/30 rounded-lg hover:bg-error/20 transition-all font-bold text-xs disabled:opacity-50"
                                                                >
                                                                    {refundingId === item.id ? <Loader2 size={14} className="animate-spin" /> : <RotateCcw size={14} />}
                                                                    Reembolsar {formatCurrency(sale.unitPrice, 'USD')}
                                                                </button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </React.Fragment>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const PedidosTable: React.FC<{ userId: number }> = ({ userId }) => {
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchOrders = useCallback(async () => {
        if (!userId) return;
        try {
            const res = await fetch(`${API_URL}/supplier/orders/${userId}`);
            if (res.ok) setOrders(await res.json());
        } catch (e) { console.error(e); } finally { setLoading(false); }
    }, [userId]);

    useEffect(() => {
        fetchOrders();
        const socket = io(API_URL);
        socket.on('ordersUpdated', fetchOrders); // Escuchar nuevos pedidos
        return () => { socket.disconnect(); };
    }, [fetchOrders]);

    const handleWhatsApp = (phone: string) => {
        const cleanPhone = phone.replace('+', '');
        window.open(`https://wa.me/${cleanPhone}`, '_blank');
    };

    if (loading) return <Loader2 className="animate-spin mx-auto" />;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center pb-4 border-b border-border/50">
                <h3 className="text-xl font-bold text-text flex items-center">
                    <ClipboardList className="w-6 h-6 mr-2 text-warning" />
                    Bandeja de Pedidos (A Pedido)
                </h3>
            </div>

            {orders.length === 0 ? (
                <div className="p-12 bg-black/30 rounded-xl text-center border border-dashed border-border">
                    <ShoppingCart className="w-12 h-12 mx-auto mb-4 text-textSecondary/50" />
                    <p className="text-xl font-bold text-text">No tienes pedidos pendientes.</p>
                </div>
            ) : (
                <div className="overflow-x-auto custom-scrollbar rounded-xl border border-border">
                    <table className="min-w-full divide-y divide-border">
                        <thead className="bg-background/80 sticky top-0 backdrop-blur-md">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-bold text-textSecondary uppercase">ID Compra</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-textSecondary uppercase">Producto</th>
                                <th className="px-6 py-4 text-center text-xs font-bold text-textSecondary uppercase">Comprador</th>
                                <th className="px-6 py-4 text-center text-xs font-bold text-textSecondary uppercase">Cant.</th>
                                <th className="px-6 py-4 text-center text-xs font-bold text-textSecondary uppercase">Fecha</th>
                                <th className="px-6 py-4 text-center text-xs font-bold text-textSecondary uppercase">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50 bg-surface/30">
                            {orders.map((order) => (
                                <tr key={order.id} className="hover:bg-white/5 transition-colors">
                                    {/* ID Compra */}
                                    <td className="px-6 py-4 whitespace-nowrap font-mono text-primary font-bold">
                                        {order.purchaseId}
                                    </td>

                                    {/* Producto */}
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className="text-white font-bold text-sm">{order.productName}</span>
                                    </td>

                                    {/* Comprador (Nombre + Rol) */}
                                    <td className="px-6 py-4 whitespace-nowrap text-center">
                                        <div className="flex flex-col items-center justify-center gap-1">
                                            <div className="flex items-center gap-1 text-sm font-bold text-white">
                                                <User size={14} className="text-textSecondary" />
                                                {order.buyerName}
                                            </div>
                                            <span className="px-2 py-0.5 rounded text-[9px] border border-white/20 bg-white/5 uppercase text-textSecondary">
                                                {order.buyerRole}
                                            </span>
                                        </div>
                                    </td>

                                    {/* Cantidad */}
                                    <td className="px-6 py-4 whitespace-nowrap text-center">
                                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/5 border border-white/10 font-mono font-bold text-white">
                                            {order.quantity}
                                        </span>
                                    </td>

                                    {/* Fecha */}
                                    <td className="px-6 py-4 whitespace-nowrap text-center text-xs text-textSecondary">
                                        {order.date}
                                    </td>

                                    {/* Acciones (WhatsApp) */}
                                    <td className="px-6 py-4 whitespace-nowrap text-center">
                                        {order.buyerPhone ? (
                                            <button
                                                onClick={() => handleWhatsApp(order.buyerPhone)}
                                                className="p-2 bg-[#25D366]/10 text-[#25D366] hover:bg-[#25D366] hover:text-white rounded-full transition-all shadow-sm"
                                                title={`Contactar a ${order.buyerName}`}
                                            >
                                                <MessageCircle size={18} />
                                            </button>
                                        ) : (
                                            <span className="text-xs text-textSecondary">Sin número</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};


const InventarioDetalladoTable: React.FC<{ userId: number, products: Product[] }> = ({ userId, products }) => {
    // ... (estados inventory, loading, etc. se mantienen igual)
    const [inventory, setInventory] = useState<InventoryItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [expandedProducts, setExpandedProducts] = useState<number[]>([]);
    const [isAddStockModalOpen, setIsAddStockModalOpen] = useState(false);
    const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
    const [editingItemId, setEditingItemId] = useState<number | null>(null);
    const [editData, setEditData] = useState<any>({});

    // ... (fetchInventory y useEffect se mantienen igual)
    const fetchInventory = useCallback(async () => {
        try {
            const res = await fetch(`${API_URL}/supplier/inventory/${userId}`);
            if (res.ok) setInventory(await res.json());
        } catch (e) { console.error(e); } finally { setLoading(false); }
    }, [userId]);

    useEffect(() => {
        fetchInventory();
        const socket = io(API_URL);
        socket.on('productsUpdated', fetchInventory);
        return () => { socket.disconnect(); };
    }, [fetchInventory]);

    // ... (handlers handleSaveNewStock, handleDeleteItem, saveEditing se mantienen igual)
    const handleSaveNewStock = async (count: number, data: any[]) => {
        if (!selectedProductId) return;
        try {
            await fetch(`${API_URL}/supplier/stock/add`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ productId: selectedProductId, providerId: userId, items: data })
            });
            // El socket refrescará la lista
            setIsAddStockModalOpen(false);
        } catch (e) { console.error(e); }
    };

    const handleDeleteItem = async (stockId: number) => {
        if (!confirm("¿Eliminar este ítem?")) return;
        try {
            await fetch(`${API_URL}/supplier/stock/${stockId}`, { method: 'DELETE' });
            // fetchInventory(); // El socket lo hará
        } catch (e) { console.error(e); }
    };

    const saveEditing = async (stockId: number) => {
        await fetch(`${API_URL}/supplier/stock/${stockId}`, {
            method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: editData })
        });
        setEditingItemId(null); fetchInventory();
    };

    const getStatusBadge = (item: InventoryItem) => {
        if (item.isSold) return <span className="px-2 py-1 rounded bg-error/10 text-error text-xs font-bold">VENDIDA</span>;
        const isPub = item.isPublished && item.publicationEndDate && new Date(item.publicationEndDate) > new Date();
        if (isPub) return <span className="px-2 py-1 rounded bg-success/10 text-success text-xs font-bold">EN STOCK</span>;
        return <span className="px-2 py-1 rounded bg-warning/10 text-warning text-xs font-bold">SIN PUBLICAR</span>;
    };

    if (loading) return <Loader2 className="animate-spin mx-auto" />;

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-border/50">
                <h3 className="text-xl font-bold text-text flex items-center"><Box className="w-5 h-5 mr-2 text-primary" /> Gestión de Inventario</h3>
            </div>

            {/* 🟢 CAMBIO CRÍTICO: Iteramos sobre 'products' (lista completa) en vez de 'inventory' */}
            {products.map(product => {
                // Filtramos los ítems del inventario que pertenecen a este producto
                const productItems = inventory.filter(i => i.productId === product.id);
                const isExpanded = expandedProducts.includes(product.id);

                // Contadores
                const availableCount = productItems.filter(i => !i.isSold).length;
                const soldCount = productItems.filter(i => i.isSold).length;

                return (
                    <div key={product.id} className="bg-black/20 border border-border rounded-xl overflow-hidden">
                        {/* Fila Madre */}
                        <div className="p-4 flex items-center justify-between bg-surface hover:bg-white/5 cursor-pointer" onClick={() => setExpandedProducts(prev => prev.includes(product.id) ? prev.filter(id => id !== product.id) : [...prev, product.id])}>
                            <div className="flex items-center gap-3">
                                {isExpanded ? <ChevronDown size={16} className="text-primary" /> : <ChevronRight size={16} className="text-textSecondary" />}
                                <div>
                                    <h4 className="font-bold text-white">{product.name}</h4>
                                    <div className="flex gap-3 text-xs mt-1">
                                        {/* 🟢 Lógica visual: Si no hay stock, mostrar aviso rojo */}
                                        {availableCount > 0 ? (
                                            <span className="text-success font-mono">{availableCount} Disponibles</span>
                                        ) : (
                                            <span className="text-error font-extrabold bg-error/10 px-1.5 py-0.5 rounded">NO TIENES STOCK</span>
                                        )}
                                        <span className="text-textSecondary">|</span>
                                        <span className="text-textSecondary font-mono">{soldCount} Vendidas</span>
                                    </div>
                                </div>
                            </div>
                            <button onClick={(e) => { e.stopPropagation(); setSelectedProductId(product.id); setIsAddStockModalOpen(true); }} className="px-3 py-1.5 bg-primary/10 text-primary text-xs font-bold rounded border border-primary/30 hover:bg-primary/20 flex items-center gap-1"><Plus size={14} /> Añadir</button>
                        </div>

                        {/* Tabla Hija (Items) */}
                        {isExpanded && (
                            <div className="p-4 bg-black/40 overflow-x-auto animate-fadeIn">
                                {productItems.length === 0 ? (
                                    <div className="text-center py-4 text-textSecondary text-xs italic">
                                        No hay cuentas registradas en el historial. Añade stock para empezar.
                                    </div>
                                ) : (
                                    <table className="w-full text-left border-collapse text-xs">
                                        <thead><tr className="text-textSecondary border-b border-white/10"><th>ID</th><th>Credenciales</th><th>Estado</th><th>Acciones</th></tr></thead>
                                        <tbody>
                                            {productItems.map(item => (
                                                <tr key={item.id} className="border-b border-white/5 hover:bg-white/5">
                                                    <td className="p-2 text-textSecondary">#{item.id}</td>
                                                    <td className="p-2">
                                                        {editingItemId === item.id ? (
                                                            <div className="grid gap-1">{Object.entries(item.data).map(([k, v]) => <div key={k} className="flex gap-1"><span className="text-textSecondary">{k}:</span><input className="bg-black border border-white/20 text-white px-1" value={editData[k] || ''} onChange={e => setEditData({ ...editData, [k]: e.target.value })} /></div>)}</div>
                                                        ) : (
                                                            <div className="flex flex-wrap gap-2">{Object.entries(item.data).map(([k, v]) => <span key={k} className="bg-white/5 px-1 rounded border border-white/10"><span className="text-textSecondary font-bold">{k}:</span> {String(v)}</span>)}</div>
                                                        )}
                                                    </td>
                                                    <td className="p-2">{getStatusBadge(item)}</td>
                                                    <td className="p-2 flex gap-2">
                                                        {editingItemId === item.id ? (
                                                            <>
                                                                <button onClick={() => saveEditing(item.id)} className="text-success"><Save size={14} /></button>
                                                                <button onClick={() => setEditingItemId(null)} className="text-white"><X size={14} /></button>
                                                            </>
                                                        ) : (
                                                            <>
                                                                {!item.isSold && <button onClick={() => { setEditingItemId(item.id); setEditData(item.data); }} className="text-primary"><Pencil size={14} /></button>}
                                                                <button onClick={() => handleDeleteItem(item.id)} className="text-error"><Trash2 size={14} /></button>
                                                            </>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        )}
                    </div>
                )
            })}
            <StockManagementModal isOpen={isAddStockModalOpen} onClose={() => setIsAddStockModalOpen(false)} onSave={handleSaveNewStock} initialData={[]} />
        </div>
    );
};



// --- Componente Principal del Panel ---

export const ProveedorPanel: React.FC<ProveedorPanelProps> = ({ userId, onOpenCreationModal, userBalance, onProductSelect, onPublicationPayment, categories = [] }) => {
    // 🟢 AÑADIDO 'inventory' al estado de tabs
    const [activeTab, setActiveTab] = useState<'products' | 'stock' | 'inventory' | 'sales' | 'orders'>('products');

    // 🔒 ESTADO DE AUTORIZACIÓN 
    const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null); // ➕ Agregado

    const [isPublicationModalOpen, setIsPublicationModalOpen] = useState(false);
    const [isProcessingPayment, setIsProcessingPayment] = useState(false);
    const [productToRenew, setProductToRenew] = useState<Product | null>(null);

    const [productToEdit, setProductToEdit] = useState<Product | null>(null);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);

    const { products: createdProducts, isLoading: isProductsLoading } = useProducts(userId);
    const [error, setError] = useState<string | null>(null);

    // 🔒 EFECTO DE SEGURIDAD: Verificar Rol al montar
    useEffect(() => { // ➕ Agregado
        const checkAccess = () => {
            const storedUser = localStorage.getItem('user');
            if (!storedUser) {
                setIsAuthorized(false);
                return;
            }
            try {
                const user = JSON.parse(storedUser);
                // 🔒 RESTRICCIÓN DURA: Solo 'proveedor' y 'Admin'
                if (['proveedor', 'Admin'].includes(user.role)) {
                    setIsAuthorized(true);
                } else {
                    setIsAuthorized(false);
                }
            } catch (e) {
                setIsAuthorized(false);
            }
        };
        checkAccess();
    }, []); // ➕ Se ejecuta solo al montar

    // Handlers
    const handleEditProduct = (product: Product) => {
        setProductToEdit(product);
        setIsEditModalOpen(true);
    };

    const handleDeleteProduct = async (product: Product) => {
        if (confirm(`¿Seguro que quieres eliminar el producto ${product.name}? Esto borrará todo el stock no vendido.`)) {
            try {
                const response = await fetch(`${API_URL}/admin/product/delete`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ productId: product.id })
                });
                if (!response.ok) throw new Error("Error al eliminar.");
            } catch (e) {
                alert("Error al eliminar producto.");
            }
        }
    };

    const handlePreviewProduct = (product: Product) => onProductSelect(product);

    const handleOpenRenewalModal = (product: Product) => {
        setProductToRenew(product);
        setIsPublicationModalOpen(true);
    };

    const handlePublicationPaymentConfirm = async (productId: number, amount: number, months: number) => {
        setIsProcessingPayment(true);
        try {
            await onPublicationPayment(productId, amount, months);
            setIsPublicationModalOpen(false);
            setProductToRenew(null);
        } catch (e) {
            setError(e instanceof Error ? e.message : "Error al procesar el pago.");
        } finally {
            setIsProcessingPayment(false);
        }
    };

    const handleProductSubmit = async (productData: any) => {
        try {
            const isEdit = !!productData.id;
            const endpoint = isEdit ? `${API_URL}/product/update` : `${API_URL}/products`;

            if (!isEdit) {
                productData.creatorUserId = userId;
                productData.provider = "MeluStreaming";
            }

            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(productData)
            });

            if (!response.ok) throw new Error('Error al guardar.');

            setIsEditModalOpen(false);
            setProductToEdit(null);
        } catch (e) {
            console.error(e);
            alert("Error al guardar.");
        }
    };

    const renderContent = () => {
        switch (activeTab) {
            case 'products':
                return (
                    <MisProductosTable
                        createdProducts={createdProducts}
                        onOpenCreationModal={() => {
                            setProductToEdit(null);
                            setIsEditModalOpen(true);
                        }}
                        onEdit={handleEditProduct}
                        onDelete={handleDeleteProduct}
                        onPreview={handlePreviewProduct}
                    />
                );
            case 'stock':
                return (
                    <PublicacionesStockTable
                        createdProducts={createdProducts}
                        onOpenPublicationModal={() => {
                            setProductToRenew(null);
                            setIsPublicationModalOpen(true);
                        }}
                        onOpenRenewalModal={handleOpenRenewalModal}
                    />
                );
            case 'inventory':
                // 🟢 PASAMOS 'createdProducts' AQUÍ
                return <InventarioDetalladoTable userId={userId} products={createdProducts} />;
            // ...
            case 'sales':
                return <VentasClientesTable userId={userId} />;
            case 'orders':
                return <PedidosTable userId={userId} />;
            default:
                return null;
        }
    };

    // 🔒 RENDERIZADO CONDICIONAL DE SEGURIDAD: Bloquea si no está autorizado
    if (isAuthorized === null) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin w-10 h-10 text-primary" /></div>; // ➕ Agregado

    if (isAuthorized === false) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-4">
                <div className="bg-error/10 p-8 rounded-3xl border border-error/30 max-w-md">
                    <Lock className="w-16 h-16 text-error mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-white mb-2">Acceso Restringido</h2>
                    <p className="text-textSecondary mb-6">Solo los **Proveedores** y **Administradores** tienen acceso a este panel de gestión de stock.</p>
                    <button
                        onClick={() => window.location.assign('/')}
                        className="px-6 py-3 bg-surface border border-white/10 rounded-xl text-white hover:bg-white/5 transition"
                    >
                        Volver al Inicio
                    </button>
                </div>
            </div>
        );
    }


    return (
        <div className="container mx-auto px-4 py-12 min-h-[calc(100vh-160px)]">
            <div className="bg-surface rounded-3xl p-8 shadow-2xl border border-border mb-8 flex flex-col md:flex-row justify-between items-center gap-6">
                <div>
                    <h1 className="text-4xl font-extrabold text-text mb-2 flex items-center">
                        <Briefcase className="w-8 h-8 mr-3 text-warning" />
                        Panel de Proveedor
                    </h1>
                    <p className="text-textSecondary">Gestión de stock, publicaciones y métricas de venta.</p>
                </div>
                <div className="flex gap-4">
                    <div className="bg-surface p-4 rounded-2xl border border-primary/30 flex flex-col items-center min-w-[150px]">
                        <span className="text-xs text-primary font-bold uppercase tracking-widest mb-1">Stock Activo</span>
                        <div className="flex items-center gap-2 text-primary">
                            <LayoutDashboard className="w-6 h-6" />
                            <span className="text-3xl font-mono font-bold">{isProductsLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : createdProducts.reduce((sum, p) => sum + p.stock, 0)}</span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex border-b border-border mb-8 overflow-x-auto">
                {[
                    { id: 'products', name: 'Mis Productos', icon: Package },
                    { id: 'inventory', name: 'Gestión de Stock', icon: Box }, // 🟢 NUEVO TAB
                    { id: 'stock', name: 'Publicaciones', icon: FileText },
                    { id: 'sales', name: 'Ventas y Clientes', icon: BarChart },
                    { id: 'orders', name: 'Pedidos', icon: ClipboardList },
                ].map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id as any)}
                        className={`flex items-center gap-2 px-6 py-3 font-bold transition-all relative whitespace-nowrap
                            ${activeTab === tab.id
                                ? 'text-warning border-b-2 border-warning'
                                : 'text-textSecondary hover:text-white'
                            }`}
                    >
                        <tab.icon className="w-5 h-5" />
                        {tab.name}
                    </button>
                ))}
            </div>

            <div className="bg-surface p-6 rounded-2xl shadow-xl border border-border">
                {error ? (
                    <div className="p-6 bg-error/10 border border-error text-error rounded-xl flex items-center space-x-3">
                        <AlertTriangle className="w-6 h-6" />
                        <p className="font-semibold">{error}</p>
                    </div>
                ) : (
                    renderContent()
                )}
            </div>

            <PublicationPurchaseModal
                isOpen={isPublicationModalOpen}
                onClose={() => { setIsPublicationModalOpen(false); setProductToRenew(null); }}
                products={productToRenew ? [productToRenew] : createdProducts.filter(p => !p.isPublished || (p.publicationEndDate && new Date(p.publicationEndDate) <= new Date()))}
                userBalance={userBalance}
                onConfirm={handlePublicationPaymentConfirm}
                isProcessing={isProcessingPayment}
            />

            <ProductCreationModal
                isOpen={isEditModalOpen}
                onClose={() => { setIsEditModalOpen(false); setProductToEdit(null); }}
                onSubmit={handleProductSubmit}
                categories={categories}
                productToEdit={productToEdit}
            />
        </div>
    );
};