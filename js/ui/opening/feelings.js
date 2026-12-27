/** What cannot be said on a stage where everybody shouts: hearts, questions, a kiss that flies. */
import { box } from '../../render/woodwork.js';
import { bubble } from '../../shared/tent/pixelMaps.js';
import { textWidth } from '../../render/PixelFont.js';

const HEARTS = [
    ['.kk.kk.', 'khhkhhk', 'khwhhhk', 'khhhhhk', '.khhhk.', '..khk..', '...k...'],
    ['.kkk.kkk.', 'khhhkhhhk', 'khwhhhhhk', 'khwhhhhhk', 'khhhhhhhk', '.khhhhhk.', '..khhhk..', '...khk...', '....k....']
];
const QUESTION = ['.kkkkk.', 'kwwwwwk', 'kwkkkwk', '.kkkwwk', '..kwwk.', '..kkk..', '..kwk..', '..kkk..'];
const COLOURS = { k: '#000000', w: '#FFFFFF' };

function stamp(ctx, rows, x, y, heart) {
    rows.forEach((row, dy) => {
        for (let dx = 0; dx < row.length;) {
            let to = dx + 1;
            while (row[to] === row[dx]) to++;
            const colour = row[dx] === 'h' ? heart : COLOURS[row[dx]];
            if (colour) box(ctx, colour, x + dx, y + dy, to - dx, 1);
            dx = to;
        }
    });
}
const TONES = { heart_red: [7, 0, 1], heart_gold: [7, 5, 0], kiss: [7, 3, 4] };

/** Over a head at (x, y), its lower edge: it beats, two times and a pause, and a small one gets away. */
export function drawFeeling(ctx, kind, x, y, time) {
    if (kind === 'question') {
        stamp(ctx, QUESTION, x - 3, y - 8 - (Math.floor(time * 4) % 2));
        return;
    }
    const pulse = (time * 1.6) % 1;
    const big = pulse < 0.14 || (pulse > 0.28 && pulse < 0.42);
    const rows = HEARTS[big ? 1 : 0];
    stamp(ctx, rows, x - (rows[0].length >> 1), y - rows.length + (big ? 1 : 0), TONES[kind]);
    const age = (time * 0.7) % 1;
    if (age > 0.85) return;
    const [px, py] = [x + 6 + Math.round(Math.sin(age * 9) * 2), Math.round(y - 6 - age * 16)];
    for (const [dx, dy, w] of [[0, 0, 1], [2, 0, 1], [0, 1, 3], [1, 2, 1]]) box(ctx, TONES[kind], px + dx, py + dy, w, 1);
}

/** From her hand to his cheek, `p` from 0 to 1, in an arc. */
export function drawKiss(ctx, [x0, y0], [x1, y1], p) {
    if (p <= 0 || p >= 1) return;
    const [x, y] = [Math.round(x0 + (x1 - x0) * p), Math.round(y0 + (y1 - y0) * p - Math.sin(p * Math.PI) * 12)];
    stamp(ctx, HEARTS[0], x - 3, y - 3, TONES.kiss);
}

/** Something is said after all; (x, y) is the mouth it comes from. */
export function drawBubble(ctx, text, x, y, [from, to]) {
    const wide = textWidth(text, '6px monospace') + 5;
    bubble(ctx, text, Math.max(from, Math.min(to - wide, x - (wide >> 1))), y - 13, x);
}
