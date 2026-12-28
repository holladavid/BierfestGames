// The beer inside the big can: a row of columns that hang on each other like people who link arms. Tip the can and it
// runs to the lower end, let go and it sloshes back. Something floats on it. No drawing in here.

export const COLUMNS = 29;
const STEP = 1 / 60;            // s: it is worked out in steps of this, however long a frame is
const PULLS = 90;               // 1/s^2: how badly a column wants to be level again...
const LINKS = 320;              // ...and how hard the next ones pull at it
const CALMS = 3.2;              // 1/s
const HIGHEST = 5;              // px: nothing slops out
const DRIFTS = 34;              // px/s^2 for each px that it goes downhill
const EDGE = 0.2;               // so close to the end of the can (0..1) nothing floats

const clamp = (v, from, to) => Math.max(from, Math.min(to, v));

export default class Pool {
    constructor(float = 0.5) {
        this.rises = new Float32Array(COLUMNS); // px above the level
        this.speeds = new Float32Array(COLUMNS);
        this.tilt = 0;          // px that the right end is lower than the middle
        this.rest = 0;          // s not worked out yet
        this.float = float;     // where the thing is, 0..1 from the left
        this.drift = 0;         // px/s
        this.looks = 1;         // ...and which way it does: 1 to the right
    }

    /** `leans`: how far the right end should go down, px. */
    update(dt, leans = 0) {
        this.rest = Math.min(this.rest + dt, 0.1);
        while (this.rest >= STEP) {
            this.rest -= STEP;
            this.step(leans);
        }
    }

    step(leans) {
        const { rises, speeds } = this;
        this.tilt += (leans - this.tilt) * 0.22;
        const last = COLUMNS - 1;
        let sum = 0;
        for (let i = 0; i <= last; i++) {
            const level = (i / last - 0.5) * 2 * this.tilt; // what is level seen from a can that is not
            const links = (rises[Math.max(0, i - 1)] + rises[Math.min(last, i + 1)] - 2 * rises[i]) * LINKS;
            speeds[i] += ((level - rises[i]) * PULLS + links - speeds[i] * CALMS) * STEP;
        }
        for (let i = 0; i <= last; i++) {
            rises[i] = clamp(rises[i] + speeds[i] * STEP, -HIGHEST, HIGHEST);
            sum += rises[i];
        }
        for (let i = 0; i <= last; i++) rises[i] -= sum / COLUMNS; // what goes up here comes down there

        const at = this.float * last;
        const slope = this.at(this.float + 0.08) - this.at(this.float - 0.08);
        this.drift = (this.drift - slope * DRIFTS * STEP * 4) * 0.985 + Math.sin(at * 0.7) * 0.02;
        const to = this.float + (this.drift * STEP) / 56;
        this.float = clamp(to, EDGE, 1 - EDGE);
        if (this.float !== to) this.drift *= -0.5;
        if (Math.abs(this.drift) > 4) this.looks = Math.sign(this.drift);
    }

    /** How far above the level it is just there, `x` 0..1 from the left. */
    at(x) { return this.rises[Math.round(clamp(x, 0, 1) * (COLUMNS - 1))]; }

    /** Something has gone in, or out, or against it: px/s at `x`, and at whoever stands next to it. */
    kick(x, force) {
        const middle = Math.round(clamp(x, 0, 1) * (COLUMNS - 1));
        for (let d = -3; d <= 3; d++) if (this.speeds[middle + d] !== undefined) this.speeds[middle + d] += force * (1 - Math.abs(d) / 4);
    }
}
