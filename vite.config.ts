import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    // APK memuat berkas dari paketnya sendiri; service worker hanya akan menahan versi lama.
    !process.env.APK && VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'prompt',
      // Mesin pembaca teks besar: diunduh saat pertama dipakai, lalu disimpan oleh sw.ts.
      injectManifest: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], globIgnores: ['ocr/**'] },
      manifest: {
        name: 'DailyChapter',
        short_name: 'DailyChapter',
        description: 'Make Every Day Count.',
        lang: 'id',
        display: 'standalone',
        start_url: './',
        background_color: '#fff8ee',
        theme_color: '#fff8ee',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
