/**
 * The sponsors' flags. Every crest is the joke that is hidden in the name, and none of them
 * shows anything the real brands use. `big` paints a cloth of 48 x 24, `mini` is drawn by
 * hand for the tables, 11 x 7: at that size only fields and one mark can be told apart.
 *
 * A sponsor picks its crest with flag.logo_symbol in data/sponsors.json.
 */
import Picture from '../render/Picture.js';

export const FLAG = { w: 48, h: 24 };
export const MINI = { w: 11, h: 7 };

const C = {
    k: [0, 0, 0], K: [1, 1, 1], E: [3, 3, 3], e: [5, 5, 5], w: [7, 7, 7], c: [7, 7, 5], C: [6, 5, 3],
    y: [7, 6, 0], Y: [7, 7, 3], o: [7, 4, 0], O: [5, 2, 0], r: [7, 0, 0], R: [5, 0, 0], p: [7, 4, 4],
    f: [7, 5, 3], F: [6, 4, 2], t: [5, 3, 1], T: [3, 1, 0], D: [2, 1, 0],
    g: [0, 5, 1], G: [0, 3, 1], l: [3, 7, 1], L: [5, 7, 3], b: [1, 3, 7], n: [0, 1, 4], s: [2, 5, 7], i: [6, 7, 7]
};

const cloth = (colour) => new Picture(FLAG.w, FLAG.h, colour);
const layer = () => new Picture(FLAG.w, FLAG.h);

/** Grinness: a grin from ear to ear, one gold tooth, and the head of the stout for a moustache. */
const FOAM = [ // the left half, the other is its mirror image
    '..cc..............',
    '.cwwc.........cc..',
    'cwc.c.......ccwwcc',
    'cwc.......ccwwwwcc',
    'cwwc...cccwwwwwccc',
    '.cwwcccwwwwwwwcccc',
    '..cwwwwwwwwwccccCC',
    '...ccwwwwccccCCC..',
    '.....cccccCCC.....'
];
function grin() {
    const flag = cloth(C.K);
    const teeth = layer();
    for (let x = -16; x <= 16; x++) { // between two arcs
        const bow = 1 - (x / 16.5) ** 2;
        const [top, bottom] = [Math.round(9 + 4 * bow), Math.round(9 + 12 * bow)];
        for (let y = top; y <= bottom; y++) {
            const gap = Math.abs(x) % 5 === 2 || y === Math.round((top + bottom) / 2 + 0.4);
            const gold = x > 2 && x < 7 && y < (top + bottom) / 2;
            teeth.set(24 + x, y, gap ? C.E : gold ? C.y : C.w);
        }
    }
    flag.paste(teeth);
    const foam = layer();
    foam.stamp(FOAM, 6, 3, C).stamp(FOAM, 24, 3, C, true);
    return flag.paste(foam);
}

/** Heineklon: one sheep, twice. Both have picked the same tulip. */
const SHEEP = [
    '......wwwwww.......',
    '...wwwwwwwwwwww....',
    '..wwwwwwwwwwwwww...',
    '.wwwwKKKKKKKKwwww..',
    '.wwwKKKKKKKKKKwww..',
    'KKwKKKKKKKKKKKKwKK.',
    'KKKKwwwKKKKwwwKKKK.',
    '.KKKwwwKKKKwwwKKK..',
    '..wKwkwKKKKwkwKw...',
    '.wwKKKKKKKKKKKKww..',
    '.wwwKKKKKKKKKKwww..',
    '.wwwKKKpKKpKKKwww..',
    '..wwwKKKKKKKKwww...',
    '..wwwwLLLLLLLLLrrr.',
    '....wwwwKKwwww.rrrr',
    '......wwwwww...rrr.'
];
function clones() {
    const flag = cloth(C.g);
    flag.rect(0, 19, 48, 5, C.G);
    [3, 9, 15, 22, 28, 34, 41, 46].forEach((x) => flag.rect(x, 18, 1, 1, C.G));
    const sheep = new Picture(20, 16).stamp(SHEEP, 0, 0, C);
    return flag.paste(sheep, 3, 4).paste(sheep, 26, 4);
}

