import { rgb } from '../../render/palette.js';
import { BLACK, CX, FEET, WHITE, ball, box, isPale, rect, shift } from './frontPixels.js';
import { QUIRKS, clover } from './quirks.js';
import { legsOf, puffOf } from './builds.js';
import { levelled } from './footing.js';
import { drawCoat } from './coats.js';
import {
    EFFORT_EYES, EFFORT_MOUTHS, LIFTS_MOUSTACHE, angleFor, drawBrows, drawFreeArm, drawStretchedArm, fistAt
} from './effort.js';

// The front view: a figure standing on the ground, about 80 px tall, as the
// disciplines and the lobby show it.
//
// All coordinates were laid out for feet at y = 172 and the middle at x = 158, and for a plain
// figure; drawFrontFigure() moves that picture wherever it is wanted, and look.build (builds.js)
// says what is longer, shorter, wider or thinner about this one.

// --- Legs and clothes --------------------------------------------------------

/** A foot that leaves the ground takes the leg above it along. */
const footAt = (knees, feet, i) => ({ x: feet[i] ? knees[i] : 0, up: feet[i] });

function drawTrachtenLegs(ctx, look, knees, feet) {
    const { x: calves, w, top, sock } = legsOf(look);
    calves.forEach((straight, i) => {
        // leather boots, the toes pointing out
        const foot = footAt(knees, feet, i);
        const [heel, y] = [straight + foot.x, 166 - foot.up];
        rect(ctx, BLACK, i ? heel - 1 : heel - 3, y, w + 5, 6);
        rect(ctx, BLACK, i ? heel + w + 3 : heel - 4, y + 2, 2, 4);
        rect(ctx, rgb([4, 2, 0]), i ? heel + 1 : heel - 1, y + 1, w, 2);

        // Loferl socks & bare knees
        const x = straight + knees[i];
        rect(ctx, BLACK, x - 1, top, w + 2, 166 - top - feet[i]);
        rect(ctx, rgb(look.skin.base), x, top, w, sock - top);
        rect(ctx, rgb(look.skin.shade), x + w - 1, top, 1, sock - top);
        rect(ctx, rgb(look.socks), x, sock, w, 166 - sock - feet[i]);
        for (let y2 = sock + 2; y2 < 166 - feet[i]; y2 += 3) rect(ctx, rgb(shift(look.socks, -1)), x, y2, w, 1);
        rect(ctx, rgb(shift(look.socks, 1)), x + 1, sock, 1, 166 - sock - feet[i]);
    });
}

function drawLederhosen(ctx, look, waist) {
    const [main, dark] = look.legwear.map(rgb);
    for (let y = 138; y <= 150; y++) { // a wide seat is a round one
        const half = 11 + waist - (waist > 2 ? Math.max(0, Math.round((y - 143) * 0.45)) : 0);
        rect(ctx, BLACK, CX - half - 1, y, half * 2 + 3, 1);
        if (y === 138 || y === 150) continue;
        rect(ctx, y < 141 ? dark : main, CX - half, y, half * 2 + 1, 1);
        rect(ctx, dark, CX - half, y, 3, 1);
    }
    rect(ctx, dark, CX - 6, 142, 12, 1);
    rect(ctx, dark, CX - 1, 147, 3, 4);
    rect(ctx, rgb([7, 6, 1]), CX - 1, 139, 3, 2);
    rect(ctx, rgb([7, 6, 1]), CX - 5, 141, 1, 1);
    rect(ctx, rgb([7, 6, 1]), CX + 5, 141, 1, 1);
}

/** Rows of the chest from the shoulders to the belt; a long body has more of them. */
const rowsOf = (look) => 14 + look.build.torso;

/**
 * Half the width of the chest in row `dy`: from the shoulders to the waist, and rounder around the
 * bottom as the belly fills.
 */
function chestAt(look, dy, belly) {
    const { shoulders, waist } = look.build;
    const rows = rowsOf(look);
    const p = Math.max(0, Math.min(1, (dy - 3) / (rows - 5)));
    const curve = dy < 4 ? 0 : Math.round(Math.sin(((dy - 3) / (rows - 3)) * Math.PI * 0.72) * belly);
    return 11 + Math.round(shoulders + (waist - shoulders) * p) + curve;
}

/** Shirt or jacket. */
function drawShirt(ctx, look, ty, belly, waist) {
    const [main, dark] = look.top.map(rgb);
    const rows = rowsOf(look);
    for (let dy = 0; dy < rows; dy++) {
        const half = chestAt(look, dy, belly);
        const x = CX - half;
        const w = half * 2 + 1;

        rect(ctx, BLACK, x - 1, ty + dy, w + 2, 1);
        if (look.shirt === 'check') {
            for (let dx = 0; dx < w; dx++) {
                const even = (Math.floor((dx - half + 11) / 2) + Math.floor(dy / 2)) % 2 === 0;
                rect(ctx, even ? WHITE : main, x + dx, ty + dy, 1, 1);
            }
        } else {
            rect(ctx, main, x, ty + dy, w, 1);
            rect(ctx, dark, x, ty + dy, 3, 1);
        }
    }
    const top = chestAt(look, 0, 0);
    rect(ctx, BLACK, CX - top - 1, ty - 1, top * 2 + 3, 1);
    rect(ctx, BLACK, CX - 12 - waist, ty + rows, 25 + waist * 2, 1);
}

function drawSuspenders(ctx, look, ty, belly) {
    const { shoulders } = look.build;
    const rows = rowsOf(look);
    if (belly >= 3) rect(ctx, rgb([2, 1, 0]), CX - 8, 139, 17, 1); // the belly overhangs
    if (look.shirt === 'jacket') { // open over a white shirt, horn buttons
        for (let dy = 0; dy < 9; dy++) rect(ctx, WHITE, CX - 4 + Math.ceil(dy / 2), ty + dy, 9 - Math.ceil(dy / 2) * 2, 1);
        [6, 10].forEach((dy) => rect(ctx, rgb([7, 6, 1]), CX - 1, ty + dy, 3, 2));
        return;
    }
    const out = (belly >= 3 ? 1 : 0) + Math.floor(shoulders / 2);
    const strap = rgb(look.strap);
    rect(ctx, strap, CX - 7 - out, ty, 3, rows);
    rect(ctx, strap, CX + 5 + out, ty, 3, rows);
    rect(ctx, strap, CX - 7 - out, ty + 5, 15 + out * 2, 3);
    rect(ctx, rgb([7, 6, 1]), CX - 1, ty + 5, 3, 3);
    rect(ctx, rgb([4, 2, 0]), CX, ty + 6, 1, 1);
}

function drawDirndlLegs(ctx, look, knees, feet) {
    const stocking = rgb(look.socks);
    const { x: calves, w, top } = legsOf(look);
    calves.forEach((straight, i) => {
        const x = straight + knees[i];
        box(ctx, stocking, x, top, w, 167 - top - feet[i]);
        rect(ctx, rgb(shift(look.socks, -2)), x + w - 1, top, 1, 167 - top - feet[i]);
        const foot = footAt(knees, feet, i);
        box(ctx, BLACK, straight + foot.x - (i ? 1 : 2), 167 - foot.up, w + 3, 4);
        rect(ctx, rgb([3, 1, 0]), straight + foot.x + (i ? 1 : 0), 168 - foot.up, w - 1, 1);
    });
}

/**
 * Sitting, seen from the front: two thighs that come towards you, and what hangs down from the knees.
 * `y` is the top of the seat, `hips` where the middle of the body is; the feet are on the ground.
 */
