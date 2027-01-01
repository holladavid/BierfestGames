/**
 * The cellar: the worker (sw.js) with shelves, a network and pages that are made of cardboard, and the one who asks for it
 * (js/core/Cellar.js). How the browser itself behaves is seen in tests/e2e/smoke.mjs, part 11.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT, WORKER, collect, siteFiles, stockOf } from '../tools/collect_site.mjs';
import Cellar from '../js/core/Cellar.js';

const source = fs.readFileSync(path.join(ROOT, WORKER), 'utf8');
const HOME = 'https://dorf.example/bierfest-games/';

/** A worker with this list. `shelves`: what is there already; `network(file, tries)`: a text, or an error. */
function employ(files, { shelves = new Map(), network = (file) => `${file} from the net`, edition = 'v1 test' } = {}) {
    const [heard, asked, listeners] = [[], [], {}];
    const tries = {};
    const open = (name) => {
        if (!shelves.has(name)) shelves.set(name, new Map());
        const shelf = shelves.get(name);
        return {
            keys: async () => [...shelf.keys()].map((url) => ({ url })),
            put: async (url, response) => { shelf.set(url, response); },
            match: async (url) => shelf.get(url)?.clone(),
            delete: async ({ url }) => shelf.delete(url)
        };
    };
    const world = {
        URL, Response, encodeURIComponent, setTimeout: (done) => setTimeout(done, 0),
        caches: { open: async (name) => open(name), delete: async (name) => shelves.delete(name) },
        fetch: async (what, how) => {
            const file = String(what.url ?? what).replace(HOME, '');
            asked.push({ file, ...how });
            const body = network(file, tries[file] = (tries[file] ?? 0) + 1);
            if (body instanceof Error) throw body;
            return new Response(body, { headers: { 'Content-Type': 'text/test' } });
        }
    };
    world.self = {
        location: { href: `${HOME}sw.js` }, left: false, waits: true,
        registration: { unregister: async () => { world.self.left = true; } },
        skipWaiting: async () => { world.self.waits = false; },
        clients: { matchAll: async () => [{ postMessage: (what) => heard.push({ ...what }) }] },
        addEventListener: (type, listener) => { listeners[type] = listener; }
    };
    const list = files && JSON.stringify({ edition, files });
    vm.runInNewContext(list ? source.replace('const STOCK = null;', () => `const STOCK = ${list};`) : source, world);
    const call = async (type, event = {}) => {
        const waits = [];
        let answer = null;
        listeners[type]({ ...event, waitUntil: (one) => waits.push(one), respondWith: (one) => { answer = one; } });
        await Promise.all(waits);
        return answer;
    };
    const get = async (address, method = 'GET') => (await call('fetch', { request: { url: new URL(address, HOME).href, method } }))?.text();
    return { call, get, heard, asked, shelves, me: world.self };
}
const FILES = { 'index.html': 'sha256-a+/=', 'js/App.js': 'sha256-b', 'guide/index.html': 'sha256-c' };
const only = (shelves) => [...shelves.values()][0];

test('everything goes down, weighed, and past whatever the browser still has lying about', async () => {
    const worker = employ(FILES);
    await worker.call('install');
    assert.deepEqual(worker.asked.map(({ file }) => file).sort(), Object.keys(FILES).sort());
    for (const { file, integrity, cache } of worker.asked) assert.deepEqual([integrity, cache], [FILES[file], 'no-cache']);
    assert.deepEqual([...worker.shelves.keys()], ['bierfest-games /bierfest-games/'], 'named after its own folder');
    assert.equal(worker.heard[0].filled, 0);
    assert.equal(worker.heard.at(-1).filled, 1);
    assert.ok(worker.me.waits, 'whoever is playing is not disturbed');
});

test('every address of ours is served from below, and nobody else’s', async () => {
    const worker = employ(FILES);
    await worker.call('install');
    worker.asked.length = 0;
    const index = 'index.html from the net';
    for (const address of ['', './', 'index.html', '?event=3', 'index.html?check', '#here']) assert.equal(await worker.get(address), index, address);
    assert.equal(await worker.get('guide/'), 'guide/index.html from the net');
    assert.equal(await worker.get('js/App.js'), 'js/App.js from the net');
    for (const address of ['nothing.html', '/', '/another-game/index.html', 'https://elsewhere.example/bierfest-games/index.html', 'constructor']) {
        assert.equal(await worker.get(address), undefined, `${address} is none of our business`);
    }
    assert.equal(await worker.get('index.html', 'POST'), undefined);
    assert.equal(worker.asked.length, 0, 'and nobody has asked the network');
    only(worker.shelves).clear();
    assert.equal(await worker.get('js/App.js'), 'js/App.js from the net', 'the browser needed the room: then from the network');
});

test('a line that breaks off: three tries, and the next time it goes on where it has stopped', async () => {
    const short = employ(FILES, { network: (file, tries) => (file === 'js/App.js' && tries < 3 ? new Error('gone') : file) });
    await short.call('install');
    assert.equal(only(short.shelves).size, 3, 'a hiccup is no reason to give up');

    const broken = employ(FILES, { network: (file) => (file === 'js/App.js' ? new TypeError('wrong weight') : file) });
    await assert.rejects(broken.call('install'));
    await new Promise((done) => { setTimeout(done, 5); });
    const later = employ(FILES, { shelves: broken.shelves });
    await later.call('install');
    assert.deepEqual(later.asked.map(({ file }) => file), ['js/App.js']);
});

