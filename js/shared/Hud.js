import { rgb } from '../render/palette.js';
import { drawText, textWidth } from '../render/PixelFont.js';
import { view } from '../render/view.js';
import { painted } from '../render/painted.js';
import { box } from '../render/woodwork.js';

// Parts of the screen every event draws the same way.

/**
 * A slate in a wooden frame, as it hangs in every tent: what all boards and cards are
 * written on. (x, y, w, h) is the slate; the frame goes round it.
 */
export function board(ctx, x, y, w, h, slate = rgb([1, 1, 1])) {
    const frame = (colour, dx, dy, width, height) => {
        ctx.fillStyle = colour;
        ctx.fillRect(x + dx, y + dy, width, height);
    };
    frame('#000000', -4, -4, w + 8, h + 8);
    frame(rgb([4, 2, 0]), -3, -3, w + 6, h + 6);
    frame(rgb([6, 4, 1]), -3, -3, w + 6, 1);
    frame(rgb([6, 4, 1]), -3, -3, 1, h + 6);
    frame(rgb([2, 1, 0]), -3, h + 2, w + 6, 1);
    frame(rgb([2, 1, 0]), w + 2, -3, 1, h + 6);
    frame('#000000', -1, -1, w + 2, h + 2);
    frame(slate, 0, 0, w, h);
}

/** Status line directly under the header. */
export function drawToast(ctx, text, alarmed) {
    board(ctx, 99, 28, 118, 12);
    ctx.fillStyle = alarmed ? rgb([7, 0, 0]) : rgb([0, 6, 2]);
    ctx.fillRect(99, 28, 118, 1);
    ctx.fillRect(99, 39, 118, 1);
    ctx.fillStyle = alarmed ? rgb([7, 4, 0]) : rgb([7, 6, 1]);
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    drawText(ctx, text, 158, 38, 114);
    ctx.textAlign = 'left';
}

/** The player's name in the bottom strip, for as long as no control bar is there. */
export function drawNamePlate(ctx, player) {
    board(ctx, 118, 180, 84, 11);
    ctx.fillStyle = player.sponsor?.ui_accent || '#FFDB00';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    drawText(ctx, player.name, 160, 189, 80);
    ctx.textAlign = 'left';
}

/**
 * The big A and B at both sides, on the heads of two barrels.
 * @param {object} state
 * @param {'BUTTON_A'|'BUTTON_B'|null} state.next the button that is wanted now
 * @param {boolean} state.locked nothing may be pressed: both show WAIT
 * @param {string} [state.lockedLabel] what they say instead of WAIT
 * @param {{a: boolean, b: boolean}} [state.lit] instead of `next`, where both can be wanted
 * @param {(string|null)[]} [state.calls] now or never: a word instead of the letter A or B, and the barrel turns gold
 * @param {string[]} [state.subs] what stands below A and B, up to 11 characters; an empty one has no board
 * @param {number|{a: number, b: number}} [state.waiting] 0..1: how much of a break B still needs, or each of the two
 */
