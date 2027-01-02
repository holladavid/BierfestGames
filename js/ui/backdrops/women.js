/** Where the women of the picker come from. What stands there is in their story (stories.js). */
import { occasion } from '../../render/occasion.js';
import Scene, { P } from './Scene.js';

const MUG = ['www..', 'wwwAA', 'yyF.A', 'yyF.A', 'yyFAA', 'AAA..'];
const EMPTY = ['.....', 'AAAAA', 'A.A.A', 'A.A.A', 'A.AAA', 'AAA..'];

/** What is in the mugs, and what runs out of the barrel: on the children's day something red. */
const drink = () => (occasion.kids ? P.r : P.y);

/** Vroni after closing time. Dieter is on her list for the last round. */
function taproom(phase) {
    const s = new Scene([3, 1, 1]);
    s.dither(0, 0, 84, 86, [2, 1, 1], true);
    for (let row = 0; row < 3; row++) {
        const y = 4 + row * 11;
        for (let i = 0; i < 12; i++) if (row < 2 || i < 4 || i > 8) s.stamp((i * 5 + row * 3) % 4 ? EMPTY : MUG, 2 + i * 7, y, { ...P, y: drink() });
        s.rect(0, y + 6, row < 2 ? 84 : 29, 2, P.t).rect(0, y + 8, row < 2 ? 84 : 29, 1, P.D);
        if (row === 2) s.rect(64, y + 6, 20, 2, P.t).rect(64, y + 8, 20, 1, P.D);
    }
    s.sign(['MIN.', 'TEN'], 1, 42, 23, P.c, P.k, P.D);
    s.frame(66, 41, 15, 15, P.c, P.D).rect(73, 44, 1, 5, P.k).line(73, 48, 76, 46, P.k); // long past closing
    s.rect(0, 86, 84, 17, P.t).rect(0, 85, 84, 2, P.F).rect(0, 102, 84, 1, P.D);
    for (let x = 9; x < 84; x += 11) s.rect(x, 88, 1, 14, P.D);
    s.ellipse(10, 95, 9, 8, P.k).ellipse(10, 95, 8, 7, P.F).ellipse(10, 95, 5, 5, P.t); // a barrel that drips
    s.rect(9, 97, 3, 3, P.y).rect(10, 100, 1, 2, drink());
    for (let y = 103; y < 118; y += 5) for (let x = (y % 2) * 6; x < 84; x += 12) s.rect(x, y, 6, 5, P.a);
    for (let y = 103; y < 118; y += 5) for (let x = 6 - (y % 2) * 6; x < 84; x += 12) s.rect(x, y, 6, 5, P.e);
    s.rect(9, 102 + phase * 4, 2, 2, drink()).ellipse(10, 116, 5, 1, drink());
    s.stamp([ // Dieter, where he fell asleep
        '.....GGGGGG......', '....GGGGGGGG.....', '....rrrrrrrr.....', '.kGGGGGGGGGGGGk..', '..kFFFFFFFFFFk...', '..kfkkffffkkfk...', '.kfffffrrffffFk..', '.kFFFFFrrFFFFFk..', 'kFFFFFFFFFFFFFFk.', 'kFFFFFkkkkFFFFFk.', 'kFFFFFFFFFFFFFFk.', '.kFFFFFFFFFFFFk..', '..kkkkkkkkkkkk...'
    ], 66, 98, P);
    s.stamp([ // on his own two arms
        '.kkkkkkkkkkkkkkkkkk.', 'krwrwrwrwrwrwrwrwrwk', 'kwrwrwrwrwrwrwrwrwrk', 'krwrwrwrwFFFFrwrwrwk', 'kwrwrwrwkFFFFkwrwrwk', '.kkkkkkkkkkkkkkkkkk.'
    ], 64, 110, P);
    s.small('Z', ...[[76, 92], [79, 88], [76, 84], [79, 80]][phase], P.w);
    return s;
}

