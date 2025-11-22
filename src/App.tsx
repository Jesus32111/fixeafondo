import { useState, useEffect, useCallback } from 'react';
import { ShoppingBag, CheckCircle } from 'lucide-react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import SistemaLogueo from './components/SistemaLogueo';
import { HomePage } from './pages/Home';
import { CategoriesPage } from './pages/Categories';
import { ProductsPage } from './pages/Products';
import { ProfilePage } from './pages/Profile';
import { AdminPanelPage } from './pages/AdminPanel';
import { PurchasesPage } from './pages/Purchases';
import { SupplierPanel } from './pages/SupplierPanel';
import { ProveedorPanel } from './pages/ProveedorPanel';
import { NotificationToast } from './components/NotificationToast';
import { ProductDetailModal } from './components/ProductDetailModal';
import { ProductCreationModal } from './components/ProductCreationModal';
import { RechargeModal } from './components/RechargeModal';
import { SupplierModal } from './components/SupplierModal';
import { CelebrationModal } from './components/CelebrationModal';
import { PremiumModal } from './components/PremiumModal';
import { PurchaseConfirmationModal } from './components/PurchaseConfirmationModal';
import { ClientDeliveryModal } from './components/ClientDeliveryModal';
import { io, Socket } from 'socket.io-client';
import { useProducts } from './hooks/useProducts';
import './index.css';

interface UserSessionData {
  id: number;
  name: string;
  role: string;
}

interface NotificationState {
  message: string;
  type: 'success' | 'error';
}

interface PurchaseData {
  name: string;
  type: string;
  price: number;
  platform: string;
  provider: string;
  duration: string;
  terms: string;
  quantity: number;
  delivery: string;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

// --- Modal de Confirmación Simple (Para compras personales) ---
const SimplePurchaseModal = ({ isOpen, onClose, message, onNavigateToPurchases }: { isOpen: boolean, onClose: () => void, message: string, onNavigateToPurchases: () => void }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[160] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity" onClick={onClose}></div>
      <div className="relative bg-surface p-8 rounded-3xl border border-success/50 w-full max-w-sm shadow-2xl animate-bounce-in text-center">
        <CheckCircle size={48} className="text-success mx-auto mb-4" />
        <h3 className="text-2xl font-bold text-white mb-3">¡Compra Exitosa!</h3>
        <p className="text-textSecondary mb-6">{message}</p>

        <button
          onClick={() => { onClose(); onNavigateToPurchases(); }}
          className="w-full py-3 bg-success text-white rounded-xl font-bold hover:bg-success/90 transition-all flex items-center justify-center gap-2"
        >
          <ShoppingBag size={20} /> Ver Mis Compras
        </button>
      </div>
    </div>
  );
};

