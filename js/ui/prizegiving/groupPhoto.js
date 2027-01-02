import { drawText, textWidth } from '../../render/PixelFont.js';
import { rgb } from '../../render/palette.js';
import { view } from '../../render/view.js';
import { box } from '../../render/woodwork.js';
import { poured } from '../../render/occasion.js';
import { CLARA_LOOK, DIETER_LOOK, FIREMEN, GRANDPA_LOOK, SVETLANA_LOOK, YOUTH_LOOK, getLook, man } from '../../shared/athlete/looks.js';
import { riseOf } from '../../shared/athlete/builds.js';
import { drawFrontFigure } from '../../shared/athlete/front.js';
import { drawPortrait } from '../../shared/athlete/portrait.js';
import { frog } from '../../shared/athlete/rituals/burgl.js';
import { drawPrint } from '../../shared/inn/paper.js';
import { drawMug } from '../../shared/Mug.js';
import { drawBoards, drawFairground, drawPodium } from '../ceremonyStage.js';
import { drawMedal } from '../medals.js';
import { STAND_INS } from './certificates.js';
import { drawPrize } from './standIns.js';

/**
 * Everybody who has taken part, in one picture: the three best behind on their blocks, five in front of them. Where there are not that
 * many, somebody from the village has been standing nearby.
 */
const MOVED = { x: 56, y: -2 };        // the podium of ceremonyStage.js, in the middle for once
const BACK = [{ x: 160, y: 116 }, { x: 96, y: 129 }, { x: 224, y: 134 }];
const FRONT = [160, 98, 222, 36, 284]; // from the middle outwards
const FEET = 181;
const PLINTH = 36;                     // px, for a prize that stands in for somebody
const NEARBY = [FIREMEN[1], GRANDPA_LOOK, DIETER_LOOK, SVETLANA_LOOK, CLARA_LOOK]; // the innkeeper is collecting the mugs, and nobody has missed him yet
const WINGS = [[-26, YOUTH_LOOK], [346, FIREMEN[0]]];
const GAPS = [67, 253, 191];           // where somebody can look out between two of them

/** What is on the photograph, and its white edge; below there is room to write. */
export const CUT = { x: 8, y: 26, w: 304, h: 130 }; // so that there is room below it for a shelf
export const EDGE = { side: 4, foot: 18 };
export const PRINT = { w: CUT.w + EDGE.side * 2, h: CUT.h + EDGE.side + EDGE.foot };
const WRITING = PRINT.w - 50; // px for a line, left of the stamp

/** Who stands where: [{ look, player, rank, x, y, back }]; `players` best first. */
export function seatsFor(players) {
    const seats = BACK.map((spot, rank) => ({ ...spot, rank, back: true, player: players[rank] ?? null, look: players[rank] ? getLook(players[rank].look) : null }));
    FRONT.forEach((x, i) => {
        const player = players[BACK.length + i];
        seats.push({ x, y: FEET, rank: BACK.length + i, back: false, player: player ?? null, look: player ? getLook(player.look) : NEARBY[(i + 5 - Math.max(0, players.length - 3)) % NEARBY.length] });
    });
    return seats;
}

/** There is always somebody with their eyes shut, and it is the same one whenever the photograph is looked at. */
export const blinker = (players) => (players.length ? [...players.map(({ player_id: id = '', player_name: name = '' }) => `${id}${name}`).join('')].reduce((sum, char) => sum + char.charCodeAt(0), 7) % players.length : 0);

// --- The three from the dairy -------------------------------------------------------------------------------------------

