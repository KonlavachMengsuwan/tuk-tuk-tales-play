/* Tuk Tuk Tales · One self-contained game and its launcher files. */
'use strict'
const home = self.registration.scope
const prefix = 'tuk-tuk-tales|' + home + '|'
const release = prefix + '9Z0DQzk0ypORIyClGrmXl4fWLqMo5oM4AVyHzGS+PMw='
const files = {
  "./": "sha256-/C2hB+oT8T/BtcZ4AX/7/NLHUaxn/YPz+C7hZyyy2ok=",
  "./manifest.webmanifest": "sha256-FWqDwgyohq9IX1Zn6CSLnLbD+pa16fDgD30pODFfipo=",
  "./icons/apple-touch-icon.png": "sha256-m+MGgeeHdcxJpg+Tzp3qMf/OS09a1wgPViF73ZMCmis=",
  "./icons/icon-192.png": "sha256-PS2fdriPxO55h8ztSaiMZ00Wj5QY3fZ0CMnBs1BtlHY=",
  "./icons/icon-512.png": "sha256-QTsT2sZ2qFY08gfDXbhtFGATVgxxPPIjdKkDfbNztwg=",
  "./icons/maskable-512.png": "sha256-4A/ZHILDX9KNTzasoTdAxRFY9YmNFBL9EA2X75TjPzg="
}
const urls = new Map(Object.entries(files).map(([name, hash]) => [new URL(name, home).href, hash]))

// Verify the entire set before activating. A partial rollout or interrupted
// transfer must leave the previous version available for the next launch.
let saving
function storeGame() {
  if (!saving) {
    const requests = Array.from(urls, ([url, integrity]) =>
      new Request(url, {cache:'reload', integrity}))
    saving = caches.open(release).then(cache => cache.addAll(requests))
      .finally(() => { saving = null })
  }
  return saving
}
self.addEventListener('install', event => {
  event.waitUntil(storeGame().then(() => self.skipWaiting()))
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim()
    const names = await caches.keys()
    await Promise.all(names.filter(n => n.startsWith(prefix) && n !== release)
      .map(n => caches.delete(n)))
  })())
})
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || request.headers.has('range')) return
  const url = new URL(request.url)
  url.search = url.hash = ''
  const key = url.href === home + 'index.html' || url.href === home.slice(0, -1) ? home : url.href
  if (!urls.has(key)) return
  event.respondWith(caches.match(key, {cacheName:release, ignoreVary:true})
    .catch(() => undefined).then(hit => hit || fetch(request)))
})
self.addEventListener('message', event => {
  if (event.data !== 'tuk:check' || !event.ports[0]) return
  const port = event.ports[0]
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(release)
      const saved = new Set((await cache.keys()).map(request => request.url))
      if ([...urls.keys()].some(url => !saved.has(url))) await storeGame()
      port.postMessage('ready')
    } catch {
      port.postMessage('unavailable')
    }
  })())
})
