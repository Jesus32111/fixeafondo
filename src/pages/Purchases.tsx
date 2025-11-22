import React, { useState, useEffect, useCallback } from 'react';
import {
    ShoppingBag, Copy, AlertCircle, Loader2, CheckCircle, Key,
    Link as LinkIcon, User, Calendar, MessageCircle, Pencil, X, Save,
    Info, FileText, ClipboardList, Clock // ➕ Agregado Clock para días restantes
} from 'lucide-react';
import { io } from 'socket.io-client';

// Fallback por si la variable de entorno falla
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

interface PurchaseDetail {
    productName: string;
    platform: string;
    planType: string;
    provider: string;
    // Permitimos propiedades dinámicas adicionales en las credenciales (como providerName/Phone)
    fullCredentials?: Record<string, string | number | null | undefined>[];
    purchaseDate: string;
    expirationDate: string;
    terms: string;
    cost: number;
    quantity?: number;
    delivery?: string;
    providerPhone?: string;
    // 🟢 Nuevos campos para la información extra
    productDetails?: string;
    instructions?: string;
}

interface Purchase {
    id: string;
    status: string;
    details: PurchaseDetail;
}

interface EditingClientData {
    stockId: number;
    currentName: string;
    currentPhone: string;
}

interface PurchasesPageProps {
    refreshKey: number;
}

// --- 🟢 Componente Modal de Información (Local) ---
const PurchaseInfoModal = ({
    isOpen, onClose, title, content, type
}: {
    isOpen: boolean; onClose: () => void; title: string; content: string; type: 'details' | 'terms' | 'instructions'
}) => {
    if (!isOpen) return null;

    let Icon = Info;
    let colorClass = "text-primary";
    let bgClass = "bg-primary/10";

    if (type === 'terms') { Icon = FileText; colorClass = "text-warning"; bgClass = "bg-warning/10"; }
    if (type === 'instructions') { Icon = ClipboardList; colorClass = "text-success"; bgClass = "bg-success/10"; }

    return (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity" onClick={onClose}></div>
            <div
                className="relative bg-surface p-6 md:p-8 rounded-2xl border border-white/10 w-full max-w-lg shadow-2xl animate-bounce-in flex flex-col max-h-[85vh]"
                onClick={e => e.stopPropagation()}
            >
                <button onClick={onClose} className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/10 text-textSecondary hover:text-white transition-colors"><X size={20} /></button>

                <div className="flex items-center gap-4 mb-6 border-b border-white/10 pb-4 flex-shrink-0">
                    <div className={`p-3.5 rounded-xl ${bgClass} ${colorClass} shadow-lg`}><Icon size={28} /></div>
                    <div>
                        <h3 className="text-xl font-bold text-white tracking-tight">{title}</h3>
                        <p className="text-xs text-textSecondary uppercase tracking-wider font-semibold opacity-80">Información de Compra</p>
                    </div>
                </div>

                <div className="overflow-y-auto custom-scrollbar pr-2 flex-grow">
                    <div className="bg-black/30 rounded-xl p-4 border border-white/5">
                        <p className="text-textSecondary whitespace-pre-line leading-relaxed text-sm md:text-base">
                            {content || "No hay información disponible para esta sección."}
                        </p>
                    </div>
                </div>

                <div className="mt-6 flex justify-end pt-4 border-t border-white/10 flex-shrink-0">
                    <button onClick={onClose} className="px-6 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white font-semibold transition-all border border-white/5 hover:border-white/20">
                        Cerrar
                    </button>
                </div>
            </div>
        </div>
    );
};

