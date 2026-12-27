/**
 * What goes on behind the front tables: the painted hall is full, and since the keg is tapped people get up in it
 * here and there, far away and small, and raise a mug. When the hammer has hit, hats fly.
 */
import { rgb } from '../../render/palette.js';
import { view } from '../../render/view.js';
import { bayShifts, HALL } from '../../shared/tent/bays.js';
import { swayOffset } from '../../shared/tent/sway.js';

/** Rows of the painted crowd: the heads in front hide everything below `y`; `size` of a head there. */
export const ROWS = [
    { y: 88, size: 2, phase: 0, clothes: [[1, 1, 2], [2, 1, 1], [1, 2, 2]] },
    { y: 97, size: 3, phase: Math.PI, clothes: [[1, 1, 3], [3, 1, 1], [1, 2, 1]] },
    { y: 107, size: 3, phase: 0, clothes: [[2, 2, 3], [4, 1, 1], [1, 3, 2], [4, 3, 2]] }
];
const TOAST = 7;        // beats
const PER_BAY = 3;      // so many of them at once
const HATS = [[0, 3, 1], [4, 2, 1], [1, 2, 4], [3, 0, 1], [2, 2, 2], [5, 4, 1]];
const GRAVITY = 118;
const HAT = ['..kkk.w..', '.kccckw..', '.kccccw..', '.kbbbbk..', 'kddddddk.', '.kkkkkk..'];

const box = (ctx, colour, x, y, w, h) => {
    ctx.fillStyle = Array.isArray(colour) ? rgb(colour) : colour;
    ctx.fillRect(x, y, w, h);
};

/** Mugs in hands that are painted: [x, y, row 0 far to 2 near, does it sway]. */
const MUGS = [[44, 133, 2, false], [57, 111, 2, true], [34, 112, 1, true], [88, 108, 1, true], [28, 95, 0, true], [58, 97, 0, true], [105, 94, 0, true]];

/** Somebody who has got up, from behind the heads of the next row: small, and smaller. The mug has its own rows. */
const FIGURES = {
    3: ['......www', '......yyy', '......yyy', '.khhkkyyy', 'khhhhk.f.', 'kffffk.f.', 'kffffkcck', '.kffkkcck', 'kccccccck', 'kcdccdcck', 'kcdccdck.', 'kcccccck.', 'kddddddk.'],
    2: ['.....ww', '.....yy', '.khhkyy', '.kffk.f', '.kffkcc', 'kcccccc', 'kcdcdck', 'kccccck', 'kdddddk']
};
FIGURES[3].arm = 4;
FIGURES[2].arm = 2;

/** How far up somebody is, 0 to 1, in quarters: there are few pictures of it. */
export const upAt = (age, length = TOAST) => Math.min(4, Math.max(0, Math.round(Math.min(age, length - age) * 4))) / 4;

export default class Hall {
    constructor(random = Math.random) {
        this.random = random;
        this.reset();
    }

    reset() {
        this.toasts = [];   // { x, row, age, length, side, clothes }
        this.hats = [];     // { x, y, vx, vy, ground, colour, age }
        this.lastBar = null;
    }

    /** The left edge of every hall that can be seen, the painted one first. */
    get bays() { return [0, ...bayShifts()]; }

    toast(shift, { age = 0, length = TOAST } = {}) {
        const row = Math.floor(this.random() * ROWS.length);
        const x = shift + 5 + Math.floor(this.random() * (HALL - 14));
        if (x < view.left + 3 || x > view.right - 8) return;
        if (this.toasts.some((other) => Math.abs(other.x - x) < 9)) return;
        const { clothes } = ROWS[row];
        this.toasts.push({ x, row, age, length, side: this.random() < 0.5 ? -1 : 1, clothes: clothes[Math.floor(this.random() * clothes.length)] });
    }

    /** O'zapft is: half the tent gets up, and what they have on their heads goes up further. */
    cheer() {
        for (const shift of this.bays) {
            for (let i = 0; i < 9; i++) this.toast(shift, { age: -this.random() * 0.8, length: TOAST + 1 });
            for (let i = 0; i < 6; i++) this.throwHat(shift + 8 + this.random() * (HALL - 16), 96 + this.random() * 40, this.random() * 0.35);
        }
    }

    throwHat(x, ground, wait = 0) {
        this.hats.push({ x, y: ground, vx: (this.random() - 0.5) * 26, vy: -86 - this.random() * 36, ground, age: -wait, colour: HATS[Math.floor(this.random() * HATS.length)] });
    }