function drawTrachtenLap(ctx, look, y, [left, right]) {
    const { x: calves, w } = legsOf(look);
    const [main, dark] = look.legwear.map(rgb);
    const light = rgb(shift(look.legwear[0], 1));
    calves.forEach((straight, i) => {
        const x = straight + (i ? right : left);
        rect(ctx, BLACK, x - 1, y + 2, w + 2, 166 - y - 2);
        rect(ctx, rgb(look.socks), x, y + 6, w, 160 - y);
        for (let y2 = y + 7; y2 < 166; y2 += 3) rect(ctx, rgb(shift(look.socks, -1)), x, y2, w, 1);
        const toe = x + (i ? -1 : -3);
        rect(ctx, BLACK, toe, 166, w + 5, 6);
        rect(ctx, BLACK, i ? toe + w + 4 : toe - 1, 168, 2, 4);
        rect(ctx, rgb([4, 2, 0]), toe + 2, 167, w, 2);

        const [from, wide] = [x - 3 - (i ? 0 : 1), w + 7];
        rect(ctx, BLACK, from, y - 7, wide, 10);
        rect(ctx, BLACK, from - 1, y - 5, wide + 2, 7);
        rect(ctx, main, from + 1, y - 6, wide - 2, 8);
        rect(ctx, light, from + 2, y - 6, wide - 4, 1);
        rect(ctx, dark, i ? from + 1 : from + wide - 3, y - 4, 2, 6); // where the two of them meet
        rect(ctx, BLACK, x - 1, y + 2, w + 2, 5); // the knee
        rect(ctx, rgb(look.skin.base), x, y + 2, w, 4);
        rect(ctx, rgb(look.skin.shade), x, y + 5, w, 1);
    });
}

function drawDirndlShins(ctx, look, y, [left, right]) {
    const { x: calves, w } = legsOf(look);
    calves.forEach((straight, i) => {
        const x = straight + (i ? right : left);
        box(ctx, rgb(look.socks), x, y + 4, w, 163 - y);
        rect(ctx, rgb(shift(look.socks, -2)), x + w - 1, y + 4, 1, 163 - y);
        box(ctx, BLACK, x - (i ? 1 : 2), 167, w + 3, 4);
        rect(ctx, rgb([3, 1, 0]), x + (i ? 1 : 0), 168, w - 1, 1);
    });
}

function drawDirndlLap(ctx, look, waist, y, right) {
    const [main, dark] = look.top.map(rgb);
    const [apron, apronDark] = look.apron.map(rgb);
    const { x: calves, w } = legsOf(look);
    const hem = y + 6;
    const knees = calves[1] + right + w - CX + 3; // half the width of the skirt over them
    for (let row = y - 12; row <= hem; row++) {
        const half = row < y - 5 ? Math.round(11 + waist + ((knees - 11 - waist) * (row - y + 12)) / 7) : knees;
        rect(ctx, BLACK, CX - half - 1, row, half * 2 + 3, 1);
        rect(ctx, row >= hem - 1 ? dark : main, CX - half, row, half * 2 + 1, 1);
        rect(ctx, dark, CX - half, row, 2, 1);
        const bib = Math.min(half - 4, 8 + Math.max(0, Math.round((row - y + 12) * 0.5)));
        if (row > hem - 3) continue;
        rect(ctx, row === hem - 3 ? WHITE : apron, CX - bib, row, bib * 2 + 1, 1);
        rect(ctx, apronDark, CX - bib, row, 1, 1);
        if (row > y - 3) [-4, 5].forEach((dx) => rect(ctx, apronDark, CX + dx, row, 1, 1)); // it falls over the knees
    }
    rect(ctx, dark, CX - knees, y - 4, knees * 2 + 1, 1);
    rect(ctx, apronDark, CX - Math.min(knees - 4, 12), y - 4, Math.min(knees - 4, 12) * 2 + 1, 1);
    rect(ctx, BLACK, CX - knees, hem + 1, knees * 2 + 1, 1);
}

function drawDirndlSkirt(ctx, look, waist) {
    const [main, dark] = look.top.map(rgb);
    const [apron, apronDark] = look.apron.map(rgb);
    const { flare, legs } = look.build;
    const hem = 158 + Math.max(0, legs >> 1); // long legs do not make it a mini skirt
    const halfAt = (y) => 11 + waist + Math.round((y - 138) * flare);
    for (let y = 138; y <= hem; y++) {
        const half = halfAt(y);
        rect(ctx, BLACK, CX - half - 1, y, half * 2 + 3, 1);
        rect(ctx, y >= hem - 1 ? dark : main, CX - half, y, half * 2 + 1, 1);
        rect(ctx, dark, CX - half, y, 3, 1);
        if (y > 146) [-half + 8, half - 6].forEach((dx) => rect(ctx, dark, CX + dx, y, 1, 1)); // folds
        if (y <= hem - 4) {
            const bib = 6 + Math.round((y - 138) * 0.2) + Math.floor(waist / 2);
            rect(ctx, y >= hem - 5 ? WHITE : apron, CX - bib, y, bib * 2 + 1, 1);
            rect(ctx, apronDark, CX - bib, y, 1, 1);
        }
    }
    const edge = halfAt(hem - 3);
    rect(ctx, BLACK, CX - edge, hem + 1, edge * 2 + 1, 1);
}

function drawDirndlTop(ctx, look, ty, belly, waist, bob) {
    const [main, dark] = look.top.map(rgb);
    const rows = rowsOf(look);
    for (let dy = 0; dy < rows; dy++) {
        const half = chestAt(look, dy, belly) - (dy < 4 ? 0 : 1);
        rect(ctx, BLACK, CX - half - 1, ty + dy, half * 2 + 3, 1);
        rect(ctx, dy < 4 ? WHITE : main, CX - half, ty + dy, half * 2 + 1, 1); // blouse above bodice
        if (dy >= 4) rect(ctx, dark, CX - half, ty + dy, 3, 1);
    }
    const top = chestAt(look, 0, 0);
    rect(ctx, BLACK, CX - top - 1, ty - 1, top * 2 + 3, 1);
    rect(ctx, rgb(look.skin.base), CX - 5, ty, 11, 3); // neckline
    rect(ctx, rgb(look.skin.base), CX - 3, ty + 3, 7, 1);
    for (let dy = 5; dy < rows - 1; dy++) { // lacing
        rect(ctx, rgb([7, 6, 1]), CX + (dy % 4 < 2 ? -2 + (dy % 2) * 2 : 2 - (dy % 2) * 2), ty + dy, 1, 1);
    }
    const [apron, apronDark] = look.apron.map(rgb);
    const belt = 137 + bob;
    rect(ctx, BLACK, CX - 12 - waist, belt, 25 + waist * 2, 3);
    rect(ctx, apronDark, CX - 11 - waist, belt + 1, 23 + waist * 2, 2); // waist ribbon and bow
    rect(ctx, apron, CX + 5, belt + 1, 4, 5);
    rect(ctx, apronDark, CX + 7, belt + 2, 1, 4);
}

function drawPuffSleeves(ctx, look, ty) {
    for (const side of [-1, 1]) box(ctx, WHITE, ...puffOf(look, ty, side));
}

// --- Arms --------------------------------------------------------------------