export function drawActionButtons(ctx, {
    next = null, locked, lockedLabel = 'WAIT', flashA, flashB, mobile, lit = null, calls = [null, null], subs = null, waiting = 0, y = 133, places = view.buttons
}) {
    const draw = (cx, label, sub, isNext, flash, rest = 0, call = null) => {
        const cy = y;
        const pressed = flash > 0.1;
        ctx.drawImage((call ? goldBarrel : isNext ? litBarrel : barrel)(), cx - 20, cy - 20);

        if (rest > 0) { // the rim fills up again, clockwise
            ctx.fillStyle = rgb([1, 1, 1]);
            for (let i = 0; i < 40 * rest; i++) {
                const angle = -Math.PI / 2 - (i / 40) * Math.PI * 2;
                ctx.fillRect(Math.round(cx + Math.cos(angle) * 18) - 1, Math.round(cy + Math.sin(angle) * 18) - 1, 3, 3);
            }
        }

        if (call) {
            ctx.font = 'bold 8px monospace';
            const wide = textWidth(call, ctx.font) + 6;
            box(ctx, '#000000', cx - (wide >> 1) - 1, cy - 8, wide + 2, 16);
            box(ctx, Math.floor(rest * 12) % 2 ? '#FFFFFF' : [7, 6, 1], cx - (wide >> 1), cy - 7, wide, 14);
            ctx.textAlign = 'center';
            ctx.fillStyle = '#000000';
            drawText(ctx, call, cx + 1, cy + 4);
            drawSub(cx, cy, sub, true);
            return;
        }

        // the plate in the middle: white when hit, green when wanted, dark red when forbidden
        const bright = pressed || isNext;
        const [w, h] = locked ? [lockedLabel.length > 4 ? 34 : 28, 13] : [18, 17];
        ctx.fillStyle = '#000000';
        ctx.fillRect(cx - w / 2 - 1, cy - (h >> 1) - 1, w + 2, h + 2);
        ctx.fillStyle = pressed ? '#FFFFFF' : locked ? rgb([3, 0, 0]) : isNext ? rgb([0, 7, 1]) : rgb([2, 1, 0]);
        ctx.fillRect(cx - w / 2, cy - (h >> 1), w, h);
        ctx.fillStyle = bright ? '#000000' : locked ? rgb([7, 4, 0]) : rgb([5, 4, 3]);
        ctx.font = locked ? 'bold 8px monospace' : 'bold 12px monospace';
        ctx.textAlign = 'center';
        drawText(ctx, locked ? lockedLabel : label, cx + 1, cy + (locked ? 4 : 7));

        drawSub(cx, cy, sub);
    };
    /** What it is good for just now: burnt into a little board that hangs below the barrel. */
    const drawSub = (cx, cy, sub, hot = false) => {
        ctx.textAlign = 'left';
        if (!sub) return; // no board without a word on it
        ctx.font = '6px monospace';
        ctx.textAlign = 'center';
        const wide = Math.max(43, textWidth(sub, ctx.font) + 6);
        const left = cx - (wide >> 1);
        for (const dx of [6, wide - 8]) box(ctx, '#000000', left + dx, cy + 19, 2, 3);
        box(ctx, '#000000', left - 1, cy + 21, wide + 2, 11);
        box(ctx, hot ? [7, 6, 1] : [5, 3, 1], left, cy + 22, wide, 9);
        box(ctx, hot ? '#FFFFFF' : [6, 4, 2], left, cy + 22, wide, 1);
        box(ctx, hot ? [6, 4, 0] : [3, 1, 0], left, cy + 30, wide, 1);
        ctx.fillStyle = hot ? '#000000' : '#FFFFFF';
        drawText(ctx, sub, cx, cy + 29);
        ctx.textAlign = 'left';
    };

    const [a, b] = subs ?? (mobile ? ['TAP A', 'TAP B'] : ['LEFT / [A]', 'RIGHT / [D]']);
    // `places`: at the edge of a wide screen, that is where the thumbs are
    draw(places.a, 'A', a, lit ? lit.a : next === 'BUTTON_A', flashA, waiting.a ?? 0, calls[0]);
    draw(places.b, 'B', b, lit ? lit.b : next === 'BUTTON_B', flashB, waiting.b ?? waiting, calls[1]);
}

/** The head of a barrel, 41 px across; `lit`: the two colours of its hoop, if somebody should look at it. */
const barrelHead = (lit = null) => painted(41, 41, (ctx) => {
    const [cx, cy] = [20, 20];
    const disc = (radius, colourOf) => {
        for (let dy = -radius; dy <= radius; dy++) {
            const half = Math.floor(Math.sqrt((radius + 0.4) ** 2 - dy * dy));
            colourOf(dy, half);
        }
    };
    const fill = (colour) => (dy, half) => {
        ctx.fillStyle = colour;
        ctx.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
    };
    disc(20, fill('#000000'));
    disc(19, fill(rgb(lit ? lit[0] : [5, 5, 5])));
    disc(17, fill(rgb(lit ? lit[1] : [3, 3, 3])));
    disc(16, fill(rgb([5, 3, 1])));
    disc(15, (dy, half) => { // the staves
        for (let x = -half; x <= half; x++) {
            const stave = ((x + 60) % 8);
            ctx.fillStyle = rgb(stave === 0 ? [2, 1, 0] : stave < 4 ? [5, 3, 1] : [4, 2, 0]);
            ctx.fillRect(cx + x, cy + dy, 1, 1);
        }
    });
});
const barrel = barrelHead();
const litBarrel = barrelHead([[0, 7, 1], [0, 4, 0]]);
const goldBarrel = barrelHead([[7, 6, 1], [6, 3, 0]]);
