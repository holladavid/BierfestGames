/** What flies about the judges: thinking dots, foam, sweat, dust, and the players' tricks. */
import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { cheers, heart, note, stink } from '../trickArt.js';
import { HOLD } from './director.js';

/** The effects of director.js; positions are inside the judge's picture. */
export function drawEffects(ctx, left, top, effects) {
    effects.forEach(({ kind, x, y, big }) => {
        const sx = left + x;
        const sy = top + y;
        if (kind === 'heart') {
            heart(ctx, sx, sy, { big: false });
        } else if (kind === 'z') {
            ctx.fillStyle = '#FFFFFF';
            ctx.font = big ? 'bold 8px monospace' : '6px monospace';
            drawText(ctx, 'Z', sx, sy + 7);
        } else if (kind === 'dust') {
            ctx.fillStyle = rgb([5, 4, 3]);
            ctx.fillRect(sx - 2, sy - 1, 5, 3);
            ctx.fillRect(sx - 1, sy - 2, 3, 5);
        } else { // 'dot' and 'foam'
            ctx.fillStyle = '#000000';
            if (kind === 'dot') ctx.fillRect(sx - 1, sy - 1, 4, 4);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(sx, sy, 2, 2);
        }
    });
}

/** The player's trick at this judge's booth; `age` in seconds since the card turned. */
export function drawTrick(ctx, trick, cx, age) {
    if (trick === 'regular') {
        // Prost: once with the card up, then again and again, in step with his arm
        cheers(ctx, cx + 25, 72, age < HOLD ? age : (age - HOLD) % 0.7, 2);
    } else if (trick === 'charmer') {
        for (let i = 0; i < 6; i++) {
            if (age * 0.6 < i / 6) continue; // one after the other
            const t = (age * 0.6 - i / 6) % 1;
            const side = i % 2 === 0 ? -1 : 1;
            const x = Math.round(cx - 3 + side * 31 + Math.sin(t * 9 + i) * 3);
            heart(ctx, x, Math.round(98 - t * 52), { big: i % 3 !== 0 });
        }
    } else if (trick === 'fart') {
        stink(ctx, cx - 14, 100, age);
        stink(ctx, cx + 12, 94, age + 0.5);
    } else if (trick === 'yodel') {
        for (let i = 0; i < 4; i++) { // notes flying at her from the side
            const t = (age * 1.3 + i / 4) % 1;
            note(ctx, Math.round(cx - 48 + t * 30), Math.round(56 + i * 11 + Math.sin(t * 10) * 3),
                rgb(i % 2 === 0 ? [7, 6, 1] : [7, 3, 6]));
        }
        if (Math.floor(age * 6) % 2 === 0) { // ...and it hurts
            ctx.fillStyle = '#FFFFFF';
            [cx + 28, cx + 33].forEach((x) => {
                ctx.fillRect(x, 50, 2, 6);
                ctx.fillRect(x, 58, 2, 2);
            });
        }
    }
}
