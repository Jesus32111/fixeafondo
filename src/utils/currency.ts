/**
 * Utilidades para manejo y conversión de moneda.
 * La tasa ahora debe obtenerse del backend para ser dinámica.
 */

// Valor por defecto solo para carga inicial o fallos (Fallback)
export const DEFAULT_EXCHANGE_RATE = 3.75;

/**
 * Formatea un monto numérico a la cadena de moneda deseada.
 * @param amount Monto en USD.
 * @param currency Moneda de destino.
 * @param currentRate (Opcional) Tasa de cambio actual. Si no se pasa, usa el default.
 */
export const formatCurrency = (amount: number | undefined | null, currency: 'USD' | 'PEN', currentRate: number = DEFAULT_EXCHANGE_RATE): string => {
  // 🔴 FIX: Validar que amount sea un número válido. Si es null/undefined, usar 0.
  const safeAmount = (amount === undefined || amount === null || isNaN(Number(amount))) ? 0 : Number(amount);

  if (currency === 'USD') {
    return `$${safeAmount.toFixed(2)}`;
  }
  if (currency === 'PEN') {
    const penAmount = safeAmount * currentRate;
    return `S/${penAmount.toFixed(2)}`;
  }
  return safeAmount.toFixed(2);
};

/**
 * Convierte un monto de USD a PEN.
 * @param amount Monto en USD.
 * @param currentRate Tasa de cambio actual (Real + 0.25).
 */
export const convertUSDToPEN = (amount: number, currentRate: number = DEFAULT_EXCHANGE_RATE): number => {
  return amount * currentRate;
};

/**
 * Obtiene la tasa de cambio del backend.
 */
export const fetchExchangeRate = async (apiUrl: string): Promise<number> => {
  try {
    const res = await fetch(`${apiUrl}/api/exchange-rate`);
    const data = await res.json();
    return data.effectiveRate;
  } catch (error) {
    console.error("Error obteniendo tasa de cambio:", error);
    return DEFAULT_EXCHANGE_RATE;
  }
};