// Service worker «Эхо-Рубежа»: игра работает офлайн после первого открытия. Никаких сторонних запросов — только свои файлы.
// Страницы, JS и манифест — «сначала сеть»: HTML и echo-frontier.js всегда одной версии (свежие из сети),
// без сети берётся кэш. Остальное (иконки) — stale-while-revalidate: ответ из кэша, свежая версия качается фоном.
// Подстановки версии сборки нет, поэтому согласованность держится на «сначала сеть», а не на имени кэша.
// Новый SW (смена CACHE) при установке заново скачивает весь набор в новый кэш (addAll — всё или ничего),
// старый кэш удаляется только при активации — переключение атомарное.
const CACHE = "echo-frontier-v5";
const CORE = [
  "./",
  "index.html",
  "echo-frontier.js",
  "manifest.webmanifest",
  "privacy.html",
  "icons/icon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png",
  "icons/favicon-32.png",
];

async function precache() {
  // Атласы могут загрузиться раньше активации SW, поэтому берём их список из сборки.
  const manifest = await fetch("offline-art.txt", { cache: "reload" });
  if (!manifest.ok) throw new Error("offline-art.txt: HTTP " + manifest.status);
  const art = (await manifest.text()).split("\n").filter(Boolean)
    .map((path) => path.split("/").map(encodeURIComponent).join("/"));
  const cache = await caches.open(CACHE);
  const requests = [...CORE, ...art].map((url) => new Request(url, { cache: "reload" }));
  await cache.addAll(requests);
  await self.skipWaiting();
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("echo-frontier-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/** Запрос в сеть; удачный ответ кладётся в кэш, запись ждётся через event.waitUntil. Без сети — undefined. */
function update(event, cache, req, init) {
  // один повтор: при пачке параллельных загрузок атласов сеть/сервер иногда рвёт отдельный запрос
  return fetch(req, init)
    .catch(() => new Promise((ok) => setTimeout(ok, 300)).then(() => fetch(req, init)))
    .then((res) => {
      if (res.ok && res.type === "basic") event.waitUntil(cache.put(req, res.clone()).catch(() => {}));
      return res;
    })
    .catch(() => undefined);
}

/** Файлы, которые должны быть одной версии с index.html. */
function networkFirst(req) {
  if (req.mode === "navigate") return true;
  const path = new URL(req.url).pathname;
  return path.endsWith("/") || path.endsWith(".html") || path.endsWith(".js") || path.endsWith(".webmanifest");
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      if (networkFirst(req)) {
        // no-cache — сверка с сервером (ETag), чтобы HTTP-кэш не отдал старый JS к новому HTML.
        // Для навигации init не передаём: Request с mode "navigate" нельзя пересобрать.
        const res = await update(event, cache, req, req.mode === "navigate" ? undefined : { cache: "no-cache" });
        if (res) return res;
        const cached = (await cache.match(req, { ignoreSearch: true })) ||
          (new URL(req.url).pathname.endsWith("/") ? await cache.match("index.html") : undefined);
        return cached || new Response("offline", { status: 503, statusText: "offline" });
      }
      const cached = await cache.match(req, { ignoreSearch: true });
      const fresh = update(event, cache, req);
      if (cached) {
        event.waitUntil(fresh);
        return cached;
      }
      return (await fresh) || new Response("offline", { status: 503, statusText: "offline" });
    })
  );
});
