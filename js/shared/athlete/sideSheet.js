// The side view: twelve poses per figure, laid out as a 4 x 3 sheet of 48 px cells.
// It runs, climbs, swings a mallet and raises a mug. Used by the intro, as are the six poses of
// the waitress, who has her hands full of something else.

import { CELL, createCell, fillRect, line, outline, px } from './pixels.js';
import { SIDE_QUIRKS } from './sideQuirks.js';

// Palette slots. What colour each one has depends on the figure, see paletteFor().
export const S = {
    OUTLINE: 1, WHITE: 2, GREY: 3, BEER: 4, AMBER: 5, WOOD: 6, WOOD_DARK: 7,
    SKIN: 8, SKIN_SHADE: 9, HAIR: 10, HAIR_SHADE: 11, TOP: 12, TOP_SHADE: 13,
    LEGWEAR: 14, LEGWEAR_SHADE: 15, STRAP: 16, HAT: 17, HAT_SHADE: 18,
    APRON: 19, APRON_SHADE: 20, ACCENT: 21, SOCKS: 22, LIPS: 23, LEAF: 24,
    X1: 25, X2: 26, X3: 27, X4: 28, X5: 29, // different for each figure, see sideQuirks.js
    DRINK: 30, DRINK_DEEP: 31 // what is in a mug: not the same every day (sheet.js)
};

export function paletteFor(look) {
    const none = [[0, 0, 0], [0, 0, 0]];
    const legwear = look.legwear || none;
    const hat = look.hatColor || none;
    const apron = look.apron || none;
    const own = (look.side ?? SIDE_QUIRKS[look.id])?.colours ?? [];
    return [
        null, [0, 0, 0], [7, 7, 7], [5, 5, 5], [7, 6, 1], [7, 3, 0], [4, 2, 0], [2, 1, 0],
        look.skin.base, look.skin.shade, look.hair[0], look.hair[1], look.top[0], look.top[1],
        legwear[0], legwear[1], look.strap || none[0], hat[0], hat[1],
        apron[0], apron[1], look.accent, look.socks, [6, 0, 1], [0, 4, 1],
        ...Array.from({ length: 5 }, (_, i) => own[i] ?? null), [7, 6, 1], [7, 3, 0]
    ];
}

// --- Hair, faces, hats -----------------------------------------------------
// (hx, hy) is the middle of the 7 x 7 face, which looks to the right.

