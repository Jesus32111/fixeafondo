import React, { useState, useEffect } from 'react';
import { X, DollarSign, CheckCircle, Loader2, AlertTriangle, Star, Briefcase } from 'lucide-react';

interface User {
  id: number;
  username: string;
  role: string;
  balance: number;
}

interface UpgradeUserModalProps {
  user: User | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateSuccess: () => void;
}

const API_URL = import.meta.env.VITE_API_URL;

const availableRoles = [
  { value: 'Usuario', label: 'Usuario Estándar' },
  { value: 'distribuidor', label: 'Distribuidor' },
  { value: 'Distribuidor Premium', label: 'Distribuidor Premium' }, // Agregado para admin manual
  { value: 'proveedor', label: 'Proveedor' },
];

export const UpgradeUserModal: React.FC<UpgradeUserModalProps> = ({ user, isOpen, onClose, onUpdateSuccess }) => {
  const [balanceChange, setBalanceChange] = useState<string>('');
  const [selectedRole, setSelectedRole] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    if (user) {
      setSelectedRole(user.role);
      setBalanceChange('');
      setMessage(null);
    }
  }, [user]);

  if (!isOpen || !user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    if (!API_URL) {
      setMessage({ type: 'error', text: 'Error de configuración: VITE_API_URL no está definida.' });
      setLoading(false);
      return;
    }

    const roleToUpdate = user.role === 'Admin' ? 'Admin' : selectedRole;
    const balanceDelta = parseFloat(balanceChange) || 0;

    try {
      const response = await fetch(`${API_URL}/admin/user/update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          balanceChange: balanceDelta,
          newRole: roleToUpdate,
          // discountPercentage eliminado del body
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Error desconocido al actualizar el usuario.');
      }

      setMessage({ type: 'success', text: data.message || 'Usuario actualizado exitosamente.' });
      setTimeout(() => {
        onUpdateSuccess();
      }, 1500);

    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Error de conexión.' });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => { if (!loading) onClose(); };
  const isAdmin = user.role === 'Admin';

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex justify-center items-center p-4 backdrop-blur-sm transition-opacity duration-300">
      <div className="bg-surface w-full max-w-lg rounded-2xl shadow-2xl border border-border transform scale-100 transition-transform duration-300">

        <header className="p-6 border-b border-border flex justify-between items-center">
          <h3 className="text-xl font-bold text-text flex items-center">
            <Star className="w-5 h-5 mr-2 text-accent" />
            Mejorar Usuario: {user.username}
          </h3>
          <button onClick={handleClose} className="p-2 rounded-full text-textSecondary hover:bg-border transition">
            <X className="w-5 h-5" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">

          <div className="p-4 bg-border/50 rounded-lg text-sm font-medium text-text flex justify-between items-center">
            <span>Saldo Actual:</span>
            <span className="text-lg font-mono text-success">${user.balance?.toFixed(2) || '0.00'}</span>
          </div>

          {/* 1. Aumentar Saldo */}
          <div>
            <label htmlFor="balanceChange" className="block text-sm font-medium text-textSecondary mb-2 flex items-center">
              <DollarSign className="w-4 h-4 mr-2 text-success" />
              Aumentar/Reducir Saldo (Monto)
            </label>
            <input
              id="balanceChange"
              type="number"
              step="0.01"
              value={balanceChange}
              onChange={(e) => setBalanceChange(e.target.value)}
              placeholder="Ej: 50.00 (aumentar) o -10.00 (reducir)"
              className="w-full p-3 bg-border/50 border border-border rounded-lg text-text focus:ring-primary focus:border-primary transition"
            />
          </div>

          {/* 2. Seleccionar Rol */}
          <div>
            <label htmlFor="roleSelect" className="block text-sm font-medium text-textSecondary mb-2 flex items-center">
              <Briefcase className="w-4 h-4 mr-2 text-secondary" />
              Asignar Rol
            </label>
            <select
              id="roleSelect"
              value={isAdmin ? 'Admin' : selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              disabled={isAdmin}
              className={`w-full p-3 bg-border/50 border border-border rounded-lg text-text focus:ring-primary focus:border-primary transition appearance-none ${isAdmin ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {isAdmin ? (<option value="Admin">Administrador (Fijo)</option>) : (
                availableRoles.map(role => (
                  <option key={role.value} value={role.value}>{role.label}</option>
                ))
              )}
            </select>
          </div>

          {/* Mensajes */}
          {message && (
            <div className={`p-3 rounded-lg flex items-center space-x-2 ${message.type === 'success' ? 'bg-success/10 text-success' : 'bg-error/10 text-error'}`}>
              {message.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
              <p className="text-sm font-medium">{message.text}</p>
            </div>
          )}

          <div className="pt-4 flex justify-end space-x-3">
            <button type="button" onClick={handleClose} disabled={loading} className="px-6 py-2 text-sm font-semibold rounded-lg text-textSecondary hover:bg-border transition duration-150">Cancelar</button>
            <button type="submit" disabled={loading} className="px-6 py-2 text-sm font-semibold rounded-lg bg-primary text-white hover:bg-primary/90 transition duration-150 flex items-center justify-center disabled:opacity-50">
              {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : 'Guardar Cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};