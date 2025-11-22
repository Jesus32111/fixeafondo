import React, { useState, useEffect, useCallback } from 'react';
import { User, DollarSign, Shield, CheckCircle, Calendar, Mail, Phone, LogOut, Wallet, Loader2, Copy, Zap, Star, Clock, ArrowUpCircle } from 'lucide-react';

// 🔑 Usar la variable de entorno para la URL de la API
const API_URL = import.meta.env.VITE_API_URL;

// --- Tipos de Datos ---
interface Transaction {
  id: number;
  date: string;
  description: string;
  amount: number;
  type: 'credit' | 'debit';
  status: 'Pendiente' | 'Completada' | 'Cancelada' | 'Rechazada';
}

interface UserProfileData {
  name: string;
  email: string;
  phone: string;
  registrationDate: string;
  role: string;
  balance: number;
  status: string;
  profileImageUrl: string;
  referralCode: string;
  transactionsHistory: Transaction[];
  // 🔴 Eliminado: discountPercentage
  premiumExpiresAt?: string | null; // 🟢 Nuevo campo para fecha de expiración
}

interface RechargeHandlers {
  onConfirm: (amount: number) => Promise<number>;
  onCancel: (id: number) => Promise<void>;
}

// 🔑 Nueva prop: onOpenPremiumModal
interface ProfilePageProps {
  refreshKey: number;
  onOpenRechargeModal: () => void;
  onOpenPremiumModal: () => void; // 🟢 Necesario para el botón de renovar
  setRechargeHandlers: (handlers: RechargeHandlers) => void;
}

const initialUserData: UserProfileData = {
  name: 'Cargando Perfil',
  email: 'cargando@melustreaming.com',
  phone: 'N/A',
  registrationDate: 'N/A',
  role: 'Cargando',
  balance: 0.00,
  status: 'Cargando',
  profileImageUrl: 'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2',
  referralCode: 'Cargando...',
  transactionsHistory: [],
  premiumExpiresAt: null,
};

// --- Componentes Reutilizables ---

const DetailItem = ({ icon: Icon, label, value }: { icon: React.ElementType, label: string, value: string | number }) => (
  <div className="flex items-center space-x-4 p-4 bg-surface rounded-xl shadow-inner border border-border transition-all duration-300 hover:border-primary/50">
    <Icon className="w-6 h-6 text-primary flex-shrink-0" />
    <div>
      <p className="text-sm font-medium text-textSecondary">{label}</p>
      <p className="text-lg font-semibold text-text truncate">{value}</p>
    </div>
  </div>
);

const LoadingSpinner = () => (
  <div className="flex justify-center items-center h-64">
    <Loader2 className="w-10 h-10 text-primary animate-spin" />
    <p className="ml-4 text-xl text-textSecondary">Cargando datos del perfil...</p>
  </div>
);


// --- Secciones de Contenido ---