const HAIR_STYLES = {
    short(b, hx, hy) {
        fillRect(b, hx - 4, hy - 4, 3, 3, S.HAIR);
        px(b, hx - 4, hy - 1, S.HAIR);
    },
    bald(b, hx, hy) {
        fillRect(b, hx - 2, hy - 4, 5, 1, S.SKIN);
        px(b, hx, hy - 4, S.WHITE); // the shine
        fillRect(b, hx - 4, hy - 1, 2, 3, S.HAIR);
    },
    curls(b, hx, hy) {
        fillRect(b, hx - 4, hy - 6, 8, 3, S.HAIR);
        fillRect(b, hx - 6, hy - 4, 4, 5, S.HAIR);
        [[-3, -7], [0, -7], [2, -7], [-7, -2], [-7, 0], [4, -5], [-5, 1]]
            .forEach(([dx, dy]) => px(b, hx + dx, hy + dy, S.HAIR));
        [[-2, -5], [1, -4], [-4, -2], [-5, 0]].forEach(([dx, dy]) => px(b, hx + dx, hy + dy, S.HAIR_SHADE));
    },
    long(b, hx, hy) {
        fillRect(b, hx - 4, hy - 5, 7, 3, S.HAIR);
        fillRect(b, hx - 5, hy - 4, 3, 10, S.HAIR);
        fillRect(b, hx - 4, hy - 1, 1, 6, S.HAIR_SHADE);
    },
    mohawk(b, hx, hy) {
        fillRect(b, hx - 3, hy - 3, 5, 1, S.SKIN_SHADE);
        fillRect(b, hx - 4, hy - 6, 8, 3, S.HAIR);
        fillRect(b, hx - 5, hy - 5, 2, 6, S.HAIR);
        [[-6, -7], [-4, -9], [-2, -11], [0, -11], [2, -9], [4, -7]].forEach(([dx, dy]) => line(b, hx + dx, hy + dy, hx + dx / 2, hy - 5, 1, S.HAIR));
        [[-7, -3], [-3, -8], [1, -9]].forEach(([dx, dy]) => px(b, hx + dx, hy + dy, S.HAIR_SHADE));
    },
    braids(b, hx, hy, sway) {
        fillRect(b, hx - 4, hy - 5, 7, 2, S.HAIR);
        fillRect(b, hx - 4, hy - 3, 2, 5, S.HAIR);
        fillRect(b, hx - 1, hy - 3, 4, 1, S.HAIR);
        for (let i = 0; i < 11; i++) { // a long plait that stands clear of the back
            const x = hx - 6 - Math.floor(i / 3) + (i > 5 ? sway : 0);
            fillRect(b, x + (i % 3 === 1 ? 1 : 0), hy + i, i % 3 === 2 ? 2 : 3, 1, i % 3 === 2 ? S.HAIR_SHADE : S.HAIR);
        }
        fillRect(b, hx - 9 + sway, hy + 11, 3, 2, S.ACCENT);
    },
    bun(b, hx, hy) {
        fillRect(b, hx - 4, hy - 5, 7, 2, S.HAIR);
        fillRect(b, hx - 4, hy - 3, 2, 4, S.HAIR);
        fillRect(b, hx, hy - 3, 3, 1, S.HAIR);
        fillRect(b, hx - 6, hy - 9, 5, 4, S.HAIR);
        fillRect(b, hx - 5, hy - 10, 3, 6, S.HAIR);
        px(b, hx - 5, hy - 8, S.HAIR_SHADE);
        fillRect(b, hx - 4, hy - 5, 3, 1, S.ACCENT);
    },
    loose(b, hx, hy, sway) {
        fillRect(b, hx - 4, hy - 5, 8, 2, S.HAIR);
        fillRect(b, hx - 5, hy - 4, 3, 9, S.HAIR);
        fillRect(b, hx - 7, hy, 4, 7, S.HAIR);
        fillRect(b, hx - 7 + sway, hy + 7, 3, 3, S.HAIR);
        fillRect(b, hx, hy - 3, 3, 1, S.HAIR);
        fillRect(b, hx - 4, hy, 1, 7, S.HAIR_SHADE);
    },
    palm(b, hx, hy, sway) { // a fountain on top of the head
        fillRect(b, hx - 4, hy - 5, 7, 2, S.HAIR);
        fillRect(b, hx - 4, hy - 3, 2, 4, S.HAIR);
        fillRect(b, hx - 4, hy - 3, 8, 1, S.ACCENT); // sweatband
        fillRect(b, hx - 2, hy - 10, 3, 5, S.HAIR);
        fillRect(b, hx - 2, hy - 7, 3, 1, S.ACCENT);
        fillRect(b, hx - 6 + sway, hy - 12, 11, 2, S.HAIR);
        fillRect(b, hx - 8 + sway, hy - 11, 3, 4, S.HAIR);
        fillRect(b, hx + 4 + sway, hy - 11, 3, 3, S.HAIR);
        px(b, hx - 4 + sway, hy - 11, S.HAIR_SHADE);
        px(b, hx + 2 + sway, hy - 11, S.HAIR_SHADE);
    },
    bob(b, hx, hy) {
        fillRect(b, hx - 4, hy - 6, 8, 3, S.HAIR);
        fillRect(b, hx - 5, hy - 4, 4, 8, S.HAIR);
        fillRect(b, hx - 1, hy - 3, 5, 1, S.HAIR);
        px(b, hx - 1, hy + 3, S.HAIR);
        fillRect(b, hx - 3, hy - 2, 1, 5, S.HAIR_SHADE);
    },
    afro(b, hx, hy) {
        for (let dy = -7; dy <= 6; dy++) {
            for (let dx = -7; dx <= 6; dx++) {
                if (dx * dx + dy * dy <= 42) px(b, hx - 2 + dx, hy - 3 + dy, (dx + dy) % 5 ? S.HAIR : S.HAIR_SHADE);
            }
        }
        fillRect(b, hx - 1, hy - 2, 5, 6, S.SKIN);
        fillRect(b, hx - 1, hy, 1, 3, S.SKIN_SHADE);
    },
    tucked(b, hx, hy) { // under a headscarf
        fillRect(b, hx - 4, hy - 3, 2, 4, S.HAIR);
    },
    curlers(b, hx, hy) {
        fillRect(b, hx - 4, hy - 5, 8, 3, S.HAIR);
        fillRect(b, hx - 4, hy - 3, 2, 5, S.HAIR);
        [[-3, -9], [1, -8], [-8, -7], [-8, -2]].forEach(([dx, dy]) => {
            fillRect(b, hx + dx, hy + dy, 4, 4, S.ACCENT);
            fillRect(b, hx + dx + 1, hy + dy + 1, 1, 2, S.HAIR);
        });
        px(b, hx - 1, hy - 4, S.HAIR_SHADE);
    }
};

