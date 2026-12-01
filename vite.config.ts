import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// ARTIFACT=1: claude.ai 미리보기용 빌드 (상대 경로, 서비스워커 없음)
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const artifact = env.ARTIFACT === '1';
// SINGLE=1: 더블클릭으로 여는 한 파일짜리 버전 (scripts/single-file.mjs가 합침)
const single = env.SINGLE === '1';
// DOCS=1: GitHub Pages 'docs 폴더' 배포용
const docs = env.DOCS === '1';

export default defineConfig({
  base: artifact || single ? './' : '/my-first-projct/',
  build: artifact
    ? { outDir: 'dist-artifact' }
    : single
      ? { outDir: 'dist-single', assetsInlineLimit: 100_000_000, rolldownOptions: { output: { codeSplitting: false } } }
      : docs
        ? { outDir: 'docs', emptyOutDir: true }
        : {},
  plugins: [
    react(),
    !artifact && !single && VitePWA({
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
