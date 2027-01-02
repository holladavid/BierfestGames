/**
 * The first row in front of the stage, seen from behind: people of the village, not an audience. Everybody has a back, a
 * head and a habit of their own, and nobody sits still for long.
 *
 *   drawBack(ctx, CAST.gust, { x, y, arms, side, together, time, still })   (x, y): between the shoulders
 */
import { rgb } from '../../render/palette.js';
import { pouredSet } from '../../render/occasion.js';
import { stamp } from './pixelMaps.js';

// --- Backs -----------------------------------------------------------------------------------------------------------

const ROWS = 28;   // of a back: some of them are below the picture, for whoever jumps
const HALF = { // half the width of a back from the shoulders down; the last one goes on
    broad: [6, 8, 10, 11, 11, 12],
    man: [5, 8, 9, 10, 10, 11],
    woman: [4, 7, 8, 9, 9, 9, 9, 9, 8, 8, 8, 8, 9, 9, 10],
    round: [5, 8, 10, 11, 11, 12, 12, 12],
    child: [3, 5, 6, 7]
};
const mod = (a, n) => ((a % n) + n) % n;
const FFW = ['www.www.w...w', 'w...w...w...w', 'ww..ww..w.w.w', 'w...w...ww.ww', 'w...w...w...w'];
const ELEVEN = ['.ww..ww', 'www.www', '.ww..ww', '.ww..ww', '.ww..ww', '.ww..ww'];
const at = (map, dx, row, top) => { const line = map[row - top]; const i = dx + (map[0].length >> 1); return line && i >= 0 && i < line.length && line[i] !== '.' ? line[i] : null; };

/** What somebody has on: the letter of the colour at (dx, row) from between the shoulders. */
const CLOTHES = {
    vest: (dx, row) => (row < 2 && Math.abs(dx) < 5 ? 's' : dx === 0 || (row === 12 && Math.abs(dx) < 5) ? 'V' : Math.abs(dx) < 2 && row === 13 ? 'y' : row > 3 && Math.abs(dx) === 6 ? 'V' : 'v'),
    braces: (dx, row) => {
        const strap = row < 10 ? 7 - Math.round(row * 0.75) : 0;
        if (Math.abs(Math.abs(dx) - strap) < 1.5) return row > 8 && row < 12 ? 'y' : 'v';
        return mod(Math.floor(dx / 2) + Math.floor(row / 2), 2) ? 's' : 'S';
    },
    dirndl: (dx, row) => {
        const a = Math.abs(dx);
        if (row < 5 && a <= 5 - row * 0.7) return 'f';
        if (row < 6 && a <= 6 - row * 0.7) return 'w';
        if (row > 11) return a < 2 ? 'A' : row < 16 && a < 7 && Math.abs(row - 13.5) <= a * 0.45 ? 'a' : row === 12 ? 'a' : row > 15 && a < 4 && a > 1 ? 'a' : 'v';
        return a === 1 && row % 3 === 1 ? 'y' : a === 0 ? 'V' : a === 6 ? 'V' : 'v';
    },
    jacket: (dx, row) => (row < 2 ? 'c' : row === 2 ? 'V' : row > 10 && dx === 0 ? 'k' : row === 10 && Math.abs(dx) < 6 ? 'c' : row === 11 && Math.abs(dx) === 5 ? 'y' : Math.abs(dx) === 7 ? 'V' : 'v'),
    shawl: (dx, row) => {
        const edge = 9 + Math.round((9 - Math.abs(dx)) * 0.7);
        if (row > edge + 2) return 'v';
        if (row > edge) return mod(dx, 2) ? 's' : 'v'; // fringes
        const [u, w] = [mod(dx + (row > 5 ? 3 : 0), 7), mod(row, 6)];
        if (u === 3 && w === 2) return 'y';
        if (Math.abs(u - 3) + Math.abs(w - 2) === 1) return 'r';
        return u === 5 && w === 4 ? 'g' : 's';
    },
    uniform: (dx, row) => at(FFW, dx, row, 5) ?? (row === 12 || row === 15 ? 'y' : row === 13 || row === 14 ? 'w' : row < 2 ? 'V' : 'v'),
    denim: (dx, row) => {
        const heart = ['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'];
        return at(heart, dx, row, 6) ?? (row === 4 && Math.abs(dx) < 8 ? 'V' : row > 4 && Math.abs(dx) === 7 ? 'V' : row < 2 ? 'V' : row === 14 ? 'y' : 'v');
    },
    cassock: (dx, row) => (row === 0 ? 'w' : dx === 0 && row > 4 ? 'V' : row === 13 || row === 14 ? 'V' : 'v'),
    jersey: (dx, row) => at(ELEVEN, dx, row, 5) ?? (row < 2 ? 'w' : mod(dx + 2, 8) < 4 ? 'v' : 'V'),
    knitted: (dx, row) => (row < 2 ? 'S' : [5, 6, 7].includes(row) ? (Math.abs(mod(dx, 6) - 3) === row - 5 ? 'w' : 'S') : [4, 8].includes(row) ? 'w' : 's'),
    apron: (dx, row) => (Math.abs(Math.abs(dx) - Math.max(0, 7 - row)) < 1.5 && row < 8 ? 'w' : row > 10 && row < 14 && Math.abs(dx) < 6 && Math.abs(dx) > 0 && Math.abs(row - 12) < Math.abs(dx) * 0.5 ? 'w' : row === 12 ? 'w' : mod(dx, 4) === 0 && mod(row, 4) === 1 ? 'y' : 'v')
};