export const HATS = {
    alpine(b, hx, top) {
        fillRect(b, hx - 6, top, 13, 2, S.HAT_SHADE);
        fillRect(b, hx - 4, top - 4, 8, 4, S.HAT);
        fillRect(b, hx - 3, top - 5, 5, 1, S.HAT);
        fillRect(b, hx - 4, top - 1, 8, 1, S.HAT_SHADE);
        line(b, hx - 3, top - 2, hx - 6, top - 7, 1, S.GREY);
        px(b, hx - 5, top - 6, S.WHITE);
        px(b, hx - 7, top - 6, S.GREY);
    },
    cabbage(b, hx, top) {
        fillRect(b, hx - 3, top - 6, 6, 1, S.HAT);
        fillRect(b, hx - 5, top - 5, 10, 5, S.HAT);
        [[-7, 0, 4, 3], [-3, 1, 4, 2], [1, 0, 3, 2], [4, 0, 3, 2]].forEach(([dx, dy, w, h]) => fillRect(b, hx + dx, top + dy, w, h, S.HAT));
        [[-3, -4], [0, -5], [3, -4]].forEach(([dx, dy]) => fillRect(b, hx + dx, top + dy, 1, 4, S.WHITE));
        [[-5, 1], [-1, 0], [2, 1], [-2, -2], [4, -2]].forEach(([dx, dy]) => px(b, hx + dx, top + dy, S.HAT_SHADE));
        fillRect(b, hx + 1, top - 7, 3, 1, S.AMBER); // somebody lives there
    },
    tall(b, hx, top) {
        fillRect(b, hx - 7, top + 1, 15, 1, S.HAT_SHADE);
        fillRect(b, hx - 4, top - 7, 8, 8, S.HAT);
        fillRect(b, hx - 4, top - 2, 8, 2, S.ACCENT);
        px(b, hx - 3, top - 6, S.GREY);
    },
    fleece(b, hx, top) { // a whole sheep, but for the legs
        fillRect(b, hx - 5, top - 5, 10, 7, S.WHITE);
        fillRect(b, hx - 6, top - 3, 12, 4, S.WHITE);
        [[-4, -4], [-1, -5], [2, -3], [-3, -1], [1, 0], [4, -1], [-5, 1]].forEach(([dx, dy]) => px(b, hx + dx, top + dy, S.GREY));
        [[-6, 2], [-3, 2], [0, 2], [3, 2], [5, 2]].forEach(([dx, dy]) => px(b, hx + dx, top + dy, S.WHITE));
    },
    headband(b, hx, top) {
        fillRect(b, hx - 5, top + 2, 9, 1, S.ACCENT);
        fillRect(b, hx - 6, top + 3, 2, 3, S.ACCENT);
    },
    wreath(b, hx, top) {
        const flowers = [S.WHITE, S.LEAF, S.ACCENT, S.LEAF, S.LIPS, S.LEAF, S.WHITE, S.LEAF, S.ACCENT];
        flowers.forEach((color, i) => {
            px(b, hx - 4 + i, top + 1, color);
            px(b, hx - 4 + i, top, i % 2 ? S.LEAF : color);
        });
    },
    scarf(b, hx, top, sway) {
        fillRect(b, hx - 4, top, 8, 3, S.HAT);
        fillRect(b, hx - 3, top - 1, 6, 1, S.HAT);
        fillRect(b, hx - 4, top + 3, 3, 4, S.HAT);
        fillRect(b, hx - 7 + sway, top + 6, 3, 3, S.HAT);
        [[-2, 0], [1, 1], [-3, 4], [-6, 7]].forEach(([dx, dy]) => px(b, hx + dx, top + dy, S.ACCENT));
        fillRect(b, hx + 1, top + 3, 3, 1, S.HAIR); // fringe
    }
};

