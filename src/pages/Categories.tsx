import { useState } from 'react';
import { Search, Sparkles } from 'lucide-react';
import { CategoryCard } from '../components/CategoryCard';

interface CategoriesProps {
  setActivePage: (page: string) => void;
  setCategoryFilter: (category: string) => void;
  categories: any[]; // 🟢 Recibe categorías
}

export const CategoriesPage = ({ setActivePage, setCategoryFilter, categories }: CategoriesProps) => {
  const [searchTerm, setSearchTerm] = useState('');

  // Mapeo y filtrado
  const filteredCategories = categories
    .map(cat => ({
      id: cat.id,
      name: cat.name,
      logoUrl: cat.logo_url || cat.logoUrl
    }))
    .filter(category =>
      category.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

  return (
    <div className="container mx-auto px-4 py-12 min-h-screen">
      <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-6 animate-fadeInUp">
        <div>
          <h1 className="text-4xl md:text-5xl font-black text-white mb-3 tracking-tight flex items-center gap-3">
            Explorar <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">Categorías</span>
          </h1>
          <p className="text-textSecondary text-lg">Encuentra tu plataforma favorita entre nuestra selección.</p>
        </div>

        <div className="relative w-full md:w-80">
          <input
            type="text"
            placeholder="Buscar plataforma..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-surface/50 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:ring-2 focus:ring-primary/50 focus:border-primary/50 outline-none transition-all backdrop-blur-sm"
          />
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
        </div>
      </div>

      {filteredCategories.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {filteredCategories.map((category, index) => (
            <div
              key={category.id}
              className="animate-fadeInUp"
              style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'both' }}
            >
              <CategoryCard
                category={category}
                index={index}
                onClick={() => {
                  setCategoryFilter(category.name);
                  setActivePage('products');
                }}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-64 text-center opacity-50">
          <Sparkles className="w-16 h-16 mb-4 text-gray-600" />
          <p className="text-xl font-bold text-white">No se encontraron categorías</p>
          <p className="text-sm text-gray-400">Intenta con otro término de búsqueda</p>
        </div>
      )}
    </div>
  );
};