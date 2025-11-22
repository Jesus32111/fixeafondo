import React, { useState } from 'react';
import { UserTable } from '../components/admin/UserTable';
import { TransactionTable } from '../components/admin/TransactionTable';
import PendingUserTable from '../components/admin/PendingUserTable';
import { AdminDashboard } from '../components/admin/AdminDashboard';
import { ProductManagement } from '../components/admin/ProductManagement'; // 🟢 IMPORTAR GESTIÓN DE PRODUCTOS
import { LayoutDashboard, Users, Settings, DollarSign, Clock, Package } from 'lucide-react';

// Definición de las secciones del panel
const adminSections = [
  // 1. Dashboard (Estadísticas)
  { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard, component: AdminDashboard },

  // 2. Gestión de Productos (Nueva Sección)
  { id: 'products', name: 'Gestión de Productos', icon: Package, component: ProductManagement },

  // 3. Gestión de Usuarios
  { id: 'users', name: 'Gestión de Usuarios', icon: Users, component: UserTable },

  // 4. Aprobación de Distribuidores
  { id: 'pending', name: 'Aprobación Pendiente', icon: Clock, component: PendingUserTable },

  // 5. Transacciones
  { id: 'transactions', name: 'Transacciones', icon: DollarSign, component: TransactionTable },

  // 6. Configuración (Placeholder)
  {
    id: 'settings', name: 'Configuración', icon: Settings, component: () => (
      <div className="p-6 bg-surface rounded-xl border border-border">
        <h3 className="text-xl font-semibold text-text mb-4">Ajustes Globales</h3>
        <p className="text-textSecondary">
          Aquí se podrán modificar variables de entorno y configuraciones de la plataforma.
          (Funcionalidad en desarrollo).
        </p>
      </div>
    )
  },
];

export const AdminPanelPage: React.FC = () => {
  // Estado para la sección activa (Dashboard por defecto)
  const [activeSection, setActiveSection] = useState('dashboard');

  const ActiveComponent = adminSections.find(s => s.id === activeSection)?.component || (() => null);

  return (
    <div className="container mx-auto px-4 py-10 min-h-[calc(100vh-160px)]">
      <h1 className="text-4xl font-extrabold text-text mb-8 border-b border-border pb-4">
        Panel de Administración
      </h1>

      <div className="flex flex-col lg:flex-row gap-8">

        {/* Sidebar de Navegación */}
        <nav className="lg:w-64 flex-shrink-0 bg-surface rounded-xl p-4 shadow-xl border border-border h-fit sticky top-24">
          <h2 className="text-lg font-semibold text-primary mb-4 uppercase tracking-wider">Secciones</h2>
          <ul className="space-y-2">
            {adminSections.map((section) => (
              <li key={section.id}>
                <button
                  onClick={() => setActiveSection(section.id)}
                  className={`w-full text-left flex items-center space-x-3 p-3 rounded-lg transition-all duration-200 
                    ${activeSection === section.id
                      ? 'bg-primary/20 text-primary font-bold shadow-md shadow-primary/10'
                      : 'text-textSecondary hover:bg-surface/50 hover:text-text'
                    }`}
                >
                  <section.icon className="w-5 h-5" />
                  <span>{section.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {/* Contenido Principal */}
        <div className="flex-grow overflow-hidden">
          <div className="bg-surface/50 p-6 rounded-xl shadow-inner border border-border/50 min-h-[500px]">
            <ActiveComponent />
          </div>
        </div>
      </div>
    </div>
  );
};