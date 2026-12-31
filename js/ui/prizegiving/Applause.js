/**
 * The village claps, and whoever sits round the phone claps along: every tap is a pair of hands. The more there are, the
 * more of the village joins in, until the hats fly. No tap at all is fine as well: there are always a few who clap.
 *
 * No DOM access on purpose: tested with `npm test`.
 */
const TAP = 0.085;         // of the way to flying hats that one tap is worth
const FADES = 0.16;        // of it that is lost in a second
const AFTER = 0.55;        // that is left when the hats have flown
export const SNAP = 0.12;  // s that everybody holds their hands together after a tap

/** The same order every time: 0 to 1, how much it takes until number `n` joins in. */
const lazy = (n) => ((Math.abs(n * 7 + 3) * 5) % 17) / 17;

export default class Applause {
    constructor() { this.reset(); }

    reset() {
        this.power = 0;     // 0 to 1
        this.taps = 0;      // of the whole prize-giving
        this.sinceTap = Infinity;
        this.hats = 0;      // how often they have flown
    }

    /** `many` pairs of hands at once. True if that was the one that makes the hats fly. */
    tap(many = 1) {
        if (many <= 0) return false;
        this.taps += many;
        this.sinceTap = 0;
        this.power = Math.min(1, this.power + TAP * many);
        if (this.power < 1) return false;
        this.power = AFTER;
        this.hats++;
        return true;
    }

    update(dt) {
        this.sinceTap += dt;
        this.power = Math.max(0, this.power - FADES * dt);
    }

    /** Does number `n` of the first row clap? `polite`: how many of them do so anyway, 0 to 1. */
    claps(n, polite = 0) { return lazy(n) < Math.max(this.power * 1.25, polite); }
    /** Are the hands together just now? On the beat, and with every tap. */
    together(beat) { return this.sinceTap < SNAP || (beat !== null && ((beat % 1) + 1) % 1 < 0.3); }
}
