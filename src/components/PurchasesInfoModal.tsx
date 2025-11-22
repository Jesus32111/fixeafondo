import React from 'react';
import { X, FileText, Info, ClipboardList } from 'lucide-react';

interface PurchaseInfoModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    content: string;
    type: 'details' | 'terms' | 'instructions';
}

export const PurchaseInfoModal: React.FC<PurchaseInfoModalProps> = ({ isOpen, onClose, title, content, type }) => {
    if (!isOpen) return null;

    let Icon = Info;
    let colorClass = "text-primary";
    let bgClass = "bg-primary/10";

    if (type === 'terms') {
        Icon = FileText;
        colorClass = "text-warning";
        bgClass = "bg-warning/10";
    }
    if (type === 'instructions') {
        Icon = ClipboardList;
        colorClass = "text-success";
        bgClass = "bg-success/10";
    }

    return (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
            {/* Fondo oscuro con cierre al hacer clic */}
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity" onClick={onClose}></div>

            <div className="relative bg-surface p-6 md:p-8 rounded-2xl border border-white/10 w-full max-w-lg shadow-2xl animate-bounce-in flex flex-col max-h-[85vh]">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/10 text-textSecondary hover:text-white transition-colors"
                >
                    <X size={20} />
                </button>

                <div className="flex items-center gap-4 mb-6 border-b border-white/10 pb-4 flex-shrink-0">
                    <div className={`p-3.5 rounded-xl ${bgClass} ${colorClass} shadow-lg`}>
                        <Icon size={28} />
                    </div>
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
                    <button
                        onClick={onClose}
                        className="px-6 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white font-semibold transition-all border border-white/5 hover:border-white/20"
                    >
                        Cerrar
                    </button>
                </div>
            </div>
        </div>
    );
};