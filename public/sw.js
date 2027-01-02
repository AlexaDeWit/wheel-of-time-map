// Keeps the map's files in the browser for good. GitHub Pages lets a browser hold on to a file for ten minutes and no longer, and
// gives us no say in it, so the page asks this worker instead. See docs/RELEASE.md, "What a browser keeps".
// Only files with a hash in their name are kept, since those never change. The page itself is always asked for anew, and so is
// world.json, which names every other file. So a release reaches everybody on their next visit. Old files are cleared out by src/core/kept.ts.
const scope = new URL(self.registration.scope), STORE = `map-files ${scope.pathname}`; // one address may hold several sites
const LASTING = /^(assets\/[^/]+-[\w-]{8}\.\w+|world\/packs\/[^/]+\.[0-9a-f]{10}\.png)$/;

self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(scope.href)) return;
  if (request.mode === 'navigate') e.respondWith(anew(request));
  else if (LASTING.test(new URL(request.url).pathname.slice(scope.pathname.length))) e.respondWith(kept(e));
});

async function anew(request) {
  try { return await fetch(new Request(request, { cache: 'no-cache' })); } catch { return fetch(request); }
}
async function kept(e) {
  const { request } = e, store = await caches.open(STORE).catch(() => null), have = await store?.match(request.url).catch(() => null);
  if (have) return have;
  const answer = await fetch(request);
  if (store && answer.status === 200) e.waitUntil(store.put(request.url, answer.clone()).catch(() => {})); // a full disk is no reason to fail
  return answer;
}