const CHEESES = [[[1, 4, 2], [0, 2, 1]], [[3, 2, 1], [5, 1, 1]], [[7, 1, 1], [1, 2, 4]]].map(([hat, top], i) => ({
    hat, look: { ...man(`cheese${i}`, '', { build: 'halfPint', hair: 'brown', style: 'bald', beard: 'moustache', legwear: 'black' }), top: [top, top.map((c) => Math.max(0, c - 1))] }
}));
/** `up`: 0 to 1, how far number `i` of them has come up between the others. */
function drawCheese(ctx, i, up, time) {
    const { hat, look } = CHEESES[i];
    const [x, y] = [GAPS[i], FEET + 14 + Math.round((1 - up) * 70)];
    const { head } = drawFrontFigure(ctx, look, x, y, { time, shadow: false, eyes: up < 1 ? 'open' : 'side', mouth: 'smile' });
    const [hx, hy] = [Math.round(head.x), Math.round(head.y)];
    if (i === 1) { box(ctx, '#000000', hx - 3, hy - 9, 21, 11); box(ctx, hat, hx - 2, hy - 8, 19, 9); for (let k = 0; k < 9; k++) box(ctx, [5, 3, 2], hx - 1 + k * 2, hy - 7 + ((k * 5) % 7), 1, 2); } // fur
    else { box(ctx, '#000000', hx - 5, hy - 2, 25, 5); box(ctx, hat, hx - 4, hy - 1, 23, 3); box(ctx, '#000000', hx - 1, hy - 9, 17, 8); box(ctx, hat, hx, hy - 8, 15, 7); }
    return { x: hx + 7, y: hy - 10 };
}

// --- Somebody's teeth ----------------------------------------------------------------------------------------------------

const JAWS = ['.pppppppppppp.', 'pppppppppppppp', 'pwwkwwkwwkwwkp', 'pwwkwwkwwkwwkp', '..kkkkkkkkkk..', '..k........k..', 'pwwkwwkwwkwwkp', 'pwwkwwkwwkwwkp', 'pppppppppppppp', '.pppppppppppp.'];
const MASS = { x: 117, y: 122, w: 24, h: 34 };
/** A Mass in front, and out of it somebody is smiling along. Nobody knows who. */
function drawSmile(ctx, smiles) {
    const { x, y, w, h } = MASS;
    box(ctx, '#000000', x - 1, y - 1, w + 2, h + 2);
    box(ctx, '#000000', x + w, y + 8, 8, 18);
    box(ctx, [6, 6, 7], x + w + 1, y + 9, 6, 16);
    box(ctx, '#000000', x + w + 1, y + 12, 3, 10);
    box(ctx, poured([7, 5, 0]), x, y, w, h);
    box(ctx, poured([7, 6, 1]), x + 1, y + 7, w - 7, h - 8);
    box(ctx, '#FFFFFF', x, y, w, 7);
    box(ctx, [6, 6, 7], x, y + 6, w, 1);
    box(ctx, '#FFFFFF', x + 2, y + 9, 2, h - 14);
    if (!smiles) return;
    JAWS.forEach((line, dy) => [...line].forEach((key, dx) => { if (key !== '.') box(ctx, { p: [7, 2, 3], w: [7, 7, 7], k: '#000000' }[key], x + 6 + dx, y + 13 + dy, 1, 1); }));
}

// --- All of them ------------------------------------------------------------------------------------------------------------

/**
 * @param {object} state players: best first; time; beat: of the anthem, or null once everybody holds still; cheeses: [0..1], how far they are up;
 *        smiles: is there something in the Mass?; blinks: whose eyes are shut (their place), or -1
 * @returns {object[]} where the heads of the three from the dairy are
 */
