import React, { useState } from 'react';
import { X, Package, Clock, CheckCircle, AlertCircle, Search, Copy, ExternalLink, Calendar, RefreshCw, History, ShoppingBag } from 'lucide-react';

interface MyPurchasesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// Generador de datos aleatorios para la demostración visual
const generateRandomData = (count: number, status: string) => {
  const services = ['Netflix Premium (1 Mes)', 'Disney+ Bundle', 'HBO Max (3 Meses)', 'Spotify Duo', 'YouTube Premium', 'Crunchyroll Mega Fan'];
  return Array.from({ length: count }).map((_, i) => ({
    id: `#ORD-${Math.floor(Math.random() * 90000) + 10000}`,
    service: services[Math.floor(Math.random() * services.length)],
    date: new Date(Date.now() - Math.floor(Math.random() * 10000000000)).toLocaleDateString('es-PE'),
    price: `$${(Math.random() * 15 + 2).toFixed(2)}`,
    // Datos simulados de credenciales
    email: status === 'Activa' || status === 'Por Vencer' ? `cliente${Math.floor(Math.random() * 1000)}@gmail.com` : '---',
    password: status === 'Activa' || status === 'Por Vencer' ? 'M3luPass!' : '---',
    status: status
  }));
};

export const MyPurchasesModal: React.FC<MyPurchasesModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState(0);

  if (!isOpen) return null;

  // Definición de las 4 secciones con sus datos filtrados
  const tabs = [
    { name: 'Cuentas Activas', icon: CheckCircle, color: 'text-success', data: generateRandomData(4, 'Activa') },
    { name: 'En Proceso', icon: Clock, color: 'text-warning', data: generateRandomData(2, 'Pendiente') },
    { name: 'Historial', icon: History, color: 'text-textSecondary', data: generateRandomData(8, 'Finalizada') },
    { name: 'Renovaciones', icon: RefreshCw, color: 'text-primary', data: generateRandomData(3, 'Por Vencer') },
  ];

  const currentTab = tabs[activeTab];

  return (
    <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex justify-center items-center p-4 animate-fadeIn" onClick={onClose}>
      
      {/* Contenedor Principal */}
      <div 
        className="relative w-full max-w-5xl h-[85vh] bg-[#09090b] rounded-3xl shadow-2xl border border-white/10 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header del Modal */}
        <div className="flex justify-between items-center p-6 border-b border-white/10 bg-surface/50 backdrop-blur-xl z-20">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary/10 rounded-xl border border-primary/20 shadow-[0_0_15px_rgba(158,127,255,0.3)]">
                <ShoppingBag className="w-6 h-6 text-primary" />
            </div>
            <div>
                <h2 className="text-2xl font-bold text-white">Mis Compras</h2>
                <p className="text-xs text-textSecondary">Gestiona tus productos y suscripciones</p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 hover:bg-white/10 rounded-full transition-colors text-textSecondary hover:text-white"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Navegación de Pestañas */}
        <div className="flex border-b border-white/10 bg-black/20 overflow-x-auto">
            {tabs.map((tab, index) => (
                <button
                    key={index}
                    onClick={() => setActiveTab(index)}
                    className={`flex items-center gap-2 px-6 py-4 text-sm font-bold transition-all relative whitespace-nowrap flex-1 justify-center hover:bg-white/5
                        ${activeTab === index ? 'text-white bg-white/5' : 'text-textSecondary'}
                    `}
                >
                    <tab.icon className={`w-4 h-4 ${activeTab === index ? tab.color : 'text-textSecondary'}`} />
                    {tab.name}
                    {activeTab === index && (
                        <span className="absolute bottom-0 left-0 w-full h-0.5 bg-primary shadow-[0_0_10px_#9E7FFF]"></span>
                    )}
                </button>
            ))}
        </div>

        {/* Contenido de la Tabla */}
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-gradient-to-b from-[#09090b] to-black">
            
            {/* Buscador local */}
            <div className="flex justify-between items-center mb-6">
                <div className="relative w-full max-w-xs group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-textSecondary group-focus-within:text-primary transition-colors" />
                    <input 
                        type="text" 
                        placeholder="Buscar por ID o servicio..." 
                        className="w-full bg-white/5 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-primary/50 transition-all"
                    />
                </div>
                <span className="text-xs text-textSecondary bg-white/5 px-3 py-1 rounded-full border border-white/5">
                    {currentTab.data.length} items
                </span>
            </div>

            {/* Tabla */}
            <div className="overflow-hidden rounded-xl border border-white/10 bg-white/5 shadow-inner">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-black/40 border-b border-white/10 text-xs uppercase tracking-wider text-textSecondary">
                            <th className="p-4 font-semibold">ID Orden</th>
                            <th className="p-4 font-semibold">Producto</th>
                            <th className="p-4 font-semibold hidden md:table-cell">Credenciales</th>
                            <th className="p-4 font-semibold text-center">Fecha</th>
                            <th className="p-4 font-semibold text-right">Precio</th>
                            <th className="p-4 font-semibold text-center">Estado</th>
                        </tr>
                    </thead>
                    <tbody className="text-sm text-gray-300 divide-y divide-white/5">
                        {currentTab.data.map((item, i) => (
                            <tr key={i} className="hover:bg-white/5 transition-colors group">
                                <td className="p-4 font-mono text-xs text-primary/80">{item.id}</td>
                                <td className="p-4 font-medium text-white flex items-center gap-2">
                                    {item.service}
                                    {/* Icono de enlace externo solo en historial/activas */}
                                    {(activeTab === 0 || activeTab === 2) && (
                                        <ExternalLink className="w-3 h-3 text-textSecondary opacity-0 group-hover:opacity-100 cursor-pointer hover:text-primary transition-opacity" />
                                    )}
                                </td>
                                <td className="p-4 hidden md:table-cell">
                                    <div className="flex flex-col">
                                        <span className="text-xs text-textSecondary flex items-center gap-1">
                                            {item.email} 
                                            {item.email !== '---' && <Copy className="w-3 h-3 cursor-pointer hover:text-white" />}
                                        </span>
                                        <span className="text-[10px] text-gray-600 font-mono tracking-wider">{item.password}</span>
                                    </div>
                                </td>
                                <td className="p-4 text-center text-textSecondary text-xs">
                                    <span className="flex items-center justify-center gap-1">
                                        <Calendar className="w-3 h-3" /> {item.date}
                                    </span>
                                </td>
                                <td className="p-4 text-right font-bold text-white">{item.price}</td>
                                <td className="p-4 text-center">
                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] uppercase font-bold border ${
                                        item.status === 'Activa' ? 'bg-success/10 text-success border-success/20' :
                                        item.status === 'Pendiente' ? 'bg-warning/10 text-warning border-warning/20' :
                                        item.status === 'Por Vencer' ? 'bg-primary/10 text-primary border-primary/20' :
                                        'bg-gray-800 text-gray-400 border-gray-700'
                                    }`}>
                                        {item.status}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                
                {currentTab.data.length === 0 && (
                    <div className="p-12 text-center text-textSecondary">
                        <AlertCircle className="w-10 h-10 mx-auto mb-2 opacity-20" />
                        <p>No se encontraron registros en esta sección.</p>
                    </div>
                )}
            </div>

        </div>
      </div>
    </div>
  );
};