const backs = new Map(); // one map for each cut, dress and pair of arms
/** `arms`: [left, right], whether they hang down. */
function backOf({ cut, dress }, arms) {
    const key = `${cut} ${dress} ${arms}`;
    if (!backs.has(key)) {
        const halves = HALF[cut];
        const most = Math.max(...halves) + 1;
        backs.set(key, Array.from({ length: ROWS }, (_, row) => {
            let line = '';
            for (let dx = -most; dx <= most; dx++) {
                const hangs = arms[dx < 0 ? 0 : 1];
                const half = halves[Math.min(row, halves.length - 1)] - (hangs || row < 3 ? 0 : 3); // an arm that is up leaves room
                const a = Math.abs(dx);
                const above = row ? halves[Math.min(row - 1, halves.length - 1)] - (hangs || row < 4 ? 0 : 3) : 0;
                if (a > half + 1) line += '.';
                else if (a > half || a > above) line += 'k';
                else if (hangs && row > 3 && a > half - 3) line += row > 3 && a === half ? 'L' : 'l';
                else if (hangs && row > 4 && a === half - 3) line += 'k';
                else line += CLOTHES[dress](dx, row);
            }
            return line;
        }));
    }
    return backs.get(key);
}

// --- Heads -----------------------------------------------------------------------------------------------------------
// From behind. The last row is the neck between the shoulders; plaits and long hair hang down over the back.