export function drawGroup(ctx, { players, time, beat = null, cheeses = [], smiles = false, blinks = -1 }) {
    drawFairground(ctx, time);
    drawBoards(ctx);
    ctx.save();
    ctx.translate(MOVED.x, MOVED.y);
    drawPodium(ctx, [null, null, null]);
    ctx.restore();
    const still = beat === null;
    const seats = seatsFor(players);
    const all = view.wing > 30 ? [...seats, ...WINGS.map(([x, look]) => ({ x, y: FEET, rank: 9, back: false, player: null, look }))] : seats;
    const hop = (i) => (still ? 0 : Math.round(Math.sin(Math.min(1, ((beat + (i % 2) * 0.5) % 1) * 2) * Math.PI) * (i ? 2 : 3)));
    for (const { x, y, rank, back, player, look } of [...all].sort((a, b) => a.y - b.y)) {
        const air = hop(rank);
        if (!look) { // so that it can be seen as well
            box(ctx, '#000000', x - 13, y - PLINTH, 26, PLINTH);
            box(ctx, [5, 3, 1], x - 12, y - PLINTH + 1, 24, PLINTH - 1);
            box(ctx, [7, 5, 2], x - 12, y - PLINTH + 1, 24, 2);
            drawPrize(ctx, rank, x, y - PLINTH - air, time);
            continue;
        }
        const asleep = look === FIREMEN[1] && !player;
        const cheers = !still && !asleep && (rank === 0 || (Math.floor(beat / 4) + rank) % 2 === 0);
        const face = asleep ? { eyes: 'shut', mouth: 'flat' } : still ? { eyes: rank === blinks ? 'shut' : null, mouth: 'grin' } : {};
        const body = drawFrontFigure(ctx, look, x, y, {
            time: still ? 0 : time + rank * 0.4, air: asleep ? 0 : air, bob: 0, sway: asleep ? 2 : 0, mood: cheers && rank === 0 ? 'done' : 'normal', arms: cheers && rank ? 'hold' : 'rest', ...face
        });
        if (back && player) drawMedal(ctx, body.belt.x, body.belt.y - 6, rank, time);
        const lift = still || beat % 1 >= 0.5 ? 0 : 2;
        if (cheers && rank) drawMug(ctx, x + 20, y - 70 - riseOf(look) - air - lift, false);
    }
    const heads = cheeses.map((up, i) => (up > 0 ? drawCheese(ctx, i, up, time) : null));
    drawSmile(ctx, smiles);
    if (smiles) frog(ctx, MASS.x + (MASS.w >> 1), MASS.y, false); // it has not been asked, either
    return heads;
}

// --- The photograph -----------------------------------------------------------------------------------------------------------

