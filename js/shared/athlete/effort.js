import { rgb } from '../../render/palette.js';
import { puffOf } from './builds.js';
import { BLACK, CX, WHITE, box, rect, shift } from './frontPixels.js';

// What the front view does when it has to work: an arm held straight out, a free hand that
// can go anywhere, and the faces that come with it.

const REACH = 25;       // shoulder to wrist: the length of the arm that hangs down, not more
const UPPER = 9;        // of the free arm
const LOWER = 11;

const thickness = (look) => 5 + look.build.arm;
const sleeveOf = (look) => (look.body === 'dirndl' || look.shirt === 'check' ? WHITE : rgb(look.top[0]));

/** Skin that glows the more it hurts; `red` 0..1, in the steps the palette has. */
export function glow([r, g, b], red) {
    const by = Math.round(Math.max(0, Math.min(1, red)) * 3);
    return [Math.min(7, r + (by > 1 ? 1 : 0)), Math.max(0, g - by), Math.max(0, b - by)];
}

/** From the top left of the shoulder; belly pushes it out a little. */
const shoulder = (look, ty, belly) => ({ x: CX + 10 + look.build.shoulders + Math.floor(belly * 0.6), y: ty + (look.build.arm > 0 ? 0 : 1) });

/** The angle that brings the fist of the stretched arm to the height `y`, in the coordinates of front.js. */
export function angleFor(look, ty, belly, y) {
    const from = shoulder(look, ty, belly);
    return Math.asin(Math.max(-0.9, Math.min(0.9, (from.y + thickness(look) / 2 - y) / (REACH + 1))));
}

/** Where the fist of the stretched arm is, in the coordinates of front.js: its middle. */
export function fistAt(look, ty, belly, angle) {
    const from = shoulder(look, ty, belly);
    const half = thickness(look) / 2;
    return {
        x: Math.round(from.x + Math.cos(angle) * (REACH + 1) + half),
        y: Math.round(from.y - Math.sin(angle) * (REACH + 1) + half)
    };
}

/**
 * The right arm, straight out to the side. angle in radians, up is positive; red 0..1;
 * flex 0..1 makes the biceps hop.
 */
export function drawStretchedArm(ctx, look, ty, belly, { angle = 0, red = 0, flex = 0 }) {
    const from = shoulder(look, ty, belly);
    const thick = thickness(look);
    const [dx, dy] = [Math.cos(angle), -Math.sin(angle)];
    const at = (i) => [Math.round(from.x + dx * i), Math.round(from.y + dy * i)];
    const along = (first, last, paint) => { for (let i = first; i <= last; i++) paint(...at(i), i); };
    const bump = (i) => (flex > 0.3 && i > 8 && i < 15 ? 1 + (flex > 0.7 && i > 9 && i < 14 ? 1 : 0) : 0);

    const skin = glow(look.skin.base, red);
    along(0, REACH, (x, y, i) => rect(ctx, BLACK, x - 1, y - 1 - bump(i), thick + 2, thick + 2 + bump(i)));
    along(5, REACH, (x, y, i) => rect(ctx, rgb(skin), x, y - bump(i), thick, thick + bump(i)));
    along(7, REACH, (x, y) => rect(ctx, rgb(glow(look.skin.shade, red)), x + (dy < -0.4 ? thick - 1 : 0), y + thick - 1, dy < -0.4 ? 1 : thick, 1));
    if (red > 0.45) along(11, 21, (x, y, i) => { if (i % 3) rect(ctx, rgb(shift(skin, -1)), x + 2, y + 1 + (i % 2), 1, 1); }); // the veins come out

    const sleeve = sleeveOf(look);
    along(0, 7, (x, y) => rect(ctx, sleeve, x, y, thick, thick));
    if (look.shirt === 'check') along(0, 7, (x, y, i) => { if (i % 3 === 0) rect(ctx, rgb(look.top[0]), x, y + (i % 2) * 2, 2, 2); });
    if (look.body !== 'dirndl') {
        const [x, y] = at(8);
        rect(ctx, BLACK, x + thick - 1, y, 1, thick); // the cuff
    } else { // the puffed sleeve sits on top
        box(ctx, WHITE, ...puffOf(look, ty, 1));
    }

    const fist = fistAt(look, ty, belly, angle);
    box(ctx, rgb(skin), fist.x - 2, fist.y - 4, 5, 8);
}

/** The knuckles, drawn once the handle of the mug is in the hand. */
export function drawGrip(ctx, look, { x, y }, red = 0) {
    const skin = glow(look.skin.base, red);
    [-3, -1, 1, 3].forEach((dy) => {
        rect(ctx, BLACK, x + 1, y + dy - 1, 4, 3);
        rect(ctx, rgb(skin), x + 1, y + dy, 3, 1);
    });
}

