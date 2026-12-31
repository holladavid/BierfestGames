import { fillRect, line, px } from './pixels.js';

// The people of the village from the side: what one knows them by, once more for a head that is 7 px wide. Whoever has a
// helmet, an apron or a nest on the hat in front, or from behind (tent/firstRow.js), has it here as well.
// The same format as in sideQuirks.js.

const RED = [6, 0, 1];
const GOLD = [7, 6, 1];
const STRAW = [7, 5, 1];

/** The helmet of somebody's grandfather: brass for the men, white for the one who gives the orders. */
const helmet = (b, S, { hx, hy }, shell, comb) => {
    fillRect(b, hx - 5, hy - 5, 11, 2, shell);
    fillRect(b, hx - 4, hy - 7, 9, 2, shell);
    fillRect(b, hx - 2, hy - 8, 5, 1, shell);
    fillRect(b, hx - 1, hy - 10, 3, 2, comb);
    fillRect(b, hx - 6, hy - 3, 5, 2, shell);   // the neck guard
    px(b, hx - 2, hy - 7, S.WHITE);
};
const fireman = {
    colours: [GOLD, RED],
    over(b, S, { cx, ty, hx, hy }) {
        helmet(b, S, { hx, hy }, S.X1, S.X2);
        fillRect(b, cx - 4, ty + 8, 9, 2, S.X2);   // a belt that has carried people
        px(b, cx + 3, ty + 8, S.X1);
        [2, 5].forEach((dy) => px(b, cx + 2, ty + dy, S.X1));
    }
};
/** From the bib down to the knees, open at the back. */
const apron = (b, { cx, ty }, tone, shade, long = 11) => {
    fillRect(b, cx + 1, ty + 2, 4, 7, tone);
    fillRect(b, cx - 1, ty + 7, 7, long, tone);
    fillRect(b, cx - 1, ty + 7, 1, long, shade);
    fillRect(b, cx - 4, ty + 8, 4, 1, shade);      // tied at the back
};