/** Resi's auction. The cow, the barn and the buyer are gone. */
function auction(phase) {
    const s = new Scene(P.R);
    for (let x = 0; x < 84; x += 7) s.rect(x, 0, 2, 96, P.T).rect(x + 4, 0, 1, 96, P.r); // the curtain
    s.rect(0, 0, 84, 5, P.Y);
    for (let x = 0; x < 84; x += 4) s.rect(x, 5, 3, 2, P.Y).set(x + 1, 7, P.y);
    const lit = phase % 2 === 0;
    s.frame(21, 11, 42, 15, lit ? P.k : P.D, P.y).large('SOLD!', 27, 15, lit ? P.y : P.O);
    for (let i = 0; i < 9; i++) s.set(24 + i * 4, 12, (i + phase) % 2 ? P.w : P.O).set(24 + i * 4, 24, (i + phase) % 2 ? P.O : P.w);
    s.line(6, 74, 1, 96, P.D).line(18, 74, 22, 96, P.D); // the barn, in oil
    s.frame(0, 42, 24, 33, P.y, P.D).rect(2, 44, 20, 29, P.s).rect(2, 64, 20, 9, P.g);
    s.peak(12, 48, 55, 1, P.D).rect(6, 55, 13, 13, P.r).rect(10, 60, 5, 8, P.k);
    s.rect(0, 96, 84, 22, P.t).rect(0, 96, 84, 2, P.F);
    for (let y = 102; y < 118; y += 5) s.rect(0, y, 84, 1, P.D);
    s.stamp([ // the cow
        'F..........F', 'FF........FF', '.wkkwwwwkkw.', 'wwkkwwwwkkww', '..wkwwwwkw..', '..wwwwwwww..', '..wwwwwwww..', '.pppppppppp.', '.pkppppppkp.', '.pppppppppp.', '..pppkkppp..'
    ], 63, 66, P);
    s.rect(66, 77, 18, 17, P.w).rect(75, 79, 7, 7, P.k).rect(68, 88, 5, 5, P.k).rect(67, 94, 3, 9, P.w).rect(79, 94, 3, 9, P.w);
    s.stamp([ // and the buyer, who only wanted to wave to somebody
        '..DDDDD..', '.DDDDDDD.', '.DfffffD.', '.fwkfwkf.', '.fffffff.', '..ffkff..', '...fff...', '.ssssssss', 'sssssssss', 'sfsssssfs', 'sfsssssfs', '.fsssssf.', '..kkkkk..', '..kk.kk..', '..kk.kk..'
    ], 2, 87, P);
    const tag = (x, y) => s.sign(['SOLD'], x, y, 19, P.c, P.r);
    tag(2, 65);
    tag(64, 89);
    tag(0, 102);
    return s;
}

const petals = (s, x, y, r, colour) => {
    for (let i = 0; i < 10; i++) s.ellipse(x + Math.cos((i * Math.PI) / 5) * r, y + Math.sin((i * Math.PI) / 5) * r, r * 0.36, r * 0.36, colour);
};

/** Zenzi's garden. Everybody talks at the same time, mostly about beer. */
function garden(phase) {
    const s = new Scene(P.s).sky([[0, P.S], [20, P.s], [46, P.i]]);
    s.ellipse(8, 7, 5, 5, P.y).rect(50, 5, 18, 4, P.w).rect(55, 2, 9, 3, P.w);
    s.ellipse(20, 92, 34, 26, P.l).ellipse(72, 96, 28, 26, P.l).rect(0, 88, 84, 30, P.g);
    const flower = (x, y, r, colour, talks) => {
        s.rect(x, y, 2, 106 - y, P.G).rect(x - 5, y + r + 12, 5, 3, P.G).rect(x + 2, y + r + 18, 5, 3, P.G);
        petals(s, x, y, r, colour);
        s.ellipse(x, y, r * 0.72, r * 0.72, P.F).rect(x - 3, y - 2, 2, 2, P.k).rect(x + 2, y - 2, 2, 2, P.k);
        if (talks) s.rect(x - 2, y + 2, 5, 3, P.k).rect(x - 1, y + 4, 3, 1, P.r);
        else s.rect(x - 2, y + 2, 5, 1, P.k);
    };
    flower(11, 50, 9, P.p, phase < 2);
    flower(73, 57, 8, P.y, phase >= 2);
    if (phase < 2) s.sign(['BEER?'], 1, 27, 23, P.w, P.k).rect(12, 36, 2, 3, P.w);
    else s.sign(['BEER!'], 60, 36, 23, P.w, P.k).rect(72, 45, 2, 3, P.w);
    [[4, 96, P.r], [17, 101, P.w], [66, 99, P.p], [80, 95, P.w], [24, 113, P.y], [5, 112, P.p], [58, 114, P.r]].forEach(([x, y, colour], i) => {
        const nod = (i + phase) % 4 === 0 ? 1 : 0;
        s.rect(x, y, 1, 6, P.G).rect(x - 1 + nod, y - 3, 3, 3, colour).set(x + nod, y - 2, P.o);
    });
    s.stamp([ // what they get
        '...kkkkkk...', '..kwwwwwwk..', '.kwwwwwwwwk.', '.kyyyyyyyykk', 'kkywyyyyoyk.', 'k.kywyyyyoyk', '.kkywyyyyoyk', '..kyyyyyyoyk', '..kkkkkkkkkk'
    ], 70, 104, { ...P, y: drink() });
    return s;
}

