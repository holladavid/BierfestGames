/** Where the men of the picker come from. What stands there is in their story (stories.js). */
import { occasion } from '../../render/occasion.js';
import Scene, { P } from './Scene.js';

/** Sepp has had the same chair for twenty years, and the photographs to prove it. */
function regularsTable(phase) {
    const s = new Scene([5, 4, 2]);
    s.rect(0, 56, 84, 46, P.t).rect(0, 55, 84, 2, P.D); // panelling
    for (let x = 6; x < 84; x += 12) s.rect(x, 58, 1, 44, P.T).rect(x + 1, 58, 1, 44, P.F);
    s.rect(0, 102, 84, 16, P.F).rect(0, 102, 84, 1, P.D);
    for (let y = 107; y < 118; y += 5) s.rect(0, y, 84, 1, P.t);
    ['2006', '2016', '2026'].forEach((year, i) => {
        const x = 3 + i * 28;
        s.frame(x, 3, 22, 21, P.C, P.D).small(year, x + 4, 26, P.T);
        s.rect(x + 6, 7, 1, 15, P.T).rect(x + 15, 7, 1, 15, P.T).rect(x + 6, 10, 10, 1, P.T); // the chair
        s.rect(x + 8, 9, 6, 5, P.f).rect(x + 9, 11, 1, 1, P.k).rect(x + 12, 11, 1, 1, P.k);
        s.rect(x + 8 - i, 14, 6 + i * 2, 6, P.s).rect(x + 8, 19, 6, 3, P.T);
        if (i === 0) s.rect(x + 8, 7, 6, 2, P.D);
        else s.rect(x + 7, 8, 8, 1, P.G).rect(x + 9, 6, 4, 2, P.G);
    });
    s.frame(1, 35, 20, 19, P.K, P.T); // twenty years on the slate
    for (let i = 0; i < 6; i++) {
        const [x, y] = [3 + (i % 3) * 6, 37 + Math.floor(i / 3) * 8];
        for (let n = 0; n < 4; n++) if (i < 5 || n < 2) s.rect(x + n, y, 1, 6, n % 2 ? P.C : P.w);
        if (i < 5) s.line(x - 1, y + 5, x + 4, y + 1, P.w);
    }
    s.frame(65, 34, 17, 17, P.c, P.T).rect(73, 37, 1, 6, P.k).rect(73, 42, 4, 1, P.k); // it is always that late
    s.frame(68, 51, 11, 20, P.D, P.T);
    const swing = [-2, 0, 2, 0][phase];
    s.line(73, 52, 73 + swing, 64, P.Y).ellipse(73 + swing, 65, 1.5, 1.5, P.y);
    s.rect(0, 80, 22, 3, P.D).rect(0, 79, 21, 2, P.F).rect(7, 83, 4, 20, P.D); // his table
    s.sign(['MINE'], 0, 69, 23, P.c, P.R, P.D);
    return s;
}

/** Xaver's circus has only what he could not swallow. */
function circus(phase) {
    const s = new Scene(P.B);
    for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 84; x++) s.set(x, y, Math.floor((x - 42) / ((y + 26) / 4) + 40.5) % 2 ? P.R : P.C);
    }
    for (let x = 0; x < 84; x += 7) s.rect(x, 32, 7, 3, (x / 7) % 2 ? P.R : P.C).rect(x + 1, 35, 5, 2, (x / 7) % 2 ? P.R : P.C).rect(x, 31, 7, 1, P.Y);
    for (let i = 0; i < 14; i++) s.rect(1 + i * 6, 30, 2, 2, (i + phase) % 4 ? P.O : P.w);
    s.dither(0, 60, 84, 28, P.U); // the crowd, long gone
    s.rect(0, 88, 84, 15, P.r).rect(0, 87, 84, 2, P.y).rect(0, 102, 84, 1, P.D);
    for (let x = 4; x < 84; x += 14) s.stamp(['..y..', 'yyyyy', '.yyy.', '.y.y.'], x, 93, P);
    s.rect(0, 103, 84, 15, P.C).dither(0, 103, 84, 15, P.f, true);
    s.sign(['NOT', 'FOOD'], 61, 40, 21, P.c, P.R);
    s.ellipse(10, 80, 9, 9, P.w).ellipse(10, 80, 7, 7, P.B); // a unicycle, tasted
    s.line(10, 72, 10, 88, P.A).line(2, 80, 18, 80, P.A).rect(9, 60, 2, 20, P.A).rect(5, 58, 10, 3, P.k);
    s.ellipse(18, 73, 4, 4, P.B).ellipse(14, 71, 2, 2, P.B);
    const club = ['..kkk..', '..kwk..', '..kwk..', '..kwk..', '.kkwkk.', '.kwwwk.', 'kwwwwwk', 'krrrrrk', 'kwwwwwk', 'krrrrrk', 'kwwwwwk', '.kwwwk.', '.kkkkk.'];
    s.stamp(club, 66, 66, P).stamp(club, 75, 71, P); // one of them did not taste too bad
    s.ellipse(83, 80, 3, 3, P.B).ellipse(80, 78, 1, 1, P.B);
    return s;
}

