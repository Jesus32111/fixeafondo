import { useState, useEffect } from 'react';
import { Menu, X, LogOut, Shield, Star, Wallet, Gift, User, LogIn, Crown, Sparkles, ShoppingBag, Briefcase } from 'lucide-react';
import '../styles/video-fix.css';

interface HeaderProps {
  activePage: string;
  setActivePage: (page: string) => void;
  onLogout: () => void;
  userName: string;
  userRole: string;
  userBalance: number;
  userReferralCode: string;
  isDimmed: boolean;
  isLoggedIn: boolean;
  onOpenAuthModal: () => void;
  onOpenRechargeModal: () => void;
  onOpenSupplierModal: () => void;
  onOpenPremiumModal?: () => void;
}

const baseNavItems = [
  { name: 'Inicio', page: 'home' },
  { name: 'Productos', page: 'products' },
  { name: 'Mis compras', page: 'purchases' },
  { name: 'Perfil', page: 'profile' },
];

export const Header = ({ activePage, setActivePage, onLogout, userName, userRole, userBalance, userReferralCode, isDimmed, isLoggedIn, onOpenAuthModal, onOpenRechargeModal, onOpenSupplierModal, onOpenPremiumModal }: HeaderProps) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const isHomePage = activePage === 'home';

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };

    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      setIsScrolled(false);
    };
  }, []);

  // 🟢 1. PERMISOS

  // Panel de Proveedor: SOLO para 'proveedor' y 'Admin'. (Restringido)
  const canAccessProviderPanel = ['proveedor', 'Admin'].includes(userRole);

  // Panel de Distribuidor: Para todos los roles de negocio.
  const canAccessSupplierPanel = ['distribuidor', 'Distribuidor Premium', 'proveedor', 'Admin'].includes(userRole);

  const navItems = baseNavItems.filter(item => isLoggedIn || (item.page !== 'profile' && item.page !== 'purchases' && item.page !== 'admin'));

  if (userRole === 'Admin' && isLoggedIn) {
    navItems.push({ name: 'Admin Panel', page: 'admin' });
  }

  const handleNavClick = (page: string) => {
    if (!isLoggedIn && (page === 'profile' || page === 'admin' || page === 'supplier-panel' || page === 'provider-panel' || page === 'purchases')) {
      onOpenAuthModal();
      return;
    }
    setActivePage(page);
    setIsMenuOpen(false);
    setIsProfileDropdownOpen(false);
  };

  const handleLogoutClick = () => {
    onLogout();
    setIsMenuOpen(false);
    setIsProfileDropdownOpen(false);
  };

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
    setIsProfileDropdownOpen(false);
  }

  const isPremium = userRole === 'Distribuidor Premium';

  let roleText = userRole;
  let roleClasses = 'bg-surface/50 text-textSecondary border border-border';

  if (userRole === 'Admin') {
    roleText = 'Administrador';
    roleClasses = 'bg-error/20 text-error border border-error font-bold';
  } else if (isPremium) {
    roleText = 'Distribuidor Premium';
    roleClasses = 'bg-secondary/20 text-secondary border border-secondary font-bold';
  } else if (userRole === 'distribuidor') {
    roleText = 'Distribuidor';
    roleClasses = 'bg-accent/20 text-accent border border-accent font-bold';
  } else if (userRole === 'proveedor') {
    roleText = 'Proveedor';
    roleClasses = 'bg-yellow-500/20 text-yellow-400 border border-yellow-500 font-bold shadow-[0_0_10px_rgba(234,179,8,0.2)]';
  } else if (userRole === 'Usuario') {
    roleText = 'Usuario';
    roleClasses = 'bg-success/20 text-success border border-success font-bold';
  }

  const ProfileDropdownMenu = ({ positionClasses }: { positionClasses: string }) => (
    <div className={`absolute w-64 bg-background/90 backdrop-blur-xl border border-white/10 rounded-lg shadow-2xl shadow-black/50 p-4 transition-all duration-300 animate-in fade-in slide-in-from-bottom-5 z-50 ${positionClasses}`}>

      <div className="flex items-center space-x-3 border-b border-white/10 pb-3 mb-3">
        <img
          src="https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2"
          alt="User Profile"
          className="w-10 h-10 rounded-full object-cover border-2 border-primary/70 neon-border-profile"
        />
        <div>
          <p className="text-white font-bold text-sm flex items-center">
            {isPremium && <Star className="w-4 h-4 mr-1.5 text-warning fill-warning" />}
            {userName}
          </p>
          <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${roleClasses}`}>{roleText}</span>
        </div>
      </div>

      <div className="space-y-3 border-b border-white/10 pb-3 mb-3">
        <div className="flex justify-between items-center">
          <p className="text-textSecondary text-sm flex items-center"><Gift className="w-4 h-4 mr-2 text-accent" /> Código de Referido</p>
          <code className="text-primary font-mono text-sm bg-surface/50 px-2 py-0.5 rounded-md font-semibold">{userReferralCode}</code>
        </div>
        <div className="flex justify-between items-center">
          <p className="text-textSecondary text-sm flex items-center"><Wallet className="w-4 h-4 mr-2 text-primary" /> Saldo Total</p>
          <p className="text-white font-bold text-xl text-neon-primary">${userBalance.toFixed(2)}</p>
        </div>
      </div>

      {/* 🟢 BOTÓN PANEL DE PROVEEDOR (SOLO ADMIN Y PROVEEDOR) */}
      {canAccessProviderPanel && (
        <button
          onClick={() => handleNavClick('provider-panel')}
          className="w-full text-left py-2 px-3 text-text font-semibold rounded-md transition-colors duration-300 hover:bg-warning/10 flex items-center space-x-2 mb-1"
        >
          <Briefcase className="w-5 h-5 text-warning" />
          <span>Panel de Proveedor</span>
        </button>
      )}

      {/* 🟢 BOTÓN PANEL DE DISTRIBUIDOR */}
      {canAccessSupplierPanel && (
        <button
          onClick={() => handleNavClick('supplier-panel')}
          className="w-full text-left py-2 px-3 text-text font-semibold rounded-md transition-colors duration-300 hover:bg-accent/10 flex items-center space-x-2 mb-1"
        >
          <Star className="w-5 h-5 text-accent" />
          <span>Panel de Distribuidor</span>
        </button>
      )}

      <button
        onClick={() => handleNavClick('purchases')}
        className="w-full text-left py-2 px-3 text-text font-semibold rounded-md transition-colors duration-300 hover:bg-secondary/10 flex items-center space-x-2"
      >
        <ShoppingBag className="w-5 h-5 text-secondary" />
        <span>Mis Compras</span>
      </button>

      <button
        onClick={() => handleNavClick('profile')}
        className="w-full text-left py-2 px-3 text-text font-semibold rounded-md transition-colors duration-300 hover:bg-primary/10 flex items-center space-x-2"
      >
        <User className="w-5 h-5 text-primary" />
        <span>Mi Perfil</span>
      </button>

      <button
        onClick={handleLogoutClick}
        className="w-full text-left py-2 px-3 text-error font-semibold rounded-md transition-colors duration-300 hover:bg-error/10 flex items-center space-x-2 mt-1"
      >
        <LogOut className="w-5 h-5" />
        <span>Cerrar Sesión</span>
      </button>
    </div>
  );

  const AuthControls = () => {
    if (isLoggedIn) {
      return (
        <div className="relative">
          <button
            onClick={() => setIsProfileDropdownOpen(prev => !prev)}
            className={`flex flex-col items-center space-y-0.5 p-1 rounded-xl transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-primary/50 ${isProfileDropdownOpen ? 'bg-surface/70 shadow-lg shadow-primary/20' : 'hover:bg-surface/50'}`}
          >
            <span className={`inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[9px] uppercase tracking-wider font-bold ${roleClasses}`}>
              {roleText}
              {isPremium && <Star className="w-3 h-3 mr-1 text-warning fill-warning animate-pulse" />}
            </span>
            <img
              src="https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2"
              alt="User Profile"
              className="w-9 h-9 rounded-full object-cover border-2 border-primary/70 neon-border-profile"
            />
            <p className="text-primary font-extrabold text-xs text-neon-primary">${userBalance.toFixed(2)}</p>
          </button>
          {isProfileDropdownOpen && <ProfileDropdownMenu positionClasses="top-full right-0 mt-3 origin-top-right" />}
        </div>
      );
    } else {
      return (
        <div className="flex items-center space-x-4">
          <div className="hidden sm:flex flex-col items-center space-y-0.5 p-1 rounded-xl bg-surface/30 backdrop-blur-sm border border-white/5">
            <span className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[9px] uppercase tracking-wider font-bold text-textSecondary">
              Invitado
            </span>
            <Wallet className="w-5 h-5 text-textSecondary" />
            <p className="text-textSecondary font-extrabold text-xs">$0.00</p>
          </div>

          <button
            onClick={onOpenRechargeModal}
            className="hidden sm:flex items-center gap-2 px-4 py-2 bg-secondary/20 text-secondary font-semibold rounded-lg border border-secondary/50 hover:bg-secondary/30 transition-all duration-300"
          >
            <Wallet className="w-5 h-5" />
            Recargar Saldo
          </button>

          <button
            onClick={onOpenAuthModal}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white font-semibold rounded-lg shadow-lg shadow-primary/30 hover:bg-primary/90 transition-all duration-300"
          >
            <LogIn className="w-5 h-5" />
            Iniciar Sesión
          </button>
        </div>
      );
    }
  };

  // 🔑 LÍNEA CLAVE: Aplicación del estilo 'dimmed'
  const headerClasses = `
    top-0 left-0 right-0 z-50 transition-all duration-500 ease-in-out
    ${isHomePage
      ? `fixed ${isScrolled
        ? 'bg-background/70 backdrop-blur-md border-b border-white/10 shadow-lg shadow-black/20'
        : 'bg-transparent border-b border-transparent'
      }`
      : 'sticky bg-background/70 backdrop-blur-md border-b border-white/10 shadow-lg shadow-primary/5'
    }
    ${isDimmed
      ? 'opacity-100 pointer-events-none bg-background/90 backdrop-blur-sm' // ⬅️ SOLUCIÓN DEFINITIVA: Opacidad 100%, solo bloqueamos eventos
      : 'opacity-100 pointer-events-auto'
    }
  `;

  return (
    <>
      <header className={headerClasses}>
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between py-4 relative">

            <div
              className="flex items-center space-x-2 cursor-pointer flex-shrink-0 p-1 rounded-lg transition-all duration-500 hover:shadow-lg hover:shadow-primary/20"
              onClick={() => handleNavClick('home')}
            >
              <img src="/melulogo.png" alt="Melu Logo" className="h-12 w-30 transition-transform duration-300 hover:scale-[1.02]" />
              <video src="/logogato.mp4" autoPlay loop muted playsInline disablePictureInPicture className="w-14 h-20 object-contain transition-transform duration-300 hover:scale-105 video-transparent-fix" />
            </div>

            <nav className="hidden md:flex items-center space-x-8 absolute left-1/2 transform -translate-x-1/2">
              {navItems.map((item) => (
                <button
                  key={item.name}
                  onClick={() => handleNavClick(item.page)}
                  className={`text-lg font-medium transition-all duration-300 relative py-2 group ${activePage === item.page
                    ? 'text-primary font-bold text-neon-primary'
                    : 'text-textSecondary hover:text-text hover:scale-[1.02]'
                    }`}
                >
                  {item.page === 'admin' && <Shield className="w-4 h-4 inline mr-1 text-error" />}
                  {item.name === 'Mis compras' && <ShoppingBag className="w-4 h-4 inline mr-1" />}

                  {item.name}

                  {activePage === item.page ? (
                    <span className="absolute -bottom-0.5 left-0 w-full h-1 bg-primary shadow-primary/80 shadow-[0_0_12px_rgba(158,127,255,1)] rounded-full" />
                  ) : (
                    <span className="absolute -bottom-0.5 left-1/2 transform -translate-x-1/2 w-0 h-0.5 bg-primary/50 transition-all duration-300 group-hover:w-full rounded-full" />
                  )}
                </button>
              ))}
            </nav>

            <div className="flex items-center space-x-2 md:space-x-6 ml-auto">

              {isLoggedIn && userRole === 'distribuidor' && (
                <button
                  onClick={onOpenPremiumModal}
                  className="hidden md:flex relative h-10 items-center justify-center overflow-hidden rounded-full p-[1px] group focus:outline-none shadow-[0_0_15px_rgba(251,191,36,0.5)] hover:shadow-[0_0_25px_rgba(251,191,36,0.8)] hover:scale-105 transition-all duration-300"
                >
                  <span className="absolute inset-[-1000%] animate-[spin_3s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#FFD700_0%,#F59E0B_25%,#FFF8DC_50%,#F59E0B_75%,#FFD700_100%)]" />
                  <span className="inline-flex h-full w-full cursor-pointer items-center justify-center rounded-full bg-black/90 px-5 py-1 text-sm font-bold text-[#FFD700] backdrop-blur-3xl transition-all group-hover:bg-black/80 group-hover:text-white gap-2">
                    <Crown className="w-4 h-4 fill-[#FFD700] group-hover:fill-white transition-colors animate-pulse" />
                    <span className="tracking-wider uppercase text-[11px]">Distribuidor Premium</span>
                    <Sparkles className="w-3 h-3 animate-spin-slow text-white" />
                  </span>
                </button>
              )}

              {isLoggedIn && userRole !== 'distribuidor' && userRole !== 'Distribuidor Premium' && userRole !== 'Admin' && userRole !== 'proveedor' && (
                <button
                  onClick={onOpenSupplierModal}
                  className="hidden md:flex relative h-10 overflow-hidden rounded-full p-[2px] group animate-heartbeat hover:animate-none hover:scale-105 transition-transform duration-300 focus:outline-none shadow-lg shadow-primary/20"
                >
                  <span className="absolute inset-[-1000%] animate-[spin_1s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#FF0000_0%,#FFFF00_16%,#00FF00_33%,#00FFFF_50%,#0000FF_66%,#FF00FF_83%,#FF0000_100%)]" />
                  <span className="inline-flex h-full w-full cursor-pointer items-center justify-center rounded-full bg-surface px-5 py-1 text-sm font-bold text-white backdrop-blur-3xl transition-colors group-hover:bg-surface/80">
                    Conviértete en distribuidor
                  </span>
                </button>
              )}

              <AuthControls />

              <button onClick={toggleMenu} className="md:hidden text-text z-50">
                {isMenuOpen ? <X className="w-7 h-7" /> : <Menu className="w-7 h-7" />}
              </button>
            </div>
          </div>
        </div>

        {/* ✨ MENÚ MÓVIL CON GLASS EFFECT ✨ */}
        {isMenuOpen && (
          <div className="md:hidden bg-background/80 backdrop-blur-xl border-t border-white/10 absolute w-full flex flex-col p-4 z-40" style={{ height: 'calc(100vh - 5rem)' }}>
            <nav className="flex-grow flex flex-col items-center space-y-4 pt-8">
              {navItems.map((item) => (
                <button
                  key={item.name}
                  onClick={() => handleNavClick(item.page)}
                  className={`text-xl font-medium transition-colors duration-300 w-full py-3 rounded-md ${activePage === item.page ? 'text-primary font-bold bg-primary/10 text-neon-primary' : 'text-textSecondary hover:text-primary hover:bg-primary/5'}`}
                >
                  {item.page === 'admin' && <Shield className="w-5 h-5 inline mr-2 text-error" />}
                  {item.name === 'Mis compras' && <ShoppingBag className="w-5 h-5 inline mr-2" />}
                  {item.name}
                </button>
              ))}

              {/* MENÚ MÓVIL: Panel de Proveedor (RESTRINGIDO) */}
              {canAccessProviderPanel && (
                <button
                  onClick={() => handleNavClick('provider-panel')}
                  className="w-full text-left py-3 px-4 bg-surface/50 text-warning font-bold rounded-md transition-colors duration-300 hover:bg-warning/10 flex items-center justify-center space-x-2 mb-1 border border-warning/30"
                >
                  <Briefcase className="w-5 h-5" />
                  <span>Panel de Proveedor</span>
                </button>
              )}

              {/* MENÚ MÓVIL: Panel de Distribuidor */}
              {canAccessSupplierPanel && (
                <button
                  onClick={() => handleNavClick('supplier-panel')}
                  className="relative w-full h-12 mt-4 overflow-hidden rounded-lg p-[2px] group shadow-xl border border-accent/30"
                >
                  <span className="inline-flex h-full w-full cursor-pointer items-center justify-center rounded-lg bg-surface/80 px-3 py-1 text-lg font-bold text-accent backdrop-blur-3xl gap-2">
                    <Star className="w-5 h-5" /> Panel de Distribuidor
                  </span>
                </button>
              )}

              {isLoggedIn && userRole === 'distribuidor' && (
                <button
                  onClick={onOpenPremiumModal}
                  className="relative w-full h-14 mt-6 overflow-hidden rounded-xl p-[2px] group shadow-xl shadow-yellow-500/20"
                >
                  <span className="absolute inset-[-1000%] animate-[spin_3s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#FFD700_0%,#F59E0B_25%,#FFF8DC_50%,#F59E0B_75%,#FFD700_100%)]" />
                  <span className="inline-flex h-full w-full cursor-pointer items-center justify-center rounded-[10px] bg-surface/80 px-3 py-1 text-lg font-bold text-[#FFD700] backdrop-blur-3xl gap-3">
                    <Crown className="w-6 h-6 fill-[#FFD700] animate-pulse" />
                    COMPRAR DISTRIBUIDOR PREMIUM
                  </span>
                </button>
              )}

              {isLoggedIn && userRole !== 'distribuidor' && userRole !== 'Distribuidor Premium' && userRole !== 'Admin' && userRole !== 'proveedor' && (
                <button
                  onClick={onOpenSupplierModal}
                  className="relative w-full h-12 mt-6 overflow-hidden rounded-lg p-[2px] group animate-heartbeat hover:animate-none active:scale-95 transition-transform duration-200 shadow-xl"
                >
                  <span className="absolute inset-[-1000%] animate-[spin_1s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#FF0000_0%,#FFFF00_16%,#00FF00_33%,#00FFFF_50%,#0000FF_66%,#FF00FF_83%,#FF0000_100%)]" />
                  <span className="inline-flex h-full w-full cursor-pointer items-center justify-center rounded-lg bg-surface/80 px-3 py-1 text-lg font-bold text-white backdrop-blur-3xl">
                    Conviértete en Distribuidor
                  </span>
                </button>
              )}

              {!isLoggedIn && (
                <>
                  <button
                    onClick={onOpenRechargeModal}
                    className="flex items-center gap-2 px-4 py-3 bg-secondary/20 text-secondary font-semibold rounded-lg border border-secondary/50 hover:bg-secondary/30 transition-all duration-300 w-full justify-center mt-4"
                  >
                    <Wallet className="w-5 h-5" />
                    Recargar Saldo
                  </button>
                  <button
                    onClick={onOpenAuthModal}
                    className="flex items-center gap-2 px-4 py-3 bg-primary text-white font-semibold rounded-lg shadow-lg shadow-primary/30 hover:bg-primary/90 transition-all duration-300 w-full justify-center"
                  >
                    <LogIn className="w-5 h-5" />
                    Iniciar Sesión
                  </button>
                </>
              )}
            </nav>
          </div>
        )}
      </header>
    </>
  );
};