/** Gretl's class in November. They have moved a little further away again. */
function november(phase) {
    const s = new Scene(P.A).sky([[0, P.a], [26, P.A], [60, P.v]]);
    s.ellipse(8, 84, 32, 14, P.a).ellipse(76, 86, 30, 16, P.a);
    s.rect(0, 84, 84, 34, [3, 3, 1]).dither(0, 84, 84, 34, P.G, true);
    const tree = (x, lean) => {
        s.rect(x, 22, 4, 66, P.D).rect(x + 1, 22, 1, 66, P.t);
        [[34, 11], [44, 9], [26, 8]].forEach(([y, reach], i) => {
            const way = (i % 2 ? -1 : 1) * lean;
            s.line(x + 2, y + 4, x + 2 + way * reach, y - 4, P.D).line(x + 2 + way * reach, y - 4, x + 2 + way * (reach + 3), y - 11, P.D).line(x + 2 + way * (reach - 4), y - 1, x + 2 + way * (reach + 4), y - 4, P.D);
        });
        s.line(x + 1, 22, x - 2 * lean, 8, P.D).line(x + 2, 24, x + 5 * lean, 6, P.D);
    };
    tree(9, 1);
    tree(71, -1);
    s.sign(['YOGA'], 0, 50, 21, P.c, P.k, P.D).rect(9, 59, 2, 27, P.D);
    [[0, 82, P.r], [12, 86, P.o], [63, 86, P.o], [74, 82, P.r]].forEach(([x, y, scarf], i) => { // blankets up to the nose, and that is held
        const shiver = (i + phase) % 2;
        s.stamp(['...kkk...', '..kxxxk..', '.kxxxxxk.', '.kfffffk.', '.kkffkfk.', 'kxxxxxxxk', 'kSSSSSffk', 'kSSSSSSSk', 'kSSSSSSSk', 'kkkkkkkkk'], x + shiver, y, { ...P, x: scarf });
    });
    for (let i = 0; i < 16; i++) { // the wind comes from the middle
        const out = ((i * 7 + phase * 3) % 24) + 16;
        const x = i % 2 ? 42 + out : 42 - out;
        s.rect(x, 30 + ((i * 17) % 62), 2, 1, P.o).set(x + (i % 2 ? 1 : 0), 31 + ((i * 17) % 62), P.O);
    }
    for (let i = 0; i < 18; i++) s.rect((i * 19) % 82, 94 + ((i * 7) % 23), 2, 1, i % 2 ? P.O : P.o);
    for (let i = 0; i < 14; i++) s.line((i * 23 + phase * 2) % 84, (i * 17 + phase * 9) % 80, ((i * 23 + phase * 2) % 84) - 1, ((i * 17 + phase * 9) % 80) + 3, P.i); // and it rains
    return s;
}

