import React, { useState, useEffect, useCallback } from 'react';
import { DollarSign, User, CreditCard, Loader2, AlertTriangle, CheckCircle, XCircle, Inbox, Search } from 'lucide-react';
import { io, Socket } from 'socket.io-client';

interface Transaction {
  id: string;
  userId: number;
  username: string;
  amount: number;
  method: string;
  date: string;
  status: 'Pendiente' | 'Aprobada' | 'Rechazada' | 'Cancelada';
}

// 🔑 CRÍTICO: Usando variable de entorno VITE_API_URL para la URL del backend
const API_URL = import.meta.env.VITE_API_URL;

export const TransactionTable: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  // 🔑 Nuevo estado para el término de búsqueda
  const [searchTerm, setSearchTerm] = useState('');

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_URL}/admin/transactions`);
      if (!response.ok) {
        throw new Error('No se pudieron cargar las transacciones.');
      }
      const data: Transaction[] = await response.json();
      setTransactions(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Verificar configuración antes de conectar
    if (!API_URL) {
      setError("Error de configuración: VITE_API_URL no está definida en el entorno.");
      setLoading(false);
      return;
    }

    fetchTransactions();

    // 🔑 Configuración de Socket.io usando API_URL del entorno
    const socket: Socket = io(API_URL);

    socket.on('connect', () => {
      console.log('Admin Socket connected for real-time updates.');
    });

    // Escuchar el evento global de actualización
    socket.on('transactionsUpdated', () => {
      console.log('Real-time update received. Refreshing transactions.');
      fetchTransactions();
    });

    return () => {
      socket.disconnect();
    };
  }, [fetchTransactions]);

  const handleUpdateStatus = async (userId: number, transactionId: string, action: 'approve' | 'reject') => {
    setUpdatingId(transactionId);
    try {
      const response = await fetch(`${API_URL}/admin/transaction/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, transactionId }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `Error al ${action === 'approve' ? 'aprobar' : 'rechazar'}`);
      }
      // La recarga de datos ahora se maneja por el evento Socket.io
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Ocurrió un error.');
    } finally {
      setUpdatingId(null);
    }
  };

  // 🔑 Lógica de filtrado: Primero por estado, luego por término de búsqueda
  const pendingTransactions = transactions.filter(tx => tx.status === 'Pendiente');

  const filteredPendingTransactions = pendingTransactions.filter(tx => {
    const lowerCaseSearchTerm = searchTerm.toLowerCase();
    return (
      tx.username.toLowerCase().includes(lowerCaseSearchTerm) ||
      tx.id.toLowerCase().includes(lowerCaseSearchTerm)
    );
  });


  if (loading && transactions.length === 0) {
    return (
      <div className="flex justify-center items-center h-64 text-primary">
        <Loader2 className="w-8 h-8 animate-spin mr-3" />
        <p>Cargando transacciones pendientes...</p>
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

  return (
    <div className="bg-surface p-6 rounded-xl shadow-2xl border border-border overflow-x-auto">
      <h2 className="text-2xl font-bold text-text mb-6 flex items-center">
        <DollarSign className="w-6 h-6 mr-2 text-primary" />
        Gestión de Transacciones Pendientes ({pendingTransactions.length})
      </h2>

      {/* 🔑 Campo de búsqueda */}
      <div className="mb-6 relative">
        <input
          type="text"
          placeholder="Buscar por usuario o ID de transacción..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 bg-surface/70 text-text rounded-lg border border-border focus:ring-primary focus:border-primary transition duration-150"
        />
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-textSecondary" />
      </div>

      {/* Mostrar mensaje si no hay resultados de búsqueda */}
      {pendingTransactions.length > 0 && filteredPendingTransactions.length === 0 && searchTerm !== '' ? (
        <div className="p-6 bg-warning/10 border border-warning text-warning rounded-xl text-center">
          <AlertTriangle className="w-10 h-10 mx-auto mb-3 text-warning" />
          <p className="text-lg font-semibold">No se encontraron transacciones pendientes que coincidan con "{searchTerm}".</p>
        </div>
      ) : pendingTransactions.length === 0 ? (
        <div className="p-8 bg-surface/50 text-textSecondary rounded-xl text-center border border-dashed border-border">
          <Inbox className="w-12 h-12 mx-auto mb-4 text-primary/50" />
          <h3 className="text-lg font-semibold text-text">Bandeja Limpia</h3>
          <p>No hay transacciones pendientes de revisión en este momento.</p>
        </div>
      ) : (
        <table className="min-w-full divide-y divide-border">
          <thead className="bg-surface/70">
            <tr>
              <th className="px-3 py-3 sm:px-6 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">Usuario</th>
              <th className="px-3 py-3 sm:px-6 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">Cantidad (USD)</th>
              <th className="px-3 py-3 sm:px-6 text-left text-xs font-medium text-textSecondary uppercase tracking-wider hidden md:table-cell">Método de Pago</th>
              <th className="px-3 py-3 sm:px-6 text-center text-xs font-medium text-textSecondary uppercase tracking-wider">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {/* Usar filteredPendingTransactions */}
            {filteredPendingTransactions.map((tx) => (
              <tr key={tx.id} className="hover:bg-surface/50 transition duration-150">
                <td className="px-3 py-4 sm:px-6 whitespace-nowrap">
                  <div className="text-sm font-medium text-text flex items-center">
                    <User className="w-4 h-4 mr-2 text-primary/70" />
                    {tx.username}
                  </div>
                </td>
                <td className="px-3 py-4 sm:px-6 whitespace-nowrap">
                  <div className="text-sm font-semibold text-success">
                    ${tx.amount.toFixed(2)}
                  </div>
                </td>
                <td className="px-3 py-4 sm:px-6 whitespace-nowrap hidden md:table-cell">
                  <div className="text-sm text-textSecondary flex items-center">
                    <CreditCard className="w-4 h-4 mr-2 text-secondary/70" />
                    {tx.method}
                  </div>
                </td>
                <td className="px-3 py-4 sm:px-6 whitespace-nowrap text-sm font-medium">
                  <div className="flex space-x-2 justify-center">
                    {updatingId === tx.id ? (
                      <Loader2 className="w-5 h-5 animate-spin text-primary" />
                    ) : (
                      <>
                        <button
                          onClick={() => handleUpdateStatus(tx.userId, tx.id, 'approve')}
                          title="Aprobar Transacción"
                          className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-success/10 text-success hover:bg-success/20 transition duration-150"
                        >
                          <CheckCircle className="w-4 h-4" />
                          <span>Aceptar</span>
                        </button>
                        <button
                          onClick={() => handleUpdateStatus(tx.userId, tx.id, 'reject')}
                          title="Rechazar Transacción"
                          className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-error/10 text-error hover:bg-error/20 transition duration-150"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>Rechazar</span>
                        </button>
                      </>
                    )}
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
