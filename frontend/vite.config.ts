import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base 固定为 /spa/：构建产物部署在 wwwroot/spa 下，由 ASP.NET Core 统一服务。
export default defineConfig({
  base: '/spa/',
  plugins: [react()],
  build: {
    outDir: '../src/OurStory.Web/wwwroot/spa',
    emptyOutDir: true,
    // Keep the shared runtime in the browser's immutable cache when only
    // a chapter, photo layout or illustration changes between releases.
    rollupOptions: {
      output: {
        manualChunks: {
          framework: ['react', 'react-dom', 'react-router-dom'],
          // The second half, tickets and stationery share these URLs.
          // Bundle their tiny modules together. Images still load per scene.
          illustrations: ['dance', 'strand', 'lighthouse', 'moon', 'medusa']
            .map(name => './src/assets/tides/' + name + '.webp'),
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:5080',
      '/enter': 'http://127.0.0.1:5080',
      '/uploads': 'http://127.0.0.1:5080',
      '/media': 'http://127.0.0.1:5080',
      '/admin': 'http://127.0.0.1:5080',
      '/affinity': 'http://127.0.0.1:5080',
      '/cycles': 'http://127.0.0.1:5080',
      '/shop': 'http://127.0.0.1:5080',
      '/logout': 'http://127.0.0.1:5080',
      '/error': 'http://127.0.0.1:5080',
      '/assets': 'http://127.0.0.1:5080',
      // 种子相册封面由服务端静态目录提供，dev 下需要同样走代理，否则控制台会报 404。
      '/gallery-samples': 'http://127.0.0.1:5080',
      '/manifest.webmanifest': 'http://127.0.0.1:5080',
      '/sw.js': 'http://127.0.0.1:5080',
      '/favicon.ico': 'http://127.0.0.1:5080',
    },
  },
});
