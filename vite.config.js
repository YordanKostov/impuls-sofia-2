import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // Rarely-changing libraries get their own long-cached files
        // (browser build only: the prerender build loads them from node_modules)
        manualChunks: isSsrBuild
          ? undefined
          : {
              react: ['react', 'react-dom', 'react-router-dom'],
              motion: ['framer-motion'],
              supabase: ['@supabase/supabase-js'],
            },
      },
    },
  },
}))
