import { rgb } from '../../render/palette.js';
import { STAGE, view } from '../../render/view.js';
import { bayShifts, HALL } from '../../shared/tent/bays.js';
import { swayOffset } from '../../shared/tent/sway.js';

// The painted tent of the opening ceremony in other light. It has fifteen colours, and light on
// an ST is a change of palette: every colour has a warm, a bright and a dark sister, and
// where one light ends and the next begins the two are dithered into each other.

/** The colours of the painting (as in the file), and their sisters in 9-bit. */
const COLOURS = [
    // painted            warm       bright     dark
    [[7, 3, 3], [0, 0, 0], [1, 0, 0], [0, 0, 0]],
    [[54, 18, 1], [2, 1, 0], [3, 1, 0], [1, 0, 0]],
    [[42, 16, 5], [2, 1, 0], [2, 1, 0], [1, 0, 0]],
    [[43, 42, 42], [2, 1, 1], [3, 2, 1], [1, 1, 1]],
    [[20, 25, 33], [1, 1, 1], [2, 1, 1], [0, 0, 1]],
    [[113, 54, 16], [5, 2, 0], [6, 3, 1], [2, 1, 0]],
    [[83, 39, 14], [3, 2, 0], [5, 2, 0], [2, 1, 0]],
    [[142, 117, 83], [6, 5, 3], [7, 6, 4], [3, 2, 2]],
    [[140, 65, 25], [6, 3, 1], [7, 4, 1], [3, 1, 0]],
    [[109, 98, 75], [5, 4, 3], [6, 5, 3], [2, 2, 2]],
    [[137, 68, 24], [6, 3, 0], [7, 4, 1], [3, 1, 0]],
    [[73, 132, 192], [3, 5, 6], [4, 6, 7], [1, 2, 3]],
    [[107, 76, 45], [5, 3, 1], [6, 4, 2], [2, 1, 1]],
    [[37, 55, 79], [2, 2, 2], [3, 3, 3], [1, 1, 2]],
    [[187, 206, 223], [7, 7, 6], [7, 7, 7], [3, 4, 4]]
];
const LIGHTS = { plain: 0, warm: 1, bright: 2, dark: 3 };
const LAMPS = [[36, 62], [88, 58]];     // under the wrought-iron rings
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dither = (x, y) => BAYER[(y & 3) * 4 + (x & 3)] / 16;
/** 1 in the middle of a circle, 0 at its rim and outside. */
const glow = (x, y, [cx, cy], r) => Math.max(0, 1 - Math.hypot(x - cx, (y - cy) * 1.15) / r);

/** What light falls on (x, y) in each mood; `f` makes the lamps a little smaller, for a flicker. */
const MOODS = {
    calm: (x, y, f) => (LAMPS.some((lamp) => glow(x, y, lamp, 56 - f) * 1.5 > dither(x, y)) ? 'warm' : 'plain'),
    hush: (x, y, f) => (LAMPS.some((lamp) => glow(x, y, lamp, 34 - f) * 1.2 > dither(x, y)) ? 'plain' : 'dark'),
    party: (x, y, f) => {
        if (LAMPS.some((lamp) => glow(x, y, lamp, 58 - f) * 1.6 > dither(x, y) + 0.1)) return 'bright';
        return glow(x, y, [56, 96], 150) * 2.4 > dither(x, y) ? 'warm' : 'plain';
    },
    warm: () => 'warm'
};
const FLICKER = 3;

/** Rows of the painted crowd that lean against each other: [top, height, amplitude, phase]. */
const ROWS = [[76, 9, 1, 0], [85, 8, 1, Math.PI], [93, 9, 1, 0], [102, 11, 1, Math.PI]];

export default class Painting {
    constructor() {
        this.source = null;
        this.sheets = {};
    }