export function drawHead(b, hx, hy, look, hatTilt, sway) {
    const dirndl = look.body === 'dirndl';
    fillRect(b, hx - 1, hy + 3, 3, 2, S.SKIN_SHADE); // neck
    fillRect(b, hx - 3, hy - 3, 7, 7, S.SKIN);
    fillRect(b, hx - 3, hy - 1, 2, 4, S.SKIN_SHADE);
    HAIR_STYLES[look.style](b, hx, hy, sway);

    px(b, hx + 4, hy, S.SKIN);           // nose
    px(b, hx + 3, hy + 1, S.SKIN_SHADE);
    px(b, hx + 2, hy - 1, S.OUTLINE);    // eye
    if (look.eyes === 'shut' || look.eyes === 'lids') px(b, hx + 1, hy - 1, look.eyes === 'shut' ? S.OUTLINE : S.SKIN_SHADE);
    const mouth = dirndl ? S.LIPS : S.WOOD_DARK;
    px(b, hx + 2, hy + 2, mouth);
    px(b, hx + 3, hy + 2, mouth);
    if (dirndl) px(b, hx + 1, hy + 1, S.LIPS); // rosy cheek
    if (look.mouth === 'puffed') fillRect(b, hx, hy + 1, 2, 2, S.LIPS);
    if (look.mouth === 'grin' || look.mouth === 'gap') px(b, hx + 3, hy + 2, S.WHITE);
    if (look.skin.base[0] < 6) px(b, hx + 1, hy - 1, S.WHITE); // keeps the eye visible

    if (look.beard === 'full') {
        fillRect(b, hx - 1, hy + 2, 6, 2, S.HAIR);
        fillRect(b, hx, hy + 4, 5, 2, S.HAIR);
        fillRect(b, hx + 1, hy + 6, 3, 1, S.HAIR);
        fillRect(b, hx + 2, hy + 1, 3, 1, S.HAIR);
        px(b, hx - 1, hy + 2, S.HAIR_SHADE);
        px(b, hx + 3, hy + 2, S.OUTLINE);
    } else if (look.beard === 'moustache') {
        fillRect(b, hx + 1, hy + 1, 4, 1, S.HAIR);
        px(b, hx + 1, hy + 2, S.HAIR);
        px(b, hx + 4, hy + 2, S.HAIR);
    }
    if (look.glasses === 'thick') { // the bottom of a bottle, and the arm to the ear
        fillRect(b, hx + 1, hy - 2, 3, 3, S.WHITE);
        fillRect(b, hx + 2, hy - 1, 2, 1, S.OUTLINE);
        fillRect(b, hx - 1, hy - 1, 2, 1, S.GREY);
    } else if (look.glasses === 'shades') {
        fillRect(b, hx - 2, hy - 2, 6, 1, S.OUTLINE);
        fillRect(b, hx + 1, hy - 1, 3, 2, S.OUTLINE);
        px(b, hx + 1, hy - 1, S.GREY);
    } else if (look.glasses === 'heart') {
        fillRect(b, hx - 1, hy - 1, 5, 1, S.LIPS);
        [[1, -2], [3, -2], [2, 0]].forEach(([dx, dy]) => px(b, hx + dx, hy + dy, S.LIPS));
        px(b, hx + 2, hy - 1, S.OUTLINE);
    }
    if (look.hat) HATS[look.hat](b, hx, hy - 5 + hatTilt, sway);
}

// --- Bodies ----------------------------------------------------------------

