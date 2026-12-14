import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    strictPort: true,
    open: process.env.TASKHUB_NO_OPEN !== '1',
    host: '127.0.0.1',
  },
  resolve: {
    alias: {
      '@': '/src',
      '@components': '/src/components',
      '@pages': '/src/pages',
      '@services': '/src/services',
      '@hooks': '/src/hooks',
      '@types': '/src/types',
      '@styles': '/src/styles',
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('@supabase') || id.includes('/ws/')) return 'vendor-supabase';
          if (id.includes('/react') || id.includes('/scheduler/')) return 'vendor-react';
          if (
            id.includes('/bootstrap/') ||
            id.includes('/react-bootstrap/') ||
            id.includes('/react-icons/') ||
            id.includes('/date-fns/')
          ) {
            return 'vendor-ui';
          }
          return 'vendor';
        },
      },
    },
  },
});