const FLYING = [ // four turns of one flight
    ['k.......k', '.k.kkk.k.', '..kkkkk..', '...rrr...', '...rrr...', '...kkk...', '..k...k..', '.kk...kk.'],
    ['.k.....k.', '..k..kk..', 'k..rrkkk.', '.kkrrkkk.', '.kkrrkkk.', 'k..rrkk..', '..k..k...', '.k....k..'],
    ['.kk...kk.', '..k...k..', '...kkk...', '...rrr...', '...rrr...', '..kkkkk..', '.k.kkk.k.', 'k.......k'],
    ['.k.....k.', '..kk..k..', '.kkkrr..k', '.kkkrrkk.', '.kkkrrkk.', '..kkrr..k', '...k..k..', '..k....k.']
];

/** Toni's door. She is asleep, and he is still up there. */
function clubDoor(phase) {
    const s = new Scene(P.B);
    [[4, 8], [14, 3], [30, 12], [48, 4], [80, 5], [76, 16]].forEach(([x, y], i) => s.set(x, y, (i + phase) % 4 ? P.a : P.w));
    s.ellipse(62, 11, 9, 9, P.c).ellipse(57, 6, 1, 1, P.a).ellipse(67, 16, 1, 1, P.a);
    s.stamp(FLYING[phase], 59, 6, P);
    s.rect(48, 14, 3, 1, P.w).rect(43, 16, 2, 1, P.w).set(39, 17, P.w);
    s.rect(0, 22, 84, 80, P.U).rect(0, 21, 84, 3, P.k);
    for (let y = 26; y < 102; y += 5) for (let x = (y % 2) * 6; x < 84; x += 12) s.rect(x, y, 10, 3, P.u);
    const on = phase !== 3; // the neon has seen better days
    s.frame(12, 26, 60, 13, P.k, P.k).large('CLUB', 16, 29, on ? P.p : P.u);
    s.large('3.8%', 44, 29, phase === 1 ? P.u : P.y);
    s.frame(21, 41, 43, 61, P.E, P.k).frame(24, 44, 18, 58, P.a, P.k).frame(43, 44, 18, 58, P.a, P.k); // two steel doors
    for (const x of [25, 44]) s.rect(x, 45, 16, 1, P.A).rect(x, 45, 1, 56, P.A);
    for (const x of [27, 50]) s.frame(x, 49, 9, 9, P.c, P.k);
    s.sign(['NOT', 'YOU'], 1, 54, 17, P.w, P.r);
    s.sign(['QUIET', 'PLS'], 60, 60, 24, P.w, P.k);
    s.rect(0, 102, 84, 16, P.E).rect(0, 102, 84, 1, P.k).dither(0, 104, 84, 14, P.e, true);
    s.rect(24, 103, 38, 15, P.R).rect(24, 103, 1, 15, P.y).rect(61, 103, 1, 15, P.y); // red carpet
    for (const x of [3, 77]) s.rect(x + 1, 86, 2, 22, P.y).ellipse(x + 1.5, 84, 1.5, 1.5, P.y).rect(x - 1, 107, 6, 2, P.y);
    for (let x = 0; x < 18; x++) {
        const sag = Math.round(Math.sin((x / 17) * Math.PI) * 5);
        s.rect(5 + x, 89 + sag, 1, 3, P.r).rect(61 + x - 2, 89 + sag, 1, 3, P.r);
    }
    return s;
}

