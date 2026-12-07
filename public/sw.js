const VERSION = "mi-lana-v2";
const CACHE = `${VERSION}-app`;

const PRECACHE = [
  "/",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((claves) => Promise.all(claves.filter((c) => c.startsWith("mi-lana-") && c !== CACHE).map((c) => caches.delete(c))))
      .then(() => self.clients.claim())
  );
});

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const guardado = await cache.match(request);
  if (guardado) return guardado;
  const respuesta = await fetch(request);
  if (respuesta.ok) await cache.put(request, respuesta.clone());
  return respuesta;
}

async function networkFirst(request, respaldo) {
  const cache = await caches.open(CACHE);
  try {
    const respuesta = await fetch(request);
    if (respuesta.ok) await cache.put(request, respuesta.clone());
    return respuesta;
  } catch (error) {
    const guardado = (await cache.match(request, { ignoreSearch: true })) || (respaldo && (await cache.match(respaldo)));
    if (guardado) return guardado;
    throw error;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname === "/sw.js") return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, "/"));
    return;
  }

  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.webmanifest" ||
    url.pathname === "/favicon.ico"
  ) {
    event.respondWith(cacheFirst(request));
    return;
  }

  event.respondWith(networkFirst(request));
});

async function precalentar(urls) {
  const cache = await caches.open(CACHE);
  await Promise.allSettled(
    urls.map(async (ruta) => {
      const url = new URL(ruta, self.location.origin);
      if (url.origin !== self.location.origin) return;
      if (await cache.match(url.href)) return;
      const respuesta = await fetch(url.href);
      if (respuesta.ok) await cache.put(url.href, respuesta);
    })
  );
}

self.addEventListener("message", (event) => {
  const datos = event.data || {};

  if (datos.tipo === "PRECALENTAR" && Array.isArray(datos.urls)) {
    event.waitUntil(precalentar(datos.urls));
    return;
  }

  if (datos.tipo === "ALERTA") {
    event.waitUntil(
      self.registration.showNotification(String(datos.titulo || "Mi Lana"), {
        body: String(datos.cuerpo || ""),
        icon: "/icons/icon-192.png",
        badge: "/icons/icon-192.png",
        tag: String(datos.etiqueta || "mi-lana"),
        lang: "es-MX",
      })
    );
    return;
  }

  if (datos.tipo === "ACTIVAR") {
    self.skipWaiting();
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((ventanas) => {
      for (const ventana of ventanas) {
        if ("focus" in ventana) return ventana.focus();
      }
      return self.clients.openWindow("/");
    })
  );
});
