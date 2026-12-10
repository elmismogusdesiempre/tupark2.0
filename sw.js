const CACHE_PREFIX = 'tupark-app-';
const CACHE_NAME = CACHE_PREFIX + 'v1';
const APP_SHELL = [
    '/',
    '/manifest.webmanifest',
    '/icons/tupark-192.png',
    '/icons/tupark-512.png'
];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(APP_SHELL))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys
                .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
                .map(key => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', event => {
    const { request } = event;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    if (request.mode === 'navigate' && (url.pathname === '/' || url.pathname === '/index.html')) {
        event.respondWith(loadApp(request));
    } else if (APP_SHELL.includes(url.pathname) && url.pathname !== '/') {
        event.respondWith(fetch(request).catch(async () => {
            const cache = await caches.open(CACHE_NAME);
            return (await cache.match(url.pathname)) || Response.error();
        }));
    }
});

async function loadApp(request) {
    const cache = await caches.open(CACHE_NAME);
    try {
        const response = await fetch(request);
        if (response.ok) {
            await cache.put('/', response.clone()).catch(() => {});
            return response;
        }
        if (response.status < 500) return response;
        return (await cache.match('/')) || response;
    } catch {
        return (await cache.match('/')) || Response.error();
    }
}
