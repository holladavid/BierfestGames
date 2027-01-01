/**
 * Asks for the cellar (sw.js) and keeps an eye on it: is everything down there, so that nobody needs a network any more, and
 * has a new edition been delivered? Without service workers (an address without https, a private window) nothing happens at
 * all, and the village needs its network as before.
 *
 * A new edition is carried down while the old one is being played. As soon as it is complete it takes over, but only what is
 * loaded from then on comes from it: whoever is playing goes on with what they have, and the next start is the new one.
 */
export default class Cellar {
    /** `container`: navigator.serviceWorker; `onFresh`: a new edition has taken over from the one this page runs on. */
    constructor({ container = globalThis.navigator?.serviceWorker, win = globalThis, onFresh = () => {} } = {}) {
        this.container = container ?? null;
        this.win = win;
        this.onFresh = onFresh;
        this.state = this.container ? 'asked' : 'none'; // 'asked', 'filling', 'full', 'open' (it could not be filled) or 'none'
        this.share = 0;       // of everything, while it is being filled
        this.edition = null;  // what is served, once it is full
        this.files = 0;
        this.fresh = false;   // there is a newer one than this page
    }

    /** Only once the game has loaded: the beer on the table comes first, and nobody gets half of the old and half of the new one. */
    async open(address = 'sw.js') {
        if (!this.container) return;
        const wasServed = Boolean(this.container.controller);
        this.container.addEventListener('message', ({ data }) => this.hear(data));
        this.container.addEventListener('controllerchange', () => {
            if (!wasServed || this.fresh) return;
            this.fresh = true;
            this.onFresh();
        });
        this.win.addEventListener?.('online', () => { if (this.state === 'open') this.fetch(address); }); // the line is back: go on carrying
        await this.fetch(address);
    }

    async fetch(address) {
        try {
            const place = await this.container.register(address, { updateViaCache: 'none' });
            this.container.startMessages?.();
            if (place.active) place.active.postMessage('what is there');
            place.addEventListener('updatefound', () => this.watch(place, place.installing));
            for (const worker of [place.installing, place.waiting]) if (worker) this.watch(place, worker);
        } catch (_) {
            this.state = this.state === 'full' ? 'full' : 'open';
        }
    }

    /** Somebody has come with a new list. */
    watch(place, worker) {
        const look = () => {
            if (worker.state === 'installed' && place.active) worker.postMessage('take over');
            if (worker.state === 'activated') worker.postMessage('what is there');
            if (worker.state === 'redundant' && ['asked', 'filling'].includes(this.state)) this.state = 'open'; // the network has gone; what is down there stays
        };
        worker.addEventListener('statechange', look);
        look();
    }

    hear(data) {
        if (typeof data?.filled === 'number') {
            this.share = data.filled;
            if (this.state === 'asked' || this.state === 'open') this.state = 'filling';
        }
        if (data?.edition === undefined) return;
        this.state = data.edition ? 'full' : 'none';
        this.edition = data.edition;
        this.files = data.files;
    }

    /** What the boot screen says of it. */
    get says() {
        return {
            asked: '...', filling: `FILLING ${Math.floor(this.share * 100)}%`, full: 'FULL. NO NETWORK NEEDED', open: 'NOT FULL YET', none: null
        }[this.state];
    }
}
