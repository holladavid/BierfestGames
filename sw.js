/**
 * The cellar of the village (a service worker): whatever is needed to play and to read is carried down once, and from then on
 * nobody needs a network. The browser keeps it apart from the page; js/core/Cellar.js talks to it.
 *
 * What belongs down there is written by tools/collect_site.mjs into the line below, when the game goes to the web: every file
 * and its checksum. As it lies in the repository there is no list, and then there is no cellar either: whoever works on the
 * game always sees what they have just written, and if an older cellar is left over at this address it is cleared.
 *
 * - Everything on the shelves belongs to one edition. A page never gets a barrel of this and a glass of that one.
 * - Each barrel is weighed before it goes down (`integrity`): the login page of some hotel network is not a module.
 * - The label says what is in it, so a new edition only fetches what has changed, and a connection that breaks off halfway
 *   goes on there the next time.
 */
const STOCK = null;

const HERE = new URL('./', self.location.href);
const CELLAR = `bierfest-games ${HERE.pathname}`; // other games may live at the same address, and a second one of these a folder further on
const CARRIERS = 6;               // so many go up and down the stairs at once
const PAUSES = [400, 1500];       // ms before the second and the third try

const label = (file) => `${HERE.href}${file}?${encodeURIComponent(STOCK.files[file])}`;

/** Which of our files an address means, whatever stands behind its question mark; null for everything else. */
function fileAt(url) {
    const { origin, pathname } = new URL(url);
    if (origin !== HERE.origin || !pathname.startsWith(HERE.pathname)) return null;
    const rest = pathname.slice(HERE.pathname.length);
    const file = rest === '' || rest.endsWith('/') ? `${rest}index.html` : rest;
    return Object.hasOwn(STOCK.files, file) ? file : null;
}

const inventory = () => ({ edition: STOCK?.edition ?? null, files: STOCK ? Object.keys(STOCK.files).length : 0 });

async function tell(what) {
    for (const page of await self.clients.matchAll({ includeUncontrolled: true, type: 'window' })) page.postMessage(what);
}

/** One file from the network, and only if it is the right one. */
async function fetched(file) {
    for (let tries = 0; ; tries++) {
        try {
            const answer = await fetch(HERE.href + file, { cache: 'no-cache', integrity: STOCK.files[file] });
            if (!answer.ok) throw new Error(`${file}: HTTP ${answer.status}`);
            // a fresh one: some hosts send us round a corner first, and a page must not be opened with such an answer
            return new Response(await answer.blob(), { headers: { 'Content-Type': answer.headers.get('Content-Type') ?? '' } });
        } catch (error) {
            if (tries >= PAUSES.length) throw error;
            await new Promise((done) => { setTimeout(done, PAUSES[tries]); });
        }
    }
}

/** Down with everything that is not there yet. */
async function fill() {
    const cellar = await caches.open(CELLAR);
    const there = new Set((await cellar.keys()).map(({ url }) => url));
    const files = Object.keys(STOCK.files);
    const missing = files.filter((file) => !there.has(label(file)));
    let left = missing.length;
    await tell({ filled: 1 - left / files.length });
    const carry = async () => {
        while (missing.length) {
            const file = missing.shift();
            await cellar.put(label(file), await fetched(file));
            left--;
            if (left % 8 === 0) await tell({ filled: 1 - left / files.length });
        }
    };
    await Promise.all(Array.from({ length: CARRIERS }, carry));
}

/** What the last edition has left on the shelves. */
async function tidy() {
    const cellar = await caches.open(CELLAR);
    const ours = new Set(Object.keys(STOCK.files).map(label));
    await Promise.all((await cellar.keys()).filter(({ url }) => !ours.has(url)).map((old) => cellar.delete(old)));
}

/** No list, no cellar. */
async function clear() {
    await caches.delete(CELLAR);
    await tell(inventory());
    await self.registration.unregister();
}

async function bring(file, request) {
    const cellar = await caches.open(CELLAR);
    return await cellar.match(label(file)) ?? fetch(request); // the browser may have needed the room
}

self.addEventListener('install', (event) => { event.waitUntil(STOCK ? fill() : self.skipWaiting()); });
self.addEventListener('activate', (event) => { event.waitUntil(STOCK ? tidy() : clear()); });
self.addEventListener('fetch', (event) => {
    const file = STOCK && event.request.method === 'GET' ? fileAt(event.request.url) : null;
    if (file) event.respondWith(bring(file, event.request));
});
self.addEventListener('message', (event) => {
    if (event.data === 'take over') event.waitUntil(self.skipWaiting());
    if (event.data === 'what is there') event.source.postMessage(inventory());
});
