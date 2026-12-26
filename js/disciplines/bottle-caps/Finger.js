import { bodyAt } from '../../shared/promille.js';

/**
 * The finger that flicks, without a picture or a sound: the hand sways over the edge of the table until
 * A is held down; that is the direction. From then on the finger is bent, further and further, and
 * letting go is the strength. Bent for too long it slips off. While the cap slides there is breath for
 * a few puffs, and the sooner they come, the further they carry.
 */
const SWAY = { reach: 0.36, lap: 2.8 };  // rad to either side, s there and back
const TREMOR = 0.012;                    // rad that nobody can help
const DIZZY = 0.1;                       // rad more, for whoever has no technique left
const BENDS = 1.2;                       // s until the finger is bent all the way
const FARTHEST = 2;                      // m, with a finger like that
const HOLDS = 0.45;                      // s that it can be kept there
const SLIP = { metres: 0.3, aside: 0.2 };
const PUFF = { breath: 0.2, push: 0.1, pause: 0.12 };

export default class Finger {
    constructor(promille = 0, random = Math.random) {
        this.clumsy = 1 - bodyAt(promille).technique;
        this.random = random;
        this.ready();
    }

    /** For the next cap. */
    ready() {
        this.time = this.random() * SWAY.lap;
        this.locked = null;     // the direction, once A is down
        this.bent = 0;          // 0 to 1
        this.held = 0;          // s
        this.breath = 1;
        this.wait = 0;          // s until the next puff
    }

    /** Where it points now, in radians. */
    get angle() {
        const { time, clumsy } = this;
        const shakes = Math.sin(time * 9.1) * TREMOR + Math.sin(time * 3.7 + 1) * DIZZY * clumsy + Math.sin(time * 7.3) * DIZZY * 0.35 * clumsy;
        return (this.locked ?? SWAY.reach * Math.sin((time / SWAY.lap) * Math.PI * 2)) + shakes;
    }

    /** How far it would go on dry wood, in metres. */
    get metres() { return this.bent * FARTHEST; }
    /** 0 to 1: how close it is to slipping off. */
    get strain() { return Math.max(0, (this.held - BENDS) / HOLDS); }

    /**
     * @param {boolean} pressed is A down?
     * @returns {{angle: number, metres: number, slipped: boolean}|null} the flick, the moment it happens
     */
    aim(dt, pressed) {
        this.time += dt;
        if (this.locked === null) {
            if (pressed) this.locked = SWAY.reach * Math.sin((this.time / SWAY.lap) * Math.PI * 2);
            return null;
        }
        if (!pressed) return { angle: this.angle, metres: this.metres, slipped: false };
        this.held += dt;
        this.bent = Math.min(1, this.held / BENDS);
        if (this.strain < 1) return null;
        return { angle: this.angle + (this.random() < 0.5 ? -1 : 1) * SLIP.aside, metres: SLIP.metres, slipped: true };
    }

    /** While it slides. Returns what a puff adds, in m/s, or 0. */
    puff(dt, blows) {
        this.time += dt;
        this.wait = Math.max(0, this.wait - dt);
        if (!blows || this.wait > 0 || this.breath < PUFF.breath - 1e-6) return 0;
        this.wait = PUFF.pause;
        this.breath = Math.max(0, this.breath - PUFF.breath);
        return PUFF.push;
    }
}
