import { defineConfig, type Plugin } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { contentSecurityPolicy } from './scripts/csp.ts';

/** Writes sw.js with the list of built files, so the app works fully offline. */
function offlineServiceWorker(): Plugin {
  return {
    name: 'half-onion-offline',
    apply: 'build',
    generateBundle(_options, bundle) {
      const files = Object.keys(bundle).filter((f) => !f.endsWith('.map'));
      const assets = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'privacy.html', 'page.css', ...files];
      const version = files.join('|').length.toString(36) + '-' + files.length;
      const source = `// Generated at build time. Cache-first, so Half Onion works in aeroplane mode.
const CACHE = 'half-onion-${version}';
const ASSETS = ${JSON.stringify([...new Set(assets)])};
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).catch(() => caches.match('index.html'))));
});
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(self.clients.openWindow('./')); });
`;
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

/**
 * Writes `_headers` for Cloudflare Pages: the same security policy as a header
 * (which, unlike the meta tag, can also forbid framing) and caching rules.
 */
function hostingHeaders(sync: boolean, relay: string): Plugin {
  return {
    name: 'half-onion-headers',
    apply: 'build',
    generateBundle() {
      const source = `# Generated at build time for Cloudflare Pages (see AI/PLANS/RELEASE_CHECKLIST.md).
/*
  Content-Security-Policy: ${contentSecurityPolicy(sync, relay)}; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
/sw.js
  Cache-Control: no-cache
/index.html
  Cache-Control: no-cache
/assets/*
  Cache-Control: public, max-age=31536000, immutable
`;
      this.emitFile({ type: 'asset', fileName: '_headers', source });
    },
  };
}

/** Adds the Content Security Policy from scripts/csp.ts to the built page. */
function securityPolicy(sync: boolean, relay: string): Plugin {
  return {
    name: 'half-onion-csp',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: contentSecurityPolicy(sync, relay) }, injectTo: 'head-prepend' },
    ],
  };
}

const SYNC = process.env.VITE_SYNC === 'on';
const RELAY = process.env.VITE_RELAY_URL ?? 'ws://localhost:8787';

export default defineConfig({
  base: './',
  // Household sync stays out of the build unless VITE_SYNC=on (see src/lib/syncFlag.ts).
  define: {
    __HALF_ONION_SYNC__: JSON.stringify(SYNC),
    __HALF_ONION_RELAY__: JSON.stringify(RELAY),
  },
  plugins: [svelte(), offlineServiceWorker(), securityPolicy(SYNC, RELAY), hostingHeaders(SYNC, RELAY)],
  build: { target: 'es2020', sourcemap: false, assetsInlineLimit: 0 },
});