const ProfileDetails = ({ userData, isLoading, onOpenPremiumModal }: { userData: UserProfileData, isLoading: boolean, onOpenPremiumModal: () => void }) => {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');
  const statusColor = userData.status === 'Activa' ? 'text-success bg-success/10 border-success' : 'text-error bg-error/10 border-error';

  let roleText = userData.role;
  let roleClasses = 'text-textSecondary bg-surface/50 border-border';

  if (userData.role === 'Admin') {
    roleText = 'Administrador';
    roleClasses = 'text-error bg-error/10 border-error';
  } else if (userData.role === 'Distribuidor Premium') {
    roleText = 'Distribuidor Premium';
    roleClasses = 'text-secondary bg-secondary/10 border-secondary';
  } else if (userData.role === 'distribuidor') {
    roleText = 'Distribuidor';
    roleClasses = 'text-accent bg-accent/10 border-accent';
  } else if (userData.role === 'proveedor') {
    roleText = 'Proveedor';
    roleClasses = 'text-yellow-400 bg-yellow-500/10 border-yellow-500 shadow-lg shadow-yellow-500/10';
  } else if (userData.role === 'Usuario') {
    roleText = 'Usuario';
    roleClasses = 'text-success bg-success/10 border-success';
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(userData.referralCode);
    setCopyStatus('copied');
    setTimeout(() => setCopyStatus('idle'), 2000);
  };

  if (isLoading) return <LoadingSpinner />;

  const isPremiumOrSupplier = userData.role === 'Distribuidor Premium' || userData.role === 'Distribuidor';
  const isPremiumRole = userData.role === 'Distribuidor Premium';

  const premiumStatusText = isPremiumOrSupplier ? 'Activado' : 'No';
  const premiumStatusClasses = isPremiumOrSupplier
    ? 'text-warning bg-warning/10 border-warning animate-pulse'
    : 'text-textSecondary bg-surface/50 border-border';

  // Formatear fecha de vencimiento
  const formatDate = (dateString?: string | null) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('es-PE', {
      year: 'numeric', month: 'long', day: 'numeric'
    });
  };

  return (
    <div className="space-y-8">
      <div className="bg-surface p-8 rounded-3xl shadow-2xl border border-border/50 flex flex-col lg:flex-row justify-between items-start lg:items-center">
        <div className="flex flex-col md:flex-row items-center md:items-start text-center md:text-left mb-6 lg:mb-0">
          <img
            src={userData.profileImageUrl}
            alt={userData.name}
            className="w-24 h-24 rounded-full object-cover border-4 border-primary shadow-lg mb-4 md:mb-0 md:mr-6 flex-shrink-0"
          />
          <div>
            <h2 className="text-3xl font-bold text-text mb-1">{userData.name}</h2>
            <div className="flex flex-wrap justify-center md:justify-start gap-2 mb-4">
              <p className={`text-sm font-bold rounded-full px-4 py-1.5 inline-flex items-center gap-2 border ${roleClasses}`}>
                Rol: {roleText}
                {isPremiumRole && <Star className="w-4 h-4 text-warning fill-warning animate-pulse" />}
              </p>

              <p className={`text-sm font-bold rounded-full px-4 py-1.5 inline-block border ${statusColor}`}>
                Estado: {userData.status}
              </p>
            </div>

            <div className="flex space-x-4 justify-center md:justify-start">
              <button className="flex items-center space-x-2 bg-primary text-white px-4 py-2 rounded-xl font-semibold hover:bg-primary/90 transition-colors duration-300 shadow-lg shadow-primary/30">
                <User className="w-5 h-5" />
                <span>Editar Perfil</span>
              </button>
              <button
                onClick={() => console.log('Cerrar Sesión')}
                className="flex items-center space-x-2 bg-error/20 text-error px-4 py-2 rounded-xl font-semibold hover:bg-error/30 transition-colors duration-300 border border-error"
              >
                <LogOut className="w-5 h-5" />
                <span>Cerrar Sesión</span>
              </button>
            </div>
          </div>
        </div>

        <div className="w-full lg:w-auto lg:ml-8 mt-6 lg:mt-0 p-4 bg-primary/10 border border-primary/50 rounded-2xl text-center lg:text-right flex-shrink-0">
          <p className="text-lg font-medium text-textSecondary mb-2">
            Código de Referido
          </p>
          <div className="flex items-center justify-center lg:justify-end space-x-3">
            <p className="text-4xl md:text-5xl font-extrabold text-primary tracking-wider">
              {userData.referralCode}
            </p>
            <button
              onClick={handleCopy}
              className={`p-3 rounded-full transition-all duration-300 
                                ${copyStatus === 'copied'
                  ? 'bg-success text-white hover:bg-success/90'
                  : 'bg-primary text-white hover:bg-primary/90'}`}
              title="Copiar código"
            >
              <Copy className="w-6 h-6" />
            </button>
          </div>
          {copyStatus === 'copied' && (
            <p className="text-sm text-success mt-1">¡Copiado al portapapeles!</p>
          )}
        </div>
      </div>

      <section className="bg-surface p-6 md:p-8 rounded-3xl border border-border shadow-xl">
        <h3 className="text-2xl font-bold text-text mb-6 flex items-center space-x-3">
          <User className="w-7 h-7 text-accent" />
          <span>Datos de Registro</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <DetailItem icon={Mail} label="Correo Electrónico" value={userData.email} />
          <DetailItem icon={Phone} label="Teléfono" value={userData.phone || 'No especificado'} />
          <DetailItem icon={Calendar} label="Fecha de Registro" value={userData.registrationDate} />
          <DetailItem icon={Shield} label="Rol de Usuario" value={roleText} />
        </div>
      </section>

      <section className="bg-surface p-6 md:p-8 rounded-3xl border border-border shadow-xl">
        <h3 className="text-2xl font-bold text-text mb-6 flex items-center space-x-3">
          <Zap className="w-7 h-7 text-warning" />
          <span>Membresía y Beneficios</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* Tarjeta 1: Estado Premium */}
          <div className={`p-6 rounded-xl shadow-lg text-center border ${premiumStatusClasses}`}>
            <Star className={`w-8 h-8 mx-auto mb-2 ${isPremiumOrSupplier ? 'text-warning fill-warning' : 'text-textSecondary'}`} />
            <p className="text-sm font-medium text-textSecondary">Estado Premium</p>
            <p className="text-xl font-extrabold text-text mt-1">
              {premiumStatusText}
            </p>
          </div>

          {/* 🟢 Tarjeta 2: Vencimiento y Renovación (REEMPLAZA DESCUENTO) */}
          {isPremiumRole ? (
            <div className="p-6 rounded-xl shadow-lg text-center border bg-gradient-to-br from-warning/5 to-surface border-warning/30">
              <Clock className="w-8 h-8 mx-auto mb-2 text-warning" />
              <p className="text-sm font-medium text-textSecondary">Tu plan finaliza el:</p>
              <p className="text-lg font-extrabold text-white mt-1 mb-3">
                {formatDate(userData.premiumExpiresAt)}
              </p>

              <button
                onClick={onOpenPremiumModal}
                className="w-full py-2 px-4 bg-warning text-black font-bold rounded-lg hover:bg-warning/90 transition-all flex items-center justify-center gap-2 shadow-lg shadow-warning/20"
              >
                <ArrowUpCircle size={18} /> Renovar / Extender
              </button>
            </div>
          ) : (
            /* Estado NO Premium: Invitación */
            <div className="p-6 rounded-xl shadow-lg text-center border bg-surface/50 border-border flex flex-col justify-center">
              <p className="text-sm font-medium text-textSecondary mb-3">¡Obtén precios exclusivos!</p>
              <button
                onClick={onOpenPremiumModal}
                className="w-full py-2 px-4 border border-warning text-warning font-bold rounded-lg hover:bg-warning/10 transition-all"
              >
                Adquirir Membresía Premium
              </button>
            </div>
          )}

        </div>
      </section>

      <section className="bg-surface p-6 md:p-8 rounded-3xl border border-border shadow-xl">
        <h3 className="text-2xl font-bold text-text mb-6 flex items-center space-x-3">
          <DollarSign className="w-7 h-7 text-secondary" />
          <span>Resumen Financiero</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 bg-gradient-to-br from-primary/20 to-surface rounded-xl border border-primary/50 shadow-lg text-center">
            <DollarSign className="w-8 h-8 text-primary mx-auto mb-2" />
            <p className="text-sm font-medium text-textSecondary">Saldo Actual</p>
            <p className="text-3xl font-extrabold text-text mt-1">
              ${userData.balance.toFixed(2)}
            </p>
          </div>
          <div className={`p-6 rounded-xl shadow-lg text-center border ${userData.status === 'Activa' ? 'bg-success/20 border-success/50' : 'bg-error/20 border-error/50'}`}>
            <CheckCircle className={`w-8 h-8 mx-auto mb-2 ${userData.status === 'Activa' ? 'text-success' : 'text-error'}`} />
            <p className="text-sm font-medium text-textSecondary">Estado de la Cuenta</p>
            <p className="text-xl font-extrabold text-text mt-1">
              {userData.status}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

