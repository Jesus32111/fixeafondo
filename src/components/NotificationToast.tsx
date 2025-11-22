import { CheckCircle, XCircle, X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface NotificationToastProps {
    message: string;
    type: 'success' | 'error';
    onClose: () => void;
}

/**
 * Componente de notificación transitoria (Toast)
 * Se auto-cierra después de 5 segundos.
 */
export const NotificationToast = ({ message, type, onClose }: NotificationToastProps) => {
    const [isVisible, setIsVisible] = useState(true);

    // Auto-cierre después de 5 segundos
    useEffect(() => {
        if (isVisible) {
            const timer = setTimeout(() => {
                setIsVisible(false);
                // Esperar la animación de salida antes de llamar a onClose
                setTimeout(onClose, 300);
            }, 5000);

            return () => clearTimeout(timer);
        }
    }, [isVisible, onClose]);

    // CRÍTICO: Aumentado z-index a z-[1000] para asegurar que se sobreponga a todos los overlays (incluyendo el modal de autenticación z-[100])
    const baseClasses = "fixed bottom-6 right-6 p-4 rounded-xl shadow-2xl max-w-sm w-full transition-all duration-300 ease-in-out z-[9999]";
    const typeClasses = type === 'success'
        ? "bg-success/90 text-white border border-success transform translate-y-0 opacity-100"
        : "bg-error/90 text-white border border-error transform translate-y-0 opacity-100";

    const icon = type === 'success' ? <CheckCircle className="w-6 h-6" /> : <XCircle className="w-6 h-6" />;

    if (!isVisible) {
        // Clase para la animación de salida
        return null;
    }

    return (
        <div className={`${baseClasses} ${typeClasses} animate-slideInFromRight`}>
            <div className="flex items-start space-x-3">
                <div className="pt-1 flex-shrink-0">
                    {icon}
                </div>
                <div className="flex-grow">
                    <p className="font-bold text-lg leading-snug">Notificación del Sistema</p>
                    <p className="text-sm mt-1">{message}</p>
                </div>
                <button
                    onClick={() => {
                        setIsVisible(false);
                        setTimeout(onClose, 300);
                    }}
                    className="p-1 rounded-full hover:bg-white/20 transition-colors flex-shrink-0"
                    aria-label="Cerrar notificación"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
};
