import { view } from '../../render/view.js';
import { athleteSheet } from '../athlete/sheet.js';
import { WAITRESS_LOOK } from '../athlete/looks.js';
import { WAITRESS } from '../athlete/sideSheet.js';

// The waitress. She is as tall as everybody else and walks in the aisle between two tables: at the
// opening ceremony, and behind the front table of the contests.

const TABLE_X = 47;   // how far she walks
const AISLE = 160;    // where her feet are
const TOUR = { in: 6, serve: 2.6, out: 5, away: 4 }; // seconds, if the picture begins at 0
const CELL = 48;

/**
 * Where the waitress is after `time` seconds: { x, left: walking back, mugs } or null when away.
 * `edge` is where the picture begins: from further out she walks longer, not faster.
 */
export function waitressAt(time, edge = 0) {
    const from = edge - 20;
    const span = TABLE_X - from;
    const longer = span / (TABLE_X + 20);
    const { serve, away } = TOUR;
    const [come, out] = [TOUR.in * longer, TOUR.out * longer];
    const t = time % (come + serve + out + away);
    if (t < come) return { x: from + (span * t) / come, left: false, mugs: true, walking: true };
    if (t < come + serve) return { x: TABLE_X, left: false, mugs: false, walking: false };
    if (t < come + serve + out) {
        return { x: TABLE_X - (span * (t - come - serve)) / out, left: true, mugs: false, walking: true };
    }
    return null;
}

/** Behind the front table and everybody who sits at it; `feet` is the floor she walks on. */
export function drawWaitress(ctx, time, feet = AISLE) {
    const walk = waitressAt(time, view.left);
    if (!walk) return;
    const { image, data } = athleteSheet(WAITRESS_LOOK, WAITRESS);
    const name = walk.walking ? `${walk.mugs ? 'carry' : 'back'}_${Math.floor(time * 6) % 4}` : `serve_${Math.floor(time * 2) % 2}`;
    const { x, y } = data.frames[name].frame;
    const left = Math.round(walk.x) - CELL / 2;
    ctx.save();
    if (walk.left) {
        ctx.translate(left * 2 + CELL, 0);
        ctx.scale(-1, 1);
    }
    ctx.drawImage(image, x, y, CELL, CELL, left, feet - CELL + 1, CELL, CELL);
    ctx.restore();
}
