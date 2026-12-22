import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png', 'data/quran-pages.json', 'fonts/*.otf'],
      manifest: {
        name: 'رفيق',
        short_name: 'رفيق',
        description: 'خطوة صغيرة كل يوم، تقرّبك من ربنا.',
        lang: 'ar', dir: 'rtl', display: 'standalone', orientation: 'portrait',
        start_url: './', scope: './',
        background_color: '#f7f1ea', theme_color: '#2b2350',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        importScripts: ['push-sw.js'],
        globPatterns: ['**/*.{js,css,html,woff2,png,svg,json,otf}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        globIgnores: ['data/tafsir/**', 'push-sw.js'],
        runtimeCaching: [
          { urlPattern: /\/data\/tafsir\//, handler: 'CacheFirst', options: { cacheName: 'tafsir-local', expiration: { maxEntries: 400 } } },
          { urlPattern: /^https:\/\/cdn\.jsdelivr\.net\/gh\/spa5k\/tafsir_api@/, handler: 'CacheFirst', options: { cacheName: 'tafsir-remote', expiration: { maxEntries: 600 }, cacheableResponse: { statuses: [0, 200] } } },
        ],
      },
    }),
  ],
  test: { environment: 'node' },
} as any);
