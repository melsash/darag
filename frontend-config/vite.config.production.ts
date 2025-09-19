import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    extensions: ['.js', '.jsx', '.ts', '.tsx', '.json'],
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    target: 'esnext',
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    minify: 'terser',
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          ui: ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu'],
        },
      },
    },
  },
  server: {
    port: 3002,
    host: '0.0.0.0',
  },
  define: {
    'process.env.VITE_WS_URL': JSON.stringify(process.env.VITE_WS_URL || 'ws://82.115.48.240'),
    'process.env.VITE_API_URL': JSON.stringify(process.env.VITE_API_URL || 'http://82.115.48.240/api'),
  },
});



