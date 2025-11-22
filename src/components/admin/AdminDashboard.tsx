import React, { useEffect, useState } from 'react';
import { Users, DollarSign, TrendingUp, Crown, Briefcase, UserCheck, Loader2 } from 'lucide-react';
import { formatCurrency } from '../../utils/currency';

interface DashboardStats {
    totalUsers: number;
    rolesCount: {
        'Usuario': number;
        'distribuidor': number;
        'Distribuidor Premium': number;
        'proveedor': number;
        'Admin': number;
    };
    recharges: {
        day: number;
        week: number;
        month: number;
        year: number;
        total: number;
    };
}

const API_URL = import.meta.env.VITE_API_URL;

export const AdminDashboard: React.FC = () => {
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await fetch(`${API_URL}/admin/stats`);
                if (res.ok) {
                    const data = await res.json();
                    setStats(data);
                }
            } catch (e) {
                console.error("Error fetching admin stats:", e);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    if (loading) return <div className="flex justify-center p-10"><Loader2 className="animate-spin w-8 h-8 text-primary" /></div>;
    if (!stats) return <div className="text-center text-error">Error al cargar estadísticas.</div>;

    // Helper para tarjetas de roles
    const RoleCard = ({ title, count, icon: Icon, color }: { title: string, count: number, icon: any, color: string }) => (
        <div className={`bg-surface p-4 rounded-xl border border-border shadow-lg flex items-center justify-between`}>
            <div>
                <p className="text-textSecondary text-xs uppercase tracking-wider">{title}</p>
                <p className="text-2xl font-bold text-white">{count}</p>
            </div>
            <div className={`p-3 rounded-full bg-opacity-20 ${color.replace('text-', 'bg-')}`}>
                <Icon className={`w-6 h-6 ${color}`} />
            </div>
        </div>
    );

    // Helper para tarjetas de dinero
    const MoneyCard = ({ title, amount, subtitle }: { title: string, amount: number, subtitle: string }) => (
        <div className="bg-gradient-to-br from-surface to-black p-5 rounded-2xl border border-white/5 shadow-xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <DollarSign className="w-16 h-16 text-success" />
            </div>
            <p className="text-textSecondary text-xs font-bold uppercase tracking-widest mb-1">{title}</p>
            <p className="text-3xl font-black text-success mb-1">{formatCurrency(amount, 'USD')}</p>
            <p className="text-[10px] text-textSecondary">{subtitle}</p>
        </div>
    );

    return (
        <div className="space-y-8 animate-fadeIn">

            {/* Sección 1: Resumen de Usuarios */}
            <div>
                <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                    <Users className="text-primary" /> Usuarios del Sistema ({stats.totalUsers})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    <RoleCard title="Usuarios" count={stats.rolesCount['Usuario'] || 0} icon={Users} color="text-gray-400" />
                    <RoleCard title="Distribuidores" count={stats.rolesCount['distribuidor'] || 0} icon={UserCheck} color="text-primary" />
                    <RoleCard title="Premium" count={stats.rolesCount['Distribuidor Premium'] || 0} icon={Crown} color="text-yellow-400" />
                    <RoleCard title="Proveedores" count={stats.rolesCount['proveedor'] || 0} icon={Briefcase} color="text-orange-500" />
                    <RoleCard title="Admins" count={stats.rolesCount['Admin'] || 0} icon={DollarSign} color="text-error" />
                </div>
            </div>

            {/* Sección 2: Flujo de Dinero (Recargas) */}
            <div>
                <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                    <TrendingUp className="text-success" /> Ingresos por Recargas
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    <MoneyCard title="Hoy" amount={stats.recharges.day} subtitle="Recargado últimas 24h" />
                    <MoneyCard title="Esta Semana" amount={stats.recharges.week} subtitle="Desde el lunes" />
                    <MoneyCard title="Este Mes" amount={stats.recharges.month} subtitle="Mes actual" />
                    <MoneyCard title="Este Año" amount={stats.recharges.year} subtitle="Año en curso" />
                    <MoneyCard title="Total Histórico" amount={stats.recharges.total} subtitle="Desde el inicio" />
                </div>
            </div>

        </div>
    );
};