/** From the darkest to the lightest: nine browns, all of them in nine bits. */
const BROWNS = [[1, 0, 0], [2, 1, 0], [3, 1, 1], [3, 2, 1], [4, 3, 1], [5, 3, 2], [6, 4, 2], [6, 5, 3], [7, 6, 4], [7, 7, 5]].map((tone) => tone.map((c) => Math.round((c / 7) * 255)));
/** What years on the wall of a clubhouse do to a picture. */
function browned(ctx, w, h) {
    const image = ctx.getImageData(0, 0, w, h);
    const { data } = image;
    for (let i = 0; i < data.length; i += 4) {
        const light = (data[i] * 0.34 + data[i + 1] * 0.5 + data[i + 2] * 0.16) / 255;
        [data[i], data[i + 1], data[i + 2]] = BROWNS[Math.min(BROWNS.length - 1, Math.floor(light * 1.04 * BROWNS.length))];
        data[i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
}

/** Two lines for the edge: the first three, and whoever else can be seen. */
export function captionOf(players) {
    const name = (player, i) => player?.player_name ?? STAND_INS[i]?.name ?? '';
    const best = [0, 1, 2].map((i) => `${i + 1} ${name(players[i], i)}`).join('   ');
    const others = players.slice(3).map(({ player_name: who }) => who).join(', ');
    const fits = textWidth(`AND ${others}`, '6px monospace') <= WRITING;
    return [best, others ? `${fits ? 'AND ' : ''}${others}` : 'AND HALF THE VILLAGE'];
}

/** Takes it: a canvas with everybody on it, brown, with a white edge and Mrs. Huber's stamp. */
export function takePhoto(players) {
    const paper = document.createElement('canvas');
    [paper.width, paper.height] = [PRINT.w, PRINT.h];
    const ctx = paper.getContext('2d', { willReadFrequently: true });
    const plate = document.createElement('canvas');
    [plate.width, plate.height] = [CUT.w, CUT.h];
    const light = plate.getContext('2d', { willReadFrequently: true });
    light.imageSmoothingEnabled = false;
    light.save();
    light.translate(-CUT.x, -CUT.y);
    drawGroup(light, { players, time: 0, cheeses: [1, 1, 1], smiles: true, blinks: blinker(players) });
    light.restore();
    browned(light, CUT.w, CUT.h);

    box(ctx, [7, 7, 6], 0, 0, PRINT.w, PRINT.h);
    for (let i = 0; i < PRINT.w; i += 4) for (const y of [0, PRINT.h - 1]) ctx.clearRect(i, y, 2, 1); // the edge of those days
    for (let i = 0; i < PRINT.h; i += 4) for (const x of [0, PRINT.w - 1]) ctx.clearRect(x, i, 1, 2);
    ctx.drawImage(plate, EDGE.side, EDGE.side);
    ctx.textAlign = 'left';
    ctx.fillStyle = rgb([2, 1, 1]);
    captionOf(players).forEach((line, i) => {
        ctx.font = textWidth(line, '7px monospace') < PRINT.w - 70 && !i ? '7px monospace' : '6px monospace';
        drawText(ctx, line, EDGE.side + 2, CUT.h + EDGE.side + 7 + i * 8, WRITING);
    });
    drawPrint(ctx, 'DABEI', PRINT.w - 42, CUT.h + EDGE.side + 3, { font: 'bold 8px monospace' });
    return paper;
}

// --- And a small one ---------------------------------------------------------------------------------------------------------------

export const SMALL_PRINT = { w: 63, h: 39 };
/** For a wall or an easel: only the heads, the three best behind. `looks`: ids, best first. */
export function drawSmallPhoto(ctx, looks, x, y) {
    box(ctx, '#000000', x - 1, y - 1, SMALL_PRINT.w + 2, SMALL_PRINT.h + 2);
    box(ctx, [7, 7, 6], x, y, SMALL_PRINT.w, SMALL_PRINT.h);
    box(ctx, [5, 4, 3], x + 2, y + 2, SMALL_PRINT.w - 4, SMALL_PRINT.h - 9);
    box(ctx, [3, 2, 1], x + 2, y + 22, SMALL_PRINT.w - 4, 10);
    const shift = x + (SMALL_PRINT.w >> 1) - 4;
    const front = looks.slice(3, 8);
    looks.slice(0, 3).forEach((id, i) => drawBrown(ctx, getLook(id), shift + [0, -15, 15][i], y + [5, 8, 9][i]));
    const others = NEARBY.slice(0, 5 - front.length);
    [...front.map(getLook), ...others].forEach((look, i) => drawBrown(ctx, look, shift + [0, -12, 12, -24, 24][i], y + 21));
    for (let i = 0; i < 3; i++) box(ctx, [4, 3, 2], x + 6 + i * 19, y + SMALL_PRINT.h - 4, 12 - i, 1); // names, for whoever has very good eyes
}

/** And for a shelf: everybody in one row, `bottom` is what it stands on, `right` where it ends. */
export function drawPanorama(ctx, looks, right, bottom) {
    if (!looks.length) return;
    const wide = looks.length * 8 + 7;
    const x = right - wide;
    box(ctx, '#000000', x - 1, bottom - 16, wide + 2, 16);
    box(ctx, [6, 4, 1], x, bottom - 15, wide, 14);
    box(ctx, [5, 4, 3], x + 1, bottom - 14, wide - 2, 12);
    const order = looks.map((id, i) => [id, i]).sort(([, a], [, b]) => (b % 2) - (a % 2)); // every other one a step in front
    for (const [id, i] of order) ctx.drawImage(brown(getLook(id)), 0, 0, 11, 11 + (i % 2), x + 2 + i * 8, bottom - 13 - (i % 2), 11, 11 + (i % 2));
}

const heads = new Map();
const drawBrown = (ctx, look, x, y) => ctx.drawImage(brown(look), x, y);
/** Head and shoulders of somebody, 11 x 13. */
function brown(look) {
    if (!heads.has(look)) {
        const canvas = document.createElement('canvas');
        [canvas.width, canvas.height] = [11, 13];
        const paint = canvas.getContext('2d', { willReadFrequently: true });
        paint.fillStyle = '#000000';
        paint.fillRect(0, 0, 11, 13);
        paint.fillStyle = rgb(look.top[0]);
        paint.fillRect(1, 10, 9, 3);
        drawPortrait(paint, look, 1, 1);
        browned(paint, 11, 13);
        heads.set(look, canvas);
    }
    return heads.get(look);
}
