import React, { useState, useEffect } from 'react';
import { Phone } from 'lucide-react';

interface Country {
  code: string;
  prefix: string;
  flag: string;
}

// Lista de países y prefijos comunes
const COUNTRIES: Country[] = [
  { code: 'PE', prefix: '+51', flag: '🇵🇪' }, // Perú (Default)
  { code: 'CO', prefix: '+57', flag: '🇨🇴' }, // Colombia
  { code: 'MX', prefix: '+52', flag: '🇲🇽' }, // México
  { code: 'CL', prefix: '+56', flag: '🇨🇱' }, // Chile
  { code: 'AR', prefix: '+54', flag: '🇦🇷' }, // Argentina
  { code: 'ES', prefix: '+34', flag: '🇪🇸' }, // España
  { code: 'US', prefix: '+1', flag: '🇺🇸' }, // Estados Unidos
];

interface PhoneInputProps {
  value: string; // Full international number (e.g., +51987654321)
  onChange: (fullNumber: string) => void;
  required?: boolean;
}

const PhoneInput: React.FC<PhoneInputProps> = ({ value, onChange, required = false }) => {
  const defaultCountry = COUNTRIES[0]; // Default a Perú

  // Estado para el país seleccionado y el número local
  const [selectedCountry, setSelectedCountry] = useState<Country>(defaultCountry);
  const [localNumber, setLocalNumber] = useState<string>('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // Efecto para inicializar el estado basado en el valor externo (útil para resets de formulario)
  useEffect(() => {
    if (value) {
      // Intentar encontrar un país que coincida con el prefijo del valor
      const matchingCountry = COUNTRIES.find(c => value.startsWith(c.prefix));
      
      if (matchingCountry) {
        setSelectedCountry(matchingCountry);
        // Extraer solo el número local
        setLocalNumber(value.substring(matchingCountry.prefix.length));
      } else {
        // Si no hay prefijo, usar el país por defecto y el valor como número local
        setSelectedCountry(defaultCountry);
        setLocalNumber(value);
      }
    } else {
        setSelectedCountry(defaultCountry);
        setLocalNumber('');
    }
  }, [value]);


  const handleCountryChange = (country: Country) => {
    setSelectedCountry(country);
    setIsDropdownOpen(false);
    // Notificar al padre con el nuevo número completo
    onChange(country.prefix + localNumber);
  };

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newLocalNumber = e.target.value.replace(/\D/g, ''); // Solo dígitos
    setLocalNumber(newLocalNumber);
    // Notificar al padre con el nuevo número completo
    onChange(selectedCountry.prefix + newLocalNumber);
  };

  return (
    <div className="relative flex items-center bg-surface rounded-lg border border-border focus-within:ring-2 focus-within:ring-primary/50 focus-within:border-primary transition-all">
      
      {/* Selector de País */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          className="flex items-center gap-2 px-3 py-2 text-textSecondary hover:bg-surface/50 rounded-l-lg transition-colors h-full"
          aria-expanded={isDropdownOpen}
          aria-label="Seleccionar prefijo de país"
        >
          <span className="text-xl">{selectedCountry.flag}</span>
          <span className="text-sm font-medium text-primary">{selectedCountry.prefix}</span>
        </button>

        {/* Menú Desplegable */}
        {isDropdownOpen && (
          <div 
            className="absolute z-20 top-full left-0 mt-1 w-48 bg-surface border border-border rounded-lg shadow-xl max-h-60 overflow-y-auto"
            // Usamos onMouseLeave para cerrar el menú si el cursor sale del área
            onMouseLeave={() => setIsDropdownOpen(false)} 
          >
            {COUNTRIES.map((country) => (
              <button
                key={country.code}
                type="button"
                onClick={() => handleCountryChange(country)}
                className="w-full text-left px-4 py-2 flex items-center gap-3 text-text hover:bg-primary/20 transition-colors"
              >
                <span className="text-xl">{country.flag}</span>
                <span>{country.code} ({country.prefix})</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Campo de Entrada de Teléfono */}
      <input
        type="tel"
        placeholder="Número de teléfono"
        className="flex-grow pr-4 py-2 bg-transparent text-text focus:outline-none"
        value={localNumber}
        onChange={handleNumberChange}
        required={required}
        maxLength={15}
      />
      <Phone className="absolute right-3 text-textSecondary pointer-events-none" size={20} />
    </div>
  );
};

export default PhoneInput;