function drawArms(ctx, look, pose, ty, hy) {
    const { mood, belly, time } = pose;
    const { shoulders: s, waist, arm, torso } = look.build;
    const dirndl = look.body === 'dirndl';
    const sleeve = dirndl || look.shirt === 'check' ? WHITE : rgb(look.top[0]);
    const skin = rgb(look.skin.base);

    if (mood === 'choking') {
        const wave = Math.floor(Math.sin(time * 35) * 4);
        rect(ctx, BLACK, CX - 21 - s, ty - 4 + wave, 11, 7 + arm);
        rect(ctx, BLACK, CX + 11 + s, ty - 4 - wave, 11, 7 + arm);
        rect(ctx, sleeve, CX - 15 - s, ty - 2 + wave, 5, 4 + arm);
        rect(ctx, sleeve, CX + 11 + s, ty - 2 - wave, 5, 4 + arm);
        rect(ctx, skin, CX - 20 - s, ty - 3 + wave, 5, 5 + arm);
        rect(ctx, skin, CX + 16 + s, ty - 3 - wave, 5, 5 + arm);
    } else if (mood === 'burpSwell') { // hands clutching the swollen belly
        const half = chestAt(look, 9, belly);
        rect(ctx, BLACK, CX - half - 5, ty + 2, 6, 8);
        rect(ctx, BLACK, CX + half, ty + 2, 6, 8);
        rect(ctx, skin, CX - half - 2, ty + 9, 7, 4);
        rect(ctx, skin, CX + half - 4, ty + 9, 7, 4);
    } else if (mood === 'done' || mood === 'burpBlast' || pose.arms === 'up') { // arms up
        const w = 5 + arm;
        for (const side of [-1, 1]) {
            const at = (dx, wide) => (side < 0 ? CX - dx - wide + 1 - s : CX + dx + s);
            rect(ctx, BLACK, at(13, w + 2), ty - 14, w + 2, 17);
            rect(ctx, sleeve, at(13, w), ty - 1, w, 4);
            rect(ctx, skin, at(14, w), ty - 13, w, 12);
            rect(ctx, skin, at(14, w + 1), ty - 15, w + 1, 4);
        }
    } else {
        const out = Math.floor(belly * 0.6) + s;
        const onHip = (side) => { // side -1: left of the picture, +1: right
            const at = (x, w) => (side < 0 ? CX + x - out : CX + 1 - x - w + out);
            const w = 5 + arm;
            const back = Math.max(0, s - waist); // the way from a broad shoulder back to the hip
            const inwards = (dy) => Math.round((back * Math.max(0, dy - 8)) / (4 + torso));
            rect(ctx, BLACK, at(-12 - w, w + 1), ty + 1, w + 1, 7);
            for (let dy = 6; dy < 16 + torso; dy++) rect(ctx, BLACK, at(-13 - w + inwards(Math.min(dy, 12 + torso)), w + 1 + (back && dy > 8 ? 1 : 0)), ty + dy, w + 1 + (back && dy > 8 ? 1 : 0), 1);
            rect(ctx, sleeve, at(-11 - w, w), ty + 2, w, 5);
            for (let dy = 7; dy < 12 + torso; dy++) rect(ctx, skin, at(-12 - w + inwards(dy), w - 1), ty + dy, w - 1, 1);
            rect(ctx, skin, at(-15 + back, 4), ty + 12 + torso, 4, 3);
        };
        if (!pose.free) onHip(-1);
        if (pose.arms === 'stretch') {
            drawStretchedArm(ctx, look, ty, belly, pose);
        } else if (pose.arms === 'hold') { // the right hand reaches up to what is at the mouth
            const wrist = hy + 6;
            const w = 4 + Math.max(0, arm);
            rect(ctx, BLACK, CX + 12 + s, ty, 6 + Math.max(0, arm), 7);
            rect(ctx, BLACK, CX + 15, wrist, w + 2, ty - wrist + 5);
            rect(ctx, sleeve, CX + 12 + s, ty + 1, 5 + Math.max(0, arm), 5);
            rect(ctx, skin, CX + 16, wrist + 1, w, ty - wrist + 3);
        } else if (!pose.right) {
            onHip(1);
        }
    }
}

// --- Hair and hats -------------------------------------------------------------
// hx, hy: top left corner of the face (15 x 12).

const HAIR_BEHIND = {
    long(ctx, hair, hx, hy) {
        box(ctx, hair, hx - 3, hy, 5, 19);
        box(ctx, hair, hx + 13, hy, 5, 19);
    },
    loose(ctx, hair, hx, hy) {
        [[-3, 0, 6, 11], [-5, 9, 7, 9], [-6, 16, 6, 5], [-4, 20, 3, 4],
            [12, 0, 6, 11], [13, 9, 7, 9], [15, 16, 6, 5], [16, 20, 3, 4]]
            .forEach(([dx, dy, w, h]) => box(ctx, hair, hx + dx, hy + dy, w, h));
    },
    bob(ctx, hair, hx, hy) {
        box(ctx, hair, hx - 3, hy - 1, 6, 14);
        box(ctx, hair, hx + 12, hy - 1, 6, 14);
    },
    afro(ctx, hair, hx, hy, shade) {
        const r = 13;
        for (let dy = -r; dy <= r - 3; dy++) {
            const half = Math.round(Math.sqrt(r * r - dy * dy));
            rect(ctx, BLACK, hx + 6 - half, hy + 3 + dy, half * 2 + 3, 1);
            rect(ctx, hair, hx + 7 - half, hy + 3 + dy, half * 2 + 1, 1);
        }
        for (let i = 0; i < 14; i++) rect(ctx, shade, hx - 4 + ((i * 11) % 23), hy - 7 + ((i * 7) % 17), 1, 1);
    },
    palm(ctx, hair, hx, hy) { // a fountain on top of the head
        [[-5, -8, 3, 4], [17, -8, 3, 4], [-4, -12, 5, 5], [14, -12, 5, 5], [0, -14, 6, 4], [9, -14, 6, 4], [5, -13, 5, 8]]
            .forEach(([dx, dy, w, h]) => box(ctx, hair, hx + dx, hy + dy, w, h));
        rect(ctx, hair, hx + 1, hy - 13, 13, 2);
    }
};

