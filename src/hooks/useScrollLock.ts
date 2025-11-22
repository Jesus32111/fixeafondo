import { useEffect } from 'react';

/**
 * Hook para bloquear el desplazamiento (scroll) del cuerpo de la página.
 * Añade 'overflow: hidden' al body mientras esté activo.
 * @param active Si es true, bloquea el scroll.
 */
export const useScrollLock = (active: boolean = true) => {
  useEffect(() => {
    if (active) {
      // Guardar el estilo original para restaurarlo después
      const originalStyle = window.getComputedStyle(document.body).overflow;
      
      // Bloquear el scroll del body
      document.body.style.overflow = 'hidden';

      // Limpieza: restaurar el estilo original cuando el componente se desmonte o 'active' cambie a false
      return () => {
        document.body.style.overflow = originalStyle;
      };
    }
  }, [active]);
};