/** Flori under the balcony of somebody who is not a member of his fan club. */
function balcony(phase) {
    const s = new Scene(P.U).sky([[0, P.B], [34, P.U], [70, P.u]]);
    [[5, 5], [26, 3], [40, 9], [50, 4], [4, 34], [22, 24], [34, 20], [48, 20]].forEach(([x, y], i) => s.set(x, y, (i + phase) % 4 ? P.a : P.w));
    s.ellipse(13, 15, 7, 7, P.c).ellipse(11, 13, 1.5, 1.5, P.C).ellipse(16, 18, 1, 1, P.C);
    s.rect(57, 0, 27, 104, P.a).rect(57, 0, 1, 104, P.D); // her house
    for (let y = 4; y < 104; y += 9) s.rect(60 + (y % 2) * 9, y, 6, 1, P.e).rect(74 - (y % 2) * 5, y + 4, 5, 1, P.e);
    s.frame(61, 5, 22, 39, P.P, P.D).rect(62, 6, 3, 38, P.y).rect(79, 6, 3, 38, P.y); // open doors, and the lady herself
    s.stamp([
        '...kkkk...', '.kkccccrk.', 'kccccccrrk', 'kcckffkcck', 'kckfkfkfck', 'kckffffkck', 'kccfrrfcck', 'kcckffkcck', '.kffffffk.', '.kfrrrrfk.', '.krrrrrrk.', '.krrrrrrk.', '..krrrrk..'
    ], 66, 24, P);
    const wave = phase % 2;
    s.line(74, 32, 78, 25 - wave, P.f).rect(75 + wave, 19 - wave, 5, 3, P.w).rect(76 - wave, 22 - wave, 4, 2, P.w);
    s.rect(54, 35, 30, 2, P.w).rect(54, 45, 30, 3, P.w).rect(54, 48, 30, 1, P.D);
    for (let x = 55; x < 84; x += 4) s.rect(x, 37, 2, 8, P.w);
    for (let y = 40; y < 104; y += 6) s.rect(1, y, 14, 1, P.t); // the way up
    s.rect(3, 38, 1, 66, P.t).rect(12, 38, 1, 66, P.t);
    for (let i = 0; i < 26; i++) s.rect(1 + ((i * 7) % 13), 38 + ((i * 11) % 64), 3, 2, P.G);
    for (let i = 0; i < 7; i++) s.rect(2 + ((i * 5) % 11), 42 + i * 9, 2, 2, P.r);
    s.rect(0, 104, 84, 14, P.e);
    for (let i = 0; i < 24; i++) s.rect((i * 13) % 84, 106 + ((i * 5) % 11), 5, 1, P.a);
    [[63, 0], [70, 2], [77, 1]].forEach(([x, n]) => { // the club, a paying one
        const up = (phase + n) % 4 < 2 ? 1 : 0;
        s.rect(x + 2, 86 - up, 1, 10, P.D).heart(x + 1, 82 - up, P.r).rect(x, 93, 5, 7, n === 1 ? P.C : P.D).rect(x - 1, 96, 7, 2, P.f).rect(x, 95, 5, 4, n === 1 ? P.C : P.D).rect(x - 1, 100, 7, 4, n ? P.u : P.r);
    });
    return s;
}