/** Mitzi's mountain. It is only having a rest. */
function avalanche(phase) {
    const s = new Scene(P.S).sky([[0, P.b], [16, P.S], [40, P.s]]);
    s.peak(16, 8, 90, 0.9, P.v, P.a).peak(66, 14, 90, 0.95, P.v, P.a).peak(42, 26, 90, 0.8, P.A, P.a);
    s.peak(16, 8, 22, 0.9, P.w, P.i).peak(66, 14, 28, 0.95, P.w, P.i);
    for (const [x, y] of [[4, 22], [14, 25], [24, 22], [54, 28], [64, 31], [75, 28]]) s.peak(x + 2, y - 3, y, 1, P.w);
    s.sign(['PSST!'], 60, 36, 24, P.F, P.w, P.D).rect(69, 47, 2, 30, P.D);
    s.frame(2, 50, 19, 14, P.t, P.D).peak(11, 41, 50, 1.3, P.w).rect(5, 54, 4, 4, P.y).rect(13, 54, 5, 10, P.D); // the Alpine Club
    for (let i = 0; i < 9; i++) s.ellipse(i * 11 - 2, 80 - (i % 3) * 3 + Math.abs(i - 4), 9, 9, i % 2 ? P.i : P.w); // what came down
    s.rect(0, 84, 84, 34, P.w).dither(0, 86, 84, 4, P.i).dither(0, 100, 84, 18, P.i, true);
    s.line(6, 74, 10, 94, P.r).line(13, 72, 13, 94, P.r).rect(4, 73, 2, 3, P.k).rect(13, 70, 2, 3, P.k); // skis
    const kick = phase % 2;
    const leg = ['kkkkkk', 'kkkkkk', '.kkkk.', '.krrk.', '.kbbk.', '.kbbk.', '.kbbk.', '.kbbk.', '.kbbk.', '.kbbk.', '.kbbk.', '.kbbk.'];
    s.stamp(leg, 65, 81 - kick, P).stamp(leg, 75, 82 + kick, P, true); // somebody who did not read the sign
    s.rect(64, 93, 20, 3, P.w).rect(3, 93, 15, 3, P.w);
    [[30, 4, 2], [47, 12, 1], [36, 18, 1], [5, 34, 2], [80, 52, 2], [26, 68, 1], [58, 66, 1], [78, 8, 1]].forEach(([x, y, size], i) => {
        const fall = ((i + phase) % 4) * 3;
        s.rect(x + (((i + phase) % 4) % 2), y + fall, size, size, P.w);
    });
    return s;
}

const TOASTER = ['..kkkkkkkk..', '.kAwwwwwwAk.', 'kAwAAAAAAwAk', 'kAwAAAAAArAk', 'kAwAAAAAAAAk', 'kaaaaaaaaaak', '.kk......kk.'];

/** Liesl's stall: a wheel that always stops for her, a boat, and exactly fourteen toasters. */
function tombola(phase) {
    const s = new Scene(P.b);
    s.dither(0, 14, 84, 90, P.B, true);
    const shelves = [
        [15, [0, 14, 28, 42, 56, 70]], [28, [0, 14, 56, 70]], [41, [57, 71]], [54, [57, 71]]
    ];
    let n = 0;
    for (const [y, places] of shelves) {
        for (const x of places) {
            if (n % 5 === phase) s.rect(x + 4, y - 3, 5, 4, P.C).rect(x + 4, y - 3, 5, 1, P.t); // done!
            s.stamp(TOASTER, x + 1, y, P);
            n++;
        }
        const from = places[0];
        s.rect(from, y + 7, places.length === 2 ? 84 - from : 28, 2, P.t);
        if (places.length > 2) s.rect(56, y + 7, 28, 2, P.t);
        if (places.length === 6) s.rect(28, y + 7, 28, 2, P.t);
    }
    for (let x = 0; x < 84; x += 7) s.rect(x, 0, 7, 9, (x / 7) % 2 ? P.w : P.P).ellipse(x + 3, 9, 3, 2, (x / 7) % 2 ? P.w : P.P);
    s.rect(0, 0, 84, 1, P.y);
    for (let y = -12; y <= 12; y++) { // the wheel
        for (let x = -12; x <= 12; x++) {
            const far = Math.hypot(x, y);
            if (far > 12.4) continue;
            const part = Math.floor(((Math.atan2(y, x) + Math.PI) / (Math.PI / 4)) + phase / 2);
            s.set(12 + x, 82 + y, far > 11.2 ? P.y : far < 2 ? P.k : [P.r, P.w, P.y, P.g][part % 4]);
        }
    }
    s.stamp(['kkk', '.k.'], 11, 68, P).rect(11, 95, 3, 9, P.D);
    s.rect(0, 104, 84, 14, P.F).rect(0, 104, 84, 1, P.D);
    for (let x = 8; x < 84; x += 14) s.rect(x, 105, 1, 13, P.t);
    s.stamp([ // first prize of 2014
        '................k...', '................krrr', '................krr.', '................k...', '................k...', 'k...............k..k', 'kwkkkkkkkkkkkkkkkkwk', '.kwwwwwwwwwwwwwwwwk.', '.krrrrrrrrrrrrrrrrk.', '..kwwwwwwwwwwwwwwk..', '...kwwwwwwwwwwwwk...', '....kkkkkkkkkkkk....'
    ], 62, 88, P);
    [[4, 108], [20, 114], [28, 107], [58, 113], [70, 110], [78, 115]].forEach(([x, y], i) => s.rect(x, y, 4, 2, i % 2 ? P.w : P.p)); // Gustl has missed a few
    return s;
}

