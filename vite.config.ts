import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  // Göreli yol: site GitHub Pages'te /tarim-rehberi/ altında, yerelde kökte çalışır.
  base: './',
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  // Sadece VITE_ önekli genel değişkenler istemciye açılır; API anahtarları sunucu tarafında kalır.
  envPrefix: 'VITE_',
});
