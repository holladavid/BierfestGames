import { compareRaw } from '../shared/metrics.js';
import { PORTIONS, strengthOf } from '../shared/athlete/drinks/index.js';
import { afterwards } from '../shared/promille.js';

/**
 * Turn order, results and promille bookkeeping.
 *
 * A tournament starts with START! in the lobby and runs through its events (the
 * disciplines of the registry) until the group goes back there. A rematch plays
 * an event again and replaces its results; promille stays.
 *
 * Only drinking adds promille: an event where somebody drinks, or the player's own favourite
 * between two events (drink()). There is enough of that for three times a tournament.
 *
 * An event is played in turns. Most turns belong to one player; where the event is a `duel` two of
 * them meet, neighbours in the overall table, and whoever is left over gets the event's `opponent`
 * (a player with `house: true`, who is in no table and has no bottle). The best duel comes last.
 * Where the event has a `table`, up to so many sit down together, and whoever is last in the overall
 * table begins; the best table comes last. The jury looks at two of them at a time.
 *
 * Overall table: the judges' scores of all events added up; an event may count more than once (`counts`),
 * which is what a finale is for. Equal totals go to whoever won more events.
 *
 * Everything in the constructor is on the tab (SavedGame.js) after every turn.
 *
 * No DOM access on purpose: tested with `npm test`.
 */
const JURY = 2;        // results the three can judge at once
const FULL_JURIES = 4; // turns of an evening: after that everybody knows the three
const round1 = (value) => Math.round(value * 10) / 10;

export default class Tournament {
    constructor() {
        this.players = [];
        this.events = [];    // the disciplines, in playing order
        this.eventIndex = 0;
        this.history = [];   // ranked results of each event that is over
        this.turns = [];     // of the event being played: one player each, or two
        this.index = 0;
        this.results = [];   // of the event being played
        this.pending = null; // what is with the judges just now, one result per player of the turn
        this.judged = 0;     // how many of them have been through that
        this.waiting = [];   // who of this turn has not been behind the tent yet
        this.ropeExplained = false;
        this.juries = 0;     // how often the three have been seen this evening
        this.encore = false; // a rematch: the same people once more, and they know how it goes
    }

    /** Where they have left off: `state` is what SavedGame.js has read. */
    resume(state) { Object.assign(this, state); }

    /** New tournament: everybody starts sober. */
    begin(players, events = []) {
        this.players = players;
        this.players.forEach((player) => {
            player.promille = 0;
            player.introduced = false; // nobody has seen their ritual yet (shared/WarmUp.js)
        });
        this.events = [...events];
        this.ropeExplained = false;
        this.juries = 0;
        this.encore = false;
        this.restart();
    }

    /** Is it the children's day (shared/kids/day.js)? Then nobody has brought a bottle. */
    get kids() { return this.events.some(({ kids }) => kids); }

    /** All events from the start, with the same players as drunk as they are, and full bottles. */
    restart() {
        this.players.forEach((player) => { player.drinks = this.kids ? 0 : PORTIONS; });
        this.history = [];
        this.eventIndex = 0;
        this.startEvent();
    }

    /** The current event from the top: every player gets one turn. */
    startEvent() {
        this.history[this.eventIndex] = [];
        this.turns = this.event?.duel ? this.pairs() : this.event?.table ? this.tables(this.event.table)
            : (this.event?.chase ? this.order().reverse() : this.players).map((player) => [player]); // in a chase the leader runs last
        this.results = [];
        this.goTo(0);
    }

    goTo(turn) {
        this.index = turn;
        this.pending = null;
        this.judged = 0;
        this.waiting = this.activePlayers.filter((player) => !player.house);
    }

    /** Best first; whoever has no result yet comes after that. */
    order() {
        const ranked = this.standings().map(({ player }) => player);
        return [...ranked, ...this.players.filter((player) => !ranked.includes(player))];
    }

    /** As few tables as possible, all of about the same size; the bigger ones are for the better players. */
    tables(seats) {
        const order = this.order();
        const count = Math.ceil(order.length / seats);
        const tables = [];
        for (let left = count; left > 0; left--) tables.push(order.splice(0, Math.ceil(order.length / left)).reverse());
        return tables.reverse();
    }

    /** First against second, third against fourth, the last one against the house; in reverse order. */
    pairs() {
        const order = this.order();
        const pairs = [];
        for (let i = 0; i < order.length; i += 2) pairs.push([order[i], order[i + 1] ?? this.event.opponent]);
        return pairs.reverse();
    }

    nextEvent() {
        this.eventIndex++;
        this.startEvent();
    }

    get event() { return this.events[this.eventIndex] || null; }
    get eventNumber() { return this.eventIndex + 1; }
    get hasNextEvent() { return this.eventIndex + 1 < this.events.length; }
    /** Events that count towards the overall table. */
    get finishedEvents() { return this.history.filter((results) => results.length > 0).length; }

    /** Who has done best in the current event so far: { value, name }, or null. */
    get leader() {
        const metric = this.event?.metric;
        const [first] = [...this.results].sort((a, b) => compareRaw(metric, a.raw_value, b.raw_value));
        return first ? { value: first.raw_value, name: first.player_name } : null;
    }

