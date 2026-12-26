import { compareRaw } from '../shared/metrics.js';

/**
 * World records, one per discipline, kept in the browser of the device that plays.
 *
 * Every discipline names a default (`record` in its definition). It stands until a player
 * does better; from then on the best result is stored with name, figure, date and time.
 */
export const STORAGE_KEY = 'bierfest-games.records';
const OLD_KEY = 'drinking-games.records'; // before the game was renamed

/** A discipline whose rules have changed so much that old results say nothing starts a new book. */
const pageOf = (discipline) => discipline.recordId ?? discipline.id;

const isEntry = (entry) => Boolean(entry) &&
    Number.isFinite(entry.value) &&
    typeof entry.player_name === 'string' &&
    !Number.isNaN(Date.parse(entry.date));

export default class Records {
    /**
     * @param {Pick<Storage, 'getItem'|'setItem'>|null} storage e.g. localStorage;
     *        without one the records live as long as the page does
     * @param {() => Date} now
     */
    constructor(storage = null, now = () => new Date()) {
        this.storage = storage;
        this.now = now;
        this.entries = this.load();
    }

    load() {
        try {
            const stored = this.storage?.getItem(STORAGE_KEY) ?? this.storage?.getItem(OLD_KEY);
            const data = JSON.parse(stored ?? '{}');
            return data && typeof data === 'object' ? data : {};
        } catch (_) {
            return {}; // blocked or damaged: start over with the defaults
        }
    }

    save() {
        try {
            this.storage?.setItem(STORAGE_KEY, JSON.stringify(this.entries));
        } catch (_) {
            // full or blocked: the record still counts until the page is closed
        }
    }

    /**
     * The record to beat. A default has no `player_name` and no `date`.
     * @returns {{value: number, player_name: ?string, look: ?string, date: ?string}|null}
     *          null for a discipline without records
     */
    get(discipline) {
        if (!Number.isFinite(discipline.record)) return null;
        const entry = this.entries[pageOf(discipline)];
        if (isEntry(entry) && compareRaw(discipline.metric, entry.value, discipline.record) < 0) return entry;
        return { value: discipline.record, player_name: null, look: null, date: null };
    }

    /**
     * Saves a result that beats the record; equalling it is not enough.
     * @returns {{record: object, previous: object}|null} null if the record stands
     */
    submit(discipline, { value, player_name, look = null }) {
        const previous = this.get(discipline);
        if (!previous || !Number.isFinite(value)) return null;
        // compare what is shown: 4.4999 is no better than 4.50
        const shown = Number(value.toFixed(discipline.metric.decimals ?? 0));
        if (compareRaw(discipline.metric, shown, previous.value) >= 0) return null;

        const record = { value: shown, player_name, look, date: this.now().toISOString() };
        this.entries = { ...this.entries, [pageOf(discipline)]: record };
        this.save();
        return { record, previous };
    }
}
