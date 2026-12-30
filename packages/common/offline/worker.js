/*
 * Offline support for the web applications. The build writes it next to each of them: see `../src/offline.ts`.
 *
 * What the player writes lives in localStorage, so all the service worker has to do is
 * keep the app shell reachable, with no network or with a bad one:
 *  - navigations: network first, but no longer than PATIENCE_MS: past that, or without
 *    a network, the cached page;
 *  - hashed build files (`assets/`, fonts included): cache first, a hashed file never changes;
 *  - other same-origin files (manifest, icons): network first, so an update is picked up.
 *
 * The applications published in a folder of this one are left alone: their pages are not ours to replace,
 * and their files are not ours to keep.
 *
 * A page only goes with the files of its own build. Each page load that reaches the network
 * brings the build that it finds: all of its files first (lazy chunks included), then its page.
 * Until the last of them is there, the cached build is left whole. It also outlives its successor
 * by one page load, for whoever still has it open; anything older is dropped, so the cache does
 * not grow with every deploy. Bump CACHE to retire everything.
 */
/** Written by the build: the name of the application, and its neighbours. */
const APP = __APP__;
const CACHE_PREFIX = `${APP.name}-`;
const CACHE = `${CACHE_PREFIX}v1`;
/** Every address of the app is this one page. */
const PAGE = new URL('./', self.location).href;
const ASSETS_URL = new URL('./assets/', self.location).href;
const MANIFEST_URL = new URL('./asset-manifest.json', self.location).href;
/** The other applications of the site, inside the scope of this worker. */
const NEIGHBOURS = APP.neighbours.map((folder) => new URL(folder, self.location).href);
/** An address may come without its last slash: the site then sends to the one that has it. */
const isNeighbour = ({ origin, pathname }) => NEIGHBOURS.some((folder) => `${origin}${pathname}/`.startsWith(folder));
/** How long a page that is already there waits for a newer one. */
const PATIENCE_MS = 1000;

self.addEventListener('install', (event) => {
  event.waitUntil(
    fetch(PAGE, { cache: 'no-cache' })
      .then(keepBuild)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

const cacheCopy = async (request, response) => {
  if (response && response.ok) {
    const cache = await caches.open(CACHE);
    await cache.put(request, response.clone());
  }
  return response;
};

/** Every file of a build, from the manifest Vite writes. */
const filesOf = async (manifest) => {
  const files = new Set();
  Object.values(await manifest.json()).forEach((chunk) => {
    [chunk.file, ...(chunk.css || []), ...(chunk.assets || [])]
      // every browser with service workers reads woff2: the .woff fallbacks are never fetched
      .filter((file) => file && !file.endsWith('.woff'))
      .forEach((file) => files.add(new URL(`./${file}`, self.location).href));
  });
  return files;
};

/** Brings a build that was just found: its files, then its page. Rejects, and leaves the cached one as it is, when one of them is missing. */
async function keepBuild(page) {
  if (!page.ok) throw new Error('page unavailable');
  const manifest = await fetch(MANIFEST_URL, { cache: 'no-cache' });
  if (!manifest.ok) throw new Error('asset manifest unavailable');
  const files = await filesOf(manifest.clone());
  // Another version may have been put online in between, or this may be the page of a hotel network.
  const [, entry] = /assets\/([^"']+\.js)/.exec(await page.clone().text()) || [];
  if (!files.has(ASSETS_URL + entry)) throw new Error('the page and its files do not match');
  const cache = await caches.open(CACHE);
  const before = await cache.match(MANIFEST_URL);
  const cached = (await cache.keys()).map(({ url }) => url);
  // What an earlier attempt had time to bring is there already.
  await Promise.all([...files].filter((url) => !cached.includes(url)).map((url) => cache.add(url)));
  await cache.put(MANIFEST_URL, manifest);
  await cache.put(PAGE, page);
  if (!before) return;
  const previous = await filesOf(before);
  await Promise.all(cached
    .filter((url) => url.startsWith(ASSETS_URL) && !files.has(url) && !previous.has(url))
    .map((url) => cache.delete(url)));
}

const handleNavigation = async (event) => {
  const arrival = fetch(event.request);
  // Kept for the next time, whichever is served now. Copied as it arrives: the page would have read it.
  event.waitUntil(arrival.then((response) => keepBuild(response.clone())).catch(() => {}));
  const cached = await caches.match(PAGE);
  if (!cached) return arrival;
  const late = new Promise((resolve) => { setTimeout(resolve, PATIENCE_MS); });
  const fresh = await Promise.race([arrival, late]).catch(() => null);
  return fresh && fresh.ok ? fresh : cached;
};

const handleHashedAsset = async (request) => {
  // Hashed build files are immutable. Ignore Vary metadata because precache requests
  // and browser module/style requests can differ in fetch headers such as Sec-Fetch-Dest.
  const cached = await caches.match(request, { ignoreVary: true });
  if (cached) return cached;
  return cacheCopy(request, await fetch(request));
};

const handleOtherFile = async (request) => {
  try {
    return await cacheCopy(request, await fetch(request));
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) return cached;
    throw error;
  }
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || isNeighbour(url)) return;

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(event));
  } else if (url.href.startsWith(ASSETS_URL)) {
    event.respondWith(handleHashedAsset(request));
  } else {
    event.respondWith(handleOtherFile(request));
  }
});