/** Over the face: the hair on top of the head. */
const HAIR_TOP = {
    short(ctx, hair, hx, hy) {
        rect(ctx, hair, hx, hy, 2, 5);
        rect(ctx, hair, hx + 13, hy, 2, 5);
        rect(ctx, hair, hx + 2, hy, 11, 1);
    },
    bald(ctx, hair, hx, hy) {
        rect(ctx, WHITE, hx + 4, hy + 1, 2, 1); // the shine
        rect(ctx, hair, hx, hy + 4, 1, 5);
        rect(ctx, hair, hx + 14, hy + 4, 1, 5);
    },
    curls(ctx, hair, hx, hy, shade, accent, { poof = 0 }) { // poof: px, they stand on end
        box(ctx, hair, hx, hy - 4, 15, 6);
        [[1, -6], [5, -7], [9, -6], [13, -4], [-3, -2], [-3, 3], [15, -2], [15, 3]].forEach(([dx, dy]) => {
            const [out, up] = [Math.sign(dx - 6) * (dx === 5 ? 0 : poof), dy < 0 ? -poof : 0];
            if (poof) box(ctx, hair, hx + dx + (out >> 1), hy + dy + (up >> 1), 3, 3);
            box(ctx, hair, hx + dx + out, hy + dy + up, 3, 3);
        });
        [[3, -3], [7, -5], [11, -2], [-2, 4], [16, 0]].forEach(([dx, dy]) => rect(ctx, shade, hx + dx, hy + dy, 2, 1));
    },
    long(ctx, hair, hx, hy) {
        box(ctx, hair, hx, hy - 2, 15, 4);
        rect(ctx, hair, hx, hy + 2, 2, 5);
        rect(ctx, hair, hx + 13, hy + 2, 2, 5);
    },
    mohawk(ctx, hair, hx, hy, shade, accent, { dye = 0, raise = 0 }) { // dye: another colour, raise: px
        if (dye) [hair, shade] = [[[7, 1, 5], [5, 0, 3]], [[7, 7, 1], [6, 4, 0]], [[2, 4, 7], [0, 2, 6]], [[7, 3, 0], [5, 1, 0]]][dye % 4].map(rgb);
        rect(ctx, rgb([1, 0, 0]), hx, hy, 15, 1); // the shaved sides
        [[0, -6, 6], [3, -9, 9], [6, -12, 12], [9, -9, 9], [12, -6, 6]].forEach(([dx, dy, h]) => {
            box(ctx, hair, hx + dx, hy + dy + 1 - raise, 3, h + raise);
            box(ctx, hair, hx + dx + 1, hy + dy - 1 - raise, 1, 2);
        });
        rect(ctx, hair, hx, hy - 4, 15, 4);
        [2, 5, 8, 11].forEach((dx) => rect(ctx, shade, hx + dx, hy - 5, 1, 5));
    },
    braids(ctx, hair, hx, hy, shade, accent) {
        box(ctx, hair, hx, hy - 2, 15, 4);
        rect(ctx, shade, hx + 7, hy - 2, 1, 3); // parting
        [hx - 3, hx + 14].forEach((x) => {
            for (let i = 0; i < 7; i++) box(ctx, i % 2 ? shade : hair, x + (i % 2 ? 0 : 1), hy + 3 + i * 3, 3, 3);
            box(ctx, accent, x, hy + 24, 4, 3);
        });
    },
    bun(ctx, hair, hx, hy, shade, accent) {
        ball(ctx, hair, hx + 7, hy - 7, 5);
        rect(ctx, shade, hx + 4, hy - 7, 1, 3);
        rect(ctx, shade, hx + 5, hy - 9, 3, 1);
        box(ctx, hair, hx + 1, hy - 2, 13, 3);
        rect(ctx, hair, hx, hy, 15, 2);
        rect(ctx, accent, hx + 4, hy - 3, 7, 1);
        rect(ctx, hair, hx, hy + 2, 2, 4);
        rect(ctx, hair, hx + 13, hy + 2, 2, 4);
    },
    loose(ctx, hair, hx, hy) {
        box(ctx, hair, hx, hy - 3, 15, 5);
        rect(ctx, hair, hx, hy + 2, 2, 4);
        rect(ctx, hair, hx + 13, hy + 2, 2, 4);
    },
    palm(ctx, hair, hx, hy, shade, accent) {
        box(ctx, hair, hx, hy - 3, 15, 5);
        rect(ctx, hair, hx, hy + 2, 2, 3);
        rect(ctx, hair, hx + 13, hy + 2, 2, 3);
        [3, 11].forEach((dx) => rect(ctx, shade, hx + dx, hy - 3, 1, 3));
        box(ctx, accent, hx + 5, hy - 5, 5, 2);
        rect(ctx, accent, hx, hy, 15, 2); // sweatband
    },
    bob(ctx, hair, hx, hy, shade) {
        box(ctx, hair, hx + 1, hy - 4, 13, 3);
        rect(ctx, hair, hx - 2, hy - 2, 19, 5);
        rect(ctx, BLACK, hx - 3, hy - 1, 1, 4);
        rect(ctx, BLACK, hx + 17, hy - 1, 1, 4);
        rect(ctx, shade, hx + 3, hy - 1, 1, 4);
        rect(ctx, shade, hx + 9, hy - 1, 1, 4);
        rect(ctx, hair, hx - 1, hy + 11, 4, 2); // the ends curl inwards
        rect(ctx, hair, hx + 12, hy + 11, 4, 2);
    },
    afro(ctx, hair, hx, hy) {
        rect(ctx, hair, hx, hy - 1, 15, 3);
        rect(ctx, hair, hx, hy + 2, 2, 2);
        rect(ctx, hair, hx + 13, hy + 2, 2, 2);
    },
    tucked(ctx, hair, hx, hy) {
        rect(ctx, hair, hx, hy + 2, 2, 5);
        rect(ctx, hair, hx + 13, hy + 2, 2, 5);
    },
    curlers(ctx, hair, hx, hy, shade, accent, { spring = 0 }) {
        box(ctx, hair, hx - 1, hy - 3, 17, 6);
        rect(ctx, hair, hx, hy + 3, 2, 4);
        rect(ctx, hair, hx + 13, hy + 3, 2, 4);
        [[-3, -7], [4, -9], [11, -7], [-6, -1], [16, -1]].forEach(([dx, dy], i) => {
            const [w, h] = i < 3 ? [6, 5] : [4, 7];
            // on a spring: after a drop too many they jump off her head
            const x = hx + dx + Math.round([-0.5, 0, 0.5, -0.9, 0.9][i] * spring);
            const y = hy + dy - Math.round([0.9, 1.2, 0.9, 0.3, 0.3][i] * spring);
            for (let k = 1; k < spring; k += 2) {
                const t = k / spring;
                rect(ctx, k % 4 === 1 ? BLACK : hair, Math.round(hx + dx + 2 + (x - hx - dx) * t), Math.round(hy + dy + 3 + (y - hy - dy) * t), 3, 1);
            }
            box(ctx, accent, x, y, w, h);
            for (let k = 1; k < (i < 3 ? w : h); k += 2) {
                if (i < 3) rect(ctx, hair, x + k, y + 1, 1, h - 2);
                else rect(ctx, hair, x + 1, y + k, w - 2, 1);
            }
        });
        rect(ctx, shade, hx + 2, hy + 1, 11, 1);
    }
};

