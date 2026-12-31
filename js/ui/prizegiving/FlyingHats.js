import { rgb } from '../../render/palette.js';
import { view } from '../../render/view.js';
import { stamp } from '../../shared/tent/pixelMaps.js';

const HAT = ['..kkk.w..', '.kccckw..', '.kccccw..', '.kbbbbk..', 'kddddddk.', '.kkkkkk..'];
const UPSIDE_DOWN = [...HAT].reverse();
const COLOURS = [[0, 3, 1], [4, 2, 1], [1, 2, 4], [3, 0, 1], [2, 2, 2], [5, 4, 1]].map((c) => ({
    k: '#000000', w: rgb([7, 7, 6]), c: rgb(c), b: rgb([6, 4, 0]), d: rgb(c.map((v) => Math.max(0, v - 1)))
}));
const EVERY = 24;        // px
const GRAVITY = 170;
const GROUND = 178;      // behind the first row: whoever catches one keeps it

/** What the first row has on its heads, when there is something to be glad about. */
export default class FlyingHats {
    constructor(random = Math.random) {
        this.random = random;
        this.reset();
    }

    reset() { this.hats = []; }

    fly() {
        for (let x = view.left + 12; x < view.right; x += EVERY) {
            this.hats.push({
                x: x + this.random() * 10, y: GROUND, vx: (this.random() - 0.5) * 34, vy: -150 - this.random() * 60,
                wait: this.random() * 0.18, colours: COLOURS[Math.floor(this.random() * COLOURS.length)], age: 0
            });
        }
    }

    update(dt) {
        for (const hat of this.hats) {
            hat.wait -= dt;
            if (hat.wait > 0) continue;
            hat.age += dt;
            hat.x += hat.vx * dt;
            hat.y += hat.vy * dt;
            hat.vy += GRAVITY * dt;
        }
        this.hats = this.hats.filter(({ y, vy }) => y <= GROUND || vy < 0);
    }

    draw(ctx) {
        for (const { x, y, wait, age, colours } of this.hats) {
            if (wait > 0) continue;
            const turn = Math.floor(age * 6) % 4;
            stamp(ctx, turn === 2 ? UPSIDE_DOWN : HAT, Math.round(x) - 4, Math.round(y) - 3, colours, turn === 1);
        }
    }
}