/** Jagerkleister: the elk has been at the paste, and now the brush will not come off. */
const ANTLER = [
    'C..C..C....',
    'CC.CC.CC...',
    'CC.CC.CC.C.',
    'CCCCCCCC.CC',
    '.CCCCCCCCCC',
    '..CCCCCCCCC',
    '....CCCCCC.'
];
function gluedElk() {
    const flag = cloth(C.o);
    for (let x = 0; x < 48; x++) { // paste running down from above
        const run = [3, 3, 5, 5, 4, 3, 2, 2, 3, 6, 6, 4][(x * 5) % 12] - 1;
        if (x % 24 < 7 || x % 24 > 19) flag.rect(x, 0, 1, run, C.G);
        else flag.rect(x, 0, 1, 2, C.G);
    }
    const elk = layer();
    elk.stamp(ANTLER, 10, 1, C).stamp(ANTLER, 27, 1, C, true);
    elk.ellipse(15.5, 10, 2, 1.2, C.t).ellipse(32, 10, 2, 1.2, C.t); // ears
    elk.ellipse(23.7, 11, 6.2, 5, C.t);
    elk.rect(18, 11, 12, 6, C.t);
    elk.ellipse(23.7, 18, 7, 3.4, C.F);
    elk.stamp(['.ww..ww.', 'wwwwwwww', 'wwkwwkww', '.wk..kw.'], 20, 8, C); // looking at each other
    elk.rect(20, 16, 2, 1, C.D).rect(26, 16, 2, 1, C.D);
    flag.paste(elk);
    const brush = layer();
    brush.rect(16, 19, 20, 2, C.y).rect(35, 18, 3, 4, C.e).rect(38, 17, 5, 6, C.D);
    brush.rect(41, 17, 4, 6, C.w).rect(43, 23, 2, 1, C.w).rect(16, 19, 20, 1, C.Y);
    return flag.paste(brush);
}

/** Mack Damion's: number eight went into the barrel and came out with a hat. */
function barrelEight() {
    const flag = cloth(C.K);
    flag.rect(0, 0, 48, 2, C.e).rect(0, 22, 48, 2, C.e);
    for (let x = 2; x < 48; x += 4) flag.set(x, 0, C.k).set(x, 23, C.k);
    [[6, 8], [9, 14], [41, 8], [38, 14]].forEach(([x, y]) => flag.stamp(['..y..', '.yyy.', '..y..'], x - 2, y - 1, C));
    const barrel = layer();
    barrel.ellipse(23.5, 13.6, 9.4, 7.7, C.e).ellipse(23.5, 13.6, 8.2, 6.5, C.t);
    [17, 20, 27, 30].forEach((x) => barrel.rect(x, 9, 1, 9, C.T));
    flag.paste(barrel);
    const eight = new Picture(7, 9).stamp(['.wwwww.', 'ww...ww', 'ww...ww', '.wwwww.', 'ww...ww', 'ww...ww', 'ww...ww', '.wwwww.'], 0, 0, C);
    flag.paste(eight, 20, 11);
    const hat = new Picture(26, 9).stamp([
        '.........www..www.........',
        '........wwwwwwwwww........',
        '........wwwwwwwwww........',
        '........wwwwwwwwww........',
        'w.......RRRRRRRRRR.......w',
        'www....wwwwwwwwwwww....www',
        '.wwwwwwwwwwwwwwwwwwwwwwww.',
        '...wwwwwwwwwwwwwwwwwwww...'
    ], 0, 0, C);
    return flag.paste(hat, 11, 1);
}

/** Caronas Extra: a lime on holiday. */
function limeOnHoliday() {
    const flag = cloth(C.s);
    for (let x = 0; x < 48; x++) {
        const shore = 18 + Math.round(Math.sin(x * 0.5) * 0.9);
        flag.rect(x, shore, 1, 1, C.w).rect(x, shore + 1, 1, 24, C.Y);
    }
    flag.ellipse(42, 5, 3, 3, C.y);
    const lime = layer();
    lime.ellipse(22.5, 14.5, 8.4, 7.6, C.g).ellipse(22.5, 14.5, 7.2, 6.4, C.w).ellipse(22.5, 14.5, 6.4, 5.6, C.l);
    lime.line(22, 9, 22, 20, C.L).line(17, 19, 28, 19, C.L);
    lime.stamp(['kkkkkkkkkkkkk', 'kwkkk.kwkkk.k', '.kkk...kkk...'], 16, 11, C); // shades
    lime.stamp(['k.....k', '.kkkkk.', '..ppp..'], 19, 16, C);
    flag.paste(lime);
    const hat = new Picture(30, 10).stamp([
        '............yyyyyy............',
        '...........yyyyyyyy...........',
        '...........yyyyyyyy...........',
        '..........yyyyyyyyyy..........',
        'y.........rrwrrwrrwr.........y',
        'yy.......yyyyyyyyyyyy.......yy',
        'yryyryyryyryyryyryyryyryyryyry',
        '.yyyyyyyyyyyyyyyyyyyyyyyyyyyy.',
        '...OOOOOOOOOOOOOOOOOOOOOOOO...'
    ], 0, 0, C);
    return flag.paste(hat, 8, 1);
}

