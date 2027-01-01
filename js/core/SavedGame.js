import { PORTIONS } from '../shared/athlete/drinks/index.js';
import { LOOKS } from '../shared/athlete/looks.js';

/** Where the browser keeps the tournament that is being played. */
export const STORAGE_KEY = 'bierfest-games.tab';
/** Where a tournament can be taken up again; App.js knows which screen that is. */
export const STAGES = ['turn', 'judges', 'standings', 'ceremony'];

const VERSION = 1;              // of what is written here; anything older or newer is thrown away
const MOST = 8;                 // players
const EVENING = 12 * 3600e3;    // ms that they are most likely the same people at the same table

const has = (condition) => { if (!condition) throw new Error('not a tab'); };
const isCount = (value, most) => Number.isInteger(value) && value >= 0 && value <= most;
const idsOf = (list) => list.map(({ id }) => id);

/** Results, players: everybody carries their sponsor along, and a sponsor carries a whole song. */
const light = (who) => ({ ...who, sponsor: who.sponsor?.id ?? null });

/**
 * The tab: the tournament as it stands, written down after every turn, so that an empty battery, a phone call or a
 * browser that has thrown the page away costs nobody more than the turn that was being played.
 *
 * What is written are ids and numbers; events, sponsors and the house's own people are looked up again. Whatever does
 * not fit together is no tab: better none than one on which nobody can carry on.
 *
 * No DOM access on purpose, like Tournament.js: tested with `npm test`.
 */
export default class SavedGame {
    /**
     * @param {Pick<Storage, 'getItem'|'setItem'|'removeItem'>|null} storage
     * @param {object[]} disciplines everything that can be played
     * @param {() => object[]} sponsors they arrive later than this
     * @param {() => number} now
     */
    constructor({ storage = null, disciplines, sponsors = () => [], now = Date.now }) {
        Object.assign(this, { storage, disciplines, sponsors, now });
        this.isOpen = false; // is what is being played on it?
    }

    /** `stage`: what comes next when somebody carries on. */
    save(tournament, stage) {
        const { players, events, event, turns, waiting, history, results, pending, eventIndex, index, judged, juries, ropeExplained, encore } = tournament;
        const note = {
            version: VERSION, at: this.now(), stage,
            players: players.map(light), events: idsOf(events),
            turns: turns.map(idsOf), waiting: idsOf(waiting),
            history: Array.from(history, (each) => (each ?? []).map(light)), results: results.map(light), pending: pending?.map(light) ?? null,
            eventIndex, index, judged, juries, ropeExplained, encore,
            memory: event?.memory?.take() ?? null
        };
        try {
            this.storage?.setItem(STORAGE_KEY, JSON.stringify(note));
            this.isOpen = Boolean(this.storage);
        } catch (_) {
            this.clear(); // full: better none than one from an hour ago
        }
    }

    /** Paid, or called off. */
    clear() {
        this.isOpen = false;
        try {
            this.storage?.removeItem(STORAGE_KEY);
        } catch (_) {
            // blocked: then there was none
        }
    }

    /** What is on the tab, ready for Tournament.resume(), or null: { stage, at, state, memory }. */
    load() {
        try {
            const note = JSON.parse(this.storage?.getItem(STORAGE_KEY) ?? 'null');
            return note && this.read(note);
        } catch (_) {
            return null; // damaged, or from another version of the game
        }
    }

    read(note) {
        has(note.version === VERSION && STAGES.includes(note.stage) && Number.isFinite(note.at));
        const sponsors = this.sponsors();
        const paidBy = (id) => sponsors.find((sponsor) => sponsor.id === id) ?? null;

        const players = note.players.map((player) => {
            has(typeof player.id === 'string' && typeof player.name === 'string' && LOOKS.some(({ id }) => id === player.look));
            has(player.promille >= 0 && isCount(player.drinks, PORTIONS));
            return { ...player, sponsor: paidBy(player.sponsor) ?? sponsors[0] ?? null };
        });
        has(players.length > 0 && players.length <= MOST && new Set(idsOf(players)).size === players.length);

        const events = note.events.map((id) => this.disciplines.find((discipline) => discipline.id === id));
        has(events.length > 0 && events.every(Boolean) && isCount(note.eventIndex, events.length - 1));
        const { opponent = null } = events[note.eventIndex];
        const known = [...players, opponent].filter(Boolean);
        const find = (id) => {
            const found = known.find((player) => player.id === id);
            has(found);
            return found;
        };
        const turns = note.turns.map((ids) => ids.map(find));
        has(turns.length > 0 && turns.every((turn) => turn.length > 0) && isCount(note.index, turns.length));

        const resultsOf = (list) => list.map((result) => {
            has(Number.isFinite(result.raw_value) && Number.isFinite(result.calculated_score) && typeof result.player_name === 'string');
            return { ...result, sponsor: paidBy(result.sponsor) };
        });
        const history = note.history.map(resultsOf);
        has(history.length === note.eventIndex + 1);
        const over = note.index >= turns.length;
        const pending = note.pending && resultsOf(note.pending);
        if (note.stage === 'turn') has(!over);
        else if (note.stage === 'judges') has(!over && pending?.length === turns[note.index].length && isCount(note.judged, pending.length - 1));
        else has(over && history.some((results) => results.length > 0));

        const { stage, at, memory = null } = note;
        const state = {
            players, events, turns, history, pending,
            waiting: note.waiting.map(find),
            results: over ? history.at(-1) : resultsOf(note.results),
            eventIndex: note.eventIndex, index: note.index, judged: note.judged ?? 0, juries: note.juries ?? 0, ropeExplained: Boolean(note.ropeExplained), encore: Boolean(note.encore)
        };
        return { stage, at, state, memory };
    }

    /** What the title screen has to know, or null if everything is paid. */
    peek() {
        const game = this.load();
        if (!game) return null;
        const { stage, at, state: { players, events, eventIndex, turns, index } } = game;
        const age = this.now() - at;
        return {
            stage, players, event: events[eventIndex].name.replace(/^THE /, ''), number: eventIndex + 1, events: events.length,
            over: eventIndex + (index >= turns.length ? 1 : 0), // events, for the strokes on the rim
            next: (turns[index] ?? []).map(({ name }) => name),
            fresh: age >= 0 && age < EVENING
        };
    }
}