export const VILLAGE_SIDES = {
    fireman, fireman_round: fireman,
    smith: {
        colours: [[4, 2, 1], [2, 1, 0]],
        over(b, S, at) { apron(b, at, S.X1, S.X2, 12); }
    },
    host: {
        colours: [[0, 3, 1], [0, 2, 0]],
        over(b, S, at) {
            apron(b, { ...at, ty: at.ty + 1 }, S.X1, S.X2, 13);
            fillRect(b, at.cx + 1, at.ty + 3, 4, 5, S.TOP); // no bib: it starts at the belly
            fillRect(b, at.cx + 2, at.ty + 10, 2, 5, S.WHITE);
        }
    },
    burgl: {
        colours: [[7, 7, 2]],
        over(b, S, { hx, hy }) { [[-4, -6], [-1, -6], [2, -5], [-6, -2]].forEach(([dx, dy]) => fillRect(b, hx + dx, hy + dy, 2, 1, S.X1)); } // hay
    },
    vitus: {
        colours: [[1, 4, 1], GOLD],
        over(b, S, { hx, hy }) { // the cap of the club, the wrong way round
            fillRect(b, hx - 4, hy - 6, 8, 4, S.X1);
            fillRect(b, hx - 8, hy - 3, 5, 1, S.X1);
            px(b, hx + 2, hy - 4, S.X2);
        }
    },
    clara: {
        colours: [[1, 5, 2], [0, 3, 1], [4, 6, 7]],
        behind(b, S, { hx, hy, sway }) { // the pony tail, and it never stands still
            fillRect(b, hx - 7, hy - 6, 4, 3, S.HAIR);
            fillRect(b, hx - 9 + sway, hy - 4, 4, 7, S.HAIR);
            fillRect(b, hx - 9 + sway * 2, hy + 3, 3, 4, S.HAIR);
            fillRect(b, hx - 8 + sway * 2, hy + 7, 1, 2, S.HAIR);
            fillRect(b, hx - 7 + sway, hy - 2, 1, 7, S.HAIR_SHADE);
        },
        over(b, S, { hx, hy, cx, ty }) {
            px(b, hx - 4, hy - 4, S.X3);
            line(b, cx + 1, ty, cx + 3, ty + 4, 1, S.LIPS); // the whistle on its ribbon
            fillRect(b, cx + 3, ty + 4, 2, 1, S.GREY);
        }
    },
    svetlana: {
        colours: [RED],
        over(b, S, { hx, hy }) { fillRect(b, hx - 3, hy - 6, 3, 3, S.X1); px(b, hx - 4, hy - 3, S.LEAF); px(b, hx - 2, hy + 3, S.X1); }
    },
    huber: {
        colours: [GOLD],
        over(b, S, { hx, hy }) { // two lenses in gold, and she looks over both of them
            fillRect(b, hx, hy - 1, 5, 3, S.X1); fillRect(b, hx + 1, hy, 3, 1, S.WHITE);
            fillRect(b, hx - 2, hy - 1, 2, 1, S.X1); fillRect(b, hx + 1, hy - 2, 3, 1, S.HAIR_SHADE);
        }
    },
    // --- the first row ---
    v_gust: {
        colours: [[7, 7, 6], [4, 3, 1]],
        over(b, S, { hx, hy }) { // the bigger the brush, the smaller the farm
            line(b, hx - 4, hy - 8, hx - 5, hy - 12, 1, S.X2);
            fillRect(b, hx - 8, hy - 15, 6, 3, S.X1);
            fillRect(b, hx - 7, hy - 12, 4, 1, S.X1);
            [[-8, -16], [-6, -17], [-4, -16], [-3, -17]].forEach(([dx, dy]) => px(b, hx + dx, hy + dy, S.X1));
            [[-7, -14], [-5, -13], [-4, -15]].forEach(([dx, dy]) => px(b, hx + dx, hy + dy, S.X2));
        }
    },
    v_ignaz: {
        colours: [STRAW, [4, 2, 0], RED],
        over(b, S, { hx, hy, sway }) { // it was his best hat. Now it is theirs
            fillRect(b, hx - 5, hy - 11, 10, 2, S.X1);
            [[-6, -12], [-2, -12], [3, -12], [5, -11]].forEach(([dx, dy]) => px(b, hx + dx, hy + dy, S.X1));
            fillRect(b, hx - 3 + sway, hy - 14, 3, 3, S.X2); px(b, hx + sway, hy - 14, S.BEER);
            fillRect(b, hx + 2, hy - 13, 2, 2, S.X2); px(b, hx + 4, hy - 13, S.X3);
        }
    },
    v_kommandant: {
        colours: [[7, 7, 7], GOLD],
        over(b, S, { hx, hy, cx, ty }) {
            helmet(b, S, { hx, hy }, S.X1, S.X2);
            fillRect(b, cx - 4, ty + 5, 9, 1, S.X1);
            fillRect(b, cx - 4, ty + 6, 9, 1, S.X2);
        }
    },
    v_goalie: {
        colours: [[5, 4, 3], [3, 2, 1]],
        over(b, S, { hx, hy, cx, ty }) { // a flat cap, a cigarette, and his number: it was a good season, in 1974
            fillRect(b, hx - 4, hy - 6, 8, 3, S.X1);
            fillRect(b, hx - 1, hy - 3, 7, 1, S.X2);
            fillRect(b, hx + 5, hy + 2, 2, 1, S.WHITE); px(b, hx + 7, hy + 2, S.AMBER);
            for (const dx of [-3, -1]) fillRect(b, cx + dx, ty + 2, 1, 4, S.WHITE);
        }
    },
    v_hochwuerden: {
        colours: [[1, 1, 2], [0, 0, 1]],
        over(b, S, { hx, hy, cx, ty }) { // the cassock, down to the shoes
            fillRect(b, cx - 4, ty, 9, 10, S.X1);
            for (let dy = 0; dy < 13; dy++) fillRect(b, cx - 5 - (dy > 6 ? 1 : 0), ty + 9 + dy, 11 + (dy > 6 ? 2 : 0), 1, S.X1);
            fillRect(b, cx - 5, ty + 2, 2, 18, S.X2);
            fillRect(b, hx - 2, hy + 4, 5, 1, S.WHITE);
            fillRect(b, hx - 4, hy - 1, 2, 4, S.HAIR); fillRect(b, hx - 3, hy - 4, 7, 1, S.HAIR); // what is left of it goes all the way round
            for (let dy = 2; dy < 20; dy += 3) px(b, cx + 3, ty + dy, S.GREY);
        }
    },
    v_vokuhila: {
        colours: [RED],
        over(b, S, { hx, hy }) {
            fillRect(b, hx - 4, hy - 4, 8, 1, S.X1);
            fillRect(b, hx - 4, hy - 3, 8, 1, S.WHITE);
        }
    },
    v_hopfen: {
        colours: [GOLD, [2, 5, 1]],
        over(b, S, { hx, hy }) { // elected last year. Nobody else wanted to
            fillRect(b, hx - 4, hy - 7, 8, 2, S.X1);
            [-4, -1, 2].forEach((dx) => fillRect(b, hx + dx, hy - 9, 2, 2, S.X1));
            [-3, 0, 3].forEach((dx) => px(b, hx + dx, hy - 5, S.X2));
        }
    },
    v_tante: {
        colours: [[7, 1, 3], [2, 5, 1]],
        over(b, S, { cx, ty }) { // roses, all over the shawl
            [[-2, 3], [2, 5], [-1, 7], [-4, 12], [-1, 15]].forEach(([dx, dy]) => { px(b, cx + dx, ty + dy, S.X1); px(b, cx + dx + 1, ty + dy + 1, S.X2); });
        }
    },
    v_oma: {
        colours: [RED, [5, 5, 6]],
        over(b, S, { hx, hy, cx, ty }) { // one never knows when there will be time for another row
            line(b, hx - 9, hy - 11, hx - 1, hy - 5, 1, S.X2);
            px(b, hx - 9, hy - 11, S.X1);
            [[-2, 3], [2, 6], [-1, 12]].forEach(([dx, dy]) => px(b, cx + dx, ty + dy, S.X1));
        }
    }
};
