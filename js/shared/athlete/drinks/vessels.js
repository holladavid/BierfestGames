import { rgb } from '../../../render/palette.js';
import { BLACK, WHITE } from '../frontPixels.js';

/**
 * What they drink from. A vessel is a small map of letters: '~' is where the drink can be, '.' is
 * nothing, everything else a colour. It can be held at any angle, and the drink in it stays level.
 * The black rim is drawn round whatever is there, so no map needs one.
 *
 *   hold  [u, v]: where the hand has it
 *   lip   [u, v]: what goes to the mouth
 *   drink [colour, light, foam?]
 *   stands: true if nobody puts it down on its side, not even empty
 */
const c = (r, g, b) => rgb([r, g, b]);
const GLASS = { g: c(5, 6, 7), w: WHITE, '~': c(3, 4, 5) }; // empty glass is this dark

export const VESSELS = {
    // the dipstick from Sepp's chair, the knob still on it
    tube: { rows: ['.gg~~gg.', '..g~~g..', '..g~~g..', '..g~~g..', '..g~~g..', '..g~~g..', '..g~~g..', '..g~~g..', '..g~~g..', '..g~~g..', '..g~~g..', '..gggg..', '.oOOOo..', '.oOOOOo.', '..oooo..'], hold: [3, 10], lip: [4, 0], ink: { ...GLASS, o: c(3, 1, 0), O: c(5, 3, 1) }, drink: [c(7, 5, 1), c(7, 7, 4)] },
    shot: { rows: ['g~~~~~w', 'g~~~~~w', 'g~~~~~w', 'g~~~~~w', 'g~~~~~w', '.g~~~w.', '.ggggg.'], hold: [2, 5], lip: [3, 0], ink: GLASS, drink: [c(6, 6, 7), WHITE] },
    coupe: { rows: ['g~~~~~~~~~w', 'g~~~~~~~~~w', '.g~~~~~~~w.', '..g~~~~~w..', '...ggggg...', '.....g.....', '.....g.....', '.....g.....', '.....g.....', '...ggggg...'], hold: [5, 7], lip: [10, 0], ink: GLASS, drink: [c(7, 3, 4), c(7, 6, 6), c(7, 6, 6)] },
    bowl: { rows: ['v~~~~~~~~~~~~~~~v', 'V~~~~~~~~~~~~~~~V', 'GV~~~~~~~~~~~~~VG', 'GGv~~~~~~~~~~~vGG', '.GGVvVGGGGGVvVGG.', '..GGVGGvGvGGVGG..', '...dGGGvGvGGGd...', '.....dddddddd....'], hold: [8, 4], lip: [8, 0], ink: { v: c(6, 7, 4), V: c(5, 7, 3), G: c(4, 6, 1), d: c(1, 4, 0), '~': c(1, 3, 0) }, drink: [c(5, 6, 2), c(7, 7, 4)] },
    teabowl: { rows: ['r~~~~~~~~~r', 'R~~~~~~~~~R', 'RR~~~~~~~RR', '.RRwRwRwRR.', '..RRRRRRR..', '....rrr....'], hold: [5, 3], lip: [10, 0], ink: { r: c(5, 2, 1), R: c(3, 1, 4), w: c(7, 6, 1), '~': c(1, 0, 2) }, drink: [c(3, 2, 0), c(6, 5, 1)] },
    can: { rows: ['.gg~~gg.', 'gggggggg', 'RRRRRRRR', 'RwRRwwRR', 'RRwRwRRR', 'RRRwRRRR', 'RRwRwRRR', 'RwRRwwRR', 'RRRRRRRR', 'gggggggg', '.gggggg.'], hold: [3, 6], lip: [4, 0], ink: { g: c(5, 5, 6), R: c(6, 0, 1), w: WHITE, '~': BLACK } },
    mug: { rows: ['...ffffffff', '...ffffffff', 'gggg~~~~~~g', 'g..g~~~~~~g', 'g..g~~~~~~g', 'g..g~~~~~~g', 'g..g~~~~~~g', 'gggg~~~~~~g', '...g~~~~~~g', '...gggggggg'], hold: [1, 5], lip: [10, 1], ink: { ...GLASS, f: null }, drink: [c(7, 5, 0), c(7, 7, 4), WHITE], stands: true },
    balloon: { rows: ['..g~~~~w..', '.g~~~~~~w.', 'g~~~~~~~~w', 'g~~~~~~~~w', 'g~~~~~~~~w', '.g~~~~~~w.', '..gggggg..', '....gg....', '....gg....', '..gggggg..'], hold: [4, 7], lip: [7, 0], ink: GLASS, drink: [c(4, 1, 0), c(6, 3, 0), c(6, 5, 3)] },
    punch: { rows: ['g~~~~~~~w', 'g~~~~~~~w', 'g~~~~~~~w', 'g~~~~~~~w', '.g~~~~~w.', '..ggggg..', '....g....', '..ggggg..'], hold: [4, 6], lip: [8, 0], ink: GLASS, drink: [c(3, 6, 1), c(6, 7, 3)] },
    bottle: { rows: ['..g~~g..', '..g~~g..', '..g~~g..', '..g~~g..', '.g~~~~g.', 'g~~~~~~g', 'g~~~~~~g', 'gwwwwwwg', 'gwBwwBwg', 'gwwBBwwg', 'gwwwwwwg', 'g~~~~~~g', 'g~~~~~~g', 'g~~~~~~g', 'gggggggg'], hold: [3, 10], lip: [4, 0], ink: { g: c(2, 4, 2), w: c(7, 7, 5), B: c(5, 1, 2), '~': c(1, 2, 1) }, drink: [c(6, 6, 2), c(7, 7, 4)] },
    flask: { rows: ['...gg...', '...gg...', 'g~~~~~~g', 'g~~~~~~g', 'gwwwwwwg', 'gwKwKKwg', 'gwKwKKwg', 'gwKwKKwg', 'gwwwwwwg', 'g~~~~~~g', 'gggggggg'], hold: [3, 7], lip: [4, 0], ink: { g: c(5, 4, 3), w: c(7, 7, 5), K: BLACK, '~': c(2, 1, 1) }, drink: [c(6, 3, 0), c(7, 5, 1)] },
    enamel: { rows: ['w~~~~~~~~www', 'B~~~~~~~~B.w', 'BwBBBBBwBB.w', 'BBBBwBBBBB.w', 'BBwBBBBBBBww', 'BBBBBBwBBB..', 'BwBBwBBBBB..', '.BBBBBBBB...'], hold: [4, 5], lip: [4, 0], ink: { B: c(1, 2, 5), w: WHITE, '~': c(2, 2, 3) }, drink: [c(5, 1, 0), c(7, 3, 1)] },
    wafer: { rows: ['b~~~~~b', 'n~~~~~n', 'nb~~~bn', '.nbnbn.', '.bnbnb.', '..bnb..'], hold: [3, 3], lip: [6, 0], ink: { b: c(6, 4, 1), n: c(5, 3, 0), '~': c(3, 1, 0) }, drink: [c(7, 6, 1), c(7, 7, 4)] },
    crock: { rows: ['.s~~~~~~~~~~~~~~~~s.', '.S~~~~~~~~~~~~~~~~S.', 'SSS~~~~~~~~~~~~~~SSS', 'SSSSSSSSSSSSSSSSSSSd', 'BBBBBBBBBBBBBBBBBBBB', 'SSSSSSSBSSSSBSSSSSSd', 'SSBSSSBBBSSBBBSSBSSd', 'SBBBSBBBBBBBBBBSBBBd', 'SSBSSSBBBBBBBBSSSBSd', 'SSBSSSSBBBBBBSSSSBSd', 'SSSSSSSSBBBBSSSSSSSd', 'SSSSSSSSSBBSSSSSSSSd', 'BBBBBBBBBBBBBBBBBBBB', 'SSSSSSSSSSSSSSSSSSdd', '.SSSSSSSSSSSSSSSddd.'], hold: [10, 8], lip: [10, 0], ink: { s: c(7, 7, 6), S: c(5, 5, 5), d: c(3, 3, 4), B: c(1, 2, 5), '~': c(2, 1, 1) }, drink: [c(5, 0, 1), c(7, 3, 3)] },
    ladle: { rows: ['s...........oo', 's~~~~~~~~~~so.', 'S~~~~~~~~~~So.', '.S~~~~~~~~So..', '..SSSSSSSSo...'], hold: [13, 0], lip: [0, 0], ink: { s: c(7, 7, 7), S: c(4, 4, 5), o: c(5, 3, 1), '~': c(3, 3, 4) }, drink: [c(4, 1, 0), c(6, 3, 0)] },
    medicine: { rows: ['..ww..', '..ww..', '.n~~n.', 'n~~~~n', 'nwwwwn', 'nwRRwn', 'nRRRRn', 'nwRRwn', 'nwwwwn', 'nnnnnn'], hold: [2, 6], lip: [3, 0], ink: { n: c(4, 2, 0), w: WHITE, R: c(6, 0, 1), '~': c(2, 1, 0) }, drink: [c(4, 1, 0), c(6, 3, 0)] },
    eggflask: { rows: ['..g~~g..', '..g~~g..', '.g~~~~g.', 'g~~~~~~g', 'gwwwwwwg', 'gwYYYYwg', 'gwYwwYwg', 'gwYYYYwg', 'gwwwwwwg', 'g~~~~~~g', 'gggggggg'], hold: [4, 6], lip: [4, 0], ink: { g: c(5, 5, 4), w: WHITE, Y: c(7, 5, 0), '~': c(4, 4, 3) }, drink: [c(7, 6, 1), c(7, 7, 4)] },
    // what the five from the bus have brought to table four (disciplines/table-four)
    lage: { rows: ['........gKKKg', '........gKKKg', '........gKKKg', 'gffffffggKKKg', 'g~~~~~~gggggg', 'g~~~~~~g.....', 'g~~~~~~g.....', 'g~~~~~~g.....', 'g~~~~~~g.....', 'g~~~~~~g.....', 'gggggggg.....'], hold: [6, 7], lip: [0, 3], ink: { ...GLASS, K: c(6, 7, 7), f: null }, drink: [c(7, 5, 0), c(7, 7, 4), WHITE] },
    tumbler: { rows: ['g~~~~~~w', 'g~IIII~w', 'gIwIIIIw', 'gIIIIiIw', 'g~IIii~w', 'g~~~~~~w', 'g~~~~~~w', 'g~~~~~~w', 'g~~~~~~w', 'g~~~~~~w', '.g~~~~w.', '.gggggg.'], hold: [4, 7], lip: [0, 0], ink: { ...GLASS, I: c(5, 7, 7), i: c(4, 6, 7) }, drink: [c(7, 6, 1), c(7, 7, 4), WHITE] },
    kantsi: {
        rows: [
            '.s~~~~~~~s................', 'ss~~~~~~~ss...............', 'sssssssssss...............', '.dhhhhhhhhhH..............',
            '.dhhhhhhhhhhH.............', '..dhhhhhhhhhhH............', '...dhhhhhhhhhhH.......ss..', '....dhhhhhhhhhhHH...HHss..',
            '.....ddhhhhhhhhhhHHHhhs...', '.......ddhhhhhhhhhhhhH....', '.........ddddhhhhhddH.....', '.............ddddH........'
        ],
        hold: [11, 7], lip: [0, 0], ink: { h: c(5, 3, 1), H: c(7, 5, 2), d: c(3, 1, 0), s: c(6, 6, 7), '~': c(2, 1, 0) }, drink: [c(5, 0, 2), c(7, 2, 3)]
    },
    masu: { rows: ['OwwwOOOOOOOOO', 'O~~~~~~~~~~~O', 'O~~~~~~~~~~~O', 'OOOOOOOOOOOOO', 'oOOOOOOOOOOOo', 'OoOOOOOOOOOoO', 'oOOOOOOOOOOOo', 'OoOOOOOOOOOoO', '.ooooooooooo.'], hold: [6, 5], lip: [0, 0], ink: { O: c(7, 5, 2), o: c(5, 3, 1), w: WHITE, '~': c(4, 2, 1) }, drink: [c(6, 7, 7), WHITE] },
    teapot: { rows: ['.....rr.....', '...RRRRRR...', 'R.RRRRRRRR.R', 'RRRwRwRwRRR.', '.RRRRRRRRR..', '..RRRRRRRR..', '...rrrrrr...'], hold: [6, 4], lip: [0, 2], ink: { r: c(5, 2, 1), R: c(3, 1, 4), w: c(7, 6, 1) } }
};