const HEADS = {
    gamsbart: { below: 0, map: [ // the bigger the brush, the smaller the farm
        '...........W.W.W.W', '...........wWwWwW.', '...........WwWwWW.', '............WwWW..', '.....kkkkkkkkWWk..', '....kttttttttkY...', '....ktttttttttk...', '...kttttttttttk...',
        '...kcccccccccyk...', '.kkkttttttttttkkk.', 'kTTTTTTTTTTTTTTTTk', '.kkkkkkkkkkkkkkkk.', '....khhhhhhhhk....', '...kfhhhhhhhhfk...', '...kfhhhhhhhhfk...', '....khHhHhHhHk....', '....kfHfHfHffk....', '.....kFFFFFFk.....', '.....kffffffk.....'
    ] },
    plaits: { below: 13, map: [
        '......kkkkkk......', '....kkhhhhhhkk....', '...khhhhHhhhhhk...', '...khhhhHhhhhhk...', '..khhhhhHhhhhhhk..', '..khhhhhHhhhhhhk..', '..khhhhhHhhhhhhk..', '..khhhhHkHhhhhhk..', '..khhhHkfkHhhhhk..',
        '..khhHkfffkHhhhk..', '..khhkkfffkkhhk...', '..khhk.fff.khhk...', '..kHHk.....kHHk...', '..khhk.....khhk...', '..khhk.....khhk...', '..kHHk.....kHHk...', '..khhk.....khhk...', '..khhk.....khhk...', '..kHHk.....kHHk...', '..krrk.....krrk...', '.krrrrk...krrrrk..', '..khhk.....khhk...', '..khhk.....khhk...', '...kk.......kk....'
    ] },
    bald: { below: 0, map: [
        '.....kkkkkkkk.....', '....kffwwffffk....', '...kffwwffffffk...', '...kffffffffffk...', '...kffffffffffk...', '..kkffffffffffkk..', '.kfkffffffffffkfk.', '.kfkhffffffffhkfk.', '..kkhhffffffhhkk..', '...khhhhhhhhhhk...',
        '...kFFFFFFFFFFk...', '...kffffffffffk...', '...kFFFFFFFFFFk...', '...kffffffffffk...'
    ] },
    bun: { below: 0, map: [
        '.......kkkk.......', '......khhHhk......', '..r..khHhhHhk.....', '..kkkkhhhhHhkkkkk.', '.....khHhhHhk...y.', '....kkkhHHhkkk....', '...khhhhhhhhhhk...', '..khhHhhhhhhHhhk..', '..khHhhhHHhhhHhk..', '..khhhhHhhHhhhhk..', '...khhhhhhhhhhk...', '...kyhhhhhhhhyk...', '....kkhhhhhhkk....', '.....kffffffk.....', '.....kFFFFFFk.....'
    ] },
    mullet: { below: 5, map: [
        '.....kkkkkkkk.....', '....khhhHhhhhk....', '...khhhHhhhHhhk...', '...khhHhhhHhhhk...', '...krrrrrrrrrrk...', '...kwwwwwwwwwwk...', '...khhhhhhhhhhk...', '..kfhHhhhHhhHhfk..', '..kfhhHhhhHhhhfk..', '...khhHhhHhhHhk...', '...khhHhhHhhHhk...', '..khhHhhHhhHhhhk..', '..khhHhhHhhHhhhk..',
        '..khHhhHhhHhhHhk..', '..khHhhHhhHhhHhk..', '..khkhHkhHkhHkhk..', '...k.kk.kk.kk.k...'
    ] },
    clubcap: { below: 0, map: [ // of the country youth, the wrong way round
        '.....kkkkkkkk.....', '....kttttttttk....', '...kttttyyttttk...', '...ktttyyyytttk...', '...kttttyyttttk...', '...kttttttttttk...', '..kTTTTTTTTTTTTk..', '.kTTTTTTTTTTTTTTk.', '..kkkkkkkkkkkkkk..', '...khhhhhhhhhhk...', '..kfhhhhhhhhhhfk..', '...khhhhhhhhhhk...', '....kHhHhHhHhk....', '.....kffffffk.....', '.....kFFFFFFk.....'
    ] },
    helmet: { below: 2, map: [
        '.......kkkk.......', '.....kkwyywkk.....', '....kwwwyywwwk....', '...kwwwwyywwwWk...', '..kwwwwwyywwwwWk..', '..kwwwwwyywwwwWk..', '..krrrrrrrrrrrrk..', '..kwwwwwwwwwwwWk..', '.kWWWWWWWWWWWWWWk.', '..kkkkkkkkkkkkkk..', '...kTTTTtTTTTTk...', '...kTTTTtTTTTTk...', '...kTTTTtTTTTTk...', '...kTTTTtTTTTTk...', '....kTTTtTTTTk....', '.....kkkkkkkk.....'
    ] },
    curlers: { below: 0, map: [ // the hairdresser did say that it takes an hour
        '.....kkkkkkkk.....', '....kpPppPppPk....', '...kPPkPPkPPkPk...', '...kpPkpPkpPkpk...', '..kkkkkkkkkkkkkk..', '..kpPppPppPppPpk..', '..kPPkPPkPPkPPkk..', '..kpPkpPkpPkpPpk..', '..kkkkkkkkkkkkkk..', '...kpPppPppPppk...', '...kPPkPPkPPkPk...', '....khhhhhhhhk....', '.....kffffffk.....', '.....kFFFFFFk.....'
    ] },
    perm: { below: 1, map: [ // blue rinse
        '......kk..kk......', '....kkhhkkhhkk....', '...khhHhhhhHhhk...', '..khhHhhhhhhhHhk..', '..khhhhhHHhhhhhk..', '.khhHhhhhhhHhhhhk.', '.khHhhhhhhhhhhHhk.', '.khhhhHhhhhHhhhhk.', '.khhhHhhhhhhHhhhk.', '..khhhhhHHhhhhhk..', '..khHhhhhhhhhHhk..', '...khhHhhhHhhhk...', '....kkhhkkhhkk....', '.....kkffffkk.....', '.....kwywywwk.....', '......kkkkkk......'
    ] },
    tonsure: { below: 0, map: [
        '.....kkkkkkkk.....', '....khhhhhhhhk....', '...khhhffffhhhk...', '...khhffwfffhhk...', '...khhfffffFhhk...', '...khhhffFFhhhk...', '..kkhhhhhhhhhhkk..', '.kfkhhhhhhhhhhkfk.', '.kfkhhhhhhhhhhkfk.', '..kkhhhhhhhhhhkk..', '....kHhHhHhHhk....', '.....kffffffk.....', '.....kFFFFFFk.....', '....kwwwwwwwwk....'
    ] },
    nest: { below: 0, map: [ // it was his best hat. Now it is theirs
        '...y..y....y......', '....yYyyYyYy.y....', '...YyyYyyYyyYy....', '....kYyyYyyYk.....', '....kttttttttk....', '....kttttttttk....', '...kccccccccccr...', '..kttttttttttttk..', '.kTTTTTTTTTTTTTTk.', '..kkkkkkkkkkkkkk..', '....khhhhhhhhk....', '...kfhhhhhhhhfk...', '...kfhhhhhhhhfk...', '....kHhHhHhHhk....', '....kffffffffk....', '.....kFFFFFFk.....', '.....kffffffk.....'
    ] },
    flatcap: { below: 0, map: [
        '......kkkkkkk.....', '....kkttTttTtkk...', '...ktTttTttTttTk..', '..kttTttTttTttTtk.', '..kTTTTTTTTTTTTTk.', '...kkkkkkkkkkkkk..', '...khhhhhhhhhhk...', '..kfhhhhhhhhhhfk..', '..kfhhhhhhhhhhfk..', '...khhhhhhhhhhk...', '....kHhHhHhHhk....', '....kffffffffk....', '....kFFFFFFFFk....', '....kffffffffk....'
    ] },
    queen: { below: 9, map: [ // elected last year. Nobody else wanted to
        '...y....yy....y...', '...yy..yyyy..yy...', '...yyyyryyryyyy...', '...kyyyyyyyyyyk...', '...kggGggGggGgk...', '..khhhhhhhhhhhhk..', '..khhHhhhhhhHhhk..', '..khhHhhhhhhHhhk..', '..khhhHhhhhHhhhk..', '..khhhHhhhhHhhhk..', '..khhhhHhhHhhhhk..', '..khhhhHhhHhhhhk..', '..khhHhhhhhhHhhk..', '..khhHhhHHhhHhhk..', '..khhhHhhhhHhhhk..', '..khhhHhhhhHhhhk..', '...khhhHhhHhhhk...', '...khhhHhhHhhhk...', '....khhhHHhhhk....', '.....khhhhhhk.....', '......kkkkkk......'
    ] },
    mohawk: { below: 0, map: [ // his grandmother dyes it for him
        '.......kggk.......', '......kgGGgk......', '......kgGGgk......', '......kgGGgk......', '....kkkgGGgkkk....', '...kffkgGGgkffk...', '...kffkgGGgkffk...', '..kkffkgGGgkffkk..', '.kfkffkgGGgkffkfk.', '.kykffkgGGgkffkyk.', '..kkfffkGGkfffkk..', '....kffkGGkffk....', '.....kffkkffk.....', '.....kFFFFFFk.....', '....kykykykykk....'
    ] },
    child: { below: 0, map: [
        '......kkkkkk......', '.....ktrryyyk.....', '....kttrryyyyk....', '....kttrryyyyk....', '...kTTTTTTTTTTk...', '....khhhhhhhhk....', '...kfhhhhhhhhfk...', '...kfhhhhhhhhfk...', '....kHhHhHhHhk....', '.....kffffffk.....', '......kffffk......'
    ] }
};

