import { PERKS, perkIdOf } from '../perks.js';
import { getLook } from '../looks.js';
import { drawScene } from '../rituals/index.js';
import { MEN } from './men.js';
import { WOMEN } from './women.js';
import { VESSELS, drawVessel } from './vessels.js';

/**
 * Everybody brings their own favourite to the fair, enough for three times, and drinks it behind
 * the tent (js/ui/BreakScreen.js). Each is described like a ritual (../rituals/index.js: line, seconds,
 * pose, behind, front, cues) and besides that has
 *
 *   name, about [2 lines]   what is written on the slate
 *   strength                permille for one of them. Whoever shares a trick shares that as well
 *   vessel, drink           what it is kept in (vessels.js), and its colours if they are not the usual ones
 *   held(ctx, t, body)      drawn upside down with the figure while its pose says `headstand`
 */
export const DRINKS = { ...MEN, ...WOMEN };

export const PORTIONS = 3;

export const drinkOf = (player) => DRINKS[getLook(player?.look).id];

/** What one of them does to this player's blood: an iron liver keeps half of it to itself. */
export const strengthOf = (player) => Math.round(drinkOf(player).strength * (PERKS[perkIdOf(player)]?.promille ?? 1) * 100) / 100;

/** (x, y) is the ground under the figure. */
export const drawDrinking = (ctx, look, x, y, seconds) => drawScene(ctx, DRINKS[look.id], look, x, y, seconds);

/** One portion as it stands on the crate, its bottom in the middle at (x, y); an empty one lies there. */
export function drawPortion(ctx, look, x, y, empty = false) {
    const { vessel, drink } = DRINKS[look.id];
    const { rows, hold: [u, v], stands } = VESSELS[vessel];
    const [w, h] = [rows[0].length, rows.length];
    if (empty && !stands) drawVessel(ctx, vessel, Math.round(x - v + (h - 1) / 2), y - (w - u), { turn: 4, level: 0, drink });
    else drawVessel(ctx, vessel, Math.round(x + u - (w - 1) / 2), y - (h - v), { level: empty ? 0 : 0.95, drink });
}