function App() {
  // --- ESTADOS GLOBALES ---
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activePage, setActivePage] = useState('home');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [userData, setUserData] = useState<UserSessionData | null>(null);
  const [userBalance, setUserBalance] = useState<number>(0);
  const [userReferralCode, setUserReferralCode] = useState<string>('');
  const [notification, setNotification] = useState<NotificationState | null>(null);
  const [profileRefreshKey, setProfileRefreshKey] = useState(0);
  const [purchasesRefreshKey, setPurchasesRefreshKey] = useState(0);

  // 🟢 NUEVO ESTADO PARA CATEGORÍAS DINÁMICAS
  const [categories, setCategories] = useState<any[]>([]);

  const { products, isLoading: isProductsLoading, createProduct, fetchProducts } = useProducts();

  // --- ESTADOS DE MODALES ---
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [isCreationModalOpen, setIsCreationModalOpen] = useState(false);
  const [isRechargeModalOpen, setIsRechargeModalOpen] = useState(false);
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [isCelebrationOpen, setIsCelebrationOpen] = useState(false);
  const [isPremiumModalOpen, setIsPremiumModalOpen] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const [isSimpleConfirmOpen, setIsSimpleConfirmOpen] = useState(false);
  const [simpleConfirmMessage, setSimpleConfirmMessage] = useState('');

  // --- ESTADOS DE COMPRA Y ENTREGA ---
  const [isPurchaseConfirmOpen, setIsPurchaseConfirmOpen] = useState(false);
  const [purchaseData, setPurchaseData] = useState<PurchaseData | null>(null);
  const [isProcessingPurchase, setIsProcessingPurchase] = useState(false);

  const [isDeliveryModalOpen, setIsDeliveryModalOpen] = useState(false);
  const [lastPurchasedItem, setLastPurchasedItem] = useState<{
    name: string,
    credentials: any[],
    duration: string,
    terms: string,
    startDate?: string,
    endDate?: string,
    totalQuantity: number
  } | null>(null);

  const [newReferralCode, setNewReferralCode] = useState<string>('');

  const [rechargeHandlers, setRechargeHandlers] = useState<{
    onConfirm: (amount: number) => Promise<number>;
    onCancel: (id: number) => Promise<void>;
  } | null>(null);

  // --- HELPERS ---
  const showNotification = useCallback((message: string, type: 'success' | 'error') => {
    setNotification({ message, type });
  }, []);

  // 🟢 FUNCIÓN PARA CARGAR CATEGORÍAS
  const fetchCategories = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/categories`);
      if (res.ok) setCategories(await res.json());
    } catch (e) { console.error("Error loading categories:", e); }
  }, []);

  const fetchUserSummary = useCallback(async (userId: number) => {
    if (!userId) return;
    try {
      const response = await fetch(`${API_URL}/profile/${userId}`);
      if (!response.ok) throw new Error("Failed to fetch profile data");

      const data = await response.json();

      setUserBalance(data.balance || 0);
      setUserReferralCode(data.referralCode || 'N/A');

      setUserData(prev => {
        if (prev && prev.role !== data.role) {
          const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
          storedUser.role = data.role;
          localStorage.setItem('user', JSON.stringify(storedUser));
          return { ...prev, role: data.role };
        }
        return prev;
      });

    } catch (error) {
      console.error("Error fetching user summary:", error);
      setUserBalance(0);
      setUserReferralCode('ERROR');
    }
  }, []);

  // Handler: Pago de publicación de producto (Simulado)
  const handlePublicationPayment = useCallback(async (productId: number, amount: number, months: number): Promise<{ newBalance: number }> => {
    if (!userData?.id) throw new Error("ID de usuario no encontrado.");

    if (userBalance < amount) throw new Error("Saldo insuficiente. Por favor, recarga tu cartera.");

    const newBalance = parseFloat((userBalance - amount).toFixed(2));
    const newTransactionId = Date.now();
    const payload = {
      userId: userData.id,
      transaction: {
        id: newTransactionId,
        date: new Date().toLocaleDateString('es-PE'),
        description: `Pago por publicación de Producto ID: ${productId} por ${months} meses.`,
        amount: amount,
        type: 'debit',
        status: 'Completada',
        details: {
          type: 'publication',
          productId: productId,
          months: months,
          cost: amount
        }
      }
    };

    try {
      const response = await fetch(`${API_URL}/user/deduct-balance-and-record-publication`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: userData.id, newBalance, transaction: payload.transaction, productId, months }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Error al procesar el pago de publicación en el servidor.');
      }

      showNotification(`Producto publicado por ${months} meses. Nuevo saldo: $${parseFloat(data.newBalance).toFixed(2)}`, 'success');
      setUserBalance(newBalance);
      fetchUserSummary(userData.id);
      fetchProducts();
      setProfileRefreshKey(prev => prev + 1);

      return { newBalance: parseFloat(data.newBalance) };

    } catch (error) {
      console.error('Publication payment error:', error);
      throw new Error(error instanceof Error ? error.message : "Error de conexión al procesar la publicación.");
    }

  }, [userData?.id, userBalance, showNotification, fetchUserSummary, fetchProducts]);

  const handleDeliverConfirm = useCallback(async (stockItemIds: number[], clientName: string, clientPhone: string) => {
    try {
      const response = await fetch(`${API_URL}/user/delivery-confirmation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stockItemIds, clientName, clientPhone }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Error al registrar la entrega.');
      }

      if (userData?.id) {
        fetchUserSummary(userData.id);
        setProfileRefreshKey(prev => prev + 1);
        setPurchasesRefreshKey(prev => prev + 1);
      }

      showNotification('Datos del cliente registrados exitosamente.', 'success');

    } catch (error) {
      console.error("Delivery confirmation API error:", error);
      showNotification(error instanceof Error ? error.message : "Error de conexión al registrar cliente.", 'error');
    }
  }, [fetchUserSummary, showNotification, userData?.id]);


  // --- AUTH HANDLERS ---
  const handleLogout = () => {
    setIsLoggedIn(false);
    setUserData(null);
    setUserBalance(0);
    setUserReferralCode('');
    localStorage.removeItem('user');
    localStorage.removeItem('supplierPending');
    localStorage.removeItem('supplierReferralCode');

    setActivePage('home');

    // Cerrar todos los modales
    setSelectedProduct(null);
    setIsCreationModalOpen(false);
    setIsRechargeModalOpen(false);
    setIsSupplierModalOpen(false);
    setIsCelebrationOpen(false);
    setIsPremiumModalOpen(false);
    setIsPurchaseConfirmOpen(false);
    setIsDeliveryModalOpen(false);
    setShowAuthModal(false);
    setIsSimpleConfirmOpen(false);
  };

  const loadUserData = () => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        const user = JSON.parse(storedUser);
        setUserData({
          id: user.id,
          name: user.username || 'Usuario',
          role: user.role || 'Usuario',
        });
        if (user.id) fetchUserSummary(user.id);
      } catch (e) {
        console.error("Error parsing user data:", e);
        setUserData({ id: 0, name: 'Invitado', role: 'Usuario' });
      }
    }
  };

  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
    loadUserData();
    setShowAuthModal(false);
    showNotification("Inicio de sesión exitoso.", 'success');
  };

  // --- MODAL HANDLERS ---
  const handleProductSelect = (product: any) => setSelectedProduct(product);
  const handleCloseDetailModal = () => setSelectedProduct(null);

  const handleBuyRequest = (data: any) => {
    const safeData: PurchaseData = {
      name: data.productName || data.name || "Producto Desconocido",
      type: data.planType || data.type || "Estándar",
      price: parseFloat(data.price) || 0,
      platform: data.platform || "General",
      provider: data.provider || "MeluStreaming",
      duration: data.duration || "30 Días",
      terms: data.terms || "Términos estándar",
      quantity: data.quantity || 1,
      delivery: data.delivery || 'Autoentrega' // 🟢 Capturamos delivery desde el modal
    };

    setPurchaseData(safeData);
    setIsPurchaseConfirmOpen(true);
  };

  const handleConfirmPurchase = async (buyerType: 'me' | 'client') => {
    if (!userData?.id) { showNotification("Error: Usuario no identificado.", 'error'); return; }
    if (!purchaseData) { showNotification("Error: No hay datos de compra.", 'error'); return; }

    setIsProcessingPurchase(true);

    const payload = {
      userId: userData.id,
      productName: purchaseData.name,
      amount: purchaseData.price,
      platform: purchaseData.platform,
      type: purchaseData.type,
      provider: purchaseData.provider,
      duration: purchaseData.duration,
      terms: purchaseData.terms,
      quantity: purchaseData.quantity,
      delivery: purchaseData.delivery // 🟢 Enviamos delivery al backend
    };

    try {
      const response = await fetch(`${API_URL}/user/purchase`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Error al procesar la compra.');
      }

      showNotification(`¡Compra exitosa! Nuevo saldo: $${parseFloat(data.newBalance).toFixed(2)}`, 'success');
      fetchUserSummary(userData.id);
      setProfileRefreshKey(prev => prev + 1);

      setLastPurchasedItem({
        name: purchaseData.name,
        credentials: Array.isArray(data.credentials) ? data.credentials : [data.credentials],
        duration: purchaseData.duration,
        terms: purchaseData.terms,
        startDate: data.purchaseDate,
        endDate: data.expirationDate,
        totalQuantity: purchaseData.quantity
      });

      setIsPurchaseConfirmOpen(false);
      setSelectedProduct(null);

      if (buyerType === 'client') {
        setIsDeliveryModalOpen(true);
      } else {
        setSimpleConfirmMessage(`Tu compra de ${purchaseData.name} ha sido completada. Las credenciales están disponibles en tu sección "Mis Compras".`);
        setIsSimpleConfirmOpen(true);
        setActivePage('purchases');
      }

      setPurchasesRefreshKey(prev => prev + 1);

      setPurchaseData(null);

    } catch (error) {
      console.error("Error en compra:", error);
      showNotification(error instanceof Error ? error.message : "Error de conexión.", 'error');
    } finally {
      setIsProcessingPurchase(false);
    }
  };

  const handleOpenCreationModal = () => {
    if (!isLoggedIn) {
      showNotification("Debes iniciar sesión para crear productos.", 'error');
      setShowAuthModal(true);
      return;
    }
    setIsCreationModalOpen(true);
  };

  const handleCreateProduct = async (productData: any) => {
    if (!userData?.id) {
      showNotification("Error: Usuario no identificado.", 'error');
      return;
    }

    const submissionData = {
      ...productData,
      creatorUserId: userData.id,
      stock: productData.stock !== undefined ? productData.stock : 50,
      provider: userData.name,
      iconName: 'Package'
    };

    const success = await createProduct(submissionData);

    if (success) {
      showNotification(`Producto "${productData.name}" publicado exitosamente.`, 'success');
      setIsCreationModalOpen(false);
    } else {
      showNotification("Error al crear el producto. Revisa los datos.", 'error');
    }
  };

  const handleOpenRechargeModal = () => {
    if (!isLoggedIn) {
      showNotification("Debes iniciar sesión para recargar saldo.", 'error');
      setShowAuthModal(true);
      return;
    }
    setIsRechargeModalOpen(true);
  };

  const handleOpenSupplierModal = () => {
    if (!isLoggedIn) {
      showNotification("Debes iniciar sesión para solicitar ser distribuidor.", 'error');
      setShowAuthModal(true);
      return;
    }
    setIsSupplierModalOpen(true);
  };

  const handleOpenPremiumModal = () => setIsPremiumModalOpen(true);

  // Handler: Compra de Membresía Premium
  const handlePremiumAction = useCallback(async (months: number, totalAmount: number) => {
    if (!userData?.id) {
      showNotification("Error: Usuario no identificado.", 'error');
      return;
    }

    if (userBalance < totalAmount) {
      showNotification("Saldo insuficiente. Por favor, recarga tu cartera.", 'error');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/user/upgrade-to-premium`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: userData.id,
          amount: totalAmount,
          months: months,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Error al procesar la membresía Premium.');
      }

      const newRole = data.newRole || 'Distribuidor Premium';
      const newBalance = parseFloat(data.newBalance).toFixed(2);

      // Actualizar estado y localStorage
      const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
      currentUser.role = newRole;
      localStorage.setItem('user', JSON.stringify(currentUser));
      setUserData(prev => prev ? { ...prev, role: newRole } : null);
      setUserBalance(parseFloat(newBalance));

      fetchUserSummary(userData.id);
      setProfileRefreshKey(prev => prev + 1);

      setIsPremiumModalOpen(false);
      showNotification(`¡Felicidades! Ahora eres ${newRole} por ${months} meses. Nuevo saldo: $${newBalance}`, 'success');

    } catch (error) {
      console.error("Error en la compra Premium:", error);
      showNotification(error instanceof Error ? error.message : "Error de conexión al adquirir membresía.", 'error');
    }
  }, [userData?.id, userBalance, showNotification, fetchUserSummary]);

  // --- SOCKET.IO ---
  useEffect(() => {
    let socket: Socket | null = null;
    const currentUserId = userData?.id;

    // 🟢 CARGAR CATEGORÍAS AL INICIO
    fetchCategories();

    if (currentUserId) {
      socket = io(API_URL);

      socket.on('connect', () => {
        socket?.emit('registerUser', currentUserId);
      });

      socket.on('transactionApproved', (data: { message: string }) => {
        showNotification(data.message, 'success');
        fetchUserSummary(currentUserId);
        setProfileRefreshKey(prev => prev + 1);
        setPurchasesRefreshKey(prev => prev + 1);
      });

      socket.on('categoriesUpdated', fetchCategories); // Escuchar cambios en categorías

      socket.on('applicationResult', (data: { status: 'approved' | 'rejected', referralCode?: string }) => {
        localStorage.removeItem('supplierPending');
        localStorage.removeItem('supplierReferralCode');
        setIsSupplierModalOpen(false);

        if (data.status === 'approved') {
          if (data.referralCode) setNewReferralCode(data.referralCode);
          setIsCelebrationOpen(true);
          fetchUserSummary(currentUserId);

          const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
          currentUser.role = 'distribuidor';
          if (data.referralCode) currentUser.referralCode = data.referralCode;
          localStorage.setItem('user', JSON.stringify(currentUser));
          setUserData(prev => prev ? { ...prev, role: 'distribuidor' } : null);

        } else if (data.status === 'rejected') {
          showNotification("Solicitud de Distribuidor rechazada.", 'error');
          const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
          currentUser.role = 'Usuario';
          localStorage.setItem('user', JSON.stringify(currentUser));
          setUserData(prev => prev ? { ...prev, role: 'Usuario' } : null);
        }
      });

      socket.on('userBanStatusUpdate', (data: { isBanned: boolean, message: string }) => {
        showNotification(data.message, data.isBanned ? 'error' : 'success');
        if (data.isBanned) setTimeout(() => handleLogout(), 100);
      });

      return () => {
        socket?.disconnect();
      };
    }
  }, [isLoggedIn, userData?.id, fetchUserSummary, showNotification, fetchProducts, fetchCategories]);

  // --- INITIAL LOAD ---
  useEffect(() => {
    if (localStorage.getItem('user')) {
      setIsLoggedIn(true);
      loadUserData();
    }
    if (localStorage.getItem('supplierPending') === 'true') {
      setIsSupplierModalOpen(true);
    }
  }, []);

  // --- RENDER PAGE ---
  const renderPage = () => {
    const userRole = userData?.role || 'Invitado';

    if (!isLoggedIn && (activePage === 'profile' || activePage === 'admin' || activePage === 'supplier-panel' || activePage === 'provider-panel' || activePage === 'purchases')) {
      setActivePage('home');
      // 🟢 CAMBIO: Se agrega `categories={categories}` a todas las instancias de HomePage
      return <HomePage setActivePage={setActivePage} setCategoryFilter={setCategoryFilter} userRole={userRole} onProductSelect={handleProductSelect} products={products} categories={categories} />;
    }

    switch (activePage) {
      case 'home':
        // 🟢 CAMBIO: Se agrega `categories={categories}`
        return <HomePage
          setActivePage={setActivePage}
          setCategoryFilter={setCategoryFilter}
          userRole={userRole}
          onProductSelect={handleProductSelect}
          products={products} // Pasamos productos reales
          categories={categories} // Pasamos categorías dinámicas
        />;
      case 'categories': return <CategoriesPage setActivePage={setActivePage} setCategoryFilter={setCategoryFilter} categories={categories} />;
      case 'products': return <ProductsPage
        categoryFilter={categoryFilter}
        setCategoryFilter={setCategoryFilter}
        onProductSelect={handleProductSelect}
        onOpenCreationModal={handleOpenCreationModal}
        userRole={userRole}
        products={products}
        isLoading={isProductsLoading}
        userId={userData?.id || 0}
        categories={categories} // 🟢 También se necesita aquí si se usa
      />;
      case 'purchases': return <PurchasesPage refreshKey={purchasesRefreshKey} />;
      case 'profile': return isLoggedIn ? <ProfilePage
        refreshKey={profileRefreshKey}
        onOpenRechargeModal={handleOpenRechargeModal}
        onOpenPremiumModal={handleOpenPremiumModal}
        setRechargeHandlers={setRechargeHandlers}
      /> : <HomePage setActivePage={setActivePage} setCategoryFilter={setCategoryFilter} userRole={userRole} onProductSelect={handleProductSelect} products={products} categories={categories} />;

      // 🟢 CASO 1: PANEL DE PROVEEDOR (Gestión de Productos)
      case 'provider-panel':
        if (['Admin', 'proveedor'].includes(userRole)) {
          return <ProveedorPanel
            userId={userData?.id || 0}
            onOpenCreationModal={handleOpenCreationModal}
            userBalance={userBalance}
            onProductSelect={handleProductSelect}
            onPublicationPayment={handlePublicationPayment}
            categories={categories}
          />;
        }
        // 🟢 CAMBIO: Se agrega `categories={categories}` en el fallback
        return <HomePage setActivePage={setActivePage} setCategoryFilter={setCategoryFilter} userRole={userRole} onProductSelect={handleProductSelect} products={products} categories={categories} />;

      // 🟢 CASO 2: PANEL DE DISTRIBUIDOR (Referidos)
      case 'supplier-panel':
        if (['distribuidor', 'Distribuidor Premium', 'proveedor', 'Admin'].includes(userRole)) {
          return <SupplierPanel
            referralCode={userReferralCode}
            userId={userData?.id || 0}
            userRole={userRole}
          />;
        }
        // 🟢 CAMBIO: Se agrega `categories={categories}` en el fallback
        return <HomePage setActivePage={setActivePage} setCategoryFilter={setCategoryFilter} userRole={userRole} onProductSelect={handleProductSelect} products={products} categories={categories} />;

      case 'admin': return userRole === 'Admin' ? <AdminPanelPage /> : <HomePage setActivePage={setActivePage} setCategoryFilter={setCategoryFilter} userRole={userRole} onProductSelect={handleProductSelect} products={products} categories={categories} />;

      // 🟢 CAMBIO: Se agrega `categories={categories}` en el default
      default: return <HomePage setActivePage={setActivePage} setCategoryFilter={setCategoryFilter} userRole={userRole} onProductSelect={handleProductSelect} products={products} categories={categories} />;
    }
  };

  const userName = userData?.name || 'Usuario';
  const userRole = userData?.role || 'Usuario';

  // 🔑 LÓGICA CLAVE: isDimmed se activa si CUALQUIER modal está abierto
  const isHeaderDimmed = !!selectedProduct
    || isCreationModalOpen
    || isRechargeModalOpen
    || showAuthModal
    || isSupplierModalOpen
    || isCelebrationOpen
    || isPremiumModalOpen
    || isPurchaseConfirmOpen
    || isDeliveryModalOpen
    || isSimpleConfirmOpen;

  return (
    <div className="min-h-screen flex flex-col font-sans">

      {notification && (
        <NotificationToast
          message={notification.message}
          type={notification.type}
          onClose={() => setNotification(null)}
        />
      )}

      <Header
        activePage={activePage}
        setActivePage={setActivePage}
        onLogout={handleLogout}
        userName={userName}
        userRole={userRole}
        userBalance={userBalance}
        userReferralCode={userReferralCode}
        isDimmed={isHeaderDimmed}
        isLoggedIn={isLoggedIn}
        onOpenAuthModal={() => setShowAuthModal(true)}
        onOpenRechargeModal={handleOpenRechargeModal}
        onOpenSupplierModal={handleOpenSupplierModal}
        onOpenPremiumModal={handleOpenPremiumModal}
      />

      <main className="flex-grow bg-background relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[60vw] h-[60vw] bg-primary/15 rounded-full blur-[100px] opacity-40 pointer-events-none animate-pulse"></div>
        <div className="absolute bottom-[-100px] right-[-100px] w-[50vw] h-[50vw] bg-accent/10 rounded-full blur-[120px] opacity-30 pointer-events-none"></div>
        <div className="absolute bottom-[-50px] left-[-50px] w-[30vw] h-[30vw] bg-secondary/10 rounded-full blur-[80px] opacity-20 pointer-events-none"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-transparent via-background/50 to-transparent opacity-50"></div>

        <div className="relative z-10">
          {renderPage()}
        </div>
      </main>

      <Footer />

      {/* --- MODALES --- */}

      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          onClose={handleCloseDetailModal}
          userRole={userData?.role || 'Usuario'}
          onOpenPremiumModal={handleOpenPremiumModal}
          isLoggedIn={isLoggedIn}
          onAuthRequired={() => {
            handleCloseDetailModal();
            showNotification("Debes iniciar sesión o registrarte para comprar.", 'error');
            setShowAuthModal(true);
          }}
          onBuyRequest={handleBuyRequest}
        />
      )}

      {purchaseData && (
        <PurchaseConfirmationModal
          isOpen={isPurchaseConfirmOpen}
          onClose={() => setIsPurchaseConfirmOpen(false)}
          onConfirm={handleConfirmPurchase}
          productName={purchaseData.name}
          planType={purchaseData.type}
          price={purchaseData.price}
          userBalance={userBalance}
          isProcessing={isProcessingPurchase}
        />
      )}

      {lastPurchasedItem && (
        <ClientDeliveryModal
          isOpen={isDeliveryModalOpen}
          onClose={() => setIsDeliveryModalOpen(false)}
          productName={lastPurchasedItem.name}
          credentialsList={lastPurchasedItem.credentials}
          duration={lastPurchasedItem.duration}
          terms={lastPurchasedItem.terms}
          startDate={lastPurchasedItem.startDate}
          endDate={lastPurchasedItem.endDate}
          onDeliverConfirm={handleDeliverConfirm}
        />
      )}

      {isSimpleConfirmOpen && (
        <SimplePurchaseModal
          isOpen={isSimpleConfirmOpen}
          onClose={() => setIsSimpleConfirmOpen(false)}
          message={simpleConfirmMessage}
          onNavigateToPurchases={() => setActivePage('purchases')}
        />
      )}

      <ProductCreationModal
        isOpen={isCreationModalOpen}
        onClose={() => setIsCreationModalOpen(false)}
        onSubmit={handleCreateProduct}
        categories={categories} // 🟢 Pasar categorías dinámicas
      />

      {isRechargeModalOpen && rechargeHandlers && (
        <RechargeModal
          isOpen={isRechargeModalOpen}
          onClose={() => setIsRechargeModalOpen(false)}
          onConfirm={rechargeHandlers.onConfirm}
          onCancelTransaction={rechargeHandlers.onCancel}
        />
      )}

      <SupplierModal
        isOpen={isSupplierModalOpen}
        onClose={() => setIsSupplierModalOpen(false)}
        onLogout={handleLogout}
        userBalance={userBalance}
      />

      <CelebrationModal
        isOpen={isCelebrationOpen}
        onClose={() => setIsCelebrationOpen(false)}
        referralCode={newReferralCode}
      />

      <PremiumModal
        isOpen={isPremiumModalOpen}
        onClose={() => setIsPremiumModalOpen(false)}
        onAction={handlePremiumAction}
      />

      {showAuthModal && (
        <div
          className="fixed inset-0 z-[9999] bg-black/70 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setShowAuthModal(false)}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <SistemaLogueo
              onLoginSuccess={handleLoginSuccess}
              onClose={() => setShowAuthModal(false)}
              onNotification={showNotification}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;