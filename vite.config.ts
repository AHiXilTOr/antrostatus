import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    chunkSizeWarningLimit: 1500,
    // ↓↓↓ ВОТ СЮДА добавляется three-vendor, если нужен отдельный чанк
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'three-vendor',
              test: /[\\/](three|@react-three[\\/](fiber|drei))[\\/]/,
              priority: 15,
            },
          ],
        },
      },
    },
  },
});