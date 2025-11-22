import React, { useState, useEffect, useCallback } from 'react';
import { Users, Mail, Phone, Gift, Loader2, AlertTriangle, Ban, X, Star, CheckCircle, Search } from 'lucide-react';
import { UpgradeUserModal } from './UpgradeUserModal';
import { io } from 'socket.io-client';
import { ReferredUsersModal } from './ReferredUserModal';

interface User {
  id: number;
  username: string;
  email: string;
  phone: string;
  referralCode: string;
  role: string;
  balance: number;
  isBanned: boolean;
  // discountPercentage eliminado de la interfaz
}

const API_URL = import.meta.env.VITE_API_URL;

export const UserTable: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isReferralModalOpen, setIsReferralModalOpen] = useState(false);
  const [selectedReferralCode, setSelectedReferralCode] = useState<string | null>(null);
  const [selectedReferrerUsername, setSelectedReferrerUsername] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_URL}/admin/users`);
      if (!response.ok) throw new Error('Error al cargar usuarios.');
      const data: User[] = await response.json();
      setUsers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido.");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleToggleBan = async (user: User) => {
    const newBanStatus = user.isBanned ? 0 : 1;
    if (!confirm(`¿${user.isBanned ? 'Desbanear' : 'Banear'} a ${user.username}?`)) return;

    try {
      await fetch(`${API_URL}/admin/user/toggle-ban`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, banStatus: newBanStatus }),
      });
      fetchUsers();
    } catch (err) {
      alert("Error al cambiar estado de baneo.");
    }
  };

  // 🟢 NUEVA FUNCIÓN: Eliminar Código de Referido
  const handleRemoveReferral = async (user: User) => {
    if (!user.referralCode || user.referralCode === 'N/A') {
      alert("Este usuario no tiene un código de referido activo.");
      return;
    }

    if (!confirm(`¿Estás seguro de que quieres ELIMINAR el código de referido "${user.referralCode}" de ${user.username}? \n\nEsta acción es irreversible y el código dejará de funcionar.`)) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/admin/user/remove-referral`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Error al eliminar el código.');
      }

      alert("Código de referido eliminado exitosamente.");
      // La lista se actualizará automáticamente por el socket
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : "Error de conexión.");
    }
  };

  const handleViewReferrals = (user: User) => {
    if (user.referralCode && user.referralCode !== 'N/A') {
      setSelectedReferralCode(user.referralCode);
      setSelectedReferrerUsername(user.username);
      setIsReferralModalOpen(true);
    } else {
      alert("Este usuario no tiene código de referido.");
    }
  };

  useEffect(() => {
    if (!API_URL) return;
    fetchUsers();
    const socket = io(API_URL);
    socket.on('usersUpdated', () => fetchUsers());
    return () => { socket.disconnect(); };
  }, [fetchUsers]);

  const handleUpgrade = (user: User) => { setSelectedUser(user); setIsModalOpen(true); };
  const handleCloseModal = () => { setIsModalOpen(false); setSelectedUser(null); };
  const handleUpdateSuccess = () => { fetchUsers(); handleCloseModal(); };

  const filteredUsers = users.filter(user =>
    user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading && users.length === 0) return <div className="flex justify-center h-64"><Loader2 className="animate-spin" /></div>;
  if (error) return <div className="p-6 bg-error/10 text-error">{error}</div>;

  return (
    <>
      <div className="bg-surface p-6 rounded-xl shadow-2xl border border-border overflow-x-auto">
        <h2 className="text-2xl font-bold text-text mb-4 flex items-center">
          <Users className="w-6 h-6 mr-2 text-primary" /> Gestión de Usuarios ({users.length})
        </h2>

        <div className="mb-6 relative">
          <input
            type="text"
            placeholder="Buscar por nombre de usuario o email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-surface/70 text-text rounded-lg border border-border focus:ring-primary focus:border-primary"
          />
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-textSecondary" />
        </div>

        <table className="min-w-full divide-y divide-border">
          <thead className="bg-surface/70">
            <tr>
              <th className="px-3 py-3 text-left text-xs font-medium text-textSecondary uppercase">Usuario</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-textSecondary uppercase hidden sm:table-cell">Email</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-textSecondary uppercase hidden md:table-cell">Celular</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-textSecondary uppercase hidden lg:table-cell">Referido</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-textSecondary uppercase">Rol</th>
              <th className="px-3 py-3 text-center text-xs font-medium text-textSecondary uppercase">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {filteredUsers.map((user) => (
              <tr key={user.id} className="hover:bg-surface/50 transition">
                <td className="px-3 py-4 whitespace-nowrap text-sm font-medium text-text">{user.username}</td>
                <td className="px-3 py-4 whitespace-nowrap hidden sm:table-cell text-sm text-textSecondary"><div className="flex items-center"><Mail className="w-4 h-4 mr-2" />{user.email}</div></td>
                <td className="px-3 py-4 whitespace-nowrap hidden md:table-cell text-sm text-textSecondary"><div className="flex items-center"><Phone className="w-4 h-4 mr-2" />{user.phone}</div></td>
                <td className="px-3 py-4 whitespace-nowrap hidden lg:table-cell">
                  <button onClick={() => handleViewReferrals(user)} disabled={user.referralCode === 'N/A'} className={`text-sm font-mono flex items-center ${user.referralCode === 'N/A' ? 'text-textSecondary' : 'text-accent hover:text-primary'}`}>
                    <Gift className="w-4 h-4 mr-2" />{user.referralCode}
                  </button>
                </td>
                <td className="px-3 py-4 whitespace-nowrap">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                    ${user.role === 'Admin' ? 'bg-error/20 text-error' :
                      user.role === 'Distribuidor Premium' ? 'bg-secondary/20 text-secondary' :
                        user.role === 'distribuidor' ? 'bg-primary/20 text-primary' :
                          user.role === 'proveedor' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-success/20 text-success'}`}>
                    {user.role}
                  </span>
                  {user.isBanned && <span className="ml-2 px-2 inline-flex text-xs font-semibold rounded-full bg-error/50 text-white">BANEADO</span>}
                </td>
                <td className="px-3 py-4 whitespace-nowrap text-center">
                  <div className="flex space-x-2 justify-center">

                    <button
                      onClick={() => handleToggleBan(user)}
                      className={`p-2 rounded-full hover:scale-110 ${user.isBanned ? 'bg-success/10 text-success' : 'bg-error/10 text-error'}`}
                      title={user.isBanned ? "Desbanear usuario" : "Banear usuario"}
                    >
                      {user.isBanned ? <CheckCircle className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                    </button>

                    {/* 🟢 BOTÓN ELIMINAR CÓDIGO (CONECTADO) */}
                    <button
                      onClick={() => handleRemoveReferral(user)}
                      className="p-2 rounded-full bg-warning/10 text-warning hover:scale-110"
                      title="Eliminar código de referido permanentemente"
                    >
                      <X className="w-4 h-4" />
                    </button>

                    <button onClick={() => handleUpgrade(user)} className="p-2 rounded-full bg-accent/10 text-accent hover:scale-110" title="Editar usuario">
                      <Star className="w-4 h-4" />
                    </button>

                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <UpgradeUserModal user={selectedUser} isOpen={isModalOpen} onClose={handleCloseModal} onUpdateSuccess={handleUpdateSuccess} />
      <ReferredUsersModal isOpen={isReferralModalOpen} onClose={() => setIsReferralModalOpen(false)} referralCode={selectedReferralCode} referrerUsername={selectedReferrerUsername} />
    </>
  );
};