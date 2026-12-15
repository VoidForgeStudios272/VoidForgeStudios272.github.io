const CACHE_NAME = "voidforge-shell-v41";
const CACHE_PREFIX = "voidforge-shell-";
const OFFLINE_URL = new URL("./index.html", self.registration.scope).href;
const INSTALL_STATUS_URL = OFFLINE_URL + "?__voidforge_install_status";
const NETWORK_TIMEOUT_MS = 4500;

// A stalled connection should not keep a cached page or game asset waiting.
async function fetchWithTimeout(request) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), NETWORK_TIMEOUT_MS);
  try {
    return await fetch(request, { cache: "no-store", signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

const SHELL = [
  new URL("./", self.registration.scope).href,
  new URL("./index.html", self.registration.scope).href,
  new URL("./missions.html", self.registration.scope).href,
  new URL("./games/neon-rift/index.html", self.registration.scope).href,
  new URL("./games/skyline-sprint/index.html", self.registration.scope).href,
  new URL("./games/skyline-sprint/cover.svg", self.registration.scope).href,
  new URL("./games/crystal-caverns/index.html", self.registration.scope).href,
  new URL("./games/crystal-caverns/cover.svg", self.registration.scope).href,
  new URL("./assets/icons/voidforge-mark.svg", self.registration.scope).href,
  new URL("./assets/icons/favicon.svg", self.registration.scope).href,
  new URL("./assets/icons/bookmark-icon.svg?v=15", self.registration.scope).href,
  new URL("./assets/icons/voidforge-mark-192.png", self.registration.scope).href,
  new URL("./assets/icons/voidforge-mark-512.png", self.registration.scope).href,
  new URL("./assets/css/launcher.css", self.registration.scope).href,
  new URL("./assets/css/launcher-clean.css", self.registration.scope).href,
  new URL("./assets/css/hxcks.css", self.registration.scope).href,
  new URL("./assets/css/professional-refresh.css", self.registration.scope).href,
  new URL("./assets/css/mobile-compat.css", self.registration.scope).href,
  new URL("./assets/css/clean-design-system.css", self.registration.scope).href,
  new URL("./assets/css/wallpaper-studio.css", self.registration.scope).href,
  new URL("./assets/js/launcher.js", self.registration.scope).href,
  new URL("./assets/js/mission-calendar.js", self.registration.scope).href,
  new URL("./assets/js/wallpaper-studio.js", self.registration.scope).href,
  new URL("./assets/js/game-settings.js", self.registration.scope).href,
  new URL("./assets/api/luatojs.js", self.registration.scope).href,
  new URL("./assets/api/voidforge3d.js", self.registration.scope).href,
  new URL("./assets/api/playground.html", self.registration.scope).href,
  new URL("./games.json", self.registration.scope).href,
  new URL("./manifest.webmanifest", self.registration.scope).href,
  new URL("./assets/lang/en.yml", self.registration.scope).href,
  new URL("./assets/lang/de.yml", self.registration.scope).href,
  new URL("./assets/lang/fr.yml", self.registration.scope).href,
  new URL("./assets/lang/es.yml", self.registration.scope).href
];

const SHELL_URLS = new Set(SHELL);
const STATIC_DESTINATIONS = new Set([
  "script", "style", "image", "font", "audio", "video", "worker", "sharedworker"
]);
const STATIC_FILE_EXTENSION = /\.(?:css|js|mjs|cjs|json|wasm|glb|gltf|png|jpe?g|gif|webp|svg|woff2?|ttf|mp3|ogg|wav|mp4|webm|bin|obj|mtl|fbx)$/i;

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async cache => {
        // Install shell assets independently, but retain older caches if any
        // asset fails so offline pages from the previous worker are not lost.
        let installComplete = true;
        await Promise.all(SHELL.map(async url => {
          try {
            const response = await fetchWithTimeout(url);
            if (!response.ok) {
              throw new Error("HTTP " + response.status);
            }
            await cache.put(url, response);
          } catch (error) {
            installComplete = false;
            console.warn("[VoidForge] Shell asset skipped during install:", url, error);
          }
        }));
        await cache.put(INSTALL_STATUS_URL, new Response(installComplete ? "complete" : "partial"));
        await self.skipWaiting();
      })
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async cache => {
        const status = await cache.match(INSTALL_STATUS_URL);
        const installComplete = status && (await status.text()) === "complete";

        // A partial update must not delete the previous worker's offline cache.
        if (installComplete) {
          const keys = await caches.keys();
          const previousNames = keys.filter(
            key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME
          );

          // Carry forward pages and game assets cached by earlier workers.
          // Otherwise a clean shell update would silently erase offline visits.
          for (const previousName of previousNames) {
            const previousCache = await caches.open(previousName);
            for (const request of await previousCache.keys()) {
              if (await cache.match(request)) continue;
              const response = await previousCache.match(request);
              if (response) await cache.put(request, response);
            }
          }

          await Promise.all(previousNames.map(name => caches.delete(name)));
        }
      })
      .then(() => self.clients.claim())
  );
});