const HATS = {
    alpine(ctx, look, x, y) {
        const [main, dark] = look.hatColor.map(rgb);
        rect(ctx, BLACK, x - 2, y - 3, 19, 4);
        rect(ctx, BLACK, x + 2, y - 8, 11, 5);
        rect(ctx, dark, x - 1, y - 2, 17, 2);
        rect(ctx, main, x + 3, y - 7, 9, 4);
        rect(ctx, main, x + 4, y - 8, 7, 1);
        rect(ctx, '#FFFFFF', x + 1, y - 10, 2, 4);
        rect(ctx, '#FFFFFF', x, y - 11, 1, 2);
        [[4, [7, 6, 1]], [7, [6, 0, 1]], [10, [6, 6, 7]]].forEach(([dx, c]) => rect(ctx, rgb(c), x + dx, y - 5, 2, 2)); // pins
    },
    cabbage(ctx, look, x, y) { // half of one, worn with pride
        const [main, dark] = look.hatColor.map(rgb);
        const vein = rgb([6, 7, 4]);
        y -= 2;
        ball(ctx, main, x + 7, y - 4, 7);
        rect(ctx, BLACK, x - 4, y - 1, 23, 4);
        [[-3, -2, 5, 4], [2, 0, 4, 3], [7, -1, 4, 4], [11, 0, 4, 3], [13, -2, 5, 4]].forEach(([dx, dy, w, h]) => box(ctx, main, x + dx, y + dy, w, h));
        rect(ctx, main, x - 1, y - 2, 17, 2);
        [[7, -10, 1, 9], [4, -7, 1, 5], [10, -7, 1, 5], [5, -8, 1, 2], [9, -8, 1, 2], [-1, -1, 1, 2], [15, -1, 1, 2]]
            .forEach(([dx, dy, w, h]) => rect(ctx, vein, x + dx, y + dy, w, h));
        [[1, -6, 1, 4], [13, -6, 1, 4], [3, -2, 3, 1], [9, -2, 3, 1]].forEach(([dx, dy, w, h]) => rect(ctx, dark, x + dx, y + dy, w, h));
        box(ctx, rgb([7, 4, 1]), x + 11, y - 9, 4, 2); // somebody lives there
        rect(ctx, BLACK, x + 14, y - 9, 1, 1);
    },
    tall(ctx, look, x, y) {
        const [main, dark] = look.hatColor.map(rgb);
        box(ctx, main, x + 2, y - 12, 11, 11);
        box(ctx, dark, x - 3, y - 1, 21, 2);
        rect(ctx, rgb(look.accent), x + 2, y - 5, 11, 3);
        rect(ctx, rgb([4, 4, 4]), x + 3, y - 11, 1, 5);
        clover(ctx, x + 7, y - 9);
    },
    fleece(ctx, look, x, y) { // a sheep that has been to every feast in the mountains
        box(ctx, rgb([6, 6, 5]), x - 3, y - 8, 21, 9);
        rect(ctx, BLACK, x - 3, y - 9, 1, 1);
        rect(ctx, BLACK, x + 17, y - 9, 1, 1);
        for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
            const [cx, cy] = [x - 2 + i * 4 + (row % 2) * 2 - (i === 4 && row % 2 ? 2 : 0), y - 7 + row * 3];
            rect(ctx, WHITE, cx, cy, 2, 1);
            rect(ctx, rgb([4, 4, 4]), cx + 1, cy + 1, 2, 1);
        }
    },
    headband(ctx, look, x, y) {
        box(ctx, rgb(look.accent), x, y + 1, 15, 2);
        box(ctx, rgb(look.accent), x - 2, y + 3, 2, 6);
    },
    wreath(ctx, look, x, y) {
        const flowers = [[7, 7, 7], [6, 0, 1], look.accent, [6, 0, 1], [7, 7, 7]].map(rgb);
        rect(ctx, BLACK, x - 2, y - 4, 19, 6);
        rect(ctx, rgb([0, 4, 1]), x - 1, y - 2, 17, 3);
        flowers.forEach((color, i) => {
            rect(ctx, color, x + i * 4 - 1, y - 3, 3, 3);
            rect(ctx, rgb([7, 6, 0]), x + i * 4, y - 2, 1, 1);
        });
    },
    scarf(ctx, look, x, y) {
        const [main, dark] = look.hatColor.map(rgb);
        box(ctx, main, x - 1, y - 4, 17, 6);
        rect(ctx, main, x + 2, y - 6, 11, 2);
        rect(ctx, BLACK, x + 2, y - 7, 11, 1);
        box(ctx, main, x - 3, y + 1, 3, 11);
        box(ctx, main, x + 15, y + 1, 3, 11);
        box(ctx, dark, x + 16, y + 11, 5, 4); // the knot
        [[2, -3], [7, -5], [11, -2], [-2, 5], [16, 7]].forEach(([dx, dy]) => rect(ctx, rgb(look.accent), x + dx, y + dy, 2, 2));
    }
};

// --- Head ----------------------------------------------------------------------

function drawHead(ctx, look, pose, hx, hy, puff) {
    const { mood } = pose;
    const hair = rgb(look.hair[0]);
    const shade = rgb(look.hair[1]);
    const skin = {
        choking: look.skin.choke,
        burpSwell: look.skin.hot
    }[mood] || (pose.sick && look.skin.base.map((c, i) => Math.max(0, i === 1 ? c : c - 3))) || (pose.swallowing ? look.skin.flush : [look.skin.base, look.skin.flush, look.skin.hot, look.skin.choke][pose.flush]);

    HAIR_BEHIND[look.style]?.(ctx, hair, hx, hy, shade);

    rect(ctx, BLACK, hx - 1 - puff, hy, 17 + puff * 2, 12);
    rect(ctx, BLACK, hx + 1, hy - 1, 13, 14);
    rect(ctx, BLACK, hx - 3, hy + 4, 3, 4);
    rect(ctx, BLACK, hx + 15, hy + 4, 3, 4);

    const fill = rgb(skin);
    rect(ctx, fill, hx - puff, hy + 1, 15 + puff * 2, 10);
    rect(ctx, fill, hx + 2, hy, 11, 12);
    rect(ctx, fill, hx - 2, hy + 5, 2, 2);
    rect(ctx, fill, hx + 15, hy + 5, 2, 2);

    HAIR_TOP[look.style](ctx, hair, hx, hy, shade, rgb(look.accent), pose.act);
}

function drawBeard(ctx, look, hx, hy) {
    const hair = rgb(look.hair[0]);
    if (look.beard === 'full') {
        box(ctx, hair, hx + 1, hy + 9, 13, 5);
        rect(ctx, hair, hx - 1, hy + 6, 4, 4);
        rect(ctx, hair, hx + 12, hy + 6, 4, 4);
        box(ctx, hair, hx + 3, hy + 13, 9, 3);
        rect(ctx, rgb(look.hair[1]), hx + 4, hy + 13, 1, 2);
    }
}

function drawMoustache(ctx, look, hx, hy) {
    const hair = rgb(shift(look.hair[0], 1));
    rect(ctx, BLACK, hx + 2, hy + 6, 12, 3);
    rect(ctx, BLACK, hx, hy + 8, 5, 5);
    rect(ctx, BLACK, hx + 11, hy + 8, 5, 5);
    rect(ctx, hair, hx + 3, hy + 7, 10, 2);
    rect(ctx, hair, hx + 1, hy + 8, 4, 4);
    rect(ctx, hair, hx + 11, hy + 8, 4, 4);
    rect(ctx, rgb(look.hair[1]), hx + 7, hy + 7, 1, 2);
}

const GLASSES = {
    thick(ctx, hx, hy) { // the bottoms of two bottles
        [hx + 1, hx + 8].forEach((x) => {
            box(ctx, rgb([6, 7, 7]), x, hy + 2, 6, 5);
            rect(ctx, BLACK, x + 2, hy + 3, 3, 3);
            rect(ctx, WHITE, x + 2, hy + 3, 1, 1);
        });
    },
    shades(ctx, hx, hy) {
        rect(ctx, BLACK, hx - 1, hy + 2, 17, 2);
        [hx + 1, hx + 8].forEach((x) => {
            rect(ctx, BLACK, x, hy + 3, 6, 4);
            rect(ctx, rgb([2, 3, 5]), x + 1, hy + 4, 2, 1);
            rect(ctx, rgb([4, 5, 7]), x + 1, hy + 3, 1, 1);
        });
    },
    heart(ctx, hx, hy) {
        const [frame, lens] = [rgb([7, 0, 3]), rgb([7, 7, 7])];
        [hx, hx + 8].forEach((x) => {
            [[1, 2], [5, 2], [7, 5], [7, 5], [5, 3], [3, 1]].forEach(([outer, inner], dy) => {
                if (dy === 0) {
                    [1, 4].forEach((dx) => rect(ctx, frame, x + dx, hy + 1, 2, 1));
                    return;
                }
                rect(ctx, frame, x + 3 - (outer >> 1), hy + 1 + dy, outer, 1);
                rect(ctx, lens, x + 3 - (inner >> 1), hy + 1 + dy, inner, 1);
            });
            rect(ctx, frame, x + 3, hy + 2, 1, 1);
            rect(ctx, BLACK, x + 3, hy + 3, 2, 2);
        });
    }
};

