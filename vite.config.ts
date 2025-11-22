import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  // CRITICAL: Polyfill Node.js globals (Buffer) for browser compatibility (otplib)
  resolve: {
    alias: {
      // Map 'buffer' to the installed 'buffer' package
      'buffer': 'buffer/',
    },
  },
  define: {
    // Define global variables required by Node polyfills
    global: 'window',
    'process.env.NODE_DEBUG': 'false',
    // NOTE: Eliminamos la definición de 'Buffer' aquí para definirla explícitamente en main.tsx
  },
})
