import React from 'react';
import { Clock, ShieldCheck, Hash, ArrowLeft, MessageCircle } from 'lucide-react';

interface WaitApprovalModalProps {
  onLogout: () => void;
  onClose: () => void;
  onReset?: () => void;
  referralCode?: string;
}

// Número de soporte (Puedes usar una variable de entorno si prefieres)
const WHATSAPP_NUMBER = "51982493208";

export const WaitApprovalModal: React.FC<WaitApprovalModalProps> = ({ onLogout, onClose, onReset, referralCode }) => {
  const displayCode = referralCode || 'PROCESANDO...';

  // Obtener usuario para el mensaje
  const storedUser = localStorage.getItem('user');
  const username = storedUser ? JSON.parse(storedUser).username : 'Usuario';

  const whatsappMessage = `Hola, compré el rango distribuidor. Mi usuario es: ${username}`;
  const whatsappLink = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsappMessage)}`;

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">

      {/* Fondo oscuro con blur */}
      <div className="absolute inset-0 bg-black/80 backdrop-blur-lg"></div>

      {/* Contenedor del Modal */}
      <div className="relative bg-surface p-8 md:p-12 rounded-3xl border border-warning/30 w-full max-w-lg mx-auto shadow-2xl shadow-warning/10 animate-fadeInSoft overflow-hidden group">

        <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
          <div className="absolute top-[-50px] left-[-50px] w-40 h-40 bg-warning rounded-full blur-[80px]"></div>
          <div className="absolute bottom-[-50px] right-[-50px] w-40 h-40 bg-yellow-600 rounded-full blur-[80px]"></div>
        </div>

        <div className="relative z-10 text-center">

          <div className="inline-block p-4 rounded-full bg-warning/10 border-4 border-warning/30 mb-8 shadow-lg shadow-warning/20 relative">
            <div className="absolute inset-0 rounded-full animate-ping opacity-20 bg-warning"></div>
            <Clock className="w-12 h-12 text-warning relative z-10" />
          </div>

          <h1 className="text-3xl font-bold text-text mb-2 tracking-tight">
            Solicitud Enviada
          </h1>

          <div className="text-lg text-textSecondary mb-8 leading-relaxed">
            <p className="mb-4">Espera a que el administrador te suba de rango a</p>

            <div className="my-6 relative inline-block">
              <div className="absolute -inset-4 bg-warning/20 blur-xl rounded-full opacity-50 animate-pulse"></div>
              <span className="relative text-5xl font-extrabold bg-gradient-to-r from-[#FFD700] via-[#FFF8DC] to-[#FFD700] bg-clip-text text-transparent drop-shadow-sm tracking-wider animate-pulse">
                DISTRIBUIDOR
              </span>
            </div>

            <p className="mt-2">con el código de referido:</p>
          </div>

          <div className="bg-black/40 p-5 rounded-2xl border border-white/10 mb-6 flex flex-col items-center justify-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-warning/50 to-transparent opacity-50"></div>

            <div className="flex items-center space-x-3">
              <Hash className="w-5 h-5 text-textSecondary" />
              <code className="text-3xl font-mono font-bold text-white tracking-[0.2em] uppercase">
                {displayCode}
              </code>
            </div>
            <p className="text-xs text-warning/70 mt-2 font-medium flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" /> Verificación manual requerida
            </p>
          </div>

          {/* 🟢 BOTÓN WHATSAPP AGREGADO */}
          <a
            href={whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-3 px-6 py-3.5 mb-3 bg-[#25D366] text-white font-bold rounded-xl hover:bg-[#20BD5C] hover:scale-[1.02] shadow-lg shadow-green-900/20 transition-all duration-300"
          >
            <MessageCircle size={22} />
            <span>Confirmar Compra por WhatsApp</span>
          </a>

          {/* Botón de Acción (Cambiar código / Regresar) */}
          <button
            onClick={onReset || onLogout}
            className="w-full flex items-center justify-center gap-3 px-6 py-3.5 bg-surface border border-border text-textSecondary font-semibold rounded-xl hover:bg-warning/10 hover:text-warning hover:border-warning/50 transition-all duration-300 group/btn"
          >
            <ArrowLeft size={20} className="group-hover/btn:-translate-x-1 transition-transform" />
            <span>Cambiar código de referido</span>
          </button>

          <p className="text-xs text-textSecondary/50 mt-4">
            Recibirás una notificación cuando el proceso termine.
          </p>
        </div>
      </div>
    </div>
  );
};