/**
 * The left arm to wherever the hand has to be; it bends outwards. Hand in front.js coordinates.
 * `mirrored`: the right arm.
 */
export function drawFreeArm(ctx, look, ty, belly, hand, mirrored = false) {
    if (mirrored) hand = { x: 2 * CX - hand.x, y: hand.y };
    const side = (x, w) => (mirrored ? 2 * CX + 1 - x - w : x);
    const out = Math.max(0, look.build.shoulders) + Math.floor(belly * 0.6); // broad shoulders have long arms
    const [upper, lower] = [UPPER + out * 0.5, LOWER + out * 0.5];
    const from = { x: CX - 14 - look.build.shoulders - Math.floor(belly * 0.6), y: ty + 2 };
    const [dx, dy] = [hand.x - from.x, hand.y - from.y];
    const span = Math.max(1, Math.hypot(dx, dy));
    const far = Math.min(span, upper + lower - 0.5);
    const end = { x: from.x + (dx / span) * far, y: from.y + (dy / span) * far };
    const along = (upper ** 2 - lower ** 2 + far ** 2) / (2 * far);
    const bend = Math.min(UPPER, Math.sqrt(Math.max(0, upper ** 2 - along ** 2)));
    // of the two ways to bend take the one with the elbow further left
    const options = [1, -1].map((side) => ({
        x: from.x + (dx / span) * along + (dy / span) * bend * side,
        y: from.y + (dy / span) * along - (dx / span) * bend * side
    }));
    const elbow = options[0].x < options[1].x ? options[0] : options[1];
    const size = 4 + Math.sign(look.build.arm);
    const limb = (a, b, color, grow) => {
        const steps = Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y), 1));
        ctx.fillStyle = color;
        for (let i = 0; i <= steps; i++) {
            ctx.fillRect(side(Math.round(a.x + ((b.x - a.x) * i) / steps) - grow, size + grow * 2), Math.round(a.y + ((b.y - a.y) * i) / steps) - grow, size + grow * 2, size + grow * 2);
        }
    };
    const skin = rgb(look.skin.base);
    limb(from, elbow, BLACK, 1);
    limb(elbow, end, BLACK, 1);
    limb(elbow, end, look.sleeves ? sleeveOf(look) : skin, 0);
    limb(from, elbow, look.sleeves ? sleeveOf(look) : skin, 0);
    const cuff = { x: from.x + (elbow.x - from.x) * 0.6, y: from.y + (elbow.y - from.y) * 0.6 };
    limb(from, cuff, sleeveOf(look), 0);
    box(ctx, look.gloves ? rgb(look.gloves) : skin, side(Math.round(end.x) - 1, 6), Math.round(end.y) - 1, 6, 6);
    if (look.body === 'dirndl') {
        box(ctx, WHITE, ...puffOf(look, ty, mirrored ? 1 : -1));
    }
    return { x: side(Math.round(end.x) + 2, 1), y: Math.round(end.y) + 2 };
}

// --- Faces -----------------------------------------------------------------------
// hx, hy: top left corner of the face (15 x 12).