export const lederhosen = {
    leg(b, look, [hipX, hipY, kneeX, kneeY, footX, footY]) {
        line(b, hipX, hipY, kneeX, kneeY, 3, S.LEGWEAR);
        px(b, hipX - 1, hipY + 1, S.LEGWEAR_SHADE);
        px(b, kneeX - 1, kneeY - 1, S.LEGWEAR_SHADE);
        line(b, kneeX, kneeY, footX, footY - 2, 3, S.SOCKS); // Loferl sock
        fillRect(b, kneeX - 1, kneeY - 1, 2, 2, S.SKIN);     // bare knee
        fillRect(b, footX - 2, footY - 2, 5, 3, S.OUTLINE);  // boot, sole on footY
        px(b, footX + 3, footY - 1, S.OUTLINE);
        px(b, footX + 3, footY, S.OUTLINE);
    },

    torso(b, look, cx, oy) {
        const tx = cx - 4;
        const ty = 23 + oy;
        if (look.shirt === 'check') {
            for (let dy = 0; dy < 9; dy++) {
                for (let dx = 0; dx < 9; dx++) px(b, tx + dx, ty + dy, (dx + dy) % 2 === 0 ? S.TOP : S.WHITE);
            }
        } else {
            fillRect(b, tx, ty, 9, 9, S.TOP);
            fillRect(b, tx, ty + 1, 2, 7, S.TOP_SHADE);
        }
        if (look.shirt === 'jacket') {
            fillRect(b, tx + 5, ty, 3, 3, S.WHITE);
            fillRect(b, tx + 6, ty + 3, 1, 2, S.WHITE);
            px(b, tx + 4, ty + 3, S.BEER);
            px(b, tx + 4, ty + 6, S.BEER);
        } else {
            fillRect(b, tx + 2, ty, 1, 9, S.STRAP);
            fillRect(b, tx + 6, ty, 1, 9, S.STRAP);
            fillRect(b, tx + 2, ty + 3, 5, 1, S.STRAP);
            px(b, tx + 4, ty + 3, S.BEER);
        }
        fillRect(b, tx, ty + 8, 9, 6, S.LEGWEAR);
        fillRect(b, tx, ty + 9, 2, 5, S.LEGWEAR_SHADE);
        fillRect(b, tx, ty + 8, 9, 1, S.LEGWEAR_SHADE);
        px(b, tx + 4, ty + 8, S.BEER);
    },

    arm(b, look, [sx, sy, ex, ey, hx, hy]) {
        const check = look.shirt === 'check';
        line(b, sx, sy, ex, ey, 3, check ? S.WHITE : S.TOP);
        px(b, sx, sy, check ? S.TOP : S.TOP_SHADE);
        px(b, ex, ey, check ? S.TOP : S.TOP_SHADE);
        line(b, ex, ey, hx, hy, 2, S.SKIN);
        fillRect(b, hx - 1, hy - 1, 3, 3, S.SKIN);
        px(b, hx - 1, hy + 1, S.SKIN_SHADE);
    }
};

export const dirndl = {
    leg(b, look, [hipX, hipY, kneeX, kneeY, footX, footY]) {
        line(b, hipX, hipY, kneeX, kneeY, 2, S.SOCKS);
        line(b, kneeX, kneeY, footX, footY - 2, 2, S.SOCKS);
        fillRect(b, footX - 2, footY - 1, 5, 2, S.OUTLINE);
        px(b, footX - 1, footY - 2, S.OUTLINE);
        px(b, footX + 3, footY, S.OUTLINE);
    },

    torso(b, look, cx, oy) {
        const ty = 23 + oy;
        fillRect(b, cx - 3, ty, 7, 3, S.WHITE);      // blouse
        fillRect(b, cx, ty, 3, 2, S.SKIN);           // neckline
        fillRect(b, cx - 3, ty + 2, 7, 6, S.TOP);    // bodice
        fillRect(b, cx - 3, ty + 2, 2, 6, S.TOP_SHADE);
        fillRect(b, cx + 4, ty + 3, 1, 2, S.TOP);
        [[1, 3], [2, 4], [1, 5], [2, 6]].forEach(([dx, dy]) => px(b, cx + dx, ty + dy, S.BEER));
        fillRect(b, cx - 3, ty + 8, 7, 1, S.APRON_SHADE);
        for (let dy = 0; dy < 9; dy++) {
            const y = ty + 9 + dy;
            const half = 4 + Math.floor(dy * 0.45);
            fillRect(b, cx - half, y, half * 2 + 1, 1, dy === 8 ? S.TOP_SHADE : S.TOP);
            fillRect(b, cx - half, y, 2, 1, S.TOP_SHADE);
            if (dy < 7) {
                fillRect(b, cx - 1, y, half + 1, 1, S.APRON);
                px(b, cx - 1, y, S.APRON_SHADE);
            }
        }
    },

    arm(b, look, [sx, sy, ex, ey, hx, hy]) {
        line(b, sx, sy, ex, ey, 2, S.SKIN);
        line(b, ex, ey, hx, hy, 2, S.SKIN);
        fillRect(b, sx - 1, sy - 1, 4, 3, S.WHITE); // puff sleeve
        fillRect(b, sx, sy + 2, 2, 1, S.WHITE);
        fillRect(b, hx - 1, hy - 1, 3, 3, S.SKIN);
        px(b, hx - 1, hy + 1, S.SKIN_SHADE);
    }
};

// --- Props -----------------------------------------------------------------