/** Budweicher, "softer": four minutes, not a second longer. */
const EGG = [
    '......yyyyyy......',
    '....yyyYYyyyyy....',
    '...yyyYYyyyyyyy...',
    '..wyyyyyyyyyyyyw..',
    '..wwyywyyywyywww..',
    '.wwwyywwyywwwwwww.',
    '.wwwyywwywwwwwwww.',
    '.wwwwywwwwwwwwwww.',
    '.wwkwwkwwwwkwwkww.',
    '.wwwkkwwwwwwkkwww.',
    '.wpwwwwwwwwwwwwpw.',
    '.wwwwwwkwwkwwwwww.',
    '..wwwwwwkkwwwwww..',
    'bbbbbbbbbbbbbbbbbb',
    '.bsbbbbbbbbbbbbbb.',
    '..bsbbbbbbbbbbbb..',
    '....bbbbbbbbbb....',
    '.......bbbb.......',
    '......bbbbbb......',
    '....bbbbbbbbbb....'
];
function softEgg() {
    const flag = cloth(C.r);
    for (let x = 0; x < 48; x++) { // stripes that have gone soft
        const sag = Math.round(Math.sin(x * 0.26) * 1.2);
        [3, 11, 19].forEach((y) => flag.rect(x, y + sag, 1, 3, C.w));
    }
    flag.ellipse(23.5, 12, 13, 14, C.r);
    return flag.paste(new Picture(18, 20).stamp(EGG, 0, 0, C), 15, 2);
}

/** Schmirnoffski: distilled three times, and you can tell by looking at them. */
const DOLLS = [
    [
        '....rrrrr....', '..rrrrrrrrr..', '.rrryyyyyrrr.', '.rryfffffyrr.', '.rrfffffffrr.', '.rrfkfffkfrr.',
        '.rrpfffffprr.', '.rrffrrrffrr.', '..rrfffffrr..', '...rryyyrr...', '..rryyyyyrr..', '.rryyywyyyrr.',
        'rrryywrwyyrrr', 'rrryyywyyyrrr', 'rrryygygyyrrr', 'rrryyygyyyrrr', '.rrryyyyyrrr.', '.rrrrrrrrrrr.', '..rrrrrrrrr..'
    ],
    [
        '...bbbb...', '.bbbbbbbb.', '.bbyyyybb.', '.bffffffb.', '.bfkffkkb.', '.bpffffpb.', '.bffrrffb.', '..bffffb..',
        '..byyyyb..', '.bbywwybb.', 'bbbywwybbb', 'bbbyyyybbb', '.bbbyybbb.', '..bbbbbb..'
    ],
    ['..ggg..', '.ggggg.', '.gyyyg.', 'gfkfkfg', 'gpfrfpg', '.gfffg.', 'ggyyygg', 'ggyyygg', '.ggggg.']
];
function nestingDolls() {
    const flag = cloth(C.i);
    flag.rect(0, 0, 48, 3, C.R).rect(0, 21, 48, 3, C.R);
    for (let x = 1; x < 48; x += 4) flag.set(x, 3, C.R).set(x + 1, 3, C.R).set(x, 20, C.R).set(x + 1, 20, C.R);
    [[5, 3], [21, 7], [34, 12]].forEach(([x, y], n) => {
        const rows = DOLLS[n];
        flag.paste(new Picture(rows[0].length, rows.length).stamp(rows, 0, 0, C), x, y);
    });
    [[40, 6], [43, 8], [38, 9]].forEach(([x, y]) => flag.stamp(['.s.', 'sws', '.s.'], x, y, C)); // hic
    return flag;
}

