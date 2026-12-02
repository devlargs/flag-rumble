/// <reference lib="webworker" />
import { defaultCache } from '@serwist/turbopack/worker';
import { CacheFirst, ExpirationPlugin, Serwist, type PrecacheEntry, type SerwistGlobalConfig } from 'serwist';

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

// Battle and account pages are online-only (FR-033), so they are not precached.
const ONLINE_ONLY = /^\/(battle|join|account)(\/|$)/;
const entryUrl = (e: PrecacheEntry | string) => (typeof e === 'string' ? e : e.url);
const precacheEntries = (self.__SW_MANIFEST ?? []).filter((e) => {
  const path = entryUrl(e).split('?')[0] ?? '';
  return !ONLINE_ONLY.test(path);
});

// Offline solo play (FR-023): precache the app shell, the solo route and every flag at install.
const serwist = new Serwist({
  precacheEntries,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    {
      matcher: ({ url }) => url.pathname.startsWith('/flags/'),
      handler: new CacheFirst({
        cacheName: 'flags',
        plugins: [new ExpirationPlugin({ maxEntries: 300 })],
      }),
    },
    ...defaultCache,
  ],
});

serwist.addEventListeners();