/** Traudl's parlour with all nine of them on the wall. */
function parlour(phase) {
    const s = new Scene([5, 4, 4]);
    for (let y = 2; y < 76; y += 8) for (let x = (y / 2) % 8 === 1 ? 2 : 7; x < 84; x += 10) s.stamp(['.x.', 'xyx', '.x.'], x, y, { x: P.p, y: P.c });
    s.rect(0, 76, 84, 26, P.F).rect(0, 75, 84, 2, P.t);
    for (let x = 5; x < 84; x += 10) s.rect(x, 79, 1, 23, P.t);
    s.rect(0, 102, 84, 16, P.R).rect(0, 102, 84, 1, P.D);
    for (let x = 1; x < 84; x += 8) s.stamp(['..y..', '.yCy.', 'yCrCy', '.yCy.', '..y..'], x, 107, P);
    [[2, 2], [16, 2], [30, 2], [44, 2], [58, 2], [2, 17], [16, 17], [30, 17], [72, 2]].forEach(([x, y], i) => { // all nine of them
        s.frame(x, y, 11, 13, P.c, P.D);
        const hair = [P.D, P.y, P.o, P.k, P.t][(i * 2) % 5];
        s.rect(x + 3, y + 4, 5, 5, P.f).rect(x + 2, y + 2, 7, 3, hair).rect(x + 4, y + 6, 1, 1, P.k).rect(x + 6, y + 6, 1, 1, P.k).rect(x + 2, y + 9, 7, 3, [P.b, P.r, P.g][i % 3]);
        if (i % 2) s.rect(x + 2, y + 4, 1, 4, hair).rect(x + 8, y + 4, 1, 4, hair);
    });
    s.peak(74, 20, 29, 1, P.T).frame(66, 29, 17, 17, P.t, P.T).ellipse(74, 38, 5, 5, P.c); // the cuckoo gets drops, too
    s.rect(74, 35, 1, 4, P.k).rect(74, 38, 3, 1, P.k).rect(72, 24, 5, 5, P.k);
    if (phase === 0) s.stamp(['.yy..', 'yykoo', '.yy..'], 73, 25, P);
    const swing = [-2, 0, 2, 0][phase];
    s.line(74, 46, 74 + swing, 56, P.T).ellipse(74 + swing, 57, 1.5, 1.5, P.y).rect(68, 46, 1, 12, P.T).rect(67, 57, 3, 4, P.D);
    s.frame(0, 74, 22, 29, P.t, P.D).rect(2, 80, 8, 20, P.T).rect(12, 80, 8, 20, P.T).set(9, 90, P.y).set(12, 90, P.y); // medicine
    s.rect(0, 73, 22, 2, P.c);
    for (let x = 1; x < 22; x += 3) s.set(x, 75, P.c);
    for (const [x, colour] of [[1, P.g], [8, P.b], [15, P.g]]) s.rect(x + 2, 60, 2, 4, P.k).rect(x, 63, 6, 10, P.k).rect(x + 1, 64, 4, 8, colour).rect(x + 1, 66, 4, 4, P.c).heart(x + 1, 66, P.r);
    s.ellipse(74, 98, 9, 6, P.D).ellipse(74, 97, 8, 5, P.t); // knitting: nine of everything
    s.ellipse(70, 92, 4, 4, P.r).ellipse(78, 92, 4, 4, P.b).line(67, 90, 72, 94, P.p).line(75, 94, 80, 90, P.c).line(72, 84, 79, 95, P.c).line(80, 84, 71, 95, P.c);
    return s;
}

export const WOMEN_AT_HOME = {
    vroni: taproom, resi: auction, zenzi: garden, gretl: november,
    toni: clubDoor, mitzi: avalanche, liesl: tombola, traudl: parlour
};
