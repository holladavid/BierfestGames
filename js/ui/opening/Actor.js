import { athleteSheet } from '../../shared/athlete/sheet.js';
import { describe } from '../../shared/athlete/sideSheet.js';

const [CELL, FOOT_X, FOOT_Y] = [48, 24, 47];
export const BLUSHES = 2; // steps from pale to red

/** One of the leads on the stage (leads.js): which pose, since when, and drawn in the light of the moment. */
export default class Actor {
    constructor({ look, poses, draw, tags }) {
        this.poses = poses;
        this.tags = new Map(tags.map(([name, from, to]) => [name, [from, to]]));
        this.data = describe(poses, tags);
        this.jobs = Array.from({ length: BLUSHES + 1 }, (_, blush) => ({
            look: { ...look, id: `${look.id}-${blush}`, blush }, job: { poses, draw, data: this.data }
        }));
        this.play(tags[0][0]);
    }

    /** `once`: the last picture stays; `loop`: which one it goes back to. Playing what is on already changes nothing. */
    play(name, { once = false, loop = 0 } = {}) {
        if (this.name === name) return;
        const [first, last] = this.tags.get(name);
        Object.assign(this, { name, once, last, again: Math.min(last, first + loop), at: first, age: 0 });
    }

    update(dt) {
        this.age += dt * 1000;
        while (this.age >= this.poses[this.at].ms) {
            if (this.once && this.at === this.last) return;
            this.age -= this.poses[this.at].ms;
            this.at = this.at < this.last ? this.at + 1 : this.again;
        }
    }

    get pose() { return this.poses[this.at].name; }

    /** (x, y) is the middle of the feet. `blush`: 0 to 1. */
    draw(ctx, x, y, { flip = false, blush = 0 } = {}) {
        const { look, job } = this.jobs[blush > 0.65 ? 2 : blush > 0.25 ? 1 : 0];
        const { image, data } = athleteSheet(look, job);
        const { x: sx, y: sy } = data.frames[this.pose].frame;
        ctx.save();
        ctx.translate(Math.round(x), Math.round(y) - FOOT_Y);
        if (flip) ctx.scale(-1, 1);
        ctx.drawImage(image, sx, sy, CELL, CELL, -FOOT_X, 0, CELL, CELL);
        ctx.restore();
    }
}
