import React, { useEffect, useState } from 'react';
import { X, Check, Star, Sparkles, Copy, Gift } from 'lucide-react'; // Importamos Gift y Copy

interface CelebrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  referralCode?: string; // 🔑 Recibimos el código como prop opcional
}

const ConfettiParticle = ({ delay, color, left, duration }: { delay: number, color: string, left: string, duration: string }) => (
    <div 
        className="absolute top-[-20px] w-3 h-3 rounded-sm animate-fall"
        style={{
            left: left,
            backgroundColor: color,
            animationDelay: `${delay}s`,
            animationDuration: duration,
            opacity: 0.8
        }}
    />
);

export const CelebrationModal: React.FC<CelebrationModalProps> = ({ isOpen, onClose, referralCode }) => {
  const [particles, setParticles] = useState<React.ReactNode[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
        const colors = ['#FFD700', '#FF69B4', '#00BFFF', '#32CD32', '#9E7FFF', '#FF4500'];
        const newParticles = Array.from({ length: 100 }).map((_, i) => (
            <ConfettiParticle 
                key={i} 
                delay={Math.random() * 3} 
                color={colors[Math.floor(Math.random() * colors.length)]}
                left={`${Math.random() * 100}%`} 
                duration={`${Math.random() * 2 + 3}s`} 
            />
        ));
        setParticles(newParticles);
    } else {
        setParticles([]);
        setCopied(false);
    }
  }, [isOpen]);

  const handleCopy = () => {
      if (referralCode) {
          navigator.clipboard.writeText(referralCode);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
      }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 overflow-hidden">
      <div className="absolute inset-0 bg-black/90 backdrop-blur-md transition-opacity" onClick={onClose}></div>

      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
          {particles}
      </div>

      <div className="relative z-10 bg-surface p-[3px] rounded-3xl max-w-md w-full shadow-2xl animate-bounce-in group overflow-hidden">
        
        <div className="absolute inset-[-500%] animate-[spin_4s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#FF0000_0%,#FFFF00_16%,#00FF00_33%,#00FFFF_50%,#0000FF_66%,#FF00FF_83%,#FF0000_100%)] opacity-50 blur-xl" />

        <div className="relative bg-surface rounded-[21px] p-10 text-center overflow-hidden">
            
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-success/10 rounded-full blur-[80px]"></div>

            <button onClick={onClose} className="absolute top-4 right-4 text-textSecondary hover:text-white z-20">
                <X size={24} />
            </button>

            <div className="relative z-10">
                <div className="inline-flex p-4 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 shadow-lg shadow-yellow-500/30 mb-6 animate-pulse">
                    <Star size={48} className="text-white fill-white" />
                </div>

                <h2 className="text-4xl font-extrabold text-white mb-2 tracking-tight">
                    ¡FELICIDADES!
                </h2>
                
                <div className="flex items-center justify-center gap-2 mb-6">
                    <Sparkles className="text-yellow-400 animate-spin-slow" size={20} />
                    <span className="text-xl font-bold bg-gradient-to-r from-success to-emerald-400 bg-clip-text text-transparent">
                        YA ERES distribuidor
                    </span>
                    <Sparkles className="text-yellow-400 animate-spin-slow" size={20} />
                </div>

                <p className="text-textSecondary mb-6">
                    Tu solicitud ha sido aprobada. Aquí tienes tu código de referido único para empezar a ganar:
                </p>

                {/* 🔑 SECCIÓN DEL CÓDIGO DE REFERIDO */}
                {referralCode && (
                    <div className="bg-black/40 border border-white/10 rounded-2xl p-4 mb-8 flex flex-col items-center relative group/code">
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent translate-x-[-100%] group-hover/code:translate-x-[100%] transition-transform duration-1000 pointer-events-none"></div>
                        
                        <p className="text-xs text-textSecondary uppercase tracking-widest mb-1 flex items-center">
                            <Gift className="w-3 h-3 mr-1 text-accent" /> Tu Código Personal
                        </p>
                        
                        <div className="flex items-center gap-3 mt-1">
                            <code className="text-4xl font-mono font-bold text-white tracking-widest drop-shadow-md">
                                {referralCode}
                            </code>
                            <button 
                                onClick={handleCopy}
                                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                                title="Copiar código"
                            >
                                {copied ? <Check size={20} className="text-success" /> : <Copy size={20} />}
                            </button>
                        </div>
                    </div>
                )}

                <button 
                    onClick={onClose}
                    className="w-full py-4 rounded-xl font-bold text-lg bg-gradient-to-r from-success to-emerald-600 text-white shadow-lg shadow-success/30 hover:scale-[1.02] active:scale-95 transition-all"
                >
                    <span className="flex items-center justify-center gap-2">
                        <Check size={24} />
                        COMENZAR AHORA
                    </span>
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};