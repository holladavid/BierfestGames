/**
 * Abstract base class implementing the IDiscipline Strategy Pattern.
 * All mini-games extend this class for uniform lifecycle and scoring.
 */
export default class BaseDiscipline {
    constructor(id, name, description, promilleDelta = 0.0) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.promilleDelta = promilleDelta;

        this.players = [];
        this.currentPlayerIndex = 0;
        this.finished = false;
        this.scores = {};
        this.results = [];
        this.lastResult = null;
    }

    init(players, currentActivePlayerIndex = 0) {
        this.players = Array.isArray(players) ? players : [];
        this.currentPlayerIndex = currentActivePlayerIndex;
        this.finished = false;
        this.lastResult = null;
    }

    getActivePlayer() {
        return this.players[this.currentPlayerIndex] || {
            id: 'p1',
            name: 'PLAYER 1',
            promille: 0.0,
            sponsor: { name: 'Grinness', ui_accent: '#FFDB00', flag: { primary_color: '#111', secondary_color: '#760', border_color: '#777' } }
        };
    }

    update(_deltaTime, _input) {
        throw new Error(`${this.constructor.name} must implement update(deltaTime, input)`);
    }

    render(_ctx) {
        throw new Error(`${this.constructor.name} must implement render(ctx)`);
    }

    isFinished() {
        return this.finished;
    }

    getScores() {
        return { ...this.scores };
    }

    getResults() {
        return [...this.results];
    }

    getLastResult() {
        return this.lastResult;
    }

    getDrunkennessDelta() {
        return this.promilleDelta;
    }

    roundScore(value) {
        return Math.round(Math.max(0, Math.min(10, value)) * 10) / 10;
    }
}