/** Where the point (u, v) of a vessel is when its `hold` is at (x, y). */
function turned([u, v], [u0, v0], angle, mirrored) {
    const [du, dv] = [(u - u0) * (mirrored ? -1 : 1), v - v0];
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    return [du * cos - dv * sin, du * sin + dv * cos];
}

/** Turns are counted in sixteenths of a circle, clockwise: that is as many as would have been drawn. */
const angleOf = (turn) => (Math.round(turn) * Math.PI) / 8;

/** The point `lip` of a vessel on the screen. */
export function lipOf(name, x, y, { turn = 0, mirrored = false } = {}) {
    const { hold, lip } = VESSELS[name];
    const [dx, dy] = turned(lip, hold, angleOf(turn), mirrored);
    return { x: Math.round(x + dx), y: Math.round(y + dy) };
}

const held = new Map(); // how it is held -> its cells and how high the drink can stand

/** Every cell of a vessel at that angle, from its `hold`: [dx, dy, letter], and the rows of the drink's room. */
function cellsOf(name, turn, mirrored) {
    const key = `${name} ${turn} ${mirrored}`;
    if (held.has(key)) return held.get(key);
    const { rows, hold, ink, drink } = VESSELS[name];
    const angle = angleOf(turn);
    const [w, h] = [rows[0].length, rows.length];
    const corners = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]].map((corner) => turned(corner, hold, angle, mirrored));
    const span = (i) => [Math.floor(Math.min(...corners.map((p) => p[i]))) - 1, Math.ceil(Math.max(...corners.map((p) => p[i]))) + 1];
    const [[left, right], [top, bottom]] = [span(0), span(1)];
    const [sin, cos] = [Math.sin(-angle), Math.cos(-angle)];
    const cells = [];
    const room = [];
    for (let dy = top; dy <= bottom; dy++) {
        for (let dx = left; dx <= right; dx++) {
            const u = Math.round((dx * cos - dy * sin) * (mirrored ? -1 : 1) + hold[0]);
            const v = Math.round(dx * sin + dy * cos + hold[1]);
            const letter = rows[v]?.[u] ?? '.';
            if (letter === '.' || (ink[letter] === null && (!drink[2] || Math.abs(turn % 16) > 2))) continue; // no head on a tilted mug
            cells.push([dx, dy, letter]);
            if (letter === '~') room.push(dy);
        }
    }
    held.set(key, { cells, room });
    return held.get(key);
}