const COW = ['F........F', 'wkkwwwkkww', '.kkwwwkkw.', '.wkwwwkww.', '.wwwwwwww.', '..pppppp..', '..pkyykp..', '..pyyyyp..', '...pppp...'];

/** Hias and the only neighbours he has. The pegs were their own idea. */
function cabbageField(phase) {
    const s = new Scene(P.s).sky([[0, P.S], [18, P.s], [40, P.i]]);
    s.rect(36, 6, 16, 4, P.w).rect(40, 3, 9, 3, P.w).rect(3, 9, 11, 3, P.w).rect(6, 7, 6, 2, P.w);
    s.peak(66, 40, 74, 1.3, P.l).peak(30, 46, 74, 1.6, P.l).rect(0, 68, 84, 50, P.g);
    s.peak(12, 20, 32, 1.1, P.T).rect(1, 32, 23, 40, P.R).rect(1, 32, 23, 1, P.c); // their barn
    for (let x = 4; x < 24; x += 5) s.rect(x, 34, 1, 38, P.T);
    s.frame(4, 48, 17, 24, P.D, P.c).stamp(COW, 7, 54, P);
    s.sign(['COWS', 'ONLY'], 2, 32, 21, P.c, P.k, P.T);
    for (let x = 60; x < 84; x += 8) s.rect(x, 74, 2, 18, P.T); // and those who have to stay outside
    s.rect(60, 78, 24, 2, P.F).rect(60, 85, 24, 2, P.F);
    s.rect(68, 72, 16, 12, P.w).rect(75, 74, 6, 6, P.k).stamp(COW, 63, 68 + (phase === 2 ? 1 : 0), P);
    for (let row = 0; row < 2; row++) {
        for (let i = 0; i < 7; i++) {
            const [x, y] = [i * 14 - row * 7 + 4, 98 + row * 11];
            s.ellipse(x, y, 5.5, 4.5, P.G).ellipse(x, y - 1, 4, 3, P.l).line(x - 3, y - 2, x + 1, y + 2, P.g).line(x + 2, y - 3, x, y + 1, P.g);
        }
    }
    const flies = [[[24, 20], [26, 18], [25, 22], [22, 21]], [[60, 26], [58, 24], [61, 22], [62, 25]], [[70, 54], [68, 52], [67, 55], [69, 57]]];
    flies.forEach((way) => { const [x, y] = way[phase]; s.rect(x, y, 2, 2, P.k).set(x - 1, y - 1, P.w).set(x + 2, y - 1, P.w); });
    return s;
}

const FOLLOWER = [
    '...DDDDD...', '..DfffffD..', '..Dkkfkkf..', '..DfffffD..', '..Dwwwwww..', '.kowwwwwok.', 'kooowwwoook', 'kfooowooofk', 'kffooooofk.', '.koooooook.', 'kffoooooffk', '.kkkkkkkkk.'
];

/** Wastl and his three followers. Lesson one goes on. */
function mountainTop(phase) {
    const s = new Scene(P.u);
    for (let y = 0; y < 92; y++) {
        for (let x = 0; x < 84; x++) {
            const turn = Math.atan2(y - 44, x - 42) / (Math.PI / 8) + 16;
            if (Math.floor(turn + phase / 2) % 2) s.set(x, y, P.P);
        }
    }
    s.ellipse(42, 44, 25, 25, P.O).ellipse(42, 44, 23, 23, P.y).ellipse(42, 44, 20, 20, P.u);
    for (let i = 0; i < 12; i++) s.ellipse(42 + Math.cos((i * Math.PI) / 6) * 22, 44 + Math.sin((i * Math.PI) / 6) * 22, 1, 1, (i + phase) % 4 ? P.O : P.w);
    s.sign(['LESSON 1'], 23, 3, 39, P.c, P.U, P.D);
    s.peak(42, 74, 118, 1.5, P.F).rect(0, 100, 84, 18, P.F).dither(0, 100, 84, 18, P.t, true);
    [[0, 86, 0], [12, 93, 1], [62, 88, 2]].forEach(([x, y, n]) => {
        s.stamp(FOLLOWER, x, y, { ...P, o: [P.o, P.g, P.b][n] });
        if (n === 0) s.stamp(['...yy..', '..kyo..', 'DyyyyyD', '.DDDDD.'], x + 2, y - 4, P); // a bird has moved in
    });
    s.line(72, 90, 83, 78, P.w).line(72, 95, 83, 92, P.w).line(72, 92, 83, 85, P.w).line(76, 86, 77, 94, P.w).line(80, 81, 81, 93, P.w); // cobweb
    s.stamp(phase < 2 ? ['...tt..', '..tFFt.', 'y.tFFt.', 'yyyyyyy'] : ['..tt...', '.tFFt..', '.tFFt.y', 'yyyyyyy'], 73, 111, P); // the fourth, still on its way
    return s;
}

