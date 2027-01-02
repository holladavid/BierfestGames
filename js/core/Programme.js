/** What the browser remembers: what they have chosen for themselves, and what the fly has chosen last. */
export const STORAGE_KEY = 'bierfest-games.programme';
/** The ways to spend the day, in the order they are on the slate. */
export const KINDS = ['short', 'whole', 'own', 'kids'];

const CHOSEN = 2;       // events of a short feast, besides the finale
const TALK = 14;        // s for everybody and every event: the jury, and handing the phone on
const BETWEEN = 25;     // s after an event: the tables, and who is buying

/** So many minutes will `events` take, in steps of five; nobody has a watch on anyway. */
export function minutesFor(events, players) {
    const seconds = events.reduce((sum, { takes = 40 }) => sum + players * (takes + TALK) + BETWEEN, 0);
    return Math.max(5, Math.round(seconds / 300) * 5);
}

/**
 * What is played: a short feast (two events that are drawn, and the finale), all there is, what they
 * choose themselves, or the children's day, which has events of its own (disciplines/kids.js).
 * ProgrammeScreen.js shows it; here nobody knows that it is a fly who draws.
 *
 * It opens with the short one, whatever it was last time: whoever starts a feast between two beers does
 * not want to find out at midnight that it was the long one. Only after a children's day it opens with
 * that again: whoever is eight years old shall not land among the grown-ups by pressing START twice.
 *
 * No DOM access on purpose, like Tournament.js: tested with `npm test`.
 */
export default class Programme {
    /**
     * @param {object[]} disciplines what there is, in playing order; whatever counts double is the finale
     * @param {Pick<Storage, 'getItem'|'setItem'>|null} storage
     * @param {() => number} random
     * @param {object[]} children what there is on the children's day
     */
    constructor(disciplines, storage = null, random = Math.random, children = []) {
        Object.assign(this, { grown: disciplines, children, storage, random });
        this.kind = KINDS[0];
        this.drawn = [];        // ids, in the order they were drawn
        const { own, last, kids } = this.load();
        this.own = own;         // ids, or null as long as nobody has chosen anything
        this.last = last;       // the draw of the feast before this one
        this.forKids = kids;    // was that one the children's?
        this.sweets = null;     // ids: what the children have chosen, or null for everything
    }

    load() {
        const ids = (value) => (Array.isArray(value) ? value.filter((id) => typeof id === 'string') : null);
        try {
            const data = JSON.parse(this.storage?.getItem(STORAGE_KEY) ?? '{}');
            return { own: ids(data?.own), last: ids(data?.last) ?? [], kids: data?.kids === true };
        } catch (_) {
            return { own: null, last: [], kids: false }; // blocked or damaged: a clean slate
        }
    }

    save() {
        try {
            this.storage?.setItem(STORAGE_KEY, JSON.stringify({ own: this.own ?? undefined, last: this.last, kids: this.forKids || undefined }));
        } catch (_) {
            // full or blocked: remembered until the page is closed
        }
    }

    // --- The draw -----------------------------------------------------------------

    /** What there is to choose from. */
    get disciplines() { return this.kind === 'kids' ? this.children : this.grown; }
    isFinale({ counts }) { return counts > 1; }
    find(id) { return this.disciplines.find((discipline) => discipline.id === id); }

    /** The slate goes up: the short one, or the children's day once more, and a new draw. */
    open() {
        this.kind = this.forKids && this.children.length ? 'kids' : KINDS[0];
        this.sweets = null;
        this.draw();
    }

    /** Two events; none of those that were drawn just now or last time, as long as there are others. */
    draw() {
        const pool = this.grown.filter((discipline) => !this.isFinale(discipline)).map(({ id }) => id);
        const stale = this.drawn.length ? this.drawn : this.last;
        const fresh = pool.filter((id) => !stale.includes(id));
        const hat = fresh.length >= CHOSEN ? fresh : [...pool];
        this.drawn = [];
        while (this.drawn.length < CHOSEN && hat.length) this.drawn.push(...hat.splice(Math.floor(this.random() * hat.length), 1));
    }

    // --- What is chosen --------------------------------------------------------------

    choose(kind) {
        if (kind === 'own' && !this.own?.some((id) => this.grown.some((discipline) => discipline.id === id))) { // begin with the short feast
            this.kind = KINDS[0];
            this.own = this.events.map(({ id }) => id);
        }
        this.kind = kind;
    }

    /** Whether an event is played. */
    has(discipline) {
        if (this.kind === 'whole') return true;
        if (this.kind === 'kids') return this.sweets?.includes(discipline.id) ?? true;
        if (this.kind === 'own') return this.own.includes(discipline.id);
        return this.isFinale(discipline) || this.drawn.includes(discipline.id);
    }

    /** This one, or not after all. Whatever was on the slate becomes their own choice; the children's stays the children's. */
    toggle(discipline) {
        const ids = this.events.map(({ id }) => id);
        const chosen = ids.includes(discipline.id) ? ids.filter((id) => id !== discipline.id) : [...ids, discipline.id];
        if (this.kind === 'kids') {
            this.sweets = chosen;
            return;
        }
        this.own = chosen;
        this.kind = 'own';
    }

    /** What is played, in playing order: the finale comes last, whoever has chosen it first. */
    get events() { return this.disciplines.filter((discipline) => this.has(discipline)); }

    minutes(players) { return minutesFor(this.events, players); }

    /** It is settled: the events, or null as long as there is nothing to play. */
    settle() {
        const { events } = this;
        if (!events.length) return null;
        if (this.kind === 'short') this.last = [...this.drawn];
        this.forKids = this.kind === 'kids';
        this.save();
        this.drawn = []; // next time another two
        return events;
    }
}