/** Eyes while nothing in particular happens; everybody looks at the world differently. */
const EYES = {
    open(ctx, look, hx, hy) {
        [hx + 3, hx + 9].forEach((x) => {
            rect(ctx, WHITE, x, hy + 4, 3, 2);
            rect(ctx, BLACK, x + 2, hy + 4, 1, 2);
        });
    },
    lids(ctx, look, hx, hy) { // it is comfortable here
        EYES.open(ctx, look, hx, hy);
        rect(ctx, rgb(look.skin.shade), hx + 2, hy + 3, 5, 2);
        rect(ctx, rgb(look.skin.shade), hx + 8, hy + 3, 5, 2);
    },
    shut(ctx, look, hx, hy) {
        [hx + 2, hx + 9].forEach((x) => {
            rect(ctx, BLACK, x, hy + 4, 1, 1);
            rect(ctx, BLACK, x + 1, hy + 5, 3, 1);
            rect(ctx, BLACK, x + 4, hy + 4, 1, 1);
        });
    },
    wink(ctx, look, hx, hy) {
        rect(ctx, WHITE, hx + 9, hy + 3, 3, 3);
        rect(ctx, BLACK, hx + 10, hy + 4, 2, 2);
        rect(ctx, BLACK, hx + 2, hy + 5, 1, 1);
        rect(ctx, BLACK, hx + 3, hy + 4, 3, 1);
        rect(ctx, BLACK, hx + 6, hy + 5, 1, 1);
    },
    side(ctx, look, hx, hy) { // it was not me
        [hx + 3, hx + 9].forEach((x) => {
            rect(ctx, WHITE, x, hy + 4, 3, 2);
            rect(ctx, BLACK, x, hy + 4, 1, 2);
        });
    },
    up(ctx, look, hx, hy) {
        [hx + 3, hx + 9].forEach((x) => {
            rect(ctx, WHITE, x, hy + 3, 3, 3);
            rect(ctx, BLACK, x + 1, hy + 3, 1, 1);
            rect(ctx, rgb([0, 5, 2]), x + 1, hy + 4, 1, 1);
        });
    }
};

/** Mouths while there is no hose in them. */
const MOUTHS = {
    smile(ctx, ink, hx, hy) {
        rect(ctx, ink, hx + 5, hy + 9, 5, 1);
        rect(ctx, ink, hx + 4, hy + 8, 1, 1);
        rect(ctx, ink, hx + 10, hy + 8, 1, 1);
    },
    grin(ctx, ink, hx, hy) {
        rect(ctx, BLACK, hx + 3, hy + 8, 9, 3);
        rect(ctx, WHITE, hx + 4, hy + 8, 7, 1);
        rect(ctx, rgb([6, 0, 1]), hx + 5, hy + 10, 5, 1);
    },
    gold(ctx, ink, hx, hy) {
        MOUTHS.grin(ctx, ink, hx, hy);
        rect(ctx, rgb([7, 6, 0]), hx + 5, hy + 8, 2, 1);
    },
    gap(ctx, ink, hx, hy) {
        MOUTHS.grin(ctx, ink, hx, hy);
        rect(ctx, BLACK, hx + 7, hy + 8, 1, 1);
    },
    smirk(ctx, ink, hx, hy) {
        rect(ctx, ink, hx + 5, hy + 10, 4, 1);
        rect(ctx, ink, hx + 9, hy + 9, 2, 1);
        rect(ctx, ink, hx + 11, hy + 8, 1, 1);
    },
    sneer(ctx, ink, hx, hy) {
        rect(ctx, BLACK, hx + 4, hy + 9, 6, 1);
        rect(ctx, BLACK, hx + 8, hy + 8, 4, 2);
        rect(ctx, WHITE, hx + 9, hy + 8, 2, 1);
    },
    flat(ctx, ink, hx, hy) {
        rect(ctx, ink, hx + 4, hy + 9, 6, 1);
    },
    puffed(ctx, ink, hx, hy) { // holding something in
        rect(ctx, rgb([7, 1, 2]), hx, hy + 7, 4, 3);
        rect(ctx, rgb([7, 1, 2]), hx + 11, hy + 7, 4, 3);
        rect(ctx, ink, hx + 6, hy + 9, 3, 1);
        rect(ctx, BLACK, hx + 5, hy + 8, 1, 1);
        rect(ctx, BLACK, hx + 9, hy + 8, 1, 1);
    },
    talk(ctx, ink, hx, hy, time) {
        const open = [1, 4, 2, 4, 3][Math.floor(time * 11) % 5];
        rect(ctx, ink, hx + 3, hy + 8 - (open > 2 ? 1 : 0), 9, open + 1);
        rect(ctx, BLACK, hx + 4, hy + 8, 7, open - 1);
        if (open > 2) rect(ctx, WHITE, hx + 4, hy + 8, 7, 1);
    }
};

