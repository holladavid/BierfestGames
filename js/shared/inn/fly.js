// The fly of the house from close up, thirteen pixels long. From farther away she is drawFly() in render/woodwork.js.
import { box } from '../../render/woodwork.js';

const SITS = ['....www.www..', '...wWWwWWWw..', '.kkkwWWWWw...', 'rRkkkwwwwkkk.', 'rrkkkkkkkkkkk', '.kkkkkkkkkk..', '..k.k..k.k...', '.k..k...k.k..'];
const HUMS = ['w..........w.', '.wWw....wWw..', '.kkwWwwWWw...', 'rRkkkwwkkkkk.', 'rrkkkkkkkkkkk', '.kkkkkkkkkk..', '...kk..kk....'];
/** Against something dark she would not be seen. */
const LIT = [4, 4, 5];
const COLOURS = { k: [1, 1, 2], w: [3, 4, 5], W: [6, 7, 7], r: [6, 0, 0], R: [7, 4, 3] };

/** (x, y): where its feet are. `wings`: they are a blur; `rubs`: it washes its hands; `lit`: behind it, it is dark. */
export function drawFlyUpClose(ctx, x, y, { left = false, wings = false, rubs = false, lit = false, time = 0 } = {}) {
    const beat = Math.floor(time * 24) % 2;
    const rows = wings && beat ? HUMS : SITS;
    rows.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
            if (row[i] !== '.') box(ctx, lit && row[i] === 'k' ? LIT : COLOURS[row[i]], x + (left ? i - 6 : 6 - i), y - rows.length + 1 + j, 1, 1);
        }
    });
    if (rubs && Math.floor(time * 9) % 2) box(ctx, COLOURS.k, x + (left ? -7 : 6), y - 1, 2, 1);
}
