import { view } from '../../render/view.js';
import { CAST, drawBack } from '../../shared/tent/firstRow.js';
import { drawTheHen } from '../../shared/tent/tableLife.js';

/**
 * The first row, the same people as in front of the stage in the tent, seen from behind. All of them have come, and nobody is
 * there twice: on the widest screen the country youth stands at both ends.
 */
const STEP = 29;           // px from one to the next
const MIDDLE = ['gust', 'lena', 'blasi', 'metzger', 'ignaz', 'kommandant', 'goalie', 'tante', 'erna', 'hochwuerden', 'vokuhila'];
const LEFT = ['hopfen', 'strolch', 'sunny', 'lugg'];    // from the middle outwards
const RIGHT = ['oma', 'flori', 'vreni', 'kare'];
const HEN_ON = 'tante';                                 // purple, warm, and it gives way: the best nest far and wide; and she sits right of the podium, so nobody's name is behind a hen

/** Everybody who can be seen: [{ who, x, n }], n counts from the left edge of the stage. */
export function rowOf({ left, right } = view) {
    const row = [];
    for (let n = -LEFT.length; n < MIDDLE.length + RIGHT.length; n++) {
        const x = 15 + n * STEP;
        if (x < left - 12 || x > right + 12) continue;
        row.push({ who: n < 0 ? LEFT[-1 - n] : MIDDLE[n] ?? RIGHT[n - MIDDLE.length], x, n });
    }
    return row;
}

/** Where somebody of them sits, or undefined if the picture is too narrow for that: { who, x, n }. */
export const placeInRow = (name) => rowOf().find(({ who }) => who === name);

/**
 * @param {object} state time; y: their shoulders; claps(n) and together: Applause.js; raises(n, x): they hold up a mug;
 *        holds(x): they have to hold their noses; hops(n): px that they are off the ground on this beat; still: nobody fidgets;
 *        lower(who, n): px that somebody is lower than usual
 */
export function drawVillage(ctx, { time, y = 185, claps = () => false, together = false, raises = () => false, holds = () => false, hops = () => 0, lower = () => 0, still = false }) {
    for (const { who, x, n } of rowOf()) {
        const up = hops(n);
        const arms = holds(x) ? 'head' : claps(n) ? 'clap' : raises(n, x) ? 'mug' : null;
        const at = y + (n & 1) - up + lower(who, n);
        drawBack(ctx, CAST[who], { x, y: at, arms, side: n & 1 ? 1 : -1, together, still, time: time + n * 1.9 + 9 });
        if (who === HEN_ON) drawTheHen(ctx, x + 1, at - 11, { kind: up ? 'flutters' : 'stands', left: true });
    }
}
