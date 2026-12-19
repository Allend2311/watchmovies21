const CACHE_NAME = "cinema-shell-v2"
const BASE = new URL("./", self.location).pathname
const APP_SHELL = [
  BASE,
  `${BASE}manifest.webmanifest`,
  `${BASE}icons/cinema.svg`,
  `${BASE}icons/cinema-192.png`,
  `${BASE}icons/cinema-512.png`,
]

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)))
  self.skipWaiting()
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter(
            (key) => key.startsWith("cinema-shell-") && key !== CACHE_NAME,
          )
          .map((key) => caches.delete(key)),
      ),
    ).then(() => self.clients.claim()),
  )
})

self.addEventListener("fetch", (event) => {
  const request = event.request
  const url = new URL(request.url)

  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api")
  ) {
    return
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
          }
          return response
        })
        .catch(async () => {
          const cachedPage = await caches.match(request)
          if (cachedPage) return cachedPage
          const cachedShell = await caches.match(BASE)
          if (cachedShell) return cachedShell
          throw new Error("The app shell is not available offline.")
        }),
    )
    return
  }

  if (/\.(?:js|css|svg|png|webmanifest)$/.test(url.pathname)) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request)
        try {
          const response = await fetch(request)
          if (response.ok) {
            const copy = response.clone()
            void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
          }
          return cached || response
        } catch (error) {
          if (cached) return cached
          throw error
        }
      })(),
    )
  }
})
