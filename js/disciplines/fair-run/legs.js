// How a thumb becomes speed. `drive`: 0 is a trot, 1 is a run, and up to 2 is more than is good for anybody.

/** The button is held: run, or do not. */
export class Held {
    taps = false;
    late = 0;       // px earlier that somebody has to be warned
    drive = 0;

    push(dt, down) { this.drive = down ? 1 : 0; }
}

/** Taps a second: up to `trots` nobody gets faster, from `runs` on it is a run, `sprints` is all that a thumb can do. */
export const STRIDES = { trots: 1.6, runs: 4.2, sprints: 6.8, first: 2.8 };
const PATIENCE = 1.35;  // so many strides without the next tap, and the legs think that this was it
const FADES = 8;        // then they get slower that fast, a second

/** Every tap is a stride, as it was at the winter games of 1985: whoever wants to be fast taps fast. */
export class Tapped {
    taps = true;
    late = 40;
    pace = 0;           // taps a second, as the legs see it
    since = Infinity;   // s since the last one

    get drive() {
        const { trots, runs, sprints } = STRIDES;
        return this.pace <= runs ? Math.max(0, (this.pace - trots) / (runs - trots)) : 1 + Math.min(1, (this.pace - runs) / (sprints - runs));
    }

    push(dt, down, fresh) {
        this.since += dt;
        if (fresh) {
            const now = 1 / Math.max(0.1, this.since);
            this.pace = this.since > 0.8 ? STRIDES.first : this.pace + (now - this.pace) * 0.5; // the first one after a rest is a good one
            this.since = 0;
        } else if (this.since * this.pace > PATIENCE) this.pace *= Math.exp(-FADES * dt);
    }
}

/** `?legs=tap` in the address: tap instead of holding. To try it; whoever does that breaks no records. */
export const legsNow = () => (/[?&]legs=tap\b/.test(globalThis.location?.search ?? '') ? new Tapped() : new Held());
