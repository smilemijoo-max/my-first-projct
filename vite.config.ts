import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// ARTIFACT=1: claude.ai 미리보기용 빌드 (상대 경로, 서비스워커 없음)
const artifact = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.ARTIFACT === '1';

export default defineConfig({
  base: artifact ? './' : '/my-first-projct/',
  build: artifact ? { outDir: 'dist-artifact' } : {},
  plugins: [
    react(),
    !artifact && VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon.svg'],
      manifest: {
        name: '라온·찬우 성장일기',
        short_name: '성장일기',
        description: '라온이와 찬우의 하루, 말, 강점, 운동, 학업, 사진을 모아두는 기록장',
        lang: 'ko',
        theme_color: '#FFF8EE',
        background_color: '#FFF8EE',
        display: 'standalone',
        start_url: '.',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/,
            handler: 'CacheFirst',
            options: { cacheName: 'google-fonts', expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
        ],
      },
    }),
  ],
});
