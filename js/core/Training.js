import { LOOKS } from '../shared/athlete/looks.js';
import { compareRaw } from '../shared/metrics.js';

/** How much they have in them already: what drink does to an event can be tried out as well. */
export const HEADS = [{ promille: 0, name: 'SOBER' }, { promille: 0.8, name: 'MERRY' }, { promille: 1.6, name: 'SIDEWAYS' }];
export const STORAGE_KEY = 'bierfest-games.training';

const KEPT = 10;     // tries that stay on the slate
const APART = 5;     // figures between somebody and the friend who comes along
const wrap = (value, length) => ((value % length) + length) % length;

/**
 * One event, one figure, again and again: no jury, no standings, and nothing goes to the blood. World
 * records are for the evening, when there is somebody to see them; here everybody competes with
 * their own best, which the browser remembers together with what was chosen last.
 *
 * No DOM access on purpose, like Tournament.js: tested with `npm test`.
 */
export default class Training {
    /**
     * @param {object[]} disciplines what there is to be trained
     * @param {Pick<Storage, 'getItem'|'setItem'>|null} storage
     */
    constructor(disciplines, storage = null) {
        this.disciplines = disciplines;
        this.storage = storage;
        this.active = false;    // on the stage, and not at the table with the slate
        this.again = false;     // they have just done it: straight to the point
        this.players = [];
        this.tries = {};        // of today, by event: [{ value, score }], the last one last
        const { best, choice } = this.load();
        this.bests = best;
        this.event = Math.max(0, disciplines.findIndex(({ id }) => id === choice.event));
        this.look = Math.max(0, LOOKS.findIndex(({ id }) => id === choice.look));
        this.head = HEADS[choice.head] ? choice.head : 0;
        this.friend = choice.friend === true;
    }

    load() {
        const book = (value) => (value && typeof value === 'object' ? value : {});
        try {
            const data = book(JSON.parse(this.storage?.getItem(STORAGE_KEY) ?? '{}'));
            return { best: book(data.best), choice: book(data.choice) };
        } catch (_) {
            return { best: {}, choice: {} }; // blocked or damaged: an empty slate
        }
    }

    save() {
        const { discipline, look, head, friend, bests } = this;
        try {
            this.storage?.setItem(STORAGE_KEY, JSON.stringify({ best: bests, choice: { event: discipline.id, look: LOOKS[look].id, head, friend } }));
        } catch (_) {
            // full or blocked: remembered until the page is closed
        }
    }

    // --- What is chosen --------------------------------------------------------

    get discipline() { return this.disciplines[this.event]; }
    /** Is there room for a second one? */
    get takesFriend() { return Boolean(this.discipline.duel || this.discipline.table); }
    get withFriend() { return this.takesFriend && this.friend; }
    get lookId() { return LOOKS[this.look].id; }
    get friendId() { return LOOKS[wrap(this.look + APART, LOOKS.length)].id; }
    get promille() { return HEADS[this.head].promille; }

    /** What can be changed just now, from top to bottom. */
    get rows() { return ['event', 'look', 'head', ...(this.takesFriend ? ['friend'] : [])]; }

    /** One to the left or to the right in one of the `rows`. */
    step(row, delta) {
        if (row === 'event') this.event = wrap(this.event + delta, this.disciplines.length);
        else if (row === 'look') this.look = wrap(this.look + delta, LOOKS.length);
        else if (row === 'head') this.head = wrap(this.head + delta, HEADS.length);
        else if (row === 'friend' && this.takesFriend) this.friend = !this.friend;
    }

    // --- On the stage ------------------------------------------------------------

    /** Up they go. `sponsors` lend their colours; as always, they were here first. */
    start(sponsors = []) {
        const { discipline } = this;
        const up = (look, n) => {
            const i = LOOKS.findIndex(({ id }) => id === look);
            return { id: `training_${n}`, name: LOOKS[i].name, look, sponsor: sponsors[(i % 8) % Math.max(1, sponsors.length)] ?? null, introduced: true };
        };
        this.players = [up(this.lookId, 1)];
        if (this.withFriend) this.players.push(up(this.friendId, 2));
        else if (discipline.duel) this.players.push(discipline.opponent);
        this.again = false;
        this.active = true;
        this.sober();
        this.save();
    }

    /** Another go. Whatever the last one has poured into them was water. */
    repeat() {
        this.again = true;
        this.sober();
    }

    sober() {
        this.players.forEach((player) => { if (!player.house) player.promille = this.promille; });
    }

    leave() { this.active = false; }

    // The same names as in Tournament.js, for whoever only wants to know who is up
    get activePlayers() { return this.active ? this.players : []; }
    get turnName() { return this.activePlayers.map(({ name }) => name).join(' & '); }

    // --- On the slate -------------------------------------------------------------

    /** The best of all days: { value, look }, or null. */
    bestOf(discipline = this.discipline) {
        const best = this.bests[discipline.id];
        return Number.isFinite(best?.value) ? best : null;
    }

    triesOf(discipline = this.discipline) { return this.tries[discipline.id] ?? []; }

    /**
     * A try is over.
     * @param {object[]} results one for each player, as DisciplineRunner makes them
     * @returns {{number: number, tries: object[], best: object, before: object|null, improved: boolean}}
     *          `improved`: better than ever before, and not just the first one
     */
    note(results) {
        const { discipline } = this;
        const { metric, id } = discipline;
        const shown = ({ raw_value: value }) => Number(value.toFixed(metric.decimals ?? 0));
        const own = results.filter((_, i) => !this.players[i]?.house);
        const [top] = [...own].sort((a, b) => compareRaw(metric, a.raw_value, b.raw_value));
        const before = this.bestOf();
        const better = !before || compareRaw(metric, shown(top), before.value) < 0;
        if (better) this.bests = { ...this.bests, [id]: { value: shown(top), look: top.look } };
        const today = this.tries[id] ?? [];
        const number = (today.at(-1)?.number ?? 0) + 1;
        this.tries[id] = [...today, { number, value: shown(own[0]), score: own[0].calculated_score }].slice(-KEPT);
        this.save();
        return { number, tries: this.tries[id], best: this.bestOf(), before, improved: better && before !== null };
    }
}
