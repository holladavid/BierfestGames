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
 * Overall table: the judges' scores of all events added up. Equal totals go to
 * whoever won more events.
 *
 * No DOM access on purpose: tested with `npm test`.
 */
const FULL_JURIES = 4; // turns of an evening: after that everybody knows the three
const round1 = (value) => Math.round(value * 10) / 10;

export default class Tournament {
    constructor() {
        this.players = [];
        this.events = [];    // the disciplines, in playing order
        this.eventIndex = 0;
        this.history = [];   // ranked results of each event that is over
        this.index = 0;
        this.results = [];   // of the event being played
        this.pending = null;
    }

    /** New tournament: everybody starts sober. */
    begin(players, events = []) {
        this.players = players;
        this.players.forEach((player) => {
            player.promille = 0;
            player.introduced = false; // nobody has seen their ritual yet (shared/WarmUp.js)
        });
        this.events = [...events];
        this.ropeExplained = false;
        this.juries = 0;     // how often the three have been seen this evening
        this.restart();
    }

    /** All events from the start, with the same players as drunk as they are, and full bottles. */
    restart() {
        this.players.forEach((player) => { player.drinks = PORTIONS; });
        this.history = [];
        this.eventIndex = 0;
        this.startEvent();
    }

    /** The current event from the top: every player gets one turn. */
    startEvent() {
        this.history[this.eventIndex] = [];
        this.index = 0;
        this.results = [];
        this.pending = null;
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

    get activePlayer() { return this.players[this.index] || null; }
    get isLastPlayer() { return this.index + 1 >= this.players.length; }
    get isEventOver() { return this.index >= this.players.length; }

    /** Is there a break before this turn? Between two events, and as long as there is something left. */
    get hasBreak() { return this.eventIndex > 0 && !this.isEventOver && this.activePlayer.drinks > 0; }

    /** The active player has one of their favourites. */
    drink() {
        const player = this.activePlayer;
        if (!player || !(player.drinks > 0)) return;
        player.drinks--;
        player.promille = afterwards(player.promille, strengthOf(player));
    }

    /** A run is finished: keep the pre-run promille for the judges, then drink, or sweat it out. */
    recordRun(result) {
        const player = this.activePlayer;
        result.player_bac = player.promille;
        player.promille = afterwards(player.promille, result.promille_added);
        this.pending = result;
        return result;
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
    confirmScore(finalScore, judges, tent = 0) {
        if (this.pending) {
            this.results.push({
                ...this.pending,
                base_score: this.pending.calculated_score,
                calculated_score: finalScore,
                judges,
                tent // what the tug of war was worth (shared/tug/)
            });
        }
        this.advance();
    }

    /** The active player sits this event out. */
    skipPlayer() {
        this.advance();
    }

    /** Called off: no results. Back in the lobby this tournament is over anyway. */
    abortEvent() {
        this.results = [];
        this.pending = null;
        this.index = this.players.length;
    }

    advance() {
        this.pending = null;
        this.index++;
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
     * `scores[i]` is the score in event i, `won[i]` whether that event was theirs.
     */
    standings() {
        const rows = this.players.map((player) => ({ player, total: 0, wins: 0, scores: [], won: [] }));
        this.history.forEach((results, event) => {
            results.forEach((result, place) => {
                const row = rows.find((candidate) => candidate.player.id === result.player_id);
                if (!row) return;
                row.total = round1(row.total + result.calculated_score);
                row.scores[event] = result.calculated_score;
                row.won[event] = place === 0;
                if (place === 0) row.wins++;
            });
        });
        return rows
            .filter((row) => row.scores.length > 0)
            .sort((a, b) => b.total - a.total || b.wins - a.wins);
    }
}
