import React, { useState, useEffect, useCallback } from 'react';
import { Clock, UserPlus, Mail, Loader2, AlertTriangle, CheckCircle, X, Search, Hash } from 'lucide-react';
import { io } from 'socket.io-client';

interface PendingUser {
  id: number;
  username: string;
  email: string;
  registrationDate: string;
  referralCodeUsed: string; // 🔑 Nuevo campo para el código de referido
}

const API_URL = import.meta.env.VITE_API_URL;

const PendingUserTable: React.FC = () => {
  const [pendingUsers, setPendingUsers] = useState<PendingUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<number | null>(null);
  // Estado para el término de búsqueda
  const [searchTerm, setSearchTerm] = useState('');

  const fetchPendingUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // NOTA: En producción, se debe verificar el token de sesión del Admin.
      const response = await fetch(`${API_URL}/admin/pending-users`);

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new Error("Acceso denegado. Solo administradores pueden ver esta información.");
        }
        throw new Error('Error al cargar los usuarios pendientes.');
      }

      // Asumimos que el backend ahora devuelve el campo referralCodeUsed
      const data: PendingUser[] = await response.json();
      setPendingUsers(data);
    } catch (err) {
      console.error("Fetch Pending Users Error:", err);
      setError(err instanceof Error ? err.message : "Error desconocido al conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Handler para Aprobar Usuario (Promover a Distribuidor/distribuidor)
  const handleApprove = async (user: PendingUser) => {
    if (!confirm(`¿Estás seguro de que quieres APROBAR a ${user.username} como DISTRIBUIDOR/distribuidor? Esto cambiará su rol y le dará acceso a beneficios.`)) {
      return;
    }
    setProcessingId(user.id);

    try {
      // Usamos el mismo endpoint, asumiendo que el backend sabe que esta aprobación es para un cambio de rol
      const response = await fetch(`${API_URL}/admin/user/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `Error al aprobar usuario.`);
      }

      alert(`Cuenta de ${user.username} aprobada exitosamente y promovida a Distribuidor/distribuidor.`);
      // El socket se encargará de refrescar la lista
    } catch (err) {
      console.error(`Approve User Error:`, err);
      alert(err instanceof Error ? err.message : "Error desconocido.");
    } finally {
      setProcessingId(null);
    }
  };

  // 🔑 Handler para Rechazar Usuario (CONECTADO AL BACKEND)
  const handleReject = async (user: PendingUser) => {
    if (!confirm(`¿Estás seguro de que quieres RECHAZAR la solicitud de ${user.username}?`)) {
      return;
    }
    setProcessingId(user.id);

    try {
      // Llamada al endpoint de rechazo que creamos en el backend
      const response = await fetch(`${API_URL}/admin/user/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al rechazar la solicitud.');
      }

      alert(`Solicitud de ${user.username} rechazada correctamente.`);
      // La UI se actualizará sola gracias al socket 'pendingUsersUpdated'
    } catch (err) {
      console.error(`Reject User Error:`, err);
      alert(err instanceof Error ? err.message : "Error al rechazar usuario.");
    } finally {
      setProcessingId(null);
    }
  };


  // Efecto para cargar usuarios y escuchar Socket.io
  useEffect(() => {
    if (!API_URL) {
      setError("Error de configuración: VITE_API_URL no está definida en el entorno.");
      setLoading(false);
      return;
    }

    fetchPendingUsers();

    // Configuración de Socket.io
    const socket = io(API_URL);

    // Escuchar evento de actualización de usuarios pendientes
    socket.on('pendingUsersUpdated', () => {
      console.log('Received pendingUsersUpdated event. Refreshing pending user list.');
      fetchPendingUsers();
    });

    return () => {
      socket.disconnect();
    };
  }, [fetchPendingUsers]);

  // Lógica de filtrado de usuarios pendientes
  const filteredPendingUsers = pendingUsers.filter(user => {
    const lowerCaseSearchTerm = searchTerm.toLowerCase();
    return (
      user.username.toLowerCase().includes(lowerCaseSearchTerm) ||
      user.email.toLowerCase().includes(lowerCaseSearchTerm) ||
      user.referralCodeUsed.toLowerCase().includes(lowerCaseSearchTerm) // Permitir búsqueda por código
    );
  });


  if (loading && pendingUsers.length === 0) {
    return (
      <div className="flex justify-center items-center h-64 text-primary">
        <Loader2 className="w-8 h-8 animate-spin mr-3" />
        <p>Buscando solicitudes de distribuidores pendientes...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-error/10 border border-error text-error rounded-xl flex items-center space-x-3">
        <AlertTriangle className="w-6 h-6" />
        <p className="font-semibold">{error}</p>
      </div>
    );
  }

  if (pendingUsers.length === 0 && !loading && searchTerm === '') {
    return (
      <div className="p-6 bg-surface/50 text-textSecondary rounded-xl text-center">
        <CheckCircle className="w-10 h-10 mx-auto mb-3 text-success" />
        <p className="text-lg font-semibold">¡No hay solicitudes de distribuidores pendientes!</p>
        <p className="text-sm mt-1">El sistema está al día.</p>
      </div>
    );
  }

  return (
    <div className="bg-surface p-6 rounded-xl shadow-2xl border border-border overflow-x-auto">
      <h2 className="text-2xl font-bold text-text mb-4 flex items-center">
        <Clock className="w-6 h-6 mr-2 text-accent" />
        Solicitudes de Distribuidor Pendientes ({pendingUsers.length})
      </h2>

      {/* Campo de búsqueda */}
      <div className="mb-6 relative">
        <input
          type="text"
          placeholder="Buscar por usuario, email o código de referido..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 bg-surface/70 text-text rounded-lg border border-border focus:ring-primary focus:border-primary transition duration-150"
        />
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-textSecondary" />
      </div>

      {/* Mostrar mensaje si no hay resultados de búsqueda */}
      {filteredPendingUsers.length === 0 && searchTerm !== '' ? (
        <div className="p-6 bg-warning/10 border border-warning text-warning rounded-xl text-center">
          <AlertTriangle className="w-10 h-10 mx-auto mb-3 text-warning" />
          <p className="text-lg font-semibold">No se encontraron solicitudes que coincidan con "{searchTerm}".</p>
        </div>
      ) : (
        <table className="min-w-full divide-y divide-border">
          <thead className="bg-surface/70">
            <tr>
              <th className="px-3 py-3 sm:px-6 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                Usuario
              </th>
              <th className="px-3 py-3 sm:px-6 text-left text-xs font-medium text-textSecondary uppercase tracking-wider hidden sm:table-cell">
                Correo Electrónico
              </th>
              <th className="px-3 py-3 sm:px-6 text-left text-xs font-medium text-textSecondary uppercase tracking-wider hidden md:table-cell">
                Código de Referido
              </th>
              <th className="px-3 py-3 sm:px-6 text-left text-xs font-medium text-textSecondary uppercase tracking-wider hidden lg:table-cell">
                Fecha de Registro
              </th>
              <th className="px-3 py-3 sm:px-6 text-center text-xs font-medium text-textSecondary uppercase tracking-wider">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {/* Usar filteredPendingUsers */}
            {filteredPendingUsers.map((user) => (
              <tr key={user.id} className="hover:bg-surface/50 transition duration-150">
                <td className="px-3 py-4 sm:px-6 whitespace-nowrap">
                  <div className="text-sm font-medium text-text flex items-center">
                    <UserPlus className="w-4 h-4 mr-2 text-primary/70" />
                    {user.username}
                  </div>
                </td>
                <td className="px-3 py-4 sm:px-6 whitespace-nowrap hidden sm:table-cell">
                  <div className="text-sm text-textSecondary flex items-center">
                    <Mail className="w-4 h-4 mr-2 text-secondary/70" />
                    {user.email}
                  </div>
                </td>
                {/* Nueva columna para el código de referido */}
                <td className="px-3 py-4 sm:px-6 whitespace-nowrap hidden md:table-cell">
                  <div className="text-sm font-mono font-semibold text-accent flex items-center">
                    <Hash className="w-4 h-4 mr-2 text-accent/70" />
                    {user.referralCodeUsed}
                  </div>
                </td>
                <td className="px-3 py-4 sm:px-6 whitespace-nowrap hidden lg:table-cell">
                  <div className="text-sm text-textSecondary">
                    {user.registrationDate}
                  </div>
                </td>
                <td className="px-3 py-4 sm:px-6 whitespace-nowrap text-sm font-medium">
                  <div className="flex space-x-2 justify-center">

                    {/* Botón Aprobar */}
                    <button
                      title="Aprobar como Distribuidor/distribuidor"
                      onClick={() => handleApprove(user)}
                      disabled={processingId === user.id}
                      className="p-2 rounded-full bg-success/10 text-success hover:bg-success/20 transition duration-150 hover:scale-110 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {processingId === user.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle className="w-4 h-4" />
                      )}
                    </button>

                    {/* Botón Rechazar */}
                    <button
                      title="Rechazar Solicitud"
                      onClick={() => handleReject(user)}
                      disabled={processingId === user.id}
                      className="p-2 rounded-full bg-error/10 text-error hover:bg-error/20 transition duration-150 hover:scale-110 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default PendingUserTable;