export function mallet(b, hx, hy, angle, handle) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const xEnd = hx + cos * handle;
    const yEnd = hy + sin * handle;
    line(b, hx - cos * 3, hy - sin * 3, xEnd, yEnd, 2, S.WOOD_DARK);
    line(b, hx, hy, xEnd, yEnd, 1, S.WOOD);

    const halfLen = 3.5;  // along the handle
    const halfThick = 4.6;
    for (let dy = -6; dy <= 6; dy++) {
        for (let dx = -6; dx <= 6; dx++) {
            const u = dx * cos + dy * sin;
            const v = -dx * sin + dy * cos;
            if (Math.abs(u) > halfLen || Math.abs(v) > halfThick) continue;
            if (Math.abs(u) > halfLen - 0.8 && Math.abs(v) > halfThick - 0.8) continue; // round corners
            let color = S.WOOD;
            if (Math.abs(v) > halfThick - 1.1 || Math.abs(u) > halfLen - 1.0) color = S.WOOD_DARK;
            else if (v < -1.0) color = S.AMBER;
            px(b, xEnd + dx, yEnd + dy, color);
        }
    }
}

export function mug(b, cx, cy, foam) {
    [[-4, 2], [-5, 3], [-5, 4], [-4, 5]].forEach(([dx, dy]) => px(b, cx + dx, cy + dy, S.GREY));
    fillRect(b, cx - 3, cy, 6, 8, S.DRINK);
    fillRect(b, cx + 1, cy + 1, 1, 5, S.DRINK_DEEP);
    fillRect(b, cx - 2, cy + 1, 1, 5, S.WHITE);
    fillRect(b, cx - 3, cy + 7, 6, 1, S.GREY);
    fillRect(b, cx - 3, cy - 2 - foam, 6, 3, S.WHITE);
    px(b, cx - 2, cy - 3 - foam, S.WHITE);
    px(b, cx + 1, cy - 3 - foam, S.WHITE);
    px(b, cx + 3, cy - 1, S.WHITE);
    if (foam > 0) {
        px(b, cx + 5, cy - 3, S.WHITE);
        px(b, cx + 4, cy + 1, S.WHITE);
    }
}

// --- Twelve poses, feet on y = 47 ------------------------------------------
// legs: [hip, knee, foot] x/y pairs; at: [cx, oy, leanX, hatTilt]; sway: swinging hair;
// then what is drawn over the body, in order.

export const arm = (...points) => (b, look, body) => body.arm(b, look, points);
const hammer = (...args) => (b) => mallet(b, ...args);
export const stein = (...args) => (b) => mug(b, ...args);
const dot = (x, y, color) => (b) => px(b, x, y, color);
const stroke = (x0, y0, x1, y1, color) => (b) => line(b, x0, y0, x1, y1, 1, color);

