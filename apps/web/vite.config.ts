import { createHash } from 'node:crypto'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [{
    name: 'demo-offline-shell',
    generateBundle(_, bundle) {
      const assets = ['/', '/ball.svg', '/ball-192.png', '/ball-512.png', '/manifest.webmanifest',
        ...Object.keys(bundle).filter((file) => !file.endsWith('.html')).map((file) => '/' + file)]
      const revision = createHash('sha256').update(assets.join('\n')).digest('hex').slice(0, 12)
      const version = JSON.stringify('tennis-demo-' + revision)
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: `
          const cacheName = ${version};
          const assets = ${JSON.stringify(assets)};
          self.addEventListener('install', event => {
            event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(assets)));
          });
          self.addEventListener('activate', event => {
            event.waitUntil(caches.keys().then(keys => Promise.all(keys
              .filter(key => key.startsWith('tennis-demo-') && key !== cacheName)
              .map(key => caches.delete(key)))));
          });
          self.addEventListener('fetch', event => {
            const url = new URL(event.request.url);
            if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
            if (event.request.mode === 'navigate') {
              event.respondWith(fetch(event.request).catch(() => caches.match('/')));
            } else if (assets.includes(url.pathname)) {
              event.respondWith(caches.match(url.pathname).then(hit => hit || fetch(event.request)));
            }
          });
        `,
      })
    },
  }],
})
