// Todo se sirve desde el teléfono: en la cancha funciona sin señal.
// CACHE es la huella de los archivos. La escribe herramientas/version_app.mjs y las pruebas verifican que esté al día.
const CACHE = "caddie-e6cf194b4403";
const ARCHIVOS = [
  "./",
  "index.html",
  "estilos.css",
  "manifest.webmanifest",
  "datos/canchas.json",
  "js/actualizacion.js",
  "js/ajustes.js",
  "js/anotar.js",
  "js/app.js",
  "js/distancias.js",
  "js/dom.js",
  "js/estado.js",
  "js/final.js",
  "js/geo.js",
  "js/gps.js",
  "js/greens.js",
  "js/hoyo.js",
  "js/inicio.js",
  "js/mapa.js",
  "js/perfil.js",
  "js/salida.js",
  "js/vuelta.js",
  "iconos/icono-180.png",
  "iconos/icono-192.png",
  "iconos/icono-512.png",
];

// Cada versión baja todo de nuevo, sin el caché del teléfono ni el del servidor, y lo guarda con su nombre de siempre.
async function bajar(cache, archivo) {
  const respuesta = await fetch(`${archivo}?v=${CACHE}`, { cache: "reload" });
  if (!respuesta.ok) throw new Error(`${archivo} respondió ${respuesta.status}`);
  await cache.put(archivo, respuesta);
}

self.addEventListener("install", (evento) => {
  const bajarTodo = (cache) => Promise.all(ARCHIVOS.map((archivo) => bajar(cache, archivo)));
  evento.waitUntil(caches.open(CACHE).then(bajarTodo).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (evento) => {
  const antiguos = (claves) => claves.filter((clave) => clave.startsWith("caddie-") && clave !== CACHE);
  const borrar = caches.keys().then((claves) => Promise.all(antiguos(claves).map((clave) => caches.delete(clave))));
  evento.waitUntil(borrar.then(() => self.clients.claim()));
});

self.addEventListener("fetch", (evento) => {
  const { request } = evento;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  evento.respondWith(
    caches.open(CACHE)
      .then((cache) => cache.match(request, { ignoreSearch: true }))
      .then((guardado) => guardado ?? fetch(request)),
  );
});