// --- Who they are --------------------------------------------------------------------------------------------------------

const COMMON = { k: [0, 0, 0], f: [6, 4, 2], F: [5, 3, 1], w: [7, 7, 7], W: [5, 5, 5], r: [6, 0, 1], y: [7, 5, 0], Y: [5, 3, 0], g: [2, 5, 1], G: [1, 3, 0] };
const person = (cut, dress, head, habit, colours) => {
    const all = { ...COMMON, ...colours };
    all.l ??= all.s ?? all.v; // the sleeve, and its dark side
    all.L ??= all.l.map((v) => Math.max(0, v - 1));
    return { cut, dress, head: HEADS[head], habit, bare: Boolean(colours.bare), colours: Object.fromEntries(Object.entries(all).filter(([, c]) => Array.isArray(c)).map(([key, c]) => [key, rgb(c)])) };
};

/** `bare`: sleeves are rolled up. */
export const CAST = {
    gust: person('broad', 'vest', 'gamsbart', 'sips', { v: [1, 3, 1], V: [0, 2, 0], s: [6, 6, 6], h: [4, 4, 4], H: [3, 3, 3], t: [2, 4, 1], T: [1, 3, 1], c: [5, 0, 1] }),
    lena: person('woman', 'dirndl', 'plaits', 'sways', { v: [5, 0, 2], V: [3, 0, 1], a: [2, 5, 6], A: [1, 3, 5], s: [7, 7, 7], h: [7, 5, 1], H: [5, 3, 0], r: [2, 5, 7] }),
    blasi: person('child', 'knitted', 'child', 'spins', { s: [1, 3, 6], S: [0, 1, 4], h: [5, 2, 0], H: [4, 1, 0], t: [1, 3, 6], T: [5, 0, 1] }),
    metzger: person('round', 'braces', 'bald', 'scratches', { s: [7, 6, 6], S: [6, 1, 1], v: [3, 1, 0], h: [3, 2, 1], H: [2, 1, 0], l: [6, 1, 1], bare: true }),
    ignaz: person('man', 'jacket', 'nest', 'nests', { v: [3, 3, 3], V: [2, 2, 2], c: [1, 4, 1], h: [6, 6, 6], H: [5, 5, 5], t: [4, 2, 0], T: [3, 1, 0], r: [6, 0, 1] }),
    kommandant: person('broad', 'uniform', 'helmet', 'nods', { v: [0, 1, 3], V: [0, 0, 2], T: [2, 1, 1], t: [3, 2, 1], w: [7, 7, 7], W: [5, 5, 6], y: [7, 6, 1] }),
    tante: person('round', 'shawl', 'perm', 'chats', { s: [2, 0, 2], v: [1, 0, 1], h: [5, 4, 7], H: [3, 2, 5], r: [7, 1, 3], g: [2, 5, 1], y: [7, 6, 1], l: [2, 0, 2] }),
    goalie: person('man', 'jersey', 'flatcap', 'smokes', { v: [0, 4, 2], V: [0, 3, 1], s: [0, 4, 2], h: [2, 1, 0], H: [1, 0, 0], t: [5, 4, 3], T: [3, 2, 1] }),
    erna: person('round', 'apron', 'curlers', 'chats', { v: [2, 3, 6], V: [1, 2, 4], s: [2, 3, 6], p: [7, 4, 5], P: [5, 2, 3], h: [5, 2, 0], y: [7, 6, 4], bare: true }),
    hochwuerden: person('man', 'cassock', 'tonsure', 'nods', { v: [1, 1, 2], V: [0, 0, 1], s: [1, 1, 2], h: [4, 2, 1], H: [3, 1, 0] }),
    vokuhila: person('man', 'denim', 'mullet', 'scratches', { v: [2, 4, 6], V: [1, 2, 5], s: [6, 6, 6], h: [6, 4, 1], H: [4, 2, 0], bare: true }),
    hopfen: person('woman', 'dirndl', 'queen', 'waves', { v: [1, 4, 1], V: [0, 2, 0], a: [7, 6, 2], A: [6, 4, 0], s: [7, 7, 7], h: [5, 2, 0], H: [4, 1, 0], y: [7, 6, 1] }),
    oma: person('round', 'shawl', 'bun', 'nods', { s: [1, 1, 2], v: [2, 2, 3], h: [6, 6, 6], H: [4, 4, 5], r: [6, 0, 1], g: [2, 5, 1], y: [7, 6, 1], l: [1, 1, 2] }),
    // the country youth, aged 18 to 64
    flori: person('man', 'denim', 'clubcap', 'nods', { v: [1, 2, 4], V: [0, 1, 3], s: [5, 5, 5], h: [7, 5, 1], H: [5, 3, 0], t: [1, 4, 1], T: [0, 3, 0], bare: true }),
    vreni: person('woman', 'dirndl', 'plaits', 'sways', { v: [4, 0, 1], V: [3, 0, 0], a: [6, 6, 6], A: [5, 5, 5], s: [7, 7, 7], h: [3, 1, 0], H: [2, 0, 0], r: [7, 6, 1] }),
    kare: person('broad', 'braces', 'clubcap', 'sips', { s: [6, 6, 5], S: [2, 4, 1], v: [3, 1, 0], h: [6, 3, 0], H: [4, 2, 0], t: [1, 4, 1], T: [0, 3, 0], l: [2, 4, 1], bare: true }),
    strolch: person('man', 'knitted', 'mohawk', 'nods', { s: [2, 2, 2], S: [4, 0, 1], g: [2, 6, 1], G: [1, 4, 0], l: [2, 2, 2] }),
    sunny: person('woman', 'apron', 'plaits', 'sways', { v: [4, 1, 4], V: [3, 0, 3], s: [7, 6, 2], h: [7, 6, 2], H: [6, 4, 0], r: [6, 1, 1], bare: true }),
    lugg: person('round', 'jersey', 'clubcap', 'scratches', { v: [1, 2, 5], V: [0, 1, 4], s: [1, 2, 5], h: [4, 1, 0], H: [3, 0, 0], t: [1, 4, 1], T: [0, 3, 0] })
};