/** Korbi's yard, between two empty houses. */
function backyard(phase) {
    const s = new Scene([3, 1, 1]);
    for (let y = 0; y < 100; y += 5) {
        s.rect(0, y, 84, 1, [2, 1, 1]);
        for (let x = (y / 5) % 2 ? 5 : 0; x < 84; x += 10) s.rect(x, y, 1, 5, [2, 1, 1]);
    }
    s.large('HOLLADIO!', 17, 9, P.k).large('HOLLADIO!', 16, 8, P.l).rect(22, 16, 1, 5, P.l).rect(47, 16, 1, 3, P.l).rect(59, 16, 1, 7, P.l);
    s.stamp(['.ww...ww.', 'w..w.w..w', 'w...w...w', 'w..w.w..w', '.ww...ww.', '..w...w..', '...www...'], 6, 28, P); // the small pretzel
    [['FOR', 'SALE'], ['FOR', 'SALE']].forEach((lines, i) => {
        const [x, y] = [[64, 27], [1, 41]][i];
        s.rect(x + 9, y + 14, 2, 12, P.D).sign(lines, x, y, 19, P.w, P.r, P.k);
    });
    s.rect(0, 100, 84, 18, P.e).rect(0, 100, 84, 1, P.k).dither(0, 104, 84, 14, P.E, true);
    for (const x of [0, 65]) { // grandma's amplifiers
        const thump = phase % 2;
        s.frame(x, 62, 19, 9, P.E, P.k).small('OMA', x + 2, 64, P.y).set(x + 15, 66, phase ? P.R : P.r);
        for (const y of [71, 87]) {
            s.frame(x, y, 19, 16, P.K, P.k).dither(x + 1, y + 1, 17, 14, P.E);
            s.ellipse(x + 9, y + 7, 6, 6, P.k).ellipse(x + 9, y + 7, 5, 5, P.e).ellipse(x + 9, y + 7, 2 + thump, 2 + thump, P.a);
        }
    }
    return s;
}

/** Girgl on the roof, and somebody who wants to be paid. */
function rooftops(phase) {
    const s = new Scene(P.B).sky([[0, P.B], [40, P.U], [58, P.u], [72, P.P]]);
    [[4, 24], [20, 4], [30, 12], [48, 24], [12, 38]].forEach(([x, y], i) => s.set(x, y, (i + phase) % 4 ? P.a : P.w));
    s.ellipse(11, 12, 7, 7, P.c).ellipse(14, 10, 6, 6, P.B);
    for (const [x, y, w] of [[0, 74, 14], [12, 82, 14], [58, 78, 12], [68, 70, 16]]) {
        s.peak(x + w / 2, y - w / 3, y, 1.2, P.K).rect(x, y, w, 26, P.K).rect(x + 3, y + 5, 2, 3, P.y).rect(x + w - 6, y + 9, 2, 3, P.y);
    }
    s.rect(0, 96, 26, 5, P.K).rect(58, 92, 26, 9, P.K);
    for (const [x, y] of [[2, 58], [72, 54]]) {
        s.frame(x, y, 9, 18, P.R, P.K).rect(x - 1, y, 11, 2, P.K).rect(x + 1, y + 7, 7, 1, P.K).rect(x + 1, y + 12, 7, 1, P.K);
        for (let i = 0; i < 3; i++) { // smoke
            const up = i * 6 + phase * 1.5;
            s.ellipse(x + 4 + Math.round(Math.sin(up / 3) * 2), y - 3 - up, 1.5 + i * 0.7, 1 + i * 0.6, P.e);
        }
    }
    s.ellipse(70, 28, 12, 3, P.i).ellipse(64, 26, 5, 3, P.w).ellipse(74, 26, 6, 3, P.w); // the guardian angel
    s.stamp([
        '....yyyy....', '............', '....yyyy....', '...yffffy...', 'ww.fkffkf.ww', 'www.ffff.www', 'wwwwrffrwwww', '.wwwiwwiwww.', '..wwiwwiww..', '...wwwwww...', '...wwwwww...'
    ], 63, 11 + (phase === 1 ? 1 : 0), P);
    s.stamp(['www..', 'i.iii', 'i.i.i', 'i.iii', 'iii..'], 76, 13 + (phase === 1 ? 1 : 0), P); // empty, as it has been since May
    if (phase < 3) s.frame(37, 3, 23, 9, P.w).small('PAY!', 41, 5, P.r).rect(59, 11, 2, 2, P.w);
    s.rect(0, 100, 84, 18, P.T); // tiles
    for (let y = 100; y < 118; y += 5) for (let x = (y / 5) % 2 ? 0 : -4; x < 84; x += 8) s.rect(x + 1, y, 6, 3, P.R).rect(x + 2, y + 3, 4, 1, P.R);
    return s;
}

