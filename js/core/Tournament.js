/**
 * Turn order, results and promille bookkeeping.
 *
 * A tournament starts with START! in the lobby and lasts until the group goes
 * back there. A rematch is another event of the same tournament, so everyone
 * carries the same promille into it.
 *
 * No DOM access on purpose: tested with `npm test`.
 */
const round2 = (value) => Math.round(value * 100) / 100;

export default class Tournament {
    constructor() {
        this.players = [];
        this.index = 0;
        this.results = [];
        this.pending = null;
    }

    /** New tournament: everybody starts sober. */
    begin(players) {
        this.players = players;
        this.players.forEach((player) => { player.promille = 0; });
        this.startEvent();
    }

    /** One event: every player gets one turn. */
    startEvent() {
        this.index = 0;
        this.results = [];
        this.pending = null;
    }

    get activePlayer() { return this.players[this.index] || null; }
    get isLastPlayer() { return this.index + 1 >= this.players.length; }
    get isEventOver() { return this.index >= this.players.length; }

    /** A run is finished: keep the pre-run promille for the judges, then drink. */
    recordRun(result) {
        const player = this.activePlayer;
        result.player_bac = player.promille;
        player.promille = round2(player.promille + result.promille_added);
        this.pending = result;
        return result;
    }

    /** The judges are done: store the final score and move on. */
    confirmScore(finalScore, judges) {
        if (this.pending) {
            this.results.push({
                ...this.pending,
                base_score: this.pending.calculated_score,
                calculated_score: finalScore,
                judges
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

    /** Best score first; equal scores are decided by the faster time. */
    rank() {
        this.results.sort(
            (a, b) => b.calculated_score - a.calculated_score || a.raw_value - b.raw_value
        );
    }
}