// --- Arms and what is in them -----------------------------------------------------------------------------------------------

const MUG = ['.wwwwww..', 'wwwwwwww.', 'kwwywwkkk', 'kyYyyykWk', 'kwYyYyk.k', 'kwYyYyk.k', 'kwYyYykWk', 'kyyyyykk.', 'kkkkkkk..'];
const MUG_COLOURS = { k: '#000000', w: rgb([7, 7, 7]), W: rgb([5, 5, 6]), y: rgb([7, 6, 1]), Y: rgb([7, 4, 0]) };

/** From the shoulder over the elbow to the hand, with a sleeve as far as it goes. */
function arm(ctx, { colours, bare }, shoulder, elbow, hand) {
    const reach = (from, to, colour, grow) => {
        const steps = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]), 1);
        ctx.fillStyle = colour;
        for (let i = 0; i <= steps; i++) ctx.fillRect(Math.round(from[0] + ((to[0] - from[0]) * i) / steps) - 1 - grow, Math.round(from[1] + ((to[1] - from[1]) * i) / steps) - 1 - grow, 3 + grow * 2, 3 + grow * 2);
    };
    reach(shoulder, elbow, '#000000', 1);
    reach(elbow, hand, '#000000', 1);
    ctx.fillStyle = '#000000';
    ctx.fillRect(hand[0] - 3, hand[1] - 3, 6, 6);
    reach(shoulder, elbow, colours.l, 0);
    reach(elbow, hand, bare ? colours.f : colours.l, 0);
    ctx.fillStyle = colours.f;
    ctx.fillRect(hand[0] - 2, hand[1] - 2, 4, 4);
    ctx.fillStyle = colours.F;
    ctx.fillRect(hand[0] - 2, hand[1] + 1, 4, 1);
}

