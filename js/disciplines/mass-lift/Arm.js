import { bodyAt } from '../../shared/promille.js';

/**
 * The arm with the Mass at its end, as numbers: nothing here draws or sounds.
 *
 * height   0 is level with the cord, +1 and -1 are the red ends of the post
 * burn     0 fresh, 1 nothing left. It grows all the time, and faster the further the mug is
 *          off the cord: whoever holds still holds longer
 *
 * It runs in fixed steps, so the frame rate makes no difference.
 */
export const ARM = {
    lift: 6.6,          // what a rested arm can do...
    gravity: 3.0,       // ...against a full Mass
    drag: 2.0,
    reaction: 0.07,     // s until the muscle does what it is told
    burn: 0.0230,       // per second on the cord
    off: 6.0,           // times the square of the distance to it
    tired: 0.42,        // share of the lift a burnt out arm has lost
    empty: 0.4,         // and of the rest, once there is nothing left at all
    tremor: 1.0,
    tremorBurn: 4.2,
    heavier: 0.011,     // per second: a Mass that gets heavier the longer it is held
    calm: 0.35          // tremor while the breath lasts
};
export const LEVEL = 0.35;   // up to here it is steady: green on the post
const DOWN = -1;             // below that it is red...
const DOWN_FOR = 0.45;       // ...and for this long it can be saved
const DROPPED = -1.75;
const SLOSH = 2.8;           // speed at which it goes over the rim
const GENTLE = 4;            // s in which it sinks slowly: nobody shall lose it before they have found the button
const STEP = 1 / 120;
const SHAKE = [[9.1, 1], [14.3, 0.8], [5.3, 0.6], [21, 0.5]];

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));

export default class Arm {
    constructor({ promille = 0, random = Math.random } = {}) {
        this.body = bodyAt(promille); // stronger, tougher and less steady than sober
        this.phases = SHAKE.map(() => random() * Math.PI * 2);
        this.height = -0.15;
        this.speed = 0;
        this.muscle = 0.45;
        this.burn = 0;
        this.weight = 1;
        this.time = 0;
        this.left = 0;        // time not yet simulated
        this.low = 0;         // how long it has been in the red
        this.spillLock = 1;
        this.calmFor = 0;
        this.weakFor = 0;
        this.lightFor = 0;
        this.lightness = 1;
        this.shakes = [];     // { left, factor }: wasps, hiccups, a yodel
        this.slowBurn = { left: 0, factor: 1 };
        this.lockedFor = 0;   // a sleeping arm stays where it is
    }

    get steady() { return Math.abs(this.height) <= LEVEL; }

    /** A push from outside, up or down. */
    kick(speed) { this.speed += speed; }

    /** For a while everything trembles more (above 1) or less. */
    shake(seconds, factor) { this.shakes.push({ left: seconds, factor }); }

    /** For a while something else carries most of it. */
    lighten(seconds, factor) { this.lightFor = seconds; this.lightness = factor; }

    /** A breath: strength back, a calm moment, and a weak one right at the start. */
    breathe(relief) {
        this.burn = Math.max(0, this.burn - relief);
        this.calmFor = 1.6;
        this.weakFor = 0.45;
    }

    /** How much it trembles now, 0 to about 6. */
    get tremor() {
        const steady = this.shakes.reduce((product, { factor }) => product * factor, 1);
        return (ARM.tremor / this.body.balance + ARM.tremorBurn * this.burn ** 2)
            * (this.calmFor > 0 ? ARM.calm : 1) * steady;
    }

    /**
     * @param {boolean} lifting the button is down
     * @returns {'spill'|'down'|null} what happened, the worst of it
     */
    update(dt, lifting) {
        this.left += dt;
        let event = null;
        while (this.left >= STEP) {
            this.left -= STEP;
            const now = this.step(lifting);
            if (now === 'down') return now;
            event = now ?? event;
        }
        return event;
    }

    step(lifting) {
        this.time += STEP;
        for (const timer of ['calmFor', 'weakFor', 'lightFor', 'spillLock']) this[timer] = Math.max(0, this[timer] - STEP);
        this.shakes = this.shakes.filter((shake) => (shake.left -= STEP) > 0);
        this.slowBurn.left -= STEP;
        this.weight += ARM.heavier * STEP;

        if (this.lockedFor > 0) {
            this.lockedFor -= STEP;
            this.height *= 1 - STEP * 3;
            this.speed = 0;
            this.tire(0.5);
            return null;
        }

        this.muscle += ((lifting ? 1 : 0) - this.muscle) * Math.min(1, STEP / ARM.reaction);
        const strength = (1 - (ARM.tired / this.body.strength) * this.burn) * (this.weakFor > 0 ? 0.5 : 1) * (this.burn >= 1 ? ARM.empty : 1);
        const load = ARM.gravity * this.weight * (this.lightFor > 0 ? this.lightness : 1);
        const wobble = SHAKE.reduce((sum, [pace, size], i) => sum + size * Math.sin(this.time * pace + this.phases[i]), 0);
        const brake = this.speed < 0 ? 10 * Math.max(0, 1 - this.time / GENTLE) : 0;
        this.speed += (this.muscle * ARM.lift * strength - load + this.tremor * wobble - (ARM.drag + brake) * this.speed) * STEP;
        this.height += this.speed * STEP;
        this.tire(1);

        if (this.height > 1.4) {
            this.height = 1.4;
            this.speed = Math.min(0, this.speed);
        }
        this.low = this.height < DOWN ? this.low + STEP : 0;
        if (this.low > DOWN_FOR || this.height < DROPPED) return 'down';
        if ((this.height > 1 || Math.abs(this.speed) > SLOSH) && this.spillLock <= 0) {
            this.spillLock = 1;
            this.burn = Math.min(1, this.burn + 0.02);
            return 'spill';
        }
        return null;
    }

    tire(share) {
        const slow = this.slowBurn.left > 0 ? this.slowBurn.factor : 1;
        const light = this.lightFor > 0 ? 0.3 : 1;
        const off = 1 + ARM.off * Math.min(1.2, this.height ** 2);
        this.burn = clamp(this.burn + (ARM.burn / this.body.stamina) * this.weight * off * slow * light * share * STEP, 0, 1);
    }

    /** Back on the cord, as if nothing had happened. */
    rescue() {
        this.height = -0.2;
        this.speed = 0;
        this.low = 0;
        this.muscle = 0.45;
        this.spillLock = 1;
    }
}