/** Tyger Brew: Tyger, Tyger, not so bright. */
function derpyTabby() {
    const flag = cloth(C.n);
    [[31, 0], [37, 0], [43, 0]].forEach(([x, y]) => { // he has tried out his claws
        for (let i = 2; i < 22; i++) {
            const wide = Math.round(3 * Math.sin((i / 23) * Math.PI));
            flag.rect(x + 5 - Math.round(i * 0.4), y + i, wide, 1, C.o).rect(x + 5 - Math.round(i * 0.4), y + i, 1, 1, C.y);
        }
    });
    const cat = layer();
    [[(x) => x], [(x) => 34 - x]].forEach(([m]) => { // ears
        for (let i = 0; i < 7; i++) for (let w = 0; w <= i; w++) cat.set(m(7 + w), 1 + i, w > 0 && w < i - 1 ? C.p : C.o);
    });
    cat.ellipse(17, 13, 10.5, 8.6, C.o);
    cat.ellipse(17, 17.4, 5.6, 3.6, C.w);
    cat.rect(16, 5, 2, 4, C.D).rect(12, 5, 2, 3, C.D).rect(20, 5, 2, 3, C.D);
    cat.rect(7, 13, 3, 1, C.D).rect(7, 16, 4, 1, C.D).rect(24, 13, 4, 1, C.D).rect(23, 16, 4, 1, C.D);
    cat.ellipse(12.5, 11.5, 2.8, 2.8, C.w).ellipse(21.5, 12, 1.9, 1.9, C.w); // he has two eyes and two opinions
    cat.rect(14, 12, 2, 2, C.k).rect(22, 10, 2, 2, C.k);
    cat.stamp(['ppp', '.p.'], 16, 15, C);
    cat.stamp(['k..k..k', '.kk.kk.', '...pp..', '...pp..', '....p..'], 14, 17, C);
    return flag.paste(cat);
}

export const CRESTS = {
    grin: { big: grin, border: C.c, mini: ['ccccccccccc', 'cKKKKKKKKKc', 'cwKKKKKKKwc', 'cwwwwwywwwc', 'cKwwwwywwKc', 'cKKwwwwwKKc', 'ccccccccccc'] },
    clones: { big: clones, border: C.w, mini: ['ggggggggggg', 'gwwwgggwwwg', 'wwwwwgwwwww', 'wKKKwgwKKKw', 'wKKKwgwKKKw', 'ggKggrggKgr', 'GGGGGGGGGGG'] },
    glued_elk: { big: gluedElk, border: C.G, mini: ['GoDoDoDoDoG', 'ooDDDoDDDoo', 'oooDtttDooo', 'ooowktkwooo', 'ooottttoooo', 'oooFFFFyyww', 'GooFFFooooG'] },
    barrel_eight: { big: barrelEight, border: C.e, mini: ['eeeeeeeeeee', 'eKKKwwwKKKe', 'eKKKrrrKKKe', 'eKwwwwwwwKe', 'eKKtttttKKe', 'eKKTtwtTKKe', 'eeeeeeeeeee'] },
    lime_on_holiday: { big: limeOnHoliday, border: C.w, mini: ['ssssyyyssss', 'sssyyyyysss', 'syyyyyyyyys', 'ssslkklksss', 'sssllllllss', 'YYYglllgYYY', 'YYYYgggYYYY'] },
    soft_egg: { big: softEgg, border: C.w, mini: ['rrrrwwwrrrr', 'rrrwyyywrrr', 'wwwwyywwwww', 'rrrwwwwwrrr', 'rrrbbbbbrrr', 'wwwwbbbwwww', 'rrrrbbbrrrr'] },
    nesting_dolls: { big: nestingDolls, border: C.R, mini: ['RRRRRRRRRRR', 'irrriiiiiii', 'irfribbbiii', 'irrribfbigi', 'ryyyrbbbgfg', 'irrribbbggg', 'RRRRRRRRRRR'] },
    derpy_tabby: { big: derpyTabby, border: C.y, mini: ['onnnnnnnono', 'oonnnoononn', 'oooooooonon', 'owkowooonon', 'oooooooonon', 'nowwwoonnno', 'nnnpnnnnono'] }
};
export const COLOURS = C;

/** The mini as a picture. */
export const miniPicture = (crest) => new Picture(MINI.w, MINI.h).stamp(crest.mini, 0, 0, C);

/** The whole cloth with its hem. */
export function flagPicture(crest) {
    const flag = crest.big();
    for (let x = 0; x < FLAG.w; x++) flag.set(x, 0, crest.border).set(x, FLAG.h - 1, crest.border);
    for (let y = 0; y < FLAG.h; y++) flag.set(0, y, crest.border).set(FLAG.w - 1, y, crest.border);
    return flag;
}
