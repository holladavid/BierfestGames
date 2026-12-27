import Particles from '../shared/Particles.js';

/**
 * One turn at one event: one player's, or in an event with `duel: true` that of two.
 *
 * DisciplineRunner handles what every event has (rules card, warm-up, countdown, result card),
 * a run only handles the game itself. See doc/ADDING_A_DISCIPLINE.md.
 */
export default class DisciplineRun {
    /**
     * @param {object} context
     * @param {object} context.player whose turn it is; `promille` is the value before this run
     * @param {object[]} [context.players] in a duel both of them, left and right
     * @param {object} context.synth
     * @param {object} context.renderer
     * @param {(text: string, seconds: number) => void} context.say status line under the header
     * @param {() => boolean} context.isMobile touch controls in use
     * @param {object|null} [context.musicPlayer] to see what the band plays; the runner starts the songs
     * @param {{value: number, name: string}|null} [context.best] the best result of this event so far
     * @param {number|null} [context.record] the world record, in the event's unit
     * @param {boolean} [context.early] training: the tent is not open yet (pass it on to Festzelt)
     * @param {number} [context.field] how many take part in the tournament
     * @param {boolean} [context.again] training: they have done it a minute ago, so no rituals
     */
    constructor({ player, players = [player], synth, renderer, say, isMobile, musicPlayer = null, early = false, again = false }) {
        this.player = player;
        this.players = players;
        this.synth = synth;
        this.renderer = renderer;
        this.say = say;
        this.isMobile = isMobile;
        this.musicPlayer = musicPlayer;
        this.early = early;
        this.again = again;
        this.particles = new Particles();
        this.shakeTimer = 0;
        /** shared/WarmUp.js while it goes on: as long as `acting`, its drawFigure() is the contestant. */
        this.warmUp = null;
        /** false: under other conditions than those of the world record, so this one cannot be one. */
        this.official = true;
        /** The same in a duel, for both: the run draws each with drawFigure() as long as it is `acting`. */
        this.rituals = null;
    }

    /** Every frame from the rules card to the end: timers and things that move by themselves. */
    animate(dt) {
        if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
        this.particles.update(dt);
    }

    /** The ritual is over or was skipped: the contestant takes hold of what the event is about. */
    takeHold() {}

    /** Where on the screen the hand is that does so, for the close-up; null: it is not said. */
    get hold() {
        return null;
    }

    /** The count-in, step 0 to 2: "Oans, zwoa, drei". */
    countIn(_step) {}

    /** The countdown is over; in a duel there is none: both are ready, and the start signal is up to the run. */
    begin() {}

    /**
     * One frame of play.
     * @returns {boolean} true once the run is over
     */
    play(_dt, _input) {
        throw new Error(`${this.constructor.name} must implement play(dt, input)`);
    }

    /**
     * Asked once, when play() has returned true.
     * @returns {{value: number, score: number, mistakes: number, rating: string, details: string}}
     *          value in the unit of the event's metric, score from 1.0 to 10.0; in a duel two of them,
     *          and each says `won` as well
     */
    outcome() {
        throw new Error(`${this.constructor.name} must implement outcome()`);
    }

    /** Every frame after the run; `time` is the seconds since it ended. */
    celebrate(_dt, _time) {}

    /** Training: grandpa has come to say what he thinks of it, so he cannot be anywhere else in the picture. */
    coached() {}

    /** Scene and readouts. Header, status line and cards are drawn on top by the runner. */
    render(_ctx) {
        throw new Error(`${this.constructor.name} must implement render(ctx)`);
    }

    /** What the touch buttons offer while playing. */
    controls() {
        return { mode: 'split', labels: { a: 'A', start: '—', b: 'B', startDim: true } };
    }

    /** True while something goes wrong: the status line turns red. */
    get alarmed() {
        return false;
    }

    /** The pause menu opens over a frozen picture, which must not keep shaking. */
    onPause() {
        this.shakeTimer = 0;
    }

    /** The turn is left, by finishing or not. */
    destroy() {}

    /** Draws with the screen shake applied: for the scene, not for the readouts. */
    withShake(ctx, draw) {
        const x = this.shakeTimer > 0 ? Math.floor((Math.random() - 0.5) * 5) : 0;
        const y = this.shakeTimer > 0 ? Math.floor((Math.random() - 0.5) * 4) : 0;
        ctx.save();
        ctx.translate(x, y);
        draw();
        ctx.restore();
    }
}
