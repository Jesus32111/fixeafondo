import { Category } from '../data/subscriptions';
import { ArrowRight } from 'lucide-react';
import { useRef } from 'react';
import { useOnScreen } from '../hooks/useOnScreen';

interface CategoryCardProps {
  category: Category;
  onClick: () => void;
  index: number;
}

export const CategoryCard = ({ category, onClick, index }: CategoryCardProps) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const isVisible = useOnScreen(cardRef, 0.1);

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      // Contenedor Principal: Define la forma, el "borde" (padding de 2px) y la animación de entrada
      className={`relative aspect-square rounded-2xl overflow-hidden p-[2px] cursor-pointer group
                 transform hover:-translate-y-2 transition-all duration-700 ease-out shadow-xl hover:shadow-primary/20 bg-border
                 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}
      style={{ transitionDelay: `${index * 100}ms` }}
    >
      {/* 1. Capa de Animación RGB (El Borde "Secreto") */}
      {/* - animate-[spin_3s...]: Gira suavemente.
          - opacity-0 group-hover:opacity-100: Solo aparece al hacer HOVER. 
          - transition-opacity: Aparece suavemente (fade-in). */}
      <span className="absolute inset-[-1000%] animate-[spin_3s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#FF0000_0%,#FFFF00_16%,#00FF00_33%,#00FFFF_50%,#0000FF_66%,#FF00FF_83%,#FF0000_100%)] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

      {/* 2. Contenedor del Contenido (Fondo oscuro principal) */}
      {/* rounded-xl asegura que el contenido interno respete las curvas del borde externo */}
      <div className="relative h-full w-full bg-surface rounded-xl overflow-hidden">
        
        {/* Imagen de Fondo */}
        <img
          src={category.logoUrl}
          alt={category.name}
          className="w-full h-full object-contain p-8 transition-all duration-500 ease-in-out group-hover:scale-110 relative z-10"
        />

        {/* Superposición de Gradiente para legibilidad del texto */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent z-20"></div>

        {/* Contenedor de Texto e Información */}
        <div className="absolute bottom-0 left-0 right-0 p-4 md:p-6 text-left z-30">
          {/* Animación de deslizamiento hacia arriba del texto */}
          <div className="transform transition-transform duration-500 ease-in-out group-hover:-translate-y-4">
            <h3 className="text-xl md:text-2xl font-extrabold text-text uppercase tracking-wider">
              {category.name}
            </h3>
            
            {/* Texto "Explorar" y flecha - Aparecen al pasar el cursor */}
            <div className="flex items-center text-primary mt-1 opacity-0 
                           transform transition-all duration-500 ease-in-out 
                           group-hover:opacity-100 group-hover:delay-200">
              <span className="text-sm font-semibold">Explorar</span>
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};