/** Neighbours of one colour in one stroke. */
function strokes(ctx, cells, paint) {
    for (let i = 0; i < cells.length;) {
        const [x, y, colour] = cells[i];
        let end = i + 1;
        while (end < cells.length && cells[end][1] === y && cells[end][0] === x + end - i && cells[end][2] === colour) end++;
        paint(x, y, end - i, colour);
        i = end;
    }
}

/**
 * @param {string} name one of VESSELS
 * @param {number} x where its `hold` is
 * @param {number} y
 * @param {object} [state] turn (sixteenths of a circle, clockwise), mirrored (its other side to the
 *     front), level 0..1 how much is left, up: 1, or -1 for whoever stands on their head,
 *     drink: other colours than its own, from: nothing above that y is drawn, to: nothing from there down
 */
export function drawVessel(ctx, name, x, y, { turn = 0, mirrored = false, level = 1, up = 1, drink = null, from = -Infinity, to = Infinity } = {}) {
    const { ink, drink: own } = VESSELS[name];
    const [colour, light, foam] = drink ?? own ?? [];
    const { cells, room } = cellsOf(name, Math.round(turn), mirrored);
    const has = level > 0.02 && Boolean(colour);
    const order = up > 0 ? room : [...room].reverse();
    const surface = has ? (order[Math.min(order.length - 1, Math.floor(order.length * (1 - level)))] ?? Infinity) * up : Infinity;
    const [x0, y0] = [Math.round(x), Math.round(y)];
    const seen = cells
        .filter(([, dy, letter]) => y0 + dy >= from && y0 + dy < to && (ink[letter] !== null || has))
        .map(([dx, dy, letter]) => {
            const deep = dy * up - surface;
            if (ink[letter] === null) return [x0 + dx, y0 + dy, foam];
            if (letter !== '~' || deep < 0) return [x0 + dx, y0 + dy, ink[letter]];
            return [x0 + dx, y0 + dy, deep < 1 ? foam ?? light : (dx * 3 + dy) % 7 === 0 ? light : colour];
        });

    ctx.fillStyle = BLACK;
    strokes(ctx, seen.map(([px, py]) => [px, py]), (px, py, w) => {
        const [above, below] = [py - 1 >= from ? 1 : 0, py + 1 < to ? 1 : 0];
        ctx.fillRect(px, py - above, w, 1 + above + below);
        ctx.fillRect(px - 1, py, w + 2, 1);
    });
    strokes(ctx, seen, (px, py, w, tone) => {
        ctx.fillStyle = tone;
        ctx.fillRect(px, py, w, 1);
    });
}