const POSES = [
    { name: 'run_0', ms: 100, legs: [[22, 36, 17, 41, 13, 45], [25, 36, 29, 41, 32, 47]], at: [24, 1, 1], sway: 0,
        over: [arm(21, 25, 19, 29, 21, 30), hammer(26, 29, -0.05, 13), arm(27, 25, 29, 28, 26, 29)] },
    { name: 'run_1', ms: 100, legs: [[22, 34, 18, 39, 15, 43], [25, 34, 28, 39, 25, 46]], at: [24, -1, 1], sway: -1,
        over: [arm(21, 23, 19, 27, 21, 28), hammer(26, 27, -0.10, 13), arm(27, 23, 29, 26, 26, 27)] },
    { name: 'run_2', ms: 100, legs: [[24, 36, 19, 41, 15, 46], [22, 36, 28, 41, 31, 47]], at: [24, 1, 1], sway: 0,
        over: [arm(21, 25, 20, 29, 22, 30), hammer(26, 29, -0.02, 13), arm(27, 25, 29, 28, 26, 29)] },
    { name: 'run_3', ms: 100, legs: [[23, 35, 21, 40, 20, 46], [24, 35, 27, 40, 27, 47]], at: [24, 0, 1], sway: 1,
        over: [arm(21, 24, 19, 28, 22, 29), hammer(26, 28, 0.05, 13), arm(27, 24, 29, 27, 26, 28)] },
    { name: 'climb_0', ms: 140, legs: [[21, 35, 19, 41, 19, 47], [25, 34, 31, 35, 30, 41]], at: [23, 0, 1], sway: 0,
        over: [arm(20, 24, 19, 28, 22, 28), hammer(27, 26, -0.55, 14), arm(26, 24, 28, 26, 27, 26)] },
    { name: 'climb_1', ms: 140, legs: [[21, 34, 18, 40, 17, 45], [25, 34, 29, 39, 27, 47]], at: [24, -1, 1], sway: -1,
        over: [arm(21, 23, 20, 27, 23, 27), hammer(27, 25, -0.45, 14), arm(27, 23, 29, 25, 27, 25)] },
    { name: 'idle_0', ms: 250, legs: [[21, 36, 21, 41, 20, 47], [25, 36, 26, 41, 27, 47]], at: [24, 0, 0], sway: 0,
        over: [arm(20, 24, 17, 29, 19, 32), hammer(29, 25, -1.35, 14), arm(27, 24, 30, 26, 29, 25)] },
    { name: 'windup_0', ms: 160, legs: [[21, 36, 16, 41, 15, 47], [25, 36, 30, 41, 32, 47]], at: [24, 1, -2], sway: 1,
        over: [hammer(19, 20, -2.45, 13), arm(21, 25, 18, 22, 19, 20), arm(26, 24, 24, 20, 20, 20)] },
    { name: 'strike_0', ms: 120, legs: [[21, 37, 15, 42, 12, 47], [27, 37, 31, 41, 32, 47]], at: [25, 2, 3], sway: -1,
        over: [arm(22, 26, 26, 28, 30, 28), hammer(30, 28, 0.18, 12), arm(28, 26, 31, 28, 30, 28),
            stroke(36, 19, 41, 22, S.WHITE), stroke(34, 22, 38, 24, S.BEER)] },
    { name: 'miss_0', ms: 200, legs: [[21, 36, 18, 41, 17, 47], [25, 36, 28, 41, 27, 46]], at: [24, 1, -2, -1], sway: 1,
        over: [arm(20, 25, 18, 28, 21, 30), hammer(27, 29, 0.85, 12), arm(27, 25, 29, 28, 27, 29),
            dot(31, 8, S.BEER), dot(33, 6, S.AMBER), dot(33, 10, S.BEER)] },
    { name: 'triumph_0', ms: 220, legs: [[21, 36, 20, 41, 19, 47], [25, 36, 26, 41, 28, 47]], at: [24, 0, 0], sway: 0,
        over: [arm(20, 24, 17, 29, 19, 32), stein(36, 9, 0), arm(28, 24, 32, 20, 34, 15)] },
    { name: 'triumph_1', ms: 220, legs: [[21, 35, 20, 41, 19, 47], [25, 35, 26, 41, 28, 47]], at: [24, -1, 0], sway: -1,
        over: [arm(20, 23, 17, 28, 19, 31), stein(36, 8, 1), arm(28, 23, 32, 19, 34, 14)] }
];

const TAGS = [
    ['run', 0, 3], ['climb', 4, 5], ['idle', 6, 6], ['windup', 7, 7],
    ['strike', 8, 8], ['miss', 9, 9], ['triumph', 10, 11]
];

/** Five full mugs in one armful, the way it is done: three below, two on top. */
const armful = (x, y) => (b) => [[0, 7], [5, 7], [10, 7], [2, 0], [7, 0]].forEach(([dx, dy]) => {
    fillRect(b, x + dx, y + dy, 5, 7, S.OUTLINE);
    fillRect(b, x + dx, y + dy + 1, 4, 5, S.DRINK);
    fillRect(b, x + dx + 3, y + dy + 2, 1, 4, S.DRINK_DEEP);
    fillRect(b, x + dx, y + dy, 4, 2, S.WHITE);
});

