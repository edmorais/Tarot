import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    svelte(),
    VitePWA({
      // we decide when to apply updates, so a reading is never interrupted
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        // The app's permanent identity; navigator.install() needs it. An id resolves against
        // the origin, not this file, so it carries the GitHub Pages path. It equals the old
        // default (start_url), so existing installs stay the same app. Do not change it.
        id: '/Tarot/',
        name: 'Arcana — Tarot',
        short_name: 'Arcana',
        description: 'Tarot readings on a candlelit 3D table, with stories told by the narrator of your choice.',
        lang: 'en',
        dir: 'ltr',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0b0508',
        theme_color: '#0b0508',
        categories: ['entertainment', 'lifestyle'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        // shown in the browser's install dialog
        screenshots: [
          { src: 'screenshots/narrow.png', sizes: '780x1688', type: 'image/png', form_factor: 'narrow', label: 'A tarot reading on a phone' },
          { src: 'screenshots/wide.png', sizes: '1280x800', type: 'image/png', form_factor: 'wide', label: 'A tarot reading on a computer' },
        ],
      },
      workbox: {
        // the app shell and fonts are precached; card art is cached as it is used
        // (or all at once, from Settings → "Keep this deck offline")
        globPatterns: ['**/*.{js,css,html,woff2,svg,png}'],
        globIgnores: ['decks/**', 'screenshots/**'],
        navigateFallback: 'index.html',
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/decks/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'arcana-decks',
              expiration: { maxEntries: 400 },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
    }),
  ],
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
  },
});