function drawFace(ctx, look, pose, hx, hy, puff) {
    const { mood } = pose;
    const dirndl = look.body === 'dirndl' || look.lady;
    const brow = rgb(isPale(look.hair[0]) ? look.hair[1] : look.hair[0]);
    const lips = rgb([6, 0, 1]);

    drawBeard(ctx, look, hx, hy);

    if (mood === 'choking') {
        rect(ctx, BLACK, hx + 3, hy + 4, 3, 1);
        rect(ctx, BLACK, hx + 4, hy + 3, 1, 3);
        rect(ctx, BLACK, hx + 9, hy + 4, 3, 1);
        rect(ctx, BLACK, hx + 10, hy + 3, 1, 3);
        rect(ctx, BLACK, hx + 5, hy + 8, 6, 3);
        rect(ctx, rgb([7, 6, 1]), hx + 8, hy + 8, 4, 2);
    } else if (mood === 'burpSwell') {
        rect(ctx, '#FFFFFF', hx + 3, hy + 3, 3, 3);
        rect(ctx, '#FFFFFF', hx + 9, hy + 3, 3, 3);
        rect(ctx, BLACK, hx + 4, hy + 4, 1, 1);
        rect(ctx, BLACK, hx + 10, hy + 4, 1, 1);
        rect(ctx, BLACK, hx + 5, hy + 8, 5, 1);
    } else if (mood === 'burpBlast') {
        rect(ctx, BLACK, hx + 3, hy + 4, 3, 1);
        rect(ctx, BLACK, hx + 9, hy + 4, 3, 1);
        rect(ctx, BLACK, hx + 4, hy + 6, 8, 6);
        rect(ctx, rgb([6, 0, 1]), hx + 5, hy + 8, 6, 3);
        rect(ctx, rgb([5, 7, 3]), hx + 9, hy + 7, 4, 3);
    } else if (mood === 'asleep') { // eyes shut, still on the hose
        rect(ctx, BLACK, hx + 3, hy + 5, 3, 1);
        rect(ctx, BLACK, hx + 9, hy + 5, 3, 1);
        rect(ctx, rgb(look.skin.cheek), hx + 1, hy + 7, 2, 2);
        rect(ctx, rgb(look.skin.cheek), hx + 12, hy + 7, 2, 2);
        rect(ctx, BLACK, hx + 8, hy + 8, 6, 4);
        rect(ctx, rgb(look.skin.shade), hx + 8, hy + 9, 4, 2);
        rect(ctx, rgb([7, 6, 1]), hx + 12, hy + 9, 2, 3);
    } else if (mood === 'done') {
        rect(ctx, BLACK, hx + 4, hy + 4, 2, 2);
        rect(ctx, BLACK, hx + 9, hy + 4, 2, 2);
        rect(ctx, rgb(look.skin.cheek), hx + 2, hy + 6, 2, 2);
        rect(ctx, rgb(look.skin.cheek), hx + 11, hy + 6, 2, 2);
        rect(ctx, BLACK, hx + 4, hy + 8, 7, 3);
        rect(ctx, '#FFFFFF', hx + 5, hy + 8, 5, 1);
    } else {
        if (pose.brows) drawBrows(ctx, brow, hx, hy, pose.brows);
        else {
            rect(ctx, brow, hx + 3, hy + 2, 3, 1);
            rect(ctx, brow, hx + 9, hy + 2, 3, 1);
        }
        const effort = EFFORT_EYES[pose.eyes];
        if (effort) effort(ctx, hx, hy, pose.time);
        else EYES[pose.eyes ?? look.eyes](ctx, look, hx, hy);
        if (dirndl && !pose.eyes && look.eyes === 'open') { // lashes
            rect(ctx, BLACK, hx + 3, hy + 3, 3, 1);
            rect(ctx, BLACK, hx + 9, hy + 3, 3, 1);
        }

        rect(ctx, rgb(look.skin.shade), hx + 7, hy + 6, 2, 2);
        rect(ctx, rgb(look.skin.cheek), hx + 1 - puff, hy + 7, 2 + puff, 2);
        rect(ctx, rgb(look.skin.cheek), hx + 12, hy + 7, 2 + puff, 2);

        if (pose.arms === 'hold') { // round mouth on the hose
            rect(ctx, BLACK, hx + 8, hy + 8, 6, 4);
            rect(ctx, rgb(look.skin.shade), hx + 8, hy + 9, 4, 2);
            rect(ctx, rgb([7, 6, 1]), hx + 12, hy + 9, 2, 2);
        } else if (EFFORT_MOUTHS[pose.mouth]) {
            EFFORT_MOUTHS[pose.mouth](ctx, hx, hy, pose.time);
        } else {
            MOUTHS[pose.mouth ?? look.mouth](ctx, dirndl ? lips : BLACK, hx, hy, pose.time);
        }
    }
    if (look.beard === 'moustache') drawMoustache(ctx, look, hx, hy - (LIFTS_MOUSTACHE.has(pose.mouth) ? 2 : 0));
    if (look.glasses) GLASSES[look.glasses](ctx, hx, hy + pose.slip);
    if (look.glasses && pose.act.fog) { // something strong has gone past them
        const h = Math.min(4, pose.act.fog);
        [hx + 1, hx + 8].forEach((x) => rect(ctx, rgb([6, 6, 7]), x + (pose.act.fog > 4 ? 0 : 1), hy + 7 - h + pose.slip, pose.act.fog > 4 ? 6 : 4, h));
    }
}

// --- The whole figure ------------------------------------------------------------

const STANDING = {
    mood: 'normal', arms: 'rest', bob: 0, belly: 0, lift: 0, tilt: 0,
    time: 0, swallowing: false, puff: 0, gulp: null, sweat: false,
    angle: 0, red: 0, flex: 0, free: null, right: null, crouch: 0, knees: [0, 0], feet: [0, 0], air: 0, sway: 0,
    level: null, rises: 1, seat: 0, fist: null, neck: null, eyes: null, brows: null, mouth: null, flush: 0, slip: 0, bloom: 0, act: {}, sick: false, shadow: true, hat: true, mirrored: false
};

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} look one of looks.js
 * @param {number} x middle of the figure
 * @param {number} y the ground under the feet
 * @param {object} [state] what the figure is doing:
 *   mood 'normal' | 'asleep' | 'choking' | 'burpSwell' | 'burpBlast' | 'done'
 *   arms 'rest' | 'hold' (right hand raised to x+18, y-61, mouth at x+4, y-56: a hose, a mug)
 *   bob (px), belly (px on each side), puff (cheeks), swallowing,
 *   gulp {at: 0..1, hold: true}, lift and tilt (the hat leaving the head),
 *   time (s, for trembling), sweat
 * and for whoever holds something heavy (effort.js):
 *   arms 'stretch': the right arm straight out to the side, at `angle` (rad, up is positive),
 *     `red` 0..1 how much it hurts, `flex` 0..1 the biceps
 *   free {x, y}: where the left hand is, from the middle of the shoulders; null: on the hip
 *   crouch (px down in the knees), knees [px, px] sideways, air (px off the ground), sway (px
 *     sideways, everything above the knees), neck {x, y} how far the head has left the shoulders
 *   eyes, brows, mouth: instead of the figure's own; flush 0..3, slip (px, glasses)
 *   bloom 0..1: how far Gertrud has grown (quirks.js)
 *   level 'mouth' | 'shoulders': an event with something at a fixed height. Whoever is too long for
 *     it bends the knees, whoever is too short is lifted by levelled(look).crate: that crate of beer
 *     (footing.js) is up to the event. `rises` 0..1: how far they are up there, or down
 * and for whoever sits down:
 *   seat: how many px above the ground they sit; crouch comes on top. The stool is up to the event
 *   fist: the height (canvas y) that the fist of a stretched arm has to be at, instead of `angle`
 * and for the rituals before a turn (rituals/):
 *   right {x, y}: like `free`, for the right hand, arms 'up', feet [px, px] off the ground, act: what the trademark is doing (quirks.js)
 * and for their favourite drinks (drinks/):
 *   hat: false while they hold it in their hands
 * and for whoever sits on the other side of a table:
 *   mirrored: everything the other way round, what is written on them excepted
 * @returns {{head: {x, y}, mouth: {x, y}, fist: {x, y}, hand: {x, y}|null, right: {x, y}|null, belt: {x, y}}} where
 *   these are on the screen: the top left of the face, the middle of the others
 */