// Sección: Mi Cartera (MANTENIDA IGUAL)
const WalletSection = ({
  userData,
  initialTransactions,
  onOpenRechargeModal
}: {
  userData: UserProfileData,
  initialTransactions: Transaction[],
  onOpenRechargeModal: () => void;
}) => {
  const [transactions, setTransactions] = useState<Transaction[]>(initialTransactions);

  useEffect(() => {
    setTransactions(initialTransactions);
  }, [initialTransactions]);

  const getStatusClasses = (status: Transaction['status']) => {
    switch (status) {
      case 'Pendiente':
        return 'text-warning bg-warning/10 border border-warning/50';
      case 'Completada':
        return 'text-success bg-success/10 border border-success/50';
      case 'Cancelada':
      case 'Rechazada':
        return 'text-error bg-error/10 border border-error/50';
      default:
        return 'text-textSecondary bg-surface border border-border';
    }
  };

  return (
    <div className="space-y-8">
      <header className="bg-surface p-6 rounded-3xl border border-border shadow-xl flex flex-col sm:flex-row justify-between items-start sm:items-center">
        <div>
          <h2 className="text-3xl font-bold text-text flex items-center space-x-3">
            <Wallet className="w-8 h-8 text-secondary" />
            <span>Mi Cartera Digital</span>
          </h2>
          <p className="text-textSecondary mt-1">Saldo actual: <span className="text-primary font-bold">${userData.balance.toFixed(2)}</span></p>
        </div>
        <button
          onClick={onOpenRechargeModal}
          className="mt-4 sm:mt-0 bg-secondary text-white py-2 px-6 rounded-xl font-semibold hover:bg-secondary/90 transition-colors duration-300 shadow-lg shadow-secondary/30 flex items-center space-x-2"
        >
          <DollarSign className="w-5 h-5" />
          <span>Recargar Saldo</span>
        </button>
      </header>

      <section className="bg-surface p-6 rounded-3xl border border-border shadow-xl">
        <h3 className="text-2xl font-bold text-text mb-6">Historial de Transacciones</h3>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-border">
            <thead>
              <tr className="text-left text-sm font-medium text-textSecondary uppercase tracking-wider">
                <th className="py-3 px-4">Fecha</th>
                <th className="py-3 px-4">Descripción</th>
                <th className="py-3 px-4 text-center">Estado</th>
                <th className="py-3 px-4 text-right">Monto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {transactions.map(tx => (
                <tr key={tx.id} className="hover:bg-surface/50 transition-colors duration-200">
                  <td className="py-4 px-4 whitespace-nowrap text-textSecondary">{tx.date}</td>
                  <td className="py-4 px-4 whitespace-nowrap text-text">{tx.description}</td>

                  {/* Estado */}
                  <td className="py-4 px-4 whitespace-nowrap text-center">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${getStatusClasses(tx.status)}`}>
                      {tx.status}
                    </span>
                  </td>

                  <td className="py-4 px-4 whitespace-nowrap text-right font-bold">
                    {(tx.status === 'Cancelada' || tx.status === 'Rechazada') ? (
                      <span className="text-textSecondary text-sm line-through opacity-60">
                        ${Math.abs(tx.amount).toFixed(2)}
                      </span>
                    ) : (
                      <span className={tx.type === 'credit' ? 'text-success' : 'text-error'}>
                        {tx.type === 'credit' ? '+' : '-'} ${Math.abs(tx.amount).toFixed(2)}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {transactions.length === 0 && (
          <p className="text-center py-8 text-textSecondary italic">No hay transacciones recientes.</p>
        )}
      </section>
    </div>
  );
};

// --- Componente Principal ---

export const ProfilePage = ({ refreshKey, onOpenRechargeModal, onOpenPremiumModal, setRechargeHandlers }: ProfilePageProps) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'wallet'>('profile');
  const [userData, setUserData] = useState<UserProfileData>(initialUserData);
  const [isLoading, setIsLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  const formatDate = (date: Date): string => {
    return date.toLocaleDateString('es-PE', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    }).replace(',', ' ');
  };

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        const user = JSON.parse(storedUser);
        setUserId(user.id);
      } catch (e) {
        console.error("Error parsing user data for ProfilePage:", e);
      }
    }
  }, []);

  const handleRechargeConfirm = useCallback(async (amount: number): Promise<number> => {
    if (!userId) throw new Error("ID de usuario no encontrado.");

    const newTransaction: Transaction = {
      id: Date.now(),
      date: formatDate(new Date()),
      description: `Recarga de $${amount.toFixed(2)}`,
      amount: amount,
      type: 'credit',
      status: 'Pendiente',
    };

    try {
      const response = await fetch(`${API_URL}/transaction/record`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, transaction: newTransaction }),
      });

      if (!response.ok) {
        throw new Error('Failed to record transaction');
      }

      return newTransaction.id;
    } catch (error) {
      console.error("Error saving transaction:", error);
      throw new Error(`Error al guardar la transacción: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }, [userId]);

  const handleCancelTransaction = useCallback(async (id: number): Promise<void> => {
    if (!userId) return;

    try {
      const response = await fetch(`${API_URL}/transaction/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, transactionId: id }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to cancel transaction');
      }
    } catch (error) {
      console.error("Error canceling transaction:", error);
      throw new Error(`Error al cancelar la transacción: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }, [userId]);

  useEffect(() => {
    if (userId) {
      setRechargeHandlers({
        onConfirm: handleRechargeConfirm,
        onCancel: handleCancelTransaction,
      });
    }
  }, [userId, handleRechargeConfirm, handleCancelTransaction, setRechargeHandlers]);

  const fetchProfile = useCallback(async () => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) {
      setIsLoading(false);
      return;
    }

    try {
      const user = JSON.parse(storedUser);
      const userId = user.id;

      const response = await fetch(`${API_URL}/profile/${userId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch profile data');
      }
      const data = await response.json();

      setUserData({
        name: data.username,
        email: data.email,
        phone: data.phone || 'No especificado',
        registrationDate: data.registrationDate,
        role: data.role,
        balance: data.balance,
        status: data.status,
        profileImageUrl: data.profileImageUrl,
        referralCode: data.referralCode,
        transactionsHistory: data.transactionsHistory,
        // 🔴 Eliminado discountPercentage
        discountPercentage: 0, // Fallback por compatibilidad de tipos temporal
        premiumExpiresAt: data.premiumExpiresAt || null, // 🟢 Nuevo campo mapeado
      });
    } catch (error) {
      console.error("Error fetching profile:", error);
      setUserData(prev => ({ ...prev, name: 'Error de Conexión', status: 'Inactiva', role: 'Desconocido', referralCode: 'ERROR', transactionsHistory: [], discountPercentage: 0 }));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [refreshKey, fetchProfile]);


  const renderContent = () => {
    if (isLoading) {
      return <LoadingSpinner />;
    }

    switch (activeTab) {
      case 'profile':
        return <ProfileDetails userData={userData} isLoading={false} onOpenPremiumModal={onOpenPremiumModal} />;
      case 'wallet':
        return <WalletSection
          userData={userData}
          initialTransactions={userData.transactionsHistory}
          onOpenRechargeModal={onOpenRechargeModal}
        />;
      default:
        return <ProfileDetails userData={userData} isLoading={false} onOpenPremiumModal={onOpenPremiumModal} />;
    }
  };

  const NavItem = ({ tab, icon: Icon, label }: { tab: 'profile' | 'wallet', icon: React.ElementType, label: string }) => {
    const isActive = activeTab === tab;
    const baseClasses = "flex items-center space-x-3 p-4 rounded-xl font-semibold transition-all duration-300 cursor-pointer";
    const activeClasses = "bg-primary/20 text-primary border-l-4 border-primary shadow-lg";
    const inactiveClasses = "text-textSecondary hover:bg-surface/50 hover:text-text";

    return (
      <div
        className={`${baseClasses} ${isActive ? activeClasses : inactiveClasses}`}
        onClick={() => setActiveTab(tab)}
      >
        <Icon className="w-6 h-6" />
        <span>{label}</span>
      </div>
    );
  };

  return (
    <div className="container mx-auto px-4 py-12 md:py-20">
      <header className="mb-12 text-center">
        <h1 className="text-5xl font-extrabold text-text mb-2 tracking-tight">
          Gestión de Cuenta
        </h1>
        <p className="text-xl text-textSecondary">Panel de control de usuario y finanzas.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <aside className="lg:col-span-1">
          <div className="lg:sticky lg:top-24 bg-surface p-6 rounded-3xl shadow-2xl border border-border/50 space-y-2">
            <h3 className="text-lg font-bold text-text mb-4 border-b border-border pb-2">Navegación</h3>
            <NavItem tab="profile" icon={User} label="Perfil" />
            <NavItem tab="wallet" icon={Wallet} label="Mi Cartera" />
          </div>
        </aside>

        <div className="lg:col-span-3">
          {renderContent()}
        </div>
      </div>
    </div>
  );
};