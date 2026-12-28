import { rgb } from '../../render/palette.js';
import { BLACK, CX, WHITE, rect } from './frontPixels.js';

// What people wear who are not from the village: over the shirt, instead of braces and horn buttons. Each of them gets
// { ty, rows, half } from front.js: the top of the shoulders, how many rows there are, and half the width of row `dy`.

const [SILVER, STEEL, GOLD] = [[6, 6, 7], [4, 4, 5], [7, 6, 1]].map(rgb);

const COATS = {
    /** The black tails of a Bruchmeister: he keeps order at the biggest shooting fair of the world, and one can see it. */
    tails(ctx, look, { ty, rows }) {
        for (let dy = 0; dy < rows; dy++) {
            const open = Math.max(1, 5 - Math.floor(dy / 3));
            rect(ctx, WHITE, CX - open, ty + dy, open * 2 + 1, 1);
            rect(ctx, rgb([3, 3, 4]), CX - open - 2, ty + dy, 2, 1); // lapels
            rect(ctx, rgb([3, 3, 4]), CX + open + 1, ty + dy, 2, 1);
        }
        rect(ctx, SILVER, CX - 1, ty, 3, 8);
        rect(ctx, STEEL, CX - 1, ty + 3, 3, 1);
        for (let i = 0; i < 8; i++) rect(ctx, GOLD, CX - 10 + i, ty + 9 + Math.round(Math.sin((i / 7) * Math.PI) * 2), 1, 1); // the chain, and what hangs on it
        rect(ctx, GOLD, CX - 7, ty + 12, 3, 3);
    },
    /** A chokha: long, dark, and with room for sixteen cartridges. There are tooth picks in it now. */
    chokha(ctx, look, { ty, rows, half }) {
        for (let dy = 0; dy < 6; dy++) {
            const open = Math.max(0, 3 - Math.floor(dy / 2));
            rect(ctx, rgb([5, 0, 1]), CX - open, ty + dy, open * 2 + 1, 1);
        }
        for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
            const x = CX + side * (5 + i * 2);
            rect(ctx, SILVER, x, ty + 4, 1, 4);
            rect(ctx, GOLD, x, ty + 4, 1, 1);
        }
        const wide = half(rows - 1);
        rect(ctx, BLACK, CX - wide, ty + rows - 3, wide * 2 + 1, 3);
        for (let x = -wide + 1; x < wide; x += 4) rect(ctx, SILVER, CX + x, ty + rows - 2, 2, 1);
    },
    /** Knitted by herself, on long evenings, and Småland has nothing but long evenings. */
    jumper(ctx, look, { ty, rows, half }) {
        const [main, dark] = look.top.map(rgb);
        for (let dy = 0; dy < rows; dy++) {
            const w = half(dy);
            for (let dx = -w; dx <= w; dx++) {
                const star = dy >= 2 && dy <= 6 && (Math.abs(((dx + 60) % 6) - 3) + Math.abs(dy - 4)) % 4 === 0;
                const colour = dy === 1 || dy === 7 ? GOLD : star ? WHITE : dy > 8 && (dx + dy * 2 + 60) % 5 === 0 ? WHITE : dy < 9 ? dark : main;
                rect(ctx, colour, CX + dx, ty + dy, 1, 1);
            }
        }
        rect(ctx, rgb([6, 6, 5]), CX - 5, ty - 1, 11, 3);
        for (let x = -4; x <= 4; x += 2) rect(ctx, rgb([4, 4, 4]), CX + x, ty - 1, 1, 3);
    },
    /** A happi: what a carpenter wears to a festival, and this is one. */
    happi(ctx, look, { ty, rows, half }) {
        for (let dy = 0; dy < rows; dy++) {
            const open = Math.max(0, 4 - Math.floor(dy / 2));
            rect(ctx, rgb(look.skin.base), CX - open, ty + dy, open * 2 + 1, 1);
            for (const side of [-1, 1]) rect(ctx, WHITE, side < 0 ? CX - open - 4 : CX + open + 1, ty + dy, 4, 1);
            if (dy % 3 === 1) for (const side of [-1, 1]) rect(ctx, BLACK, CX + side * (open + 2) + (side < 0 ? -1 : 0), ty + dy, 2, 1); // the name of his guild
        }
        const w = half(rows - 1);
        rect(ctx, WHITE, CX - w, ty + rows - 2, w * 2 + 1, 1);
        rect(ctx, BLACK, CX - 5, ty + rows - 4, 11, 3); // the sash
        rect(ctx, rgb([6, 0, 1]), CX - 4, ty + rows - 3, 9, 2);
    },
    /** Rolled up sleeves and an apron with a pocket: somebody who has poured more beer than all of them have drunk. */
    apron(ctx, look, { ty, rows, half }) {
        const [bib, shade] = look.apron.map(rgb);
        rect(ctx, rgb(look.skin.base), CX - 3, ty, 7, 2);
        for (const dx of [-6, 6]) rect(ctx, bib, CX + dx - (dx < 0 ? 0 : 1), ty, 2, 5);
        for (let dy = 5; dy < rows; dy++) {
            const w = Math.min(half(dy) - 3, 8);
            rect(ctx, BLACK, CX - w - 1, ty + dy, w * 2 + 3, 1);
            rect(ctx, dy === 5 ? WHITE : bib, CX - w, ty + dy, w * 2 + 1, 1);
            rect(ctx, shade, CX - w, ty + dy, 1, 1);
        }
        rect(ctx, shade, CX - 4, ty + 9, 9, 1);
        rect(ctx, rgb([6, 0, 1]), CX + 1, ty + 7, 1, 3); // a pencil: she has written down what everybody owes her
        rect(ctx, rgb([2, 3, 6]), CX - 2, ty + 7, 1, 3);
    }
};

export const drawCoat = (ctx, look, at) => COATS[look.coat](ctx, look, at);