const KERCHIEF = [['..kkkkk', '.kwwWwk', 'kwwWwk.', 'kwWwwk.', '.kwwk..', '..kk...'], ['kkkkk..', 'kwWwwk.', '.kwWwwk', '.kwwWwk', '..kwwk.', '...kk..']];
const COLOURS_OF_KERCHIEF = { k: '#000000', w: rgb([7, 7, 7]), W: rgb([5, 6, 7]) };
const PINWHEEL = [['..r..', '..r..', 'yykbb', '..g..', '..g..'], ['r...b', '.r.b.', '..k..', '.y.g.', 'y...g']];
const WHEEL_COLOURS = { k: '#000000', r: rgb([7, 0, 1]), y: rgb([7, 6, 1]), b: rgb([2, 4, 7]), g: rgb([1, 5, 1]) };
const SPARROWS = [['.kkk...', 'kbbbk..', 'ykbbbkk', '.kwbBBk', '..kkkk.'], ['...kkk.', '..kbbbk', 'kkbbbky', 'kBBbwk.', '.kkkk..']];
const SPARROW_COLOURS = { k: '#000000', b: rgb([5, 3, 1]), B: rgb([3, 1, 0]), w: rgb([6, 5, 4]), y: rgb([7, 5, 1]) };

const flip = (time, pace) => Math.floor(time * pace) % 2;
/** Every so often, for a while: 0 to 1 while it goes on, or null. */
const now = (time, every, long) => { const t = time % every; return t < long ? t / long : null; };

