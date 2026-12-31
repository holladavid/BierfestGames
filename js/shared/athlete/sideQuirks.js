import { fillRect, line, px } from './pixels.js';
import { VILLAGE_SIDES } from './villageSides.js';

// The trademarks of quirks.js once more for the side view, where a head is 7 px wide.
//
//   colours  up to four extra colours, reachable as S.X1 to S.X4
//   behind   drawn first: what hangs on the back
//   over     drawn over body and head, under the arms
// Both get the cell, the slots S and `at`: { hx, hy } middle of the face, cx, ty top of the
// shirt, sway -1..1. The face looks to the right.

const RED = [6, 0, 1];
const STEEL = [6, 6, 7];

export const SIDE_QUIRKS = {
    ...VILLAGE_SIDES,
    sepp: { // the chair goes wherever he goes, even at a run
        colours: [RED, STEEL, [6, 4, 2]],
        behind(b, S, { cx, ty }) {
            line(b, cx - 7, ty - 5, cx - 7, ty + 13, 1, S.WOOD);
            fillRect(b, cx - 8, ty - 7, 3, 3, S.X3);
            fillRect(b, cx - 13, ty + 9, 8, 2, S.X3);   // the seat, out to the back
            line(b, cx - 13, ty + 11, cx - 14, ty + 17, 1, S.WOOD);
            line(b, cx - 7, ty + 11, cx - 9, ty + 17, 1, S.WOOD);
        },
        over(b, S, { hx, hy }) {
            [[-2, S.X1], [0, S.BEER], [2, S.X2]].forEach(([dx, c]) => px(b, hx + dx, hy - 6, c));
        }
    },
    vroni: {
        colours: [[5, 2, 0]],
        over(b, S, { hx, hy }) {
            line(b, hx - 5, hy - 4, hx, hy - 1, 1, S.BEER); // the pencil
            px(b, hx, hy + 1, S.X1);
            px(b, hx + 2, hy + 1, S.X1);
        }
    },
    xaver: {
        colours: [STEEL, RED],
        behind(b, S, { hx, cx, ty }) {
            line(b, hx - 7, ty - 1, cx - 3, ty + 17, 2, S.X1);
            line(b, hx - 10, ty + 1, hx - 5, ty - 3, 1, S.BEER);
            line(b, hx - 9, ty - 6, hx - 8, ty - 2, 2, S.X2);
            px(b, hx - 9, ty - 7, S.BEER);
        },
        over(b, S, { hx, hy }) {
            fillRect(b, hx + 4, hy + 1, 3, 1, S.HAIR);
            px(b, hx + 6, hy, S.HAIR);
            px(b, hx + 6, hy - 1, S.HAIR);
            px(b, hx - 2, hy + 2, S.BEER);
        }
    },
    resi: {
        colours: [STEEL],
        behind(b, S, { hx, hy }) { // fork and spoon stick out of the bun
            line(b, hx - 9, hy - 11, hx, hy - 5, 1, S.X1);
            fillRect(b, hx - 10, hy - 12, 2, 2, S.X1);
            line(b, hx + 1, hy - 11, hx - 8, hy - 4, 1, S.WOOD);
            fillRect(b, hx, hy - 12, 2, 2, S.WOOD);
        },
        over(b, S, { hx, hy }) {
            fillRect(b, hx - 3, hy + 2, 2, 1, S.BEER);
            fillRect(b, hx - 3, hy + 4, 2, 1, S.BEER);
            fillRect(b, hx - 4, hy + 2, 1, 3, S.BEER);
        }
    },
    flori: {
        colours: [RED],
        over(b, S, { hx, hy, cx, ty }) {
            fillRect(b, hx - 4, hy - 4, 3, 3, S.X1);
            fillRect(b, hx - 5, hy - 1, 2, 1, S.LEAF);
            fillRect(b, cx, ty, 3, 2, S.SKIN);
        }
    },
    zenzi: {
        colours: [[7, 5, 0], [4, 2, 0]],
        over(b, S, { hx, hy, sway }) { // Gertrud
            const x = hx - 1 + sway;
            fillRect(b, hx - 1, hy - 8, 1, 3, S.LEAF);
            fillRect(b, x - 2, hy - 13, 5, 5, S.X1);
            [[0, -14], [0, -8], [-3, -11], [3, -11]].forEach(([dx, dy]) => px(b, x + dx, hy + dy, S.BEER));
            fillRect(b, x - 1, hy - 12, 3, 3, S.X2);
            px(b, x + 1, hy - 12, S.WHITE);
        }
    },
    gretl: {
        colours: [[0, 5, 6], [3, 7, 7]],
        behind(b, S, { cx, ty }) { // the mat, upright on her back
            fillRect(b, cx - 9, ty - 2, 4, 15, S.X1);
            fillRect(b, cx - 9, ty - 2, 4, 2, S.X2);
            fillRect(b, cx - 9, ty + 11, 4, 2, S.X2);
        }
    },
    wastl: {
        colours: [],
        over(b, S, { hx, hy }) {
            fillRect(b, hx + 2, hy + 4, 1, 4, S.HAIR); // goatee
            px(b, hx + 2, hy + 6, S.BEER);
        }
    },
    toni: {
        colours: [],
        over(b, S, { hx, hy }) {
            [[-1, 2], [-2, 4], [-1, 5]].forEach(([dx, dy]) => px(b, hx + dx, hy + dy, S.WHITE)); // the wire in her ear
        }
    },
    korbi: {
        colours: [STEEL, [1, 1, 1]],
        over(b, S, { hx, hy }) {
            fillRect(b, hx - 2, hy + 4, 5, 1, S.X2);
            [-2, 0, 2].forEach((dx) => px(b, hx + dx, hy + 4, S.X1));
            px(b, hx + 4, hy + 1, S.X1);
        }
    },
    mitzi: {
        colours: [[7, 4, 0], RED],
        over(b, S, { hx, hy }) {
            [[2, 4], [4, 8], [5, 10], [6, 11]].forEach(([half, w], i) => fillRect(b, hx - 2 - half, hy - 10 + i, w, 1, S.WHITE));
            [-7, -4, 0, 2].forEach((dx) => px(b, hx + dx, hy - 6, S.WHITE));
            fillRect(b, hx - 3, hy - 4, 8, 2, S.OUTLINE);
            fillRect(b, hx + 1, hy - 4, 4, 2, S.X1);
            line(b, hx - 2, hy - 14, hx - 2, hy - 11, 1, S.WOOD); // the flag
            fillRect(b, hx - 6, hy - 15, 4, 3, S.X2);
        }
    },
    girgl: {
        colours: [[4, 4, 5], [2, 1, 1], [1, 6, 1], RED],
        behind(b, S, { hx, hy, ty, cx }) {
            const [x, y] = [hx - 11, hy - 6];
            line(b, x, y, cx - 5, ty + 14, 1, S.WOOD);
            [[-4, 0, 4, 0], [0, -4, 0, 4], [-3, -3, 3, 3], [-3, 3, 3, -3]].forEach(([x0, y0, x1, y1]) => line(b, x + x0, y + y0, x + x1, y + y1, 1, S.X1));
            fillRect(b, x - 1, y - 1, 3, 3, S.OUTLINE);
        },
        over(b, S, { hx, hy }) {
            fillRect(b, hx, hy + 1, 2, 2, S.X2);
            px(b, hx + 3, hy - 2, S.X2);
            fillRect(b, hx + 1, hy - 11, 2, 2, S.X3);
            fillRect(b, hx - 2, hy + 4, 6, 1, S.X4);
        }
    },
    liesl: {
        colours: [[7, 7, 6], [7, 3, 5]],
        behind(b, S, { hx, hy }) { // Gustl
            const [x, y] = [hx - 12, hy - 1];
            line(b, x, y - 4, x + 1, y - 1, 1, S.WOOD);
            line(b, x + 4, y - 4, x + 4, y - 1, 1, S.WOOD);
            fillRect(b, x, y, 6, 5, S.X1);
            fillRect(b, x - 3, y + 2, 4, 4, S.X1);
            px(b, x + 1, y + 1, S.OUTLINE);
            px(b, x - 3, y + 3, S.OUTLINE);
            fillRect(b, x - 1, y + 6, 1, 2, S.GREY);
            fillRect(b, x - 6, y + 4, 3, 2, S.X2);
        },
        over(b, S, { hx, hy }) {
            fillRect(b, hx + 1, hy - 8, 2, 4, S.WHITE); // the lucky ticket
        }
    },
    hias: {
        colours: [[7, 6, 3]],
        over(b, S, { hx, hy, sway }) { // a straw, and one of his flies: the other one is behind him
            line(b, hx + 3, hy + 3, hx + 8, hy + 1, 1, S.X1);
            px(b, hx + 7 + sway, hy - 7, S.OUTLINE);
        }
    },
    alois: {
        colours: [RED],
        over(b, S, { hx, hy, sway }) { // sixty years of beard, tied up so that nobody treads on it
            fillRect(b, hx, hy + 6, 5, 3, S.HAIR);
            fillRect(b, hx + 1, hy + 9, 4, 3, S.HAIR);
            fillRect(b, hx + 1 + (sway > 0 ? 1 : 0), hy + 12, 3, 3, S.HAIR);
            [[2, 6], [3, 9], [2, 11]].forEach(([dx, dy]) => px(b, hx + dx, hy + dy, S.HAIR_SHADE));
            fillRect(b, hx + 1 + (sway > 0 ? 1 : 0), hy + 14, 3, 1, S.X1);
        }
    },
    traudl: {
        colours: [[4, 2, 0]],
        over(b, S, { cx, ty }) { // the heart drops
            fillRect(b, cx + 1, ty + 11, 3, 5, S.X1);
            px(b, cx + 2, ty + 10, S.WHITE);
            fillRect(b, cx + 1, ty + 12, 3, 2, S.WHITE);
            px(b, cx + 2, ty + 13, S.LIPS);
        }
    }
};