    update(dt, { beat = null, bpm = 170 } = {}) {
        this.toasts.forEach((toast) => { toast.age += (dt * bpm) / 60; });
        this.toasts = this.toasts.filter(({ age, length }) => age < length);
        for (const hat of this.hats) {
            hat.age += dt;
            if (hat.age < 0) continue;
            hat.x += hat.vx * dt;
            hat.y += hat.vy * dt;
            hat.vy += GRAVITY * dt;
        }
        this.hats = this.hats.filter(({ y, ground, vy }) => vy < 0 || y < ground); // somebody catches it, never the owner
        if (beat === null) return;
        const bar = Math.floor(beat / 3);
        if (bar === this.lastBar) return;
        this.lastBar = bar;
        for (const shift of this.bays) if (this.random() < 0.55 && this.toasts.filter(({ x }) => x >= shift && x < shift + HALL).length < PER_BAY) this.toast(shift);
    }

    /** Belongs to the painting, and is copied into the bays with it. */
    drawMugs(ctx, { beat = null, pulse = false, wild = false, time = 0 }) {
        MUGS.forEach(([left, top, row, sways], i) => {
            const x = left + (beat !== null && sways ? swayOffset(beat, 1, row === 1 ? Math.PI : 0) : 0);
            const y = top - (wild ? Math.floor(Math.abs(Math.sin(time * 8 + i * 2)) * 2.5) : pulse && beat === null ? 1 : 0);
            const [w, h] = [[3, 3], [3, 3], [4, 4]][row];
            box(ctx, [2, 1, 0], x - 1, y - 1, w + 2, h + 2);
            box(ctx, row ? [7, 5, 0] : [5, 3, 1], x, y, w, h);
            box(ctx, row ? [5, 3, 0] : [3, 2, 1], x + w - 1, y, 1, h);
            if (row) box(ctx, [5, 5, 5], x + w, y + 1, 1, 2);
            if (row > 1) box(ctx, [7, 7, 4], x + 1, y + 1, 1, 2);
            box(ctx, row ? [7, 7, 7] : [5, 5, 4], x - (row > 1 ? 1 : 0), y - 1, w + (row > 1 ? 1 : 0), 1);
        });
    }

    draw(ctx, beat = null) {
        for (const toast of this.toasts) this.drawToast(ctx, toast, beat);
    }

    drawToast(ctx, { x, row, age, length, side, clothes }, beat) {
        const { y, size, phase } = ROWS[row];
        const figure = FIGURES[size];
        const up = Math.round(upAt(age, length) * figure.length);
        if (up <= 0) return;
        const left = x + (beat === null ? 0 : swayOffset(beat, 1, phase));
        const cheers = up >= figure.length && age % 1 < 0.25; // once more, on the beat
        const colours = { c: clothes, d: clothes.map((v) => Math.max(0, v - 1)), h: [2, 1, 0], f: [size > 2 ? 6 : 5, size > 2 ? 4 : 3, size > 2 ? 2 : 1], y: [7, 5, 0], w: [7, 7, 6], k: [1, 0, 0] };
        figure.forEach((line, dy) => {
            const top = y - up + dy - (cheers && dy < figure.arm ? 1 : 0);
            if (top >= y) return; // whoever sits in front hides it
            for (let dx = 0; dx < line.length; dx++) {
                const colour = colours[line[dx]];
                if (colour) box(ctx, colour, left + (side > 0 ? dx : line.length - 1 - dx), top, 1, 1);
            }
        });
    }

    /** In front of everything that is in the hall. */
    drawHats(ctx) {
        for (const { x, y, colour, age } of this.hats) {
            if (age < 0) continue;
            const turn = Math.floor(age * 9) % 4; // the right way up, on its side, upside down, on the other side
            const colours = { k: [1, 0, 0], c: colour, b: [6, 5, 2], d: colour.map((v) => Math.max(0, v - 1)), w: [7, 7, 6] };
            const [px, py] = [Math.round(x) - 4, Math.round(y) - 3];
            HAT.forEach((line, dy) => {
                for (let dx = 0; dx < line.length; dx++) {
                    if (!colours[line[dx]]) continue;
                    const [u, v] = [[dx, dy], [HAT.length - dy, dx], [line.length - 1 - dx, HAT.length - 1 - dy], [dy, line.length - 1 - dx]][turn];
                    box(ctx, colours[line[dx]], px + u, py + v, 1, 1);
                }
            });
        }
    }
}