    /** All lights at once, so that nothing has to be painted when they go on. */
    prepare(image) {
        if (!image || image === this.source || typeof document === 'undefined') return;
        this.source = image;
        const { width, height } = STAGE;
        const canvas = () => Object.assign(document.createElement('canvas'), { width, height });
        const first = canvas();
        const ctx = first.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(image, 0, 0, width, height);
        const { data } = ctx.getImageData(0, 0, width, height);
        const known = new Map(COLOURS.map(([[r, g, b]], i) => [(r << 16) | (g << 8) | b, i]));
        const index = new Uint8Array(width * height);
        for (let i = 0; i < index.length; i++) index[i] = known.get((data[i * 4] << 16) | (data[i * 4 + 1] << 8) | data[i * 4 + 2]) ?? 0;
        const tones = COLOURS.map(([painted, ...sisters]) => [painted, ...sisters.map((c) => c.map((v) => Math.round((v / 7) * 255)))]);

        for (const [mood, light] of Object.entries(MOODS)) {
            this.sheets[mood] = [0, FLICKER].map((f) => {
                if (f && light.length < 3) return null;
                const sheet = canvas();
                const target = sheet.getContext('2d');
                const picture = target.createImageData(width, height);
                for (let y = 0, i = 0; y < height; y++) {
                    for (let x = 0; x < width; x++, i++) {
                        picture.data.set(tones[index[i]][LIGHTS[light(x, y, f)]], i * 4);
                        picture.data[i * 4 + 3] = 255;
                    }
                }
                target.putImageData(picture, 0, 0);
                return sheet;
            });
        }
    }

    sheet(mood, flicker = false) {
        const sheets = this.sheets[mood];
        return sheets?.[flicker ? 1 : 0] ?? sheets?.[0] ?? null;
    }

    /**
     * mood 'calm' | 'hush' | 'party'; beat: the waltz, once the painted guests sway to it as well.
     * Returns false if there is no picture.
     */
    draw(ctx, { mood, time, beat = null }) {
        const flicker = Math.sin(time * 5) + Math.sin(time * 7.3) > 1.2;
        const sheet = this.sheet(mood, flicker);
        if (!sheet) return false;
        ctx.drawImage(sheet, 0, 0);
        if (beat === null) return true;
        for (const [top, h, amplitude, phase] of ROWS) {
            const dx = swayOffset(beat, amplitude, phase);
            if (dx) ctx.drawImage(sheet, 0, top, HALL, h, dx, top, HALL, h);
        }
        return true;
    }

    /** A spotlight: the painting in warm light, row by row between two slanted edges. */
    beam(ctx, topX, topW, botX, botW, botY) {
        const sheet = this.sheet('warm');
        if (!sheet) return;
        const from = 23;
        for (let y = from; y < botY; y += 2) {
            const p = y / botY;
            const half = (topW + (botW - topW) * p) / 2;
            const middle = topX + (botX - topX) * p;
            const x = Math.max(0, Math.round(middle - half));
            const w = Math.min(STAGE.width, Math.round(middle + half)) - x;
            if (w > 0) ctx.drawImage(sheet, x, y, w, 2, x, y, w, 2);
        }
    }
}

/** Smoke of grilled chicken under the roof: loose dots that drift, in the hall and in its bays. */
export function drawSmoke(ctx, time, party) {
    const colour = rgb(party ? [6, 5, 3] : [4, 4, 3]);
    const step = Math.floor(time * 6) / 6;
    ctx.fillStyle = colour;
    for (const shift of [0, ...bayShifts()]) {
        for (let i = 0; i < 5; i++) {
            const x0 = Math.floor((i * 31 + step * (3 + (i % 3))) % 120) - 24;
            const y0 = 61 + ((i * 7) % 13);
            for (let y = 0; y < 5; y++) {
                const from = [6, 2, 0, 3, 9][y];
                for (let x = from; x < 34 - from; x++) {
                    const [px, py] = [x0 + x, y0 + y];
                    if (px < 0 || px >= HALL || (px + py * 2) % 5) continue;
                    if (px + shift >= view.left && px + shift < view.right) ctx.fillRect(px + shift, py, 1, 1);
                }
            }
        }
    }
}
