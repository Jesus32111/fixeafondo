import React, { useState, useEffect } from 'react';

interface TypewriterTextProps {
  text: string;
  delay?: number; // Retraso en ms por carácter
  className?: string;
}

/**
 * Componente que simula el efecto de máquina de escribir (sin cursor).
 */
export const TypewriterText: React.FC<TypewriterTextProps> = ({ text, delay = 70, className = '' }) => {
  const [displayedText, setDisplayedText] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (currentIndex < text.length) {
      const timeout = setTimeout(() => {
        setDisplayedText(prev => prev + text[currentIndex]);
        setCurrentIndex(prev => prev + 1);
      }, delay);

      return () => clearTimeout(timeout);
    }
  }, [currentIndex, delay, text]);

  return (
    <h2 className={`text-4xl font-bold text-center mb-12 ${className}`}>
      {displayedText}
    </h2>
  );
};