export function drawFrontFigure(ctx, look, x, y, state = {}) {
    const pose = { ...STANDING, ...state };
    const { build } = look;
    pose.belly += look.girth + build.belly;
    const { mood, bob, belly, puff } = pose;
    const waist = Math.round(belly * 0.85) + build.waist;
    const dirndl = look.body === 'dirndl';
    const ty = 124 + bob - build.torso;
    let crate = 0;
    if (pose.level) {
        const needs = levelled(look, pose.level);
        crate = Math.round(needs.crate * pose.rises);
        const stoop = Math.round(needs.stoop * pose.rises);
        const bow = Math.ceil(stoop / 4);
        pose.crouch += stoop;
        pose.knees = [pose.knees[0] - bow, pose.knees[1] + bow];
    }
    const [left, top] = [Math.round(x) - CX, Math.round(y) - FEET - crate];
    const seat = pose.seat && FEET - Math.round(pose.seat); // its top, in the coordinates of this file
    if (seat) {
        pose.crouch += seat - 149 + build.legs;
        pose.knees = [pose.knees[0] - 3, pose.knees[1] + 3];
    }
    if (pose.fist !== null) pose.angle = angleFor(look, ty + pose.crouch - build.legs - pose.air, belly, pose.fist - top);

    ctx.save();
    ctx.translate(left, top);
    if (pose.mirrored) {
        ctx.translate(2 * CX + 1, 0);
        ctx.scale(-1, 1);
    }

    if (pose.shadow) { // on the ground; it widens subtly with the belly
        const wide = Math.floor(belly / 2) + build.apart;
        rect(ctx, rgb([2, 1, 0]), CX - 14 - wide, 171, 30 + wide * 2, crate ? 1 : 3);
        rect(ctx, rgb([2, 1, 0]), CX - 10, 170, 22, 1);
    }

    const at = {
        look, ty, hx: CX - 7, hy: 106 + bob - build.torso - build.neck - (mood === 'burpBlast' ? 2 : 0), time: pose.time, tilt: pose.tilt, lift: pose.lift,
        hands: (mood === 'normal' || mood === 'asleep') && pose.arms !== 'up',
        rest: mood === 'normal' && pose.arms === 'rest',
        chewing: mood === 'normal' && pose.arms !== 'hold' && !pose.mouth,
        act: pose.act, feet: pose.feet,
        crouch: pose.crouch, knees: pose.knees, bloom: pose.bloom, left: { x: 0, y: 0 }, right: { x: 0, y: 0 },
        out: build.shoulders, floor: FEET + build.legs - pose.crouch, legs: legsOf(look), mirrored: pose.mirrored
    };
    if (pose.neck) {
        at.hx += Math.round(pose.neck.x);
        at.hy += Math.round(pose.neck.y);
    }
    const quirk = QUIRKS[look.id] || {};
    ctx.translate(0, -pose.air);
    ctx.save();
    ctx.translate(pose.sway, pose.crouch - build.legs);
    quirk.behind?.(ctx, at);
    ctx.restore();

    if (!seat) {
        if (dirndl) drawDirndlLegs(ctx, look, pose.knees, pose.feet);
        else drawTrachtenLegs(ctx, look, pose.knees, pose.feet);
        quirk.legs?.(ctx, at);
    }

    ctx.translate(pose.sway, pose.crouch - build.legs);
    if (seat) { // the legs come towards you, so they are in front of the trousers, but behind the belly
        if (!dirndl) drawLederhosen(ctx, look, waist);
        ctx.save();
        ctx.translate(-pose.sway, build.legs - pose.crouch);
        (dirndl ? drawDirndlShins : drawTrachtenLap)(ctx, look, seat, pose.knees);
        quirk.legs?.(ctx, at);
        if (dirndl) drawDirndlLap(ctx, look, waist, seat, pose.knees[1]);
        ctx.restore();
    }
    if (dirndl) {
        if (!seat) drawDirndlSkirt(ctx, look, waist);
        drawDirndlTop(ctx, look, ty, belly, waist, bob);
        drawPuffSleeves(ctx, look, ty);
    } else {
        if (!seat) drawLederhosen(ctx, look, waist);
        drawShirt(ctx, look, ty, belly, waist);
        if (look.coat) drawCoat(ctx, look, { ty, rows: rowsOf(look), half: (dy) => chestAt(look, dy, belly) }); // not from here
        else drawSuspenders(ctx, look, ty, belly);
    }

    quirk.body?.(ctx, at);

    // Neck and the travelling gulp
    const chin = 118 + bob - build.torso - build.neck;
    const long = ty - chin; // 6 px on the plain figure
    const thick = 3 + build.throat;
    const gulpY = Math.round(chin + (pose.gulp ? pose.gulp.at * long : long / 2));
    rect(ctx, BLACK, CX - thick - 1, chin, thick * 2 + 3, long + 1);
    rect(ctx, rgb(look.skin.shade), CX - thick, chin, thick * 2 + 1, long);
    rect(ctx, pose.gulp?.hold ? rgb([0, 7, 2]) : rgb(look.skin.base), CX - thick + 1, gulpY, thick * 2 - 1, 2);

    if (pose.free) { // the free hand, and whatever it carries
        const hand = drawFreeArm(ctx, look, ty, belly, handAt(look, ty, pose.free));
        at.left = { x: hand.x - (CX - 13), y: hand.y - (ty + 13) };
        at.hand = hand;
    }
    if (pose.right) {
        const hand = drawFreeArm(ctx, look, ty, belly, handAt(look, ty, pose.right), true);
        at.right = { x: hand.x - (CX + 13), y: hand.y - (ty + 13) };
        at.other = hand;
    }
    drawArms(ctx, look, pose, ty, 106 + bob - build.torso - build.neck);

    const { hx, hy } = at;
    if (pose.neck) drawNeck(ctx, look, ty, hx, hy);
    drawHead(ctx, look, pose, hx, hy, puff);
    if (look.hat && pose.hat) HATS[look.hat](ctx, look, hx + pose.tilt, hy + pose.lift);
    drawFace(ctx, look, pose, hx, hy, puff);
    quirk.front?.(ctx, at);

    if ((mood === 'normal' || mood === 'asleep') && pose.arms === 'hold') { // the hand round the hose
        const grip = 108 + bob - build.torso - build.neck;
        const more = Math.max(0, build.arm);
        rect(ctx, BLACK, CX + 15, grip, 6 + more, 6);
        rect(ctx, rgb(look.skin.base), CX + 16, grip + 1, 4 + more, 4);
    }
    if (pose.sweat) rect(ctx, rgb([3, 6, 7]), hx - 4, hy + 1, 2, 2);

    ctx.restore();

    const [dx, dy] = [pose.sway, top + pose.crouch - build.legs - pose.air];
    const onScreen = ({ x: px, y: py }) => ({ x: left + (pose.mirrored ? 2 * CX - px - dx : px + dx), y: py + dy });
    return {
        head: pose.mirrored ? onScreen({ x: hx + 14, y: hy }) : onScreen({ x: hx, y: hy }),
        mouth: onScreen({ x: hx + 7, y: hy + 10 }),
        fist: onScreen(fistAt(look, ty, belly, pose.angle)),
        hand: at.hand ? onScreen(at.hand) : null,
        right: at.other ? onScreen(at.other) : null,
        belt: onScreen({ x: CX, y: 142 })
    };
}

/**
 * Where a hand is meant to be. Poses are written for the plain figure: beside the body it moves out
 * with the shoulders, or with the waist when it is that low, and up at the face with the head.
 */
function handAt(look, ty, { x, y }) {
    const { shoulders, waist, neck, torso } = look.build;
    const share = (from, value, over) => Math.max(0, Math.min(1, (value - from) / over));
    const low = share(4, y, 6);
    const out = Math.round((shoulders + (waist - shoulders) * low) * share(9, Math.abs(x), 6)) * Math.sign(x);
    const up = Math.round(neck * share(2, -y, 8)) - Math.round(torso * low);
    return { x: CX + x + out, y: ty + y - up };
}

/** A neck that follows a head on its way: from the collar in a bow to the chin. */
function drawNeck(ctx, look, ty, hx, hy) {
    const from = { x: CX, y: ty - 1 };
    const to = { x: hx + 7, y: hy + 9 };
    const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y)) + 1;
    const rise = Math.min(14, Math.abs(to.x - from.x) * 0.5);
    const point = (i) => {
        const t = i / steps;
        return [Math.round(from.x + (to.x - from.x) * t), Math.round(from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * rise)];
    };
    for (let i = 0; i <= steps; i++) { const [px, py] = point(i); rect(ctx, BLACK, px - 4, py - 3, 9, 7); }
    for (let i = 0; i <= steps; i++) { const [px, py] = point(i); rect(ctx, rgb(look.skin.base), px - 3, py - 2, 7, 5); }
    for (let i = 2; i <= steps; i += 3) { const [px, py] = point(i); rect(ctx, rgb(look.skin.shade), px - 1, py + 1, 3, 1); }
}