    /** Whose turn it is: one, or two in a duel. */
    get activePlayers() { return this.turns[this.index] ?? []; }
    get activePlayer() { return this.activePlayers[0] ?? null; }
    get turnName() { return this.activePlayers.map(({ name }) => name).join(' & '); }
    /** The results that are with the judges now: of a whole table the worse ones first, two at the end. */
    get jury() {
        const { pending, judged } = this;
        return pending?.slice(judged, judged + ((pending.length - judged) % JURY || JURY)) ?? [];
    }
    /** Is there nobody to come once these are done? */
    get isLastJury() { return this.isLastTurn && this.judged + this.jury.length >= (this.pending?.length ?? 0); }
    get isLastTurn() { return this.index + 1 >= this.turns.length; }
    get isEventOver() { return this.index >= this.turns.length; }

    /** Is there a break before this turn? Between two events, and as long as there is something left. */
    get hasBreak() { return this.eventIndex > 0 && this.waiting.some(({ drinks }) => drinks > 0); }
    /** Who goes behind the tent now; two who are about to meet do so one after the other. */
    get drinker() { return this.waiting.find(({ drinks }) => drinks > 0) ?? this.activePlayer; }

    leaveBreak(player) {
        this.waiting = this.waiting.slice(this.waiting.indexOf(player) + 1);
    }

    /** One of their favourites. */
    drink(player = this.drinker) {
        if (!player || !(player.drinks > 0)) return;
        player.drinks--;
        player.promille = afterwards(player.promille, strengthOf(player));
    }

    /**
     * A run is finished: keep the pre-run promille for the judges, then drink, or sweat it out.
     * @param {object|object[]} outcome the result of the turn, in a duel or at a table one for each player
     */
    recordRun(outcome) {
        this.pending = [outcome].flat();
        this.pending.forEach((result, i) => {
            const player = this.activePlayers[i];
            result.player_bac = player.promille ?? 0;
            if (!player.house) player.promille = afterwards(player.promille ?? 0, result.promille_added); // the house can take it, evening after evening
        });
        if (this.pending.length > JURY) this.pending.sort((a, b) => a.calculated_score - b.calculated_score);
        return outcome;
    }

    /** How the jury presents itself (ScoringScreen.show()): in full only until everybody knows them. */
    juryMode() {
        const crowd = this.players.length > 1;
        const first = crowd && !this.ropeExplained;
        if (crowd) this.ropeExplained = true;
        this.juries++;
        return { brisk: this.eventIndex > 0 || this.juries > FULL_JURIES, crowd, first };
    }

    /** The judges are done: store the final score and move on. */
    confirmScore(score, judges, tent = 0) { this.confirmScores([{ score, judges, tent }]); }

    /**
     * Whose turn it is next, once the judges have seen everybody of this one; until then `jury` has more.
     * @param {{score: number, judges: object[], tent: number}[]} scores one for each result in `jury`
     */
    confirmScores(scores) {
        const { jury } = this;
        jury.forEach((result, i) => {
            if (this.activePlayers.find(({ id }) => id === result.player_id)?.house) return; // the house keeps no book on itself
            const { score, judges, tent = 0 } = scores[i];
            this.results.push({
                ...result,
                base_score: result.calculated_score,
                calculated_score: score,
                judges,
                tent // what the tug of war was worth (shared/tug/)
            });
        });
        this.judged += jury.length;
        if (!this.jury.length) this.advance();
    }

    /** Whoever's turn it is sits this event out. */
    skipPlayer() {
        this.advance();
    }

    /** Called off: no results. Back in the lobby this tournament is over anyway. */
    abortEvent() {
        this.results = [];
        this.goTo(this.turns.length);
    }

    advance() {
        this.goTo(this.index + 1);
        if (this.isEventOver) this.rank();
    }

    /** Best score first; equal scores are decided by the better raw value. */
    rank() {
        const metric = this.event?.metric;
        this.results.sort(
            (a, b) => b.calculated_score - a.calculated_score || compareRaw(metric, a.raw_value, b.raw_value)
        );
        this.history[this.eventIndex] = this.results;
    }

    /**
     * The overall table: one row for everybody who has a result, best first.
     * `scores[i]` is what event i was worth, `won[i]` whether that event was theirs.
     */
    standings() {
        const rows = this.players.map((player) => ({ player, total: 0, wins: 0, scores: [], won: [] }));
        this.history.forEach((results, event) => {
            results.forEach((result, place) => {
                const row = rows.find((candidate) => candidate.player.id === result.player_id);
                if (!row) return;
                const worth = round1(result.calculated_score * (this.events[event]?.counts ?? 1));
                row.total = round1(row.total + worth);
                row.scores[event] = worth;
                row.won[event] = place === 0;
                if (place === 0) row.wins++;
            });
        });
        return rows
            .filter((row) => row.scores.length > 0)
            .sort((a, b) => b.total - a.total || b.wins - a.wins);
    }
}