/** Her steps are shorter than those of a man with a mallet. */
const STEPS = [
    { legs: [[23, 36, 21, 41, 18, 46], [25, 36, 27, 41, 29, 47]], at: [24, 0, 1], sway: 0 },
    { legs: [[23, 35, 23, 41, 21, 45], [25, 35, 25, 41, 25, 47]], at: [24, -1, 1], sway: 1 },
    { legs: [[25, 36, 27, 41, 29, 46], [23, 36, 21, 41, 18, 47]], at: [24, 0, 1], sway: 0 },
    { legs: [[25, 35, 25, 41, 27, 45], [23, 35, 23, 41, 23, 47]], at: [24, -1, 1], sway: -1 }
];
const WAITRESS_POSES = [
    ...STEPS.map((step, i) => ({ ...step, name: `carry_${i}`, ms: 170, over: [
        arm(21, 24 + step.at[1], 20, 28 + step.at[1], 26, 31 + step.at[1]), armful(28, 18 + step.at[1]), arm(27, 24 + step.at[1], 29, 29 + step.at[1], 33, 32 + step.at[1])
    ] })),
    ...STEPS.map((step, i) => ({ ...step, name: `back_${i}`, ms: 170, over: [
        arm(21, 24 + step.at[1], 19 + i % 2, 28, [15, 19, 22, 19][i], 31), arm(27, 24 + step.at[1], 28, 28, [30, 27, 25, 27][i], 31)
    ] })),
    { name: 'serve_0', ms: 260, legs: [[23, 36, 23, 41, 22, 47], [25, 36, 26, 41, 27, 47]], at: [24, 0, 2], sway: 0,
        over: [arm(21, 24, 24, 28, 29, 28), arm(27, 24, 32, 26, 36, 28), stein(38, 21, 0)] },
    { name: 'serve_1', ms: 260, legs: [[23, 36, 23, 41, 22, 47], [25, 36, 26, 41, 27, 47]], at: [24, 1, 2], sway: 1,
        over: [arm(21, 25, 24, 29, 29, 30), arm(27, 25, 32, 28, 36, 31), stein(38, 24, 1)] }
];
const WAITRESS_TAGS = [['carry', 0, 3], ['back', 4, 7], ['serve', 8, 9]];

const COLS = 4;
export const SHEET_W = CELL * COLS;
export const SHEET_H = CELL * Math.ceil(POSES.length / COLS);

/** `under`: what is drawn before the body, `over`: what comes after it. */
export function drawPose(look, pose) {
    const cell = createCell();
    const body = look.body === 'dirndl' ? dirndl : lederhosen;
    const [cx, oy, leanX = 0, hatTilt = 0] = pose.at;
    const quirk = SIDE_QUIRKS[look.id] || {};
    const at = { cx, ty: 23 + oy, hx: cx + leanX, hy: 18 + oy, sway: pose.sway };
    quirk.behind?.(cell, S, at);
    pose.under?.forEach((draw) => draw(cell, look, body));
    pose.legs.forEach((points) => body.leg(cell, look, points));
    body.torso(cell, look, cx, oy);
    if (look.girth + look.build.belly > 1) { // a belly before the first beer
        const front = body === dirndl ? [cx + 4, S.TOP] : [cx + 5, look.shirt === 'check' ? S.WHITE : S.TOP];
        fillRect(cell, front[0], 27 + oy, 1, 5, front[1]);
    }
    drawHead(cell, at.hx, at.hy, look, hatTilt, pose.sway);
    quirk.over?.(cell, S, at);
    pose.over.forEach((draw) => draw(cell, look, body));
    return outline(cell, S.OUTLINE);
}

/** The whole sheet of one figure, as palette slots (0 = nothing there). `draw`: for whoever has a way of their own (ui/opening/leads.js). */
export function composeSheet(look, poses = POSES, draw = drawPose) {
    const height = CELL * Math.ceil(poses.length / COLS);
    const pixels = new Uint8Array(SHEET_W * height);
    poses.forEach((pose, index) => {
        const cell = draw(look, pose);
        const ox = (index % COLS) * CELL;
        const oy = Math.floor(index / COLS) * CELL;
        for (let y = 0; y < CELL; y++) pixels.set(cell.subarray(y * CELL, (y + 1) * CELL), (oy + y) * SHEET_W + ox);
    });
    return { width: SHEET_W, height, pixels, palette: paletteFor(look) };
}

/** Frames and tags in the hash format of Aseprite. */
export const describe = (poses, tags) => ({
    frames: Object.fromEntries(poses.map((pose, index) => [pose.name, {
        frame: { x: (index % COLS) * CELL, y: Math.floor(index / COLS) * CELL, w: CELL, h: CELL },
        duration: pose.ms
    }])),
    meta: {
        size: { w: SHEET_W, h: CELL * Math.ceil(poses.length / COLS) },
        frameTags: tags.map(([name, from, to]) => ({ name, from, to }))
    }
});
export const SHEET_DATA = describe(POSES, TAGS);

/** The other job: { poses, data } for sheet.js. */
export const WAITRESS = { poses: WAITRESS_POSES, data: describe(WAITRESS_POSES, WAITRESS_TAGS) };
