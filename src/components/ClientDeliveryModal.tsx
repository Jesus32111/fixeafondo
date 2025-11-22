import React, { useState, useEffect } from 'react';
import { MessageCircle, ArrowLeft, User, CheckCircle, Package, Copy, Check, Calendar, FileText, Clock, Users, ChevronRight, AlertCircle } from 'lucide-react';
import PhoneInput from './PhoneInput';

interface ClientDeliveryModalProps {
    isOpen: boolean;
    onClose: () => void;
    productName: string;
    credentialsList: any[]; // Recibimos lista completa de credenciales (Ahora con stockId)
    duration: string;
    terms: string;
    startDate?: string;
    endDate?: string;
    // 🔑 NUEVO PROP: Función para notificar y actualizar el backend
    onDeliverConfirm: (stockItemIds: number[], clientName: string, clientPhone: string) => Promise<void>;
}

export const ClientDeliveryModal: React.FC<ClientDeliveryModalProps> = ({
    isOpen, onClose, productName, credentialsList, duration, terms, startDate, endDate, onDeliverConfirm
}) => {
    // Estado para gestionar cuentas pendientes de asignar
    const [availableAccounts, setAvailableAccounts] = useState<any[]>([]);
    const [assignedCount, setAssignedCount] = useState(0); // Cuantas vamos a asignar AHORA
    const [clientName, setClientName] = useState('');
    const [clientPhone, setClientPhone] = useState('');
    const [copied, setCopied] = useState(false);

    // Cargar cuentas al abrir
    useEffect(() => {
        if (isOpen && credentialsList) {
            // Aseguramos que los datos sean una copia profunda
            setAvailableAccounts(credentialsList.map(item => ({ ...item })));
            setAssignedCount(1); // Por defecto asignamos 1
        }
    }, [isOpen, credentialsList]);

    if (!isOpen) return null;

    const totalBought = credentialsList.length;
    const remaining = availableAccounts.length;
    const isFinished = remaining === 0;

    const safeStartDate = startDate || new Date().toLocaleDateString('es-PE');
    const safeEndDate = endDate || 'Verificar';
    const safeTerms = terms || 'Garantía estándar.';

    // Generar mensaje con las cuentas seleccionadas
    const generateMessage = () => {
        // Tomamos las primeras N cuentas disponibles según assignedCount
        const accountsToSend = availableAccounts.slice(0, assignedCount);

        let message = `Hola *${clientName || 'Cliente'}*, aquí tienes tu pedido:\n\n`;
        message += `📦 *Producto:* ${productName} (x${assignedCount})\n`;
        message += `📅 *Inicio:* ${safeStartDate} | 🏁 *Fin:* ${safeEndDate}\n`;
        message += `--------------------------------\n`;

        accountsToSend.forEach((cred, index) => {
            message += `🔹 *Cuenta ${index + 1}:*\n`;
            Object.entries(cred).forEach(([key, value]) => {
                // Excluir el stockId del mensaje de credenciales
                if (key !== 'stockId' && key !== 'sold_at' && key !== 'clientName' && key !== 'clientPhone') {
                    const label = key.charAt(0).toUpperCase() + key.slice(1);
                    message += `${label}: ${value}\n`;
                }
            });
            message += `\n`;
        });

        message += `--------------------------------\n`;
        message += `📝 *Términos:* ${safeTerms}\n`;
        message += `✅ *¡Gracias por tu compra!*`;
        return { message, accountsToSend };
    };

    const handleProcessDelivery = async (method: 'whatsapp' | 'copy') => {
        if (!isFinished && !clientPhone) {
            alert("El teléfono es obligatorio para registrar la entrega.");
            return;
        }
        if (!isFinished && !clientName) {
            alert("El nombre del cliente es obligatorio para registrar la entrega.");
            return;
        }

        const { message, accountsToSend } = generateMessage();

        // 🔑 CRÍTICO: Obtenemos los IDs de stock para el backend
        const stockItemIds = accountsToSend.map((a: any) => a.stockId).filter(id => id !== undefined && id !== null);

        if (stockItemIds.length === 0) {
            alert("Error: No se encontraron IDs de stock para registrar el cliente.");
            return;
        }

        // Acción principal (Whatsapp o Copiar)
        if (method === 'whatsapp') {
            const cleanPhone = clientPhone.replace('+', '');
            window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`, '_blank');
        } else {
            navigator.clipboard.writeText(message);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }

        try {
            // 🔑 LLAMAR AL BACKEND PARA REGISTRAR LOS DATOS DEL CLIENTE
            await onDeliverConfirm(stockItemIds, clientName, clientPhone);
        } catch (e) {
            console.error("Error al confirmar entrega en backend:", e);
            alert("Advertencia: Se envió el mensaje, pero hubo un error al registrar los datos del cliente en la base de datos.");
        }


        // 🟢 LÓGICA DE ACTUALIZACIÓN LOCAL: Remover las cuentas enviadas de la lista disponible
        const idsSent = new Set(stockItemIds);
        // Filtramos por el stockId, que ahora sí está presente
        const newAvailable = availableAccounts.filter((a: any) => !idsSent.has(a.stockId));

        setAvailableAccounts(newAvailable);

        // Resetear formulario para el siguiente
        setClientName('');
        setClientPhone('');
        // Ajustar el contador por defecto (1 o 0 si terminó)
        setAssignedCount(newAvailable.length > 0 ? 1 : 0);
    };

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/90 backdrop-blur-sm" onClick={isFinished ? onClose : undefined}></div>

            <div className="relative bg-surface p-6 rounded-3xl border border-border w-full max-w-md shadow-2xl animate-bounce-in max-h-[90vh] overflow-y-auto custom-scrollbar">

                {/* HEADER */}
                <div className="text-center mb-6">
                    <div className={`inline-flex p-4 rounded-full mb-4 shadow-[0_0_15px_rgba(0,0,0,0.3)] transition-colors ${isFinished ? 'bg-white/10 text-textSecondary' : 'bg-success/10 text-success'}`}>
                        {isFinished ? <CheckCircle size={32} /> : <Package size={32} />}
                    </div>
                    <h2 className="text-2xl font-bold text-white">
                        {isFinished ? '¡Todo Entregado!' : 'Gestión de Entrega'}
                    </h2>

                    {!isFinished && (
                        <div className="flex justify-center gap-2 mt-2">
                            <span className="text-xs font-bold bg-primary/20 text-primary px-2 py-1 rounded-md border border-primary/30">
                                Compraste: {totalBought}
                            </span>
                            <span className="text-xs font-bold bg-warning/20 text-warning px-2 py-1 rounded-md border border-warning/30 animate-pulse">
                                Faltan asignar: {remaining}
                            </span>
                        </div>
                    )}
                </div>

                {/* CONTENIDO PRINCIPAL */}
                {!isFinished ? (
                    <>
                        {/* Selector de Cantidad */}
                        <div className="bg-black/30 p-4 rounded-xl border border-white/5 mb-6">
                            <div className="flex justify-between items-center mb-4">
                                <label className="text-sm text-textSecondary font-medium flex items-center gap-2">
                                    <Users size={16} /> Asignar a este cliente:
                                </label>

                                <div className="flex items-center gap-2">
                                    <div className="flex items-center gap-3 bg-surface rounded-lg p-1 border border-border">
                                        <button
                                            onClick={() => setAssignedCount(c => Math.max(1, c - 1))}
                                            className="w-8 h-8 flex items-center justify-center hover:bg-white/10 rounded text-white font-bold transition-colors"
                                        >
                                            -
                                        </button>
                                        <span className="w-8 text-center font-bold text-primary">{assignedCount}</span>
                                        <button
                                            onClick={() => setAssignedCount(c => Math.min(remaining, c + 1))}
                                            className="w-8 h-8 flex items-center justify-center hover:bg-white/10 rounded text-white font-bold transition-colors"
                                        >
                                            +
                                        </button>
                                    </div>

                                    {/* 🟢 Botón TODAS: Asigna el máximo restante automáticamente */}
                                    {remaining > 1 && (
                                        <button
                                            onClick={() => setAssignedCount(remaining)}
                                            className="text-xs font-bold text-accent hover:text-white transition-colors px-2 py-1.5 bg-accent/10 hover:bg-accent/20 rounded border border-accent/20"
                                            title="Asignar todas las restantes"
                                        >
                                            Todas
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Vista previa compacta */}
                            <div className="bg-white/5 p-3 rounded-lg border border-white/5">
                                <p className="text-xs text-textSecondary mb-1">Enviando {assignedCount} cuenta(s) de:</p>
                                <p className="font-bold text-white truncate">{productName}</p>
                            </div>
                        </div>

                        {/* Formulario */}
                        <div className="space-y-4 mb-6">
                            <div>
                                <label className="block text-xs font-bold text-textSecondary uppercase mb-2">Datos del Cliente (OBLIGATORIO)</label>
                                <input
                                    type="text"
                                    value={clientName}
                                    onChange={(e) => setClientName(e.target.value)}
                                    placeholder="Nombre del Cliente Final"
                                    className="w-full px-4 py-3 bg-black/30 border border-border rounded-xl text-white focus:border-primary outline-none mb-3 text-sm"
                                    required
                                />
                                <PhoneInput value={clientPhone} onChange={setClientPhone} required />
                            </div>
                        </div>

                        {/* Botones de Acción */}
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                onClick={() => handleProcessDelivery('copy')}
                                className="py-3 rounded-xl font-bold text-textSecondary border border-border hover:bg-white/5 transition-colors flex items-center justify-center gap-2 text-sm"
                            >
                                {copied ? <Check size={18} /> : <Copy size={18} />}
                                {copied ? 'Copiado' : 'Copiar'}
                            </button>

                            <button
                                onClick={() => handleProcessDelivery('whatsapp')}
                                className="py-3 rounded-xl font-bold text-white bg-[#25D366] hover:bg-[#20BD5C] shadow-lg shadow-success/20 transition-all flex items-center justify-center gap-2 text-sm group"
                            >
                                <MessageCircle size={18} className="group-hover:animate-pulse" />
                                Enviar y Siguiente
                            </button>
                        </div>

                        <p className="text-[10px] text-center text-textSecondary mt-4 opacity-60">
                            Al enviar, estas {assignedCount} cuentas se **marcarán como entregadas y se registrará el cliente**. Podrás seguir con las {remaining - assignedCount} restantes.
                        </p>
                    </>
                ) : (
                    // PANTALLA FINAL
                    <div className="text-center space-y-6">
                        <div className="bg-success/5 p-6 rounded-2xl border border-success/20">
                            <p className="text-lg font-medium text-white mb-2">¡Proceso Completado!</p>
                            <p className="text-sm text-textSecondary">
                                Has asignado las <span className="font-bold text-white">{totalBought}</span> cuentas exitosamente.
                            </p>
                        </div>

                        <button
                            onClick={onClose}
                            className="w-full py-4 rounded-xl font-bold text-black bg-white hover:bg-gray-200 shadow-lg transition-all flex items-center justify-center gap-2"
                        >
                            <span>Finalizar y Salir</span>
                            <ArrowLeft size={20} />
                        </button>
                    </div>
                )}

            </div>
        </div>
    );
};