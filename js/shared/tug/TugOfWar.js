/**
 * The tug of war in front of the jury: everybody but the judges has a say in the total.
 *
 * Left cheers, right boos, and every single tap is a pull (UnifiedInput, mode 'many'). What counts
 * is each side's share of the taps and not their number, so that one loyal friend can hold out
 * against three; and a tap is forgotten after a while, so that the last second decides.
 */
export const MOST = 0.3;        // what the rope can do to a total, either way
const MEMORY = 1.4;             // s: after that a tap counts for a third
const GRIT = 4;                 // taps' worth of mud under everybody's boots
const REACH = 1.6;              // how much of a lead is all of it
const HASTE = 6;                // how fast the rope follows

/** "+0.2", as it is shown everywhere. */
export const signed = (points) => `${points > 0 ? '+' : ''}${points.toFixed(1)}`;

export default class TugOfWar {
    /** @param {{from: number, to: number}} time of the jury's screen while the rope is being pulled */
    constructor({ from, to }) {
        this.from = from;
        this.to = to;
        this.time = 0;
        this.strength = { left: 0, right: 0 };
        this.total = { left: 0, right: 0 };
        this.pull = 0;          // -1 (all boos) .. 1 (all cheers): where the ribbon is
        this.over = false;
    }

    get running() { return !this.over && this.time >= this.from; }

    /** Somebody has pulled at all. */
    get pulled() { return this.total.left + this.total.right > 0; }

    get left() { return Math.max(0, this.to - Math.max(this.time, this.from)); }

    /** What the tent adds to the total, in tenths. */
    get points() { return Math.round(this.pull * MOST * 10) / 10 || 0; }

    /** `taps`: {left, right} since the last call. */
    update(dt, taps) {
        if (this.over) return;
        this.time += dt;
        if (this.running) {
            for (const side of ['left', 'right']) {
                this.strength[side] = this.strength[side] * Math.exp(-dt / MEMORY) + taps[side];
                this.total[side] += taps[side];
            }
            const { left, right } = this.strength;
            const lead = Math.max(-1, Math.min(1, (REACH * (left - right)) / (left + right + GRIT)));
            this.pull += (lead - this.pull) * (1 - Math.exp(-dt * HASTE));
        }
        if (this.time >= this.to) this.stop();
    }

    /** The whistle: the ribbon stays where it is. */
    stop() { this.over = true; }
}
