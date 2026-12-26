import { rgb } from '../render/palette.js';
import { getLook } from './athlete/looks.js';
import { CLOSE_UP, GRIP, closeUp, cuesOf } from './athlete/closeUp.js';
import { drawRitual, ritualOf } from './athlete/rituals/index.js';
import { board } from './Hud.js';

const AT = { x: 226, y: 85 };       // of the close-up, below the board with the clock
const OPENS = 0.2;                  // s, in three steps
const SHORT_GRIP = { at: 0.35, skips: 0.8 }; // s: in the short version no finger plays about

/**
 * What happens between the rules and the countdown: the figure does what it always has to do
 * (athlete/rituals/), then the hand takes hold, seen from close up (athlete/closeUp.js).
 *
 * The runner calls update() and drawCloseUp(). While `acting`, the event draws the contestant
 * with drawFigure() instead of its own way.
 */
export default class WarmUp {
    /**
     * @param {object} options
     * @param {string} options.look id of the figure
     * @param {'handle'|'hose'|null} options.kind what the event gives them to hold; null: that is not seen from close up
     * @param {number} [options.after] seconds between the ritual and the close-up
     * @param {boolean} [options.short] only the best of it, for whoever has been seen before
     */
    constructor({ look, kind, after = 0, short = false, synth }) {
        this.look = getLook(look);
        this.ritual = ritualOf(this.look);
        this.kind = kind;
        this.synth = synth;
        this.short = short;
        const [from, to] = short ? this.ritual.highlight : [0, this.ritual.seconds];
        this.from = from;
        this.acts = to - from;
        this.opens = kind ? this.acts + after : Infinity;
        this.seconds = kind ? this.opens + GRIP.seconds - (short ? SHORT_GRIP.skips : 0) : this.acts;
        this.age = 0;
        const { at: cut, skips } = SHORT_GRIP;
        const grip = !kind ? [] : cuesOf(this.look.id, kind)
            .filter(([at]) => !short || at < cut || at >= cut + skips)
            .map(([at, sound]) => [this.opens + (short && at >= cut ? at - skips : at), sound]);
        this.cues = [
            ...this.ritual.cues.filter(([at]) => at >= from && (!short || at < to)).map(([at, sound]) => [at - from, sound]),
            ...grip
        ].sort((a, b) => a[0] - b[0]);
    }

    get line() { return this.acting ? this.ritual.line : '...AND A FIRM GRIP.'; }

    get acting() { return this.age < this.acts; }

    get over() { return this.age >= this.seconds; }

    update(dt) {
        this.age += dt;
        while (this.cues.length > 0 && this.cues[0][0] <= this.age) this.cues.shift()[1](this.synth);
    }

    /** (x, y) is the ground under the figure. */
    drawFigure(ctx, x, y) {
        return drawRitual(ctx, this.look, x, y, this.from + this.age);
    }

    /** `hold`: where the hand is on the stage; a dotted frame and two lines say that this is it. */
    drawCloseUp(ctx, hold) {
        const age = this.age - this.opens;
        if (age < 0) return;
        const { w, h } = CLOSE_UP;
        const open = Math.min(1, Math.ceil((age / OPENS) * 3) / 3);
        const high = Math.max(4, Math.round(h * open));
        const top = AT.y + ((h - high) >> 1);
        if (hold) pointAt(ctx, hold, AT.x - 4, top - 3, top + high + 2);
        board(ctx, AT.x, top, w, high);
        const moment = this.short && age >= SHORT_GRIP.at ? age + SHORT_GRIP.skips : age;
        ctx.drawImage(closeUp(this.look, this.kind, moment), 0, top - AT.y, w, high, AT.x, top, w, high);
    }
}

function pointAt(ctx, { x, y }, right, top, bottom) {
    const [half, dots] = [7, []];
    for (let i = -half; i <= half; i += 2) dots.push([x + i, y - half], [x + i, y + half], [x - half, y + i], [x + half, y + i]);
    for (const [from, to] of [[y - half, top], [y + half, bottom]]) {
        const steps = Math.max(1, Math.ceil((right - x - half) / 3));
        for (let i = 1; i < steps; i++) dots.push([x + half + ((right - x - half) * i) / steps, from + ((to - from) * i) / steps]);
    }
    ctx.fillStyle = '#000000';
    dots.forEach(([dx, dy]) => ctx.fillRect(Math.round(dx) - 1, Math.round(dy) - 1, 3, 3));
    ctx.fillStyle = rgb([7, 7, 3]);
    dots.forEach(([dx, dy]) => ctx.fillRect(Math.round(dx), Math.round(dy), 1, 1));
}