/** Alois waits for a bus. His doctors do not have to any more. */
function busStop(phase) {
    const s = new Scene(P.S).sky([[0, P.S], [30, P.s], [58, P.i]]);
    s.rect(24, 8, 18, 4, P.w).rect(28, 5, 9, 3, P.w).rect(2, 22, 14, 3, P.w).rect(5, 20, 7, 2, P.w);
    s.ellipse(20, 84, 34, 18, P.l).ellipse(76, 88, 24, 14, P.l).rect(0, 82, 84, 20, P.g);
    if (occasion.kids) for (const x of [0, 12, 24]) s.rect(x + 3, 64, 5, 3, P.k).rect(x + 4, 65, 3, 2, P.S).frame(x, 66, 11, 9, P.e).rect(x + 5, 68, 1, 5, P.w).rect(x + 3, 70, 5, 1, P.w); // they have only left their bags here
    else for (const x of [0, 12, 24]) s.ellipse(x + 5, 63, 5, 5, P.k).rect(x, 63, 11, 12, P.k).ellipse(x + 5, 63, 4, 4, P.A).rect(x + 1, 63, 9, 11, P.A).small('DR', x + 2, 64, P.k);
    s.rect(0, 74, 34, 2, P.G);
    s.rect(0, 102, 84, 16, P.e).rect(0, 101, 84, 2, P.A); // the road
    for (let x = 3; x < 84; x += 20) s.rect(x, 113, 11, 2, P.w);
    s.rect(71, 10, 2, 92, P.k).ellipse(72, 14, 9, 9, P.G).ellipse(72, 14, 8, 8, P.y);
    s.stamp(['GG..GG', 'GG..GG', 'GGGGGG', 'GGGGGG', 'GG..GG', 'GG..GG'], 69, 11, P);
    s.sign(['NEXT', 'BUS', '1962'], 62, 28, 21, P.c, P.R);
    s.line(73, 50, 82, 58, P.w).line(73, 56, 80, 50, P.w).line(76, 51, 79, 57, P.w); // nobody has cleaned here either
    s.rect(1, 88, 18, 2, P.F).rect(1, 92, 18, 2, P.F).rect(3, 94, 2, 8, P.D).rect(15, 94, 2, 8, P.D);
    s.stamp([ // faster than the bus
        ['....tt..', '...tFFt.', 'y..tFFt.', 'yyyyyyyy'], ['...tt...', '..tFFt..', 'y.tFFt..', '.yyyyyy.'],
        ['...tt...', '..tFFt..', 'y.tFFt..', 'yyyyyyy.'], ['....tt..', '...tFFt.', 'y..tFFt.', '.yyyyyyy']
    ][phase], 8, 105, P);
    return s;
}

export const MEN_AT_HOME = {
    sepp: regularsTable, xaver: circus, flori: balcony, hias: cabbageField,
    wastl: mountainTop, korbi: backyard, girgl: rooftops, alois: busStop
};
