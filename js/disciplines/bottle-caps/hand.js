import { painted } from '../../render/painted.js';
import { rgb } from '../../render/palette.js';
import { board } from '../../shared/Hud.js';
import { HANDS, drawCuff, drawPalm, limb } from '../../shared/athlete/closeUp.js';
import { getLook } from '../../shared/athlete/looks.js';
import { rect, shift } from '../../shared/athlete/frontPixels.js';
import { STEEL } from './cast.js';
import { coloursOf } from './things.js';
import { fingerCap } from './trickViews.js';

// The finger from close up while it is bent: that is what tells how far the cap will go, and how long
// this can go well. The hand comes from the left, the thumb holds the finger back, the cap waits.

const PICTURE = { x: 6, y: 46, w: 88, h: 56, opens: 0.12 };
const NAIL = { x: 66, y: 34 };          // where the tip is when it is let go
const PHASES = 12;

const canvas = painted(PICTURE.w, PICTURE.h, () => {});

function paint(ctx, { look, bent, strain, flicked, colours, time, steel, asleep, jolt }) {
    const { w, h } = PICTURE;
    const hand = steel ? { ...HANDS[look.id], nails: [6, 6, 7], hairs: false, dirty: false } : HANDS[look.id] ?? {};
    const skin = strain > 0 && Math.floor(time * PHASES) % 2 ? shift(look.skin.flush, 0) : look.skin.base;
    const tones = [rgb(skin), rgb(shift(skin, 1)), rgb(look.skin.shade)];
    for (let y = 0; y < h; y += 1) rect(ctx, rgb(y % 14 === 13 ? [3, 1, 0] : y % 14 < 7 ? [6, 4, 1] : [5, 3, 1]), 0, y, w, 1); // the table
    for (const [x, y, long] of [[50, 4, 26], [58, 17, 22], [40, 50, 30], [4, 8, 18]]) rect(ctx, rgb([4, 2, 0]), x, y, long, 1);
    const shakes = (strain > 0 ? (Math.floor(time * 24) % 2) * 2 - 1 : 0) + Math.round(jolt * 5);

    ctx.save();
    if (asleep) ctx.translate(0, 6); // a cap needs room
    // the cap, on its own shadow; gone once it has been hit
    if (!flicked) {
        const [cx, cy] = [78, NAIL.y + 1];
        for (let dy = -8; dy <= 8; dy++) {
            const half = Math.round(Math.sqrt(72 - dy * dy));
            rect(ctx, '#000000', cx - half - 1, cy + dy, half * 2 + 3, 1);
            rect(ctx, rgb([5, 5, 6]), cx - half, cy + dy, half * 2 + 1, 1);
            if (Math.abs(dy) < 7) rect(ctx, colours[0], cx - Math.max(0, half - 2), cy + dy, Math.max(0, half - 2) * 2 + 1, 1);
        }
        rect(ctx, colours[1], cx - 2, cy - 3, 5, 7);
        rect(ctx, colours[1], cx - 4, cy - 1, 9, 3);
        rect(ctx, '#FFFFFF', cx - 4, cy - 5, 3, 1);
    }

    ctx.save();
    ctx.translate(-10 - Math.round(bent * 6) + shakes, -2);
    drawPalm(ctx, look, hand, tones, hand.wide ? 5 : 4);
    drawCuff(ctx, look, hand);
    [47, 39].forEach((y) => limb(ctx, [[39, y], [46, y], [50, y + 1]], hand.wide ? 5 : 4, tones, { grows: 43 })); // two that stay at home
    ctx.restore();

    // the finger: from the knuckle up in an arch, and down behind the thumb; let go, it is straight
    const [kx, ky] = [30 - Math.round(bent * 6) + shakes, 28];
    const edge = 34 - Math.round(bent * 6) + shakes; // of the hand it grows out of
    if (flicked) {
        limb(ctx, [[kx, ky], [kx + 20, ky + 1], [NAIL.x + 6, NAIL.y]], 4, tones, { grows: edge });
        rect(ctx, rgb(hand.nails ?? shift(skin, 1)), NAIL.x + 3, NAIL.y - 3, 5, 3);
        for (const [x, y, long] of [[NAIL.x + 12, NAIL.y - 9, 8], [NAIL.x + 14, NAIL.y - 1, 8], [NAIL.x + 12, NAIL.y + 7, 8]]) rect(ctx, rgb([7, 7, 3]), x, y, long, 1);
    } else {
        const arch = Math.round(8 + bent * 11);
        const tip = [Math.round(NAIL.x - 8 - bent * 13) + shakes, NAIL.y + 2];
        limb(ctx, [[kx, ky], [Math.round((kx + tip[0]) / 2) + 3, ky - arch], [tip[0] + 2, ky - Math.round(arch * 0.4)]], 4, tones, { grows: edge - 2 });
        const [top, end] = [ky - Math.round(arch * 0.4), NAIL.y + 2]; // the last joint hangs down, all the way to the thumb
        rect(ctx, '#000000', tip[0] - 2, top, 10, end - top + 1);
        rect(ctx, '#000000', tip[0], end + 1, 6, 1);
        rect(ctx, tones[0], tip[0] - 1, top, 8, end - top);
        rect(ctx, tones[0], tip[0], end, 6, 1);
        rect(ctx, tones[2], tip[0] - 1, top + 2, 2, end - top - 3);
        rect(ctx, tones[2], tip[0] + 5, end - 7, 2, 1);
        rect(ctx, rgb(hand.nails ?? shift(skin, 1)), tip[0] + 4, end - 5, 3, 4);
        limb(ctx, [[24, 44], [38, 46], [tip[0] + 1, NAIL.y + 9]], 5, tones, { grows: edge - 5 }); // the thumb, in front of it
        rect(ctx, tones[2], tip[0] - 3, NAIL.y + 6, 5, 1);
        if (steel) for (const [x, y] of [[kx + 4, ky - 3], [Math.round((kx + tip[0]) / 2) + 3, ky - arch + 1], [34, 45]]) { // riveted
            rect(ctx, '#000000', x - 1, y - 1, 4, 4);
            rect(ctx, '#FFFFFF', x, y, 2, 2);
        }
        if (asleep) { // it even has its eyes shut
            const [x, y] = [Math.round((kx + tip[0]) / 2) + 5, ky - arch];
            fingerCap(ctx, x, y, 2);
            for (const dx of [-7, 4]) rect(ctx, '#000000', x + dx, y + 5, 4, 1);
        }
    }
    ctx.restore();
    if (strain > 0) for (const [x, y] of [[20, 6], [30, 2], [40, 5]]) rect(ctx, rgb([3, 6, 7]), x, y + Math.floor(time * 20) % 4, 2, 3);
}

/** `run` is a BottleCapsRun; there is only something to see while the finger is bent, and right after that. */
export function drawHand(ctx, run) {
    const { phase, finger, age, players, current } = run;
    const flicked = phase === 'SLIDE' && age < 0.4;
    if (!(phase === 'AIM' && finger.locked !== null) && !flicked) return;
    const { x, y, w, h, opens } = PICTURE;
    const open = flicked ? Math.min(1, (0.4 - age) / opens) : Math.min(1, finger.held / opens);
    const high = Math.max(6, Math.round(h * Math.ceil(open * 3) / 3));
    const player = players[current];
    const sheet = canvas();
    paint(sheet.getContext('2d'), {
        look: finger.steel ? { ...getLook(player.look), ...STEEL } : getLook(player.look), steel: finger.steel, asleep: finger.asleep, jolt: flicked ? 0 : finger.jolt, bent: flicked ? 0 : Math.ceil(finger.bent * 10) / 10, strain: flicked ? 0 : finger.strain,
        flicked, colours: coloursOf(player), time: run.time
    });
    const top = y + ((h - high) >> 1);
    board(ctx, x, top, w, high);
    ctx.drawImage(sheet, 0, top - y, w, high, x, top, w, high);
}
