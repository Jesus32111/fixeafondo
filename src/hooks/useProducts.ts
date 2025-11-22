// MeluFrontend - copia/src/hooks/useProducts.ts

import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { io, Socket } from 'socket.io-client';
import { Product } from '../types/product';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

interface UseProductsResult {
  products: Product[];
  isLoading: boolean;
  error: string | null;
  fetchProducts: (supplierId?: number) => Promise<void>;
  createProduct: (productData: any) => Promise<boolean>;
}

// 🔑 MODIFICACIÓN CRÍTICA
export const useProducts = (initialSupplierId?: number): UseProductsResult => {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProducts = useCallback(async (supplierId?: number) => {
    setIsLoading(true);
    setError(null);
    try {
      // 🔑 Lógica que selecciona el endpoint
      const endpoint = supplierId
        ? `${API_URL}/products/supplier/${supplierId}` // Unfiltered list for supplier
        : `${API_URL}/products`;                       // Filtered public catalog

      const response = await axios.get(endpoint);
      setProducts(response.data);
    } catch (err) {
      console.error('Error fetching products:', err);
      setError('Error al cargar el catálogo.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const createProduct = useCallback(async (productData: any) => {
    try {
      await axios.post(`${API_URL}/products`, productData);
      return true;
    } catch (err) {
      console.error('Error creating product:', err);
      return false;
    }
  }, []);

  useEffect(() => {
    const newSocket = io(API_URL, { transports: ['websocket'] });

    // Escuchar actualizaciones en tiempo real y refrescar la lista
    newSocket.on('productsUpdated', () => {
      // Refrescamos la lista usando el ID inicial para mantener el contexto del proveedor
      fetchProducts(initialSupplierId);
    });

    // Carga inicial
    fetchProducts(initialSupplierId);

    return () => {
      newSocket.disconnect();
    };
  }, [fetchProducts, initialSupplierId]);

  return { products, isLoading, error, fetchProducts, createProduct };
};