/**
 * One of them. `arms`: 'clap' (`together` or apart), 'up', 'mug', 'head' or null, then everybody does what they always do.
 * `still`: not now.
 */
export function drawBack(ctx, who, { x, y, arms = null, side = 1, together = false, time = 0, still = false }) {
    const { cut, head, habit, colours } = who;
    const child = cut === 'child';
    const idle = !arms && !still;
    const wide = HALF[cut].at(-1) - 2;
    const top = y - head.map.length + head.below + 2; // of the head
    const [L, R] = [[x - wide, y + 5], [x + wide, y + 5]];
    let [dx, dy] = [0, 0];                            // of the head
    let hangs = [true, true];
    let after = null;                                 // whatever is on this side of the head
    const high = child ? 5 : 0;

    if (arms === 'clap') {
        hangs = [false, false];
        const [hx, hy] = together ? [2, -17 + high] : [9, -13 + high];
        arm(ctx, who, L, [x - wide - 3, y - 3], [x - hx, y + hy]);
        arm(ctx, who, R, [x + wide + 3, y - 3], [x + hx, y + hy]);
    } else if (arms === 'up') {
        hangs = [false, false];
        arm(ctx, who, L, [x - wide - 3, y - 3], [x - wide - 1, y - 13 + high]);
        arm(ctx, who, R, [x + wide + 3, y - 3], [x + wide + 1, y - 13 + high]);
    } else if (arms === 'mug') {
        hangs = side > 0 ? [true, false] : [false, true];
        const hand = [x + side * (wide + 1), y - 9 + high];
        if (child) stamp(ctx, PINWHEEL[flip(time, 12)], hand[0] - 2, hand[1] - 11, WHEEL_COLOURS);
        else stamp(ctx, MUG, side > 0 ? hand[0] - 3 : hand[0] - 5, hand[1] - 10, pouredSet(MUG_COLOURS, 'yY'), side < 0);
        arm(ctx, who, side > 0 ? R : L, [x + side * (wide + 3), y], hand);
    } else if (arms === 'head') {
        hangs = [false, false];
        after = () => {
            arm(ctx, who, L, [x - wide - 4, y - 5], [x - 5, y - 9 + high]);
            arm(ctx, who, R, [x + wide + 4, y - 5], [x + 5, y - 9 + high]);
        };
    } else if (idle) {
        if (habit === 'sips') { // the elbow goes up, the head goes back
            const p = now(time, 6.5, 1.7);
            if (p !== null) {
                hangs = [true, false];
                const lifts = Math.min(1, p * 5, (1 - p) * 5);
                dy = lifts > 0.7 ? 1 : 0;
                const hand = [x + 8, Math.round(y - 2 - lifts * 8)];
                stamp(ctx, MUG, hand[0] - 7, hand[1] - 5, pouredSet(MUG_COLOURS, 'yY'), true);
                arm(ctx, who, R, [x + wide + 4, Math.round(y + 3 - lifts * 7)], hand);
            }
        } else if (habit === 'scratches') {
            const p = now(time, 7.3, 1.8);
            if (p !== null) {
                hangs = [false, true];
                after = () => arm(ctx, who, L, [x - wide - 3, y + 1], [x - 2 + flip(time, 9), y - 1 - flip(time, 9)]); // at the back of the neck, or he would lose his head
            }
        } else if (habit === 'chats') { // she has to tell somebody
            const p = now(time, 5.6, 2.4);
            if (p !== null) [dx, dy] = [2, flip(time, 6)];
        } else if (habit === 'nods') dy = now(time, 3.4, 0.8) !== null ? flip(time, 5) : 0;
        else if (habit === 'sways') dx = Math.round(Math.sin(time * 2.2));
        else if (habit === 'waves') { // as she has learnt it: from the wrist, with a handkerchief
            if (now(time, 6.1, 2.2) !== null) {
                hangs = [true, false];
                const hand = [x + wide + 1 + flip(time, 5), y - 6];
                stamp(ctx, KERCHIEF[flip(time, 5)], hand[0] - 2 - flip(time, 5) * 4, hand[1] - 9, COLOURS_OF_KERCHIEF);
                arm(ctx, who, R, [x + wide + 4, y], hand);
            }
        }
    }

    const back = backOf(who, hangs);
    stamp(ctx, back, x - (back[0].length >> 1), y, colours);
    stamp(ctx, head.map, x - 9 + dx, top + dy, colours);
    after?.();

    if (habit === 'nests') { // two of them, and they do not agree
        const up = !still && now(time, 2.7, 0.35) !== null ? 1 : 0;
        const left = Math.floor(time / 2.7) % 2;
        stamp(ctx, SPARROWS[left], x - 5 + left * 3, top - 3 - up * 2, SPARROW_COLOURS);
    } else if (habit === 'smokes' && !still) {
        for (let i = 0; i < 3; i++) {
            const t = (time * 0.35 + i / 3) % 1;
            const [sx, sy] = [x + 8 + Math.round(Math.sin(t * 7 + i) * 2 + t * 4), Math.round(y - 7 - t * 15)];
            ctx.fillStyle = rgb(t < 0.6 ? [6, 6, 6] : [5, 5, 5]);
            ctx.fillRect(sx, sy, 2, t < 0.3 ? 1 : 2); // a wisp, a cloud, nothing
            if (t > 0.3 && t < 0.8) ctx.fillRect(sx - 1, sy + 1, 4, 1);
        }
    } else if (habit === 'spins' && arms !== 'mug') { // the propeller on the cap
        ctx.fillStyle = '#000000';
        ctx.fillRect(x - 1 + dx, top - 2, 1, 2);
        ctx.fillStyle = COLOUR_OF_PROPELLER;
        const span = still ? 3 : [3, 1][flip(time, 10)];
        ctx.fillRect(x - 1 - span + dx, top - 3, span * 2 + 1, 1);
    }
}
const COLOUR_OF_PROPELLER = rgb([7, 6, 1]);