function isSameOriginRequest(request) {
  try {
    return new URL(request.url).origin === self.location.origin;
  } catch {
    return false;
  }
}

function isNavigationRequest(request) {
  const url = new URL(request.url);
  return request.mode === "navigate" || url.pathname.endsWith(".html") || url.pathname === "/";
}

function isShellRequest(request) {
  return SHELL_URLS.has(new URL(request.url).href);
}

async function updateShellCache(request) {
  const response = await fetchWithTimeout(request);

  if (response.ok && isShellRequest(request)) {
    try {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, response.clone());
    } catch (error) {
      // Keep a successful network response usable even when storage is full.
      console.warn("[VoidForge] Shell asset could not be cached:", request.url, error);
    }
  }

  return response;
}

// Cache successfully visited HTML pages as well as the fixed shell. This lets
// users reopen game pages they've already visited when the network is offline.
async function updateNavigationCache(request) {
  const response = await fetchWithTimeout(request);

  if (response.ok) {
    try {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, response.clone());
    } catch (error) {
      // A quota or cache-write failure must not turn a live page into an offline page.
      console.warn("[VoidForge] Navigation could not be cached:", request.url, error);
    }
  }

  return response;
}

// Cache same-origin game resources after their first successful request. API
// and realtime endpoints are deliberately excluded to avoid storing dynamic data.
function isStaticAssetRequest(request) {
  const url = new URL(request.url);
  const scopePath = new URL(self.registration.scope).pathname;
  const relativePath = url.pathname.startsWith(scopePath)
    ? url.pathname.slice(scopePath.length)
    : url.pathname.replace(/^\/+/, "");

  if (/^(?:api|socket\.io|auth|functions)(?:\/|$)/i.test(relativePath)) {
    return false;
  }

  return STATIC_DESTINATIONS.has(request.destination) || STATIC_FILE_EXTENSION.test(url.pathname);
}

async function updateStaticAssetCache(request) {
  const response = await fetchWithTimeout(request);

  if (response.ok) {
    try {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, response.clone());
    } catch (error) {
      // A quota or cache-write failure must not block a successful network load.
      console.warn("[VoidForge] Static asset could not be cached:", request.url, error);
    }
  }

  return response;
}

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET" || !isSameOriginRequest(request)) {
    return;
  }

  if (isNavigationRequest(request)) {
    event.respondWith(
      updateNavigationCache(request).catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;

        const offline = await caches.match(OFFLINE_URL);
        if (offline) return offline;

        return new Response("Offline", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
      })
    );
    return;
  }

  // Keep the game registry network-first so new games appear without a cache
  // reset, while still allowing the last successful registry to work offline.
  const requestUrl = new URL(request.url);
  const isGamesData =
    requestUrl.pathname === new URL("./games.json", self.registration.scope).pathname;

  if (isGamesData) {
    event.respondWith(
      updateShellCache(request).catch(async () => {
        const cached = await caches.match(request);
        return cached || new Response("[]", {
          status: 200,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      })
    );
    return;
  }

  if (!isShellRequest(request) && isStaticAssetRequest(request)) {
    event.respondWith(
      caches.match(request).then(cached => {
        const refresh = updateStaticAssetCache(request).catch(() => null);

        if (cached) {
          event.waitUntil(refresh);
          return cached;
        }

        return refresh.then(response => response || new Response("Offline asset unavailable", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        }));
      })
    );
    return;
  }

  if (!isShellRequest(request)) {
    return;
  }

  // Shell assets are served immediately from cache and refreshed in the
  // background, so repeat launches stay fast while updates are picked up.
  event.respondWith(
    caches.match(request).then(cached => {
      const refresh = updateShellCache(request).catch(() => undefined);
      event.waitUntil(refresh);

      return cached || refresh.then(() => caches.match(request));
    })
  );
});