// --- Componente Modal Local para la Edición de Cliente ---
const EditClientModal = ({
    isOpen,
    onClose,
    data,
    onUpdate
}: {
    isOpen: boolean;
    onClose: () => void;
    data: EditingClientData | null;
    onUpdate: (newName: string, newPhone: string) => Promise<void>;
}) => {
    const [newName, setNewName] = useState(data?.currentName || '');
    const [newPhone, setNewPhone] = useState(data?.currentPhone || '');
    const [isUpdating, setIsUpdating] = useState(false);

    useEffect(() => {
        if (data) {
            setNewName(data.currentName);
            setNewPhone(data.currentPhone);
        }
    }, [data]);

    if (!isOpen || !data) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newName.trim() || !newPhone.trim()) {
            alert('El nombre y el teléfono son obligatorios.');
            return;
        }
        setIsUpdating(true);
        onUpdate(newName, newPhone);
        setIsUpdating(false);
    };

    return (
        <div className="fixed inset-0 z-[200] bg-black/90 backdrop-blur-sm flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-surface p-8 rounded-3xl border border-warning/50 w-full max-w-md shadow-2xl animate-bounce-in" onClick={(e) => e.stopPropagation()}>
                <h3 className="text-2xl font-bold text-white mb-2 flex items-center">
                    <Pencil className="w-6 h-6 mr-2 text-warning" /> Editar Cliente
                </h3>
                <p className="text-textSecondary mb-6">Actualiza el cliente para el ID de stock: <code className="bg-warning/10 text-warning px-2 rounded font-mono">{data.stockId}</code></p>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-bold text-textSecondary mb-1">Nombre</label>
                        <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Nombre del Cliente" className="w-full px-4 py-3 bg-black/30 border border-border rounded-xl text-white focus:border-primary outline-none text-sm" required />
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-textSecondary mb-1">Teléfono</label>
                        <input type="text" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="+519..." className="w-full px-4 py-3 bg-black/30 border border-border rounded-xl text-white focus:border-primary outline-none text-sm" required />
                    </div>
                    <div className="flex justify-end pt-4 space-x-3">
                        <button type="button" onClick={onClose} className="px-6 py-2 rounded-xl text-textSecondary hover:bg-white/5 transition font-semibold">Cancelar</button>
                        <button type="submit" disabled={isUpdating} className="px-6 py-2 bg-warning text-black rounded-xl font-bold hover:bg-warning/90 transition-all flex items-center justify-center disabled:opacity-50">
                            {isUpdating ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Save className="w-5 h-5 mr-2" />} Guardar
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

// --- Componente Principal ---

export const PurchasesPage = ({ refreshKey }: PurchasesPageProps) => {
    const [purchases, setPurchases] = useState<Purchase[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [copiedId, setCopiedId] = useState<string | null>(null);

    // Estados para modal/expansión
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingClient, setEditingClient] = useState<EditingClientData | null>(null);
    const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

    // 🟢 Estado para el Modal de Información
    const [infoModalData, setInfoModalData] = useState<{
        isOpen: boolean;
        title: string;
        content: string;
        type: 'details' | 'terms' | 'instructions';
    }>({ isOpen: false, title: '', content: '', type: 'details' });

    const fetchPurchases = useCallback(async () => {
        const storedUser = localStorage.getItem('user');
        if (!storedUser) {
            setIsLoading(false);
            return;
        }

        const user = JSON.parse(storedUser);

        try {
            const response = await fetch(`${API_URL}/profile/${user.id}`);

            if (response.ok) {
                const data = await response.json();
                const history = data.transactionsHistory || [];

                const myPurchases = history.filter((tx: any) => {
                    return tx.details && tx.status === 'Completada';
                });

                setPurchases(myPurchases.map((tx: any) => ({
                    id: tx.id,
                    status: tx.status,
                    details: tx.details
                })));
            }
        } catch (error) {
            console.error("Error fetching purchases:", error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPurchases();
    }, [fetchPurchases]);

    useEffect(() => {
        if (refreshKey > 0) {
            fetchPurchases();
        }
    }, [refreshKey, fetchPurchases]);

    useEffect(() => {
        const socket = io(API_URL);
        socket.on('transactionsUpdated', () => fetchPurchases());
        return () => { socket.disconnect(); };
    }, [fetchPurchases]);

    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text);
        setCopiedId(text);
        setTimeout(() => setCopiedId(null), 1500);
    };

    const handleToggleCredentials = (orderId: string) => {
        setExpandedOrderId(prevId => (prevId === orderId ? null : orderId));
    };

    const handleEditClient = useCallback((stockId: number, name: string, phone: string) => {
        setEditingClient({ stockId, currentName: name, currentPhone: phone });
        setIsEditModalOpen(true);
    }, []);

    const handleUpdateClient = async (newName: string, newPhone: string) => {
        if (!editingClient) return;

        try {
            const response = await fetch(`${API_URL}/user/update-client-delivery`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    stockId: editingClient.stockId,
                    clientName: newName,
                    clientPhone: newPhone
                }),
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.message || 'Error al actualizar datos.');
            }

            fetchPurchases();
            setIsEditModalOpen(false);

        } catch (error) {
            console.error("Update error:", error);
            alert(error instanceof Error ? error.message : "Error de conexión al actualizar.");
        }
    };

    const handleWhatsApp = (phone: string, clientName: string) => {
        const message = `Hola ${clientName}, tu compra está lista.`;
        const cleanPhone = phone.replace('+', '');
        window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`, '_blank');
    };

    const handleWhatsAppProvider = (phone: string) => {
        const cleanPhone = phone.replace('+', '');
        window.open(`https://wa.me/${cleanPhone}`, '_blank');
    };

    const handleContactProvider = (purchase: Purchase) => {
        const phone = purchase.details.providerPhone;
        if (!phone || phone === 'N/A') {
            alert("El proveedor no tiene número de contacto registrado.");
            return;
        }
        const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
        const username = storedUser.username || 'Usuario';
        const message = `Hola, vengo de MeluStreaming.\n🆔 ID Compra: ${purchase.id}\n👤 Usuario: ${username}\n📦 Producto: ${purchase.details.productName}\n🔢 Cantidad: ${purchase.details.quantity || 1}`;
        const url = `https://wa.me/${phone.replace('+', '')}?text=${encodeURIComponent(message)}`;
        window.open(url, '_blank');
    };

    // 🟢 Handler para abrir el modal de información
    const openInfoModal = (title: string, content: string, type: 'details' | 'terms' | 'instructions') => {
        setInfoModalData({ isOpen: true, title, content, type });
    };

    const getFieldIcon = (fieldName: string) => {
        const lowerName = fieldName.toLowerCase();
        if (lowerName.includes('pass') || lowerName.includes('contraseña') || lowerName.includes('clave')) return <Key size={12} className="text-warning" />;
        if (lowerName.includes('link') || lowerName.includes('url')) return <LinkIcon size={12} className="text-blue-400" />;
        return <User size={12} className="text-primary" />;
    };

    // 🟢 FUNCIÓN DE CÁLCULO DE DÍAS RESTANTES Y CLASES
    const getDaysRemaining = (expirationDateStr: string) => {
        const expirationDate = new Date(expirationDateStr);
        const today = new Date();

        // Convertir a medianoche para cálculo de días
        const expirationDay = new Date(expirationDate.getFullYear(), expirationDate.getMonth(), expirationDate.getDate());
        const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());

        const diffTime = expirationDay.getTime() - todayDay.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        const isExpired = diffDays <= 0;
        const colorClass = isExpired ? 'text-error bg-error/10 border-error/50' : 'text-success bg-success/10 border-success/50';
        const daysText = isExpired ? 'EXPIRADO' : `${diffDays} Días restantes`;

        return { days: diffDays, text: daysText, class: colorClass };
    };


    return (
        <div className="container mx-auto px-4 py-10 min-h-[80vh]">
            <header className="mb-8">
                <h1 className="text-4xl font-black text-white flex items-center gap-4">
                    <ShoppingBag className="w-10 h-10 text-primary" />
                    Mis Compras
                </h1>
                <p className="text-textSecondary mt-2">Historial detallado de tus suscripciones y productos adquiridos.</p>
            </header>

            {isLoading ? (
                <div className="flex justify-center items-center h-64">
                    <Loader2 className="w-10 h-10 text-primary animate-spin" />
                </div>
            ) : purchases.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 bg-surface/30 rounded-3xl border border-dashed border-border">
                    <AlertCircle className="w-16 h-16 text-textSecondary mb-4 opacity-50" />
                    <p className="text-xl text-textSecondary font-medium">No has realizado compras aún.</p>
                </div>
            ) : (
                <div className="bg-surface rounded-2xl shadow-2xl border border-border overflow-hidden">
                    <div className="overflow-x-auto custom-scrollbar">
                        <table className="min-w-full divide-y divide-border">
                            <thead>
                                <tr className="bg-black/40 text-xs uppercase tracking-wider text-textSecondary font-bold">
                                    <th className="px-6 py-4 text-left">ID Orden</th>
                                    <th className="px-6 py-4 text-left">Producto</th>
                                    <th className="px-6 py-4 text-left min-w-[150px]">Cliente</th>
                                    <th className="px-6 py-4 text-left min-w-[250px]">Credenciales</th>
                                    <th className="px-6 py-4 text-center min-w-[120px]">Vigencia</th> {/* ➕ Ampliamos min-width */}
                                    <th className="px-6 py-4 text-center">Proveedor</th>
                                    <th className="px-6 py-4 text-right">Costo</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/50 text-sm text-gray-300">
                                {purchases.map((p) => {
                                    const credentials = p.details.fullCredentials && Array.isArray(p.details.fullCredentials) ? p.details.fullCredentials : [];
                                    const isExpanded = expandedOrderId === p.id;
                                    const isOnRequest = p.details.delivery === 'A pedido';

                                    const firstCredential = credentials[0] || {};
                                    const clientName = (firstCredential.clientName as string) || 'N/A';
                                    const clientPhone = (firstCredential.clientPhone as string) || 'N/A';
                                    const stockId = firstCredential.stockId as number;
                                    const providerName = (firstCredential.providerName as string) || p.details.provider || 'MeluStreaming';
                                    const providerPhone = (firstCredential.providerPhone as string) || p.details.providerPhone;
                                    const productName = p.details.productName || 'Producto Desconocido';
                                    const platform = p.details.platform || 'General';
                                    const planType = p.details.planType || 'Estándar';
                                    const cost = p.details.cost !== undefined ? p.details.cost : 0;

                                    // 🟢 NUEVA LÓGICA DE VIGENCIA
                                    const expirationDateStr = p.details.expirationDate;
                                    const purchaseDateStr = p.details.purchaseDate;
                                    const daysRemaining = expirationDateStr ? getDaysRemaining(expirationDateStr) : null;

                                    const mainRow = (
                                        <tr key={p.id} className="hover:bg-white/5 transition-colors group">
                                            <td className="px-6 py-4 font-mono text-primary font-bold whitespace-nowrap">{p.id}</td>
                                            <td className="px-6 py-4">
                                                <div className="font-bold text-white">{productName}</div>
                                                <div className="text-xs text-textSecondary mt-1">{platform} • {planType}</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col items-start justify-center min-h-[50px] space-y-1">
                                                    <span className="font-semibold text-white flex items-center gap-1.5">
                                                        <User size={14} className="text-primary" /> {clientName}
                                                    </span>
                                                    <span className="text-xs text-textSecondary font-mono">{clientPhone}</span>
                                                    <div className="flex items-center gap-2 pt-1">
                                                        <button onClick={() => handleWhatsApp(clientPhone, clientName)} className={`p-1.5 rounded-full transition-all duration-150 ${clientPhone !== 'N/A' ? 'bg-success/10 text-success hover:bg-success/20' : 'bg-border/30 text-textSecondary cursor-not-allowed'}`} disabled={clientPhone === 'N/A'}>
                                                            <MessageCircle size={16} />
                                                        </button>
                                                        <button onClick={() => stockId && handleEditClient(stockId, clientName, clientPhone)} className={`p-1.5 rounded-full transition-all duration-150 ${stockId ? 'bg-warning/10 text-warning hover:bg-warning/20' : 'bg-border/50 text-textSecondary opacity-50 cursor-not-allowed'}`} disabled={!stockId}>
                                                            <Pencil size={16} />
                                                        </button>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                {isOnRequest ? (
                                                    <div className="flex flex-col items-center justify-center gap-2 p-2 rounded-xl bg-blue-500/10 border border-blue-500/20">
                                                        <span className="text-xs font-bold text-blue-400 uppercase tracking-wider text-center">Contacta con el proveedor</span>
                                                        <button onClick={() => handleContactProvider(p)} className="p-2 bg-[#25D366] text-white rounded-full hover:bg-[#20BD5C] hover:scale-110 transition-all shadow-lg shadow-green-500/20"><MessageCircle size={20} /></button>
                                                    </div>
                                                ) : (
                                                    <button onClick={() => handleToggleCredentials(p.id)} disabled={credentials.length === 0} className={`w-full py-2 px-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${isExpanded ? 'bg-error/10 text-error hover:bg-error/20' : credentials.length > 0 ? 'bg-primary/10 text-primary hover:bg-primary/20' : 'bg-border/30 text-textSecondary cursor-default'}`}>
                                                        {isExpanded ? <X size={16} /> : <Key size={16} />}
                                                        {credentials.length === 0 ? 'Sin Credenciales' : (isExpanded ? 'Ocultar' : `Ver ${credentials.length} Cuenta${credentials.length > 1 ? 's' : ''}`)}
                                                    </button>
                                                )}
                                            </td>

                                            {/* 🟢 CELDA DE VIGENCIA MEJORADA */}
                                            <td className="px-6 py-4 text-center align-top">
                                                <div className="flex flex-col items-center gap-1 text-xs">
                                                    <div className="text-textSecondary text-[10px] uppercase font-bold">
                                                        {purchaseDateStr}
                                                    </div>
                                                    <Calendar size={12} className="text-textSecondary" />
                                                    <div className="text-textSecondary text-[10px] uppercase font-bold">
                                                        {expirationDateStr?.split('T')[0]}
                                                    </div>
                                                    {daysRemaining && (
                                                        <span className={`mt-2 inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-extrabold border ${daysRemaining.class}`}>
                                                            <Clock size={10} /> {daysRemaining.text}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            {/* ---------------------------------- */}

                                            <td className="px-6 py-4 text-center">
                                                <div className="flex flex-col items-center justify-center gap-1">
                                                    <span className="font-bold text-white text-sm">{providerName}</span>
                                                    {providerPhone && providerPhone !== 'N/A' && (
                                                        <button onClick={() => handleWhatsAppProvider(providerPhone)} className="text-success hover:text-white transition-colors p-1"><MessageCircle size={18} /></button>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right font-bold text-lg text-white whitespace-nowrap align-top">${cost.toFixed(2)}</td>
                                        </tr>
                                    );

                                    const expandedRow = isExpanded && !isOnRequest && (
                                        <tr key={`${p.id}-expanded`} className="bg-surface/70 animate-fadeInDown">
                                            <td colSpan={7} className="p-6 pt-0">

                                                {/* BLOQUE DE BOTONES: DETALLES, TÉRMINOS, INSTRUCCIONES */}
                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6 pt-4">
                                                    <button
                                                        onClick={() => openInfoModal('Detalles del Producto', p.details.productDetails || '', 'details')}
                                                        className="flex items-center justify-center gap-2 p-3 rounded-xl bg-primary/5 border border-primary/20 text-primary hover:bg-primary/10 transition-colors font-semibold text-sm"
                                                    >
                                                        <Info size={16} /> Detalles
                                                    </button>
                                                    <button
                                                        onClick={() => openInfoModal('Términos y Condiciones', p.details.terms || '', 'terms')}
                                                        className="flex items-center justify-center gap-2 p-3 rounded-xl bg-warning/5 border border-warning/20 text-warning hover:bg-warning/10 transition-colors font-semibold text-sm"
                                                    >
                                                        <FileText size={16} /> Términos
                                                    </button>
                                                    <button
                                                        onClick={() => openInfoModal('Instrucciones de Entrega', p.details.instructions || '', 'instructions')}
                                                        className="flex items-center justify-center gap-2 p-3 rounded-xl bg-success/5 border border-success/20 text-success hover:bg-success/10 transition-colors font-semibold text-sm"
                                                    >
                                                        <ClipboardList size={16} /> Instrucciones
                                                    </button>
                                                </div>

                                                {/* Renderizado de Credenciales Original */}
                                                <div className="space-y-4 border-t border-border pt-4">
                                                    {credentials.map((cred, index) => {
                                                        const entries = Object.entries(cred).filter(([key]) =>
                                                            key !== 'stockId' && key !== 'clientName' && key !== 'clientPhone' && key !== 'sold_at' && key !== 'providerPhone' && key !== 'providerName'
                                                        );
                                                        return (
                                                            <div key={index} className="p-4 rounded-xl border border-border/50 bg-black/40 shadow-inner">
                                                                <h4 className="text-sm font-bold text-primary mb-3">{credentials.length > 1 ? `Cuenta ${index + 1}` : 'Credenciales de Acceso'}</h4>
                                                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                                                                    {entries.map(([key, value], idx) => (
                                                                        <div key={idx} className="flex items-center justify-between bg-surface p-2 rounded-lg border border-white/5">
                                                                            <div className="flex items-center gap-2 overflow-hidden">
                                                                                <div className="flex-shrink-0">{getFieldIcon(key)}</div>
                                                                                <div className="flex flex-col min-w-0">
                                                                                    <span className="text-[10px] text-textSecondary uppercase tracking-wider font-bold">{key}</span>
                                                                                    <span className="text-xs font-mono text-white truncate" title={String(value)}>{String(value)}</span>
                                                                                </div>
                                                                            </div>
                                                                            <button onClick={() => handleCopy(String(value))} className="p-1 hover:bg-white/10 rounded-md text-textSecondary hover:text-white transition-colors flex-shrink-0 ml-2">
                                                                                {copiedId === String(value) ? <CheckCircle size={14} className="text-success" /> : <Copy size={14} />}
                                                                            </button>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </td>
                                        </tr>
                                    );

                                    return [mainRow, expandedRow].filter(Boolean);
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* 🟢 MODAL DE INFORMACIÓN */}
            <PurchaseInfoModal
                isOpen={infoModalData.isOpen}
                onClose={() => setInfoModalData({ ...infoModalData, isOpen: false })}
                title={infoModalData.title}
                content={infoModalData.content}
                type={infoModalData.type}
            />

            <EditClientModal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                data={editingClient}
                onUpdate={handleUpdateClient}
            />
        </div>
    );
};