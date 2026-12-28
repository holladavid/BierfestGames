// Station 2, the tin can alley: six of the cans that have been flattened behind the tent, made round again with a
// spoon, and three balls. The hand goes round and round, and the wider and faster the higher the pulse is. For every
// can that is still there one runs once round the dung heap (Runner.js). Two balls are enough if one knows where, and
// one is enough for whoever hits the middle one below right in the middle.

export const BALLS = 3;
export const CAN = { w: 18, h: 20 };        // px in the close-up; (0, 0) is the middle of the shelf, y goes up
/** Three below, two on top of them, one on top of those: [x, y of the middle, the two it stands on]. */
export const PYRAMID = [
    [-19, 10, []], [0, 10, []], [19, 10, []],
    [-9.5, 30, [0, 1]], [9.5, 30, [1, 2]],
    [0, 50, [3, 4]]
];
const BALL = 6;                 // px, its radius
const FLIES = 0.3;              // s
const CLATTERS = 0.6;           // s: whoever has thrown wants to see it
const LATE = 5;                 // s: then the ball goes off by itself
const NEXT = 0.35;              // s until the next ball is in the hand
const SHAKES = { calm: 13, wild: 40 };      // px to either side
const TURNS = { calm: 1.9, wild: 2.6 };     // rad/s more
/** The can that carries all the others, and how close to its middle a ball has to come. */
export const KEY = 1;
const EXACT = { x: 3.6, y: 6 };
const MIDDLE = { x: 0, y: 20 };             // round which the hand goes

export default class Alley {
    constructor({ random = Math.random, technique = 1 } = {}) {
        this.phases = [random() * 6, random() * 6];
        this.shaky = technique ** -0.4;
        this.angle = 0;
        this.stands = PYRAMID.map(() => true);
        this.balls = BALLS;
        this.ball = null;       // { x, y, age } on its way
        this.waits = 0.25;      // s until one can throw
        this.idle = 0;          // s that the ball has been in the hand
        this.age = 0;
        this.fell = [];         // [number of the can, when, dx]: for the picture
        this.pulse = 0;
        this.golden = false;    // with a ball to spare
        this.struck = false;    // all of them with one
        this.ends = null;       // s left of the last moment
        this.over = false;
    }

    get left() { return this.stands.filter(Boolean).length; }
    /** What the runner has to do for it. */
    get laps() { return this.over ? this.left : 0; }

    /** Whether there is still a heart to be won. */
    get hopes() { return this.left ? this.balls > (this.ball ? 0 : 1) : this.balls > 0; }

    /** Where the hand points. */
    get aim() {
        const wide = (SHAKES.calm + SHAKES.wild * this.pulse) * this.shaky;
        return { x: MIDDLE.x + Math.sin(this.angle + this.phases[0]) * wide, y: MIDDLE.y + Math.sin(this.angle * 1.62 + this.phases[1]) * wide * 0.62 };
    }

    /** @returns {string[]} 'throw', 'hit', 'thud', 'cleared', 'struck', 'enough' */
    update(dt, { freshA, pulse }) {
        const news = [];
        this.age += dt;
        this.pulse = pulse;
        if (this.ends !== null) {
            this.ends -= dt;
            this.over = this.ends <= 0;
            return news;
        }
        this.angle += (TURNS.calm + TURNS.wild * pulse) * this.shaky * dt;
        if (this.ball) {
            this.ball.age += dt;
            if (this.ball.age >= FLIES) this.lands(news);
            return news;
        }
        if (this.waits > 0) {
            this.waits = Math.max(0, this.waits - dt);
            return news;
        }
        this.idle += dt;
        if (!freshA && this.idle < LATE) return news;
        this.idle = 0;
        this.balls--;
        this.ball = { ...this.aim, age: 0 };
        news.push('throw');
        return news;
    }

    lands(news) {
        const { x, y } = this.ball;
        this.ball = null;
        this.waits = NEXT;
        const before = this.left;
        const [kx, ky] = PYRAMID[KEY];
        if (before === PYRAMID.length && Math.abs(x - kx) <= EXACT.x && Math.abs(y - ky) <= EXACT.y) {
            this.struck = true;
            PYRAMID.forEach(([cx], i) => this.falls(i, Math.sign(cx - x) || (i % 2 ? 1 : -1)));
        }
        PYRAMID.forEach(([cx, cy], i) => {
            if (this.stands[i] && Math.abs(x - cx) < CAN.w / 2 + BALL * 0.5 && Math.abs(y - cy) < CAN.h / 2 + BALL * 0.5) this.falls(i, Math.sign(cx - x) || 1);
        });
        for (const [i, [cx, , on]] of PYRAMID.entries()) if (this.stands[i] && on.some((below) => !this.stands[below])) this.falls(i, Math.sign(cx - x) || 1); // nothing to stand on
        news.push(this.left < before ? 'hit' : 'thud');
        if (this.left && this.balls) return;
        this.ends = CLATTERS;
        this.golden = !this.left && this.balls > 0;
        news.push(this.struck ? 'struck' : this.left ? 'enough' : 'cleared');
    }

    falls(i, dx) {
        this.stands[i] = false;
        this.fell.push([i, this.age, dx]);
    }
}