test('a new edition only fetches what has changed, and then clears the old barrels', async () => {
    const old = employ({ ...FILES, 'js/gone.js': 'sha256-g' });
    await old.call('install');
    const next = employ({ ...FILES, 'js/App.js': 'sha256-new' }, { shelves: old.shelves, network: (file) => `${file} fresh` });
    await next.call('install');
    assert.deepEqual(next.asked.map(({ file }) => file), ['js/App.js']);
    assert.deepEqual([await old.get('js/App.js'), await next.get('js/App.js')], ['js/App.js from the net', 'js/App.js fresh'], 'each gets its own');
    await next.call('message', { data: 'take over' });
    assert.ok(!next.me.waits);
    await next.call('activate');
    assert.equal(only(next.shelves).size, 3);
    assert.equal(await next.get('index.html'), 'index.html from the net');
});

test('without a list there is no cellar, and an old one is cleared', async () => {
    const old = employ(FILES);
    await old.call('install');
    old.shelves.set('another game', new Map([['theirs', 1]]));
    const none = employ(null, { shelves: old.shelves });
    await none.call('install');
    assert.equal(await none.get('index.html'), undefined);
    await none.call('activate');
    assert.deepEqual([[...none.shelves.keys()], none.me.left, none.heard], [['another game'], true, [{ edition: null, files: 0 }]]);
});

test('the list: every file that goes to the web but the worker, and an edition that changes with any of them', () => {
    const files = siteFiles();
    const { edition, files: sums } = stockOf(files);
    assert.deepEqual(Object.keys(sums), files.filter((file) => file !== WORKER));
    assert.ok(Object.values(sums).every((sum) => /^sha256-[\w+/]{43}=$/.test(sum)));
    assert.match(edition, /^v\d+\.\d+\.\d+ [0-9a-f]{8}$/);
    assert.equal(source.split('const STOCK = null;').length, 2, 'the repository has no list');

    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'bierfest-list-'));
    collect(folder);
    const written = fs.readFileSync(path.join(folder, WORKER), 'utf8');
    assert.ok(written.includes(edition) && !written.includes('const STOCK = null;'));
    fs.appendFileSync(path.join(folder, 'css/retro.css'), ' ');
    assert.notEqual(stockOf(files, folder).edition, edition);
    fs.rmSync(folder, { recursive: true, force: true });
});

/** navigator.serviceWorker, as far as it matters. */
function stairs({ controller = null, active = null, refuse = false } = {}) {
    const target = () => { const on = {}; return { on, addEventListener: (type, run) => { (on[type] ??= []).push(run); }, fire: (type, event) => (on[type] ?? []).forEach((run) => run(event)) }; };
    const worker = (state) => { const said = []; return Object.assign(target(), { state, said, postMessage: (what) => said.push(what), becomes(next) { this.state = next; this.fire('statechange'); } }); };
    const place = Object.assign(target(), { active: active && worker('activated'), installing: null, waiting: null });
    const container = Object.assign(target(), { controller, asked: 0, register: async () => { container.asked++; if (container.refuse) throw new Error('no'); return place; }, refuse });
    return { container, place, worker };
}

test('the first time: filling, full, and nobody is told that anything is new', async () => {
    const { container, place, worker } = stairs();
    place.installing = worker('installing');
    const cellar = new Cellar({ container, win: {}, onFresh: () => assert.fail('nothing is new') });
    assert.equal(cellar.says, '...');
    await cellar.open();
    container.fire('message', { data: { filled: 0.428 } });
    assert.deepEqual([cellar.state, cellar.says], ['filling', 'FILLING 42%']);
    place.installing.becomes('installed');
    assert.deepEqual(place.installing.said, [], 'there is nobody to take over from');
    place.installing.becomes('activated');
    assert.deepEqual(place.installing.said, ['what is there']);
    container.fire('message', { data: { edition: 'v1 abc', files: 400 } });
    container.fire('controllerchange');
    assert.deepEqual([cellar.state, cellar.edition, cellar.files, cellar.fresh], ['full', 'v1 abc', 400, false]);
});

test('a new edition takes over once it is complete, and says so once', async () => {
    const { container, place, worker } = stairs({ controller: {}, active: true });
    let told = 0;
    const cellar = new Cellar({ container, win: {}, onFresh: () => told++ });
    await cellar.open();
    container.fire('message', { data: { edition: 'v1 abc', files: 400 } });
    place.installing = worker('installing');
    place.fire('updatefound');
    container.fire('message', { data: { filled: 0.5 } });
    assert.equal(cellar.state, 'full', 'the old one is still complete');
    place.installing.becomes('installed');
    assert.deepEqual(place.installing.said, ['take over']);
    container.fire('controllerchange');
    container.fire('controllerchange');
    assert.deepEqual([told, cellar.fresh], [1, true]);
});

test('no way down: the village plays on, and tries again as soon as the line is back', async () => {
    const none = new Cellar({ container: null });
    await none.open();
    assert.deepEqual([none.state, none.says], ['none', null]);

    const { container, place, worker } = stairs();
    const line = {};
    const cellar = new Cellar({ container, win: { addEventListener: (type, run) => { line[type] = run; } } });
    place.installing = worker('installing');
    await cellar.open();
    container.fire('message', { data: { filled: 0.3 } });
    place.installing.becomes('redundant');
    assert.deepEqual([cellar.state, cellar.says], ['open', 'NOT FULL YET']);
    line.online();
    assert.equal(container.asked, 2);
    container.fire('message', { data: { filled: 0.6 } });
    assert.equal(cellar.state, 'filling');
    container.fire('message', { data: { edition: null, files: 0 } });
    assert.equal(cellar.state, 'none', 'nobody has written a list here');
    line.online();
    assert.equal(container.asked, 2);

    const refused = new Cellar({ container: Object.assign(stairs().container, { refuse: true }), win: {} });
    await refused.open();
    assert.equal(refused.state, 'open');
});