export const EFFORT_EYES = {
    /** Not letting the mug out of sight. */
    mug(ctx, hx, hy) {
        [hx + 2, hx + 9].forEach((x) => {
            rect(ctx, WHITE, x, hy + 3, 4, 3);
            rect(ctx, BLACK, x + 2, hy + 4, 2, 2);
        });
    },
    /** Where is it, where is it... `time` moves the pupils. */
    chase(ctx, hx, hy, time) {
        const dx = [0, 1, 2, 1][Math.floor(time * 9) % 4];
        const dy = [0, 1, 1, 0][Math.floor(time * 7) % 4];
        [hx + 2, hx + 9].forEach((x) => {
            rect(ctx, WHITE, x, hy + 3, 4, 3);
            rect(ctx, BLACK, x + dx, hy + 3 + dy, 2, 2);
        });
    },
    wide(ctx, hx, hy, time) {
        const tremble = Math.floor(time * 16) % 2;
        [hx + 2, hx + 8].forEach((x) => {
            rect(ctx, BLACK, x - 1, hy + 1, 7, 6);
            rect(ctx, WHITE, x, hy + 2, 5, 4);
            rect(ctx, BLACK, x + 2 + tremble, hy + 3, 1, 2);
        });
    },
    strain(ctx, hx, hy) { // > <
        [[2, 2], [3, 3], [4, 4], [5, 4], [4, 5], [3, 5], [2, 6]].forEach(([dx, dy]) => {
            rect(ctx, BLACK, hx + dx, hy + dy, 1, 1);
            rect(ctx, BLACK, hx + 14 - dx, hy + dy, 1, 1);
        });
    },
    sad(ctx, hx, hy, time) {
        [hx + 2, hx + 9].forEach((x) => {
            rect(ctx, WHITE, x, hy + 3, 4, 3);
            rect(ctx, BLACK, x + 1, hy + 4, 2, 2);
        });
        const tear = Math.floor(time * 7) % 6;
        rect(ctx, rgb([3, 6, 7]), hx + 3, hy + 6 + tear, 1, 2);
        rect(ctx, rgb([3, 6, 7]), hx + 11, hy + 6 + ((tear + 3) % 6), 1, 2);
    },
    dizzy(ctx, hx, hy) { // x x
        [hx + 2, hx + 9].forEach((x) => [[0, 0], [3, 0], [1, 1], [2, 1], [1, 2], [2, 2], [0, 3], [3, 3]]
            .forEach(([dx, dy]) => rect(ctx, BLACK, x + dx, hy + 3 + dy, 1, 1)));
    },
    hearts(ctx, hx, hy) {
        [hx + 1, hx + 8].forEach((x) => {
            rect(ctx, rgb([7, 0, 2]), x, hy + 2, 2, 2);
            rect(ctx, rgb([7, 0, 2]), x + 3, hy + 2, 2, 2);
            rect(ctx, rgb([7, 0, 2]), x, hy + 3, 5, 2);
            rect(ctx, rgb([7, 0, 2]), x + 1, hy + 5, 3, 1);
            rect(ctx, rgb([7, 0, 2]), x + 2, hy + 6, 1, 1);
        });
    }
};

export const EFFORT_MOUTHS = {
    grit(ctx, hx, hy, time) {
        const slip = Math.floor(time * 13) % 3 === 0 ? 1 : 0;
        rect(ctx, BLACK, hx + 2 + slip, hy + 8, 11, 4);
        rect(ctx, WHITE, hx + 3 + slip, hy + 9, 9, 2);
        [5, 8, 11].forEach((dx) => rect(ctx, rgb([4, 4, 4]), hx + dx + slip, hy + 9, 1, 2));
    },
    blow(ctx, hx, hy) {
        rect(ctx, BLACK, hx + 5, hy + 7, 5, 5);
        rect(ctx, rgb([3, 0, 0]), hx + 6, hy + 8, 3, 3);
    },
    oh(ctx, hx, hy) {
        rect(ctx, BLACK, hx + 5, hy + 8, 6, 4);
        rect(ctx, rgb([6, 0, 1]), hx + 6, hy + 10, 4, 1);
    },
    wail(ctx, hx, hy, time) {
        const wave = Math.floor(time * 10) % 2;
        rect(ctx, BLACK, hx + 3, hy + 7, 9, 5);
        rect(ctx, WHITE, hx + 4, hy + 7, 7, 1);
        rect(ctx, rgb([6, 0, 1]), hx + 4 + wave, hy + 10, 6, 1);
    },
    /** Chest voice, head voice: the mouth jumps between them. */
    yodel(ctx, hx, hy, time) {
        if (Math.floor(time * 8) % 2) EFFORT_MOUTHS.oh(ctx, hx, hy);
        else EFFORT_MOUTHS.wail(ctx, hx, hy, 0);
    },
    kiss(ctx, hx, hy) {
        rect(ctx, BLACK, hx + 5, hy + 8, 5, 4);
        rect(ctx, rgb([7, 1, 2]), hx + 6, hy + 8, 3, 3);
        rect(ctx, rgb([4, 0, 1]), hx + 7, hy + 9, 2, 1);
    },
    snore(ctx, hx, hy, time) {
        const open = Math.floor(time * 2) % 2;
        rect(ctx, BLACK, hx + 6, hy + 9 - open, 4, 2 + open);
        rect(ctx, rgb([4, 6, 7]), hx + 9, hy + 11, 1, 1 + Math.floor(time * 3) % 3);
    }
};

/** Mouths that push a moustache out of the way. */
export const LIFTS_MOUSTACHE = new Set(['grit', 'blow', 'oh', 'wail', 'yodel', 'snore', 'kiss']);

/** Brows that match: drawn towards the nose, or up. */
export function drawBrows(ctx, colour, hx, hy, kind) {
    const points = kind === 'worried'
        ? [[1, 2], [2, 1], [3, 1], [4, 0]]
        : [[1, 0], [2, 1], [3, 1], [4, 2]];
    points.forEach(([dx, dy]) => {
        rect(ctx, colour, hx + 1 + dx, hy + dy, 1, 1);
        rect(ctx, colour, hx + 13 - dx, hy + dy, 1, 1);
    });
}
