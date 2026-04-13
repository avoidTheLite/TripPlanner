import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@project/types': path.resolve(__dirname, '../../packages/types/src/index.ts'),
      '@project/maps': path.resolve(__dirname, '../../packages/maps/src/index.ts'),
    },
  },
});
