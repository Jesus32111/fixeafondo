import React, { useState, useEffect, useCallback } from 'react';
import { X, Users, Loader2, AlertTriangle, Calendar, Mail } from 'lucide-react';

interface ReferredUser {
  id: number;
  username: string;
  email: string;
  registrationDate: string;
}

interface ReferredUsersModalProps {
  isOpen: boolean;
  onClose: () => void;
  referralCode: string | null;
  referrerUsername: string | null;
}

// 🔑 Usando variable de entorno VITE_API_URL
const API_URL = import.meta.env.VITE_API_URL; 

export const ReferredUsersModal: React.FC<ReferredUsersModalProps> = ({ 
  isOpen, 
  onClose, 
  referralCode,
  referrerUsername
}) => {
  const [referredUsers, setReferredUsers] = useState<ReferredUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReferredUsers = useCallback(async (code: string) => {
    setLoading(true);
    setError(null);
    
    if (!API_URL) {
        setError("Error de configuración: VITE_API_URL no está definida.");
        setLoading(false);
        return;
    }

    try {
      const response = await fetch(`${API_URL}/admin/referrals/${code}`);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al cargar los referidos.');
      }
      
      const data: ReferredUser[] = await response.json();
      setReferredUsers(data);
    } catch (err) {
      console.error("Fetch Referrals Error:", err);
      setError(err instanceof Error ? err.message : "Error desconocido.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen && referralCode && referralCode !== 'N/A') {
      fetchReferredUsers(referralCode);
    } else if (isOpen) {
        setReferredUsers([]);
        setError("Este usuario no tiene un código de referido personal válido.");
    }
  }, [isOpen, referralCode, fetchReferredUsers]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-surface p-6 rounded-2xl shadow-2xl max-w-3xl w-full border border-border relative animate-fadeInUp">
        
        <button 
          onClick={onClose} 
          className="absolute top-4 right-4 p-2 rounded-full bg-border hover:bg-primary/20 text-text transition"
        >
          <X size={20} />
        </button>

        <h2 className="text-2xl font-bold text-text mb-4 flex items-center">
          <Users className="w-6 h-6 mr-2 text-accent" />
          Referidos por {referrerUsername || 'Usuario'}
        </h2>
        <p className="text-textSecondary mb-6">
            Código: <code className="bg-primary/10 text-primary px-2 py-1 rounded font-mono">{referralCode}</code>
        </p>

        {loading && (
          <div className="flex justify-center items-center h-32 text-primary">
            <Loader2 className="w-6 h-6 animate-spin mr-2" />
            Cargando referidos...
          </div>
        )}

        {error && (
          <div className="p-4 bg-error/10 border border-error text-error rounded-lg flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5" />
            <p>{error}</p>
          </div>
        )}

        {!loading && !error && (
          <>
            <p className="text-textSecondary mb-4">
                Total de usuarios referidos: <strong className="text-text">{referredUsers.length}</strong>
            </p>
            
            {referredUsers.length === 0 ? (
                <div className="p-6 bg-surface/50 text-textSecondary rounded-xl text-center">
                    <Users className="w-10 h-10 mx-auto mb-3 text-accent" />
                    <p className="text-lg font-semibold">Aún no hay usuarios registrados con este código.</p>
                </div>
            ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                    {referredUsers.map((user) => (
                        <div key={user.id} className="p-4 bg-border/50 rounded-lg flex justify-between items-center hover:bg-border/70 transition">
                            <div>
                                <p className="text-text font-semibold">{user.username}</p>
                                <div className="text-sm text-textSecondary flex items-center mt-1">
                                    <Mail className="w-4 h-4 mr-1" />
                                    {user.email}
                                </div>
                            </div>
                            <div className="text-right">
                                <span className="text-xs text-primary font-medium">ID: {user.id}</span>
                                <div className="text-sm text-textSecondary flex items-center justify-end mt-1">
                                    <Calendar className="w-4 h-4 mr-1" />
                                    {user.registrationDate}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
