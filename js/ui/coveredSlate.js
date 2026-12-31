/**
 * The big slate after the last event of an evening: the innkeeper has hung a tablecloth over it, for who has won is said on
 * the podium and nowhere else. The cat, who usually sleeps on the frame, does not think that this is meant for her.
 */
import { rgb } from '../render/palette.js';
import { painted } from '../render/painted.js';
import { box } from '../render/woodwork.js';
import { drawFooterButtons, summaryButtons } from '../shared/FooterButtons.js';
import { drawNote, drawRing, writeNote } from '../shared/inn/paper.js';
import { CAT_COLOURS, SLATE, drawCat, drawSlate, drawTentWall } from './standingsBoard.js';

const CLOTH = { x: SLATE.x - 5, y: SLATE.y - 4, w: SLATE.w + 10, h: SLATE.h + 3 };
const SQUARE = 11;
const [RED, RED_SHADE, WHITE, WHITE_SHADE] = [[6, 0, 1], [4, 0, 0], [7, 7, 7], [6, 5, 5]].map(rgb);
const FALLS = 0.3;       // s until it hangs
/** What the cat does, in s since the slate came into the picture: she looks at it, dives, wanders, comes out again. */
export const CAT = { dives: 1.1, below: 1.45, out: 4.3, knows: 5.2 };
const [ENTERS, LEAVES] = [254, 58];   // x where she goes in and where she comes out
const BELOW_Y = 137;                   // and how far down: below the innkeeper's note

/** The colour of the cloth at (x, y), a fold every now and then. */
function clothAt(x, y, dark = false) {
    const fold = dark || (x + Math.floor(y / 26)) % 47 < 3;
    return (Math.floor(x / SQUARE) + Math.floor(y / SQUARE)) & 1 ? (fold ? RED_SHADE : RED) : fold ? WHITE_SHADE : WHITE;
}
const hemAt = (x) => CLOTH.h - 5 + Math.round(Math.abs(Math.sin((x / CLOTH.w) * Math.PI * 7)) * 3);

const cloth = painted(CLOTH.w, CLOTH.h + 2, (ctx) => {
    for (let x = 0; x < CLOTH.w; x++) {
        const hem = hemAt(x);
        for (let y = 0; y <= hem; y++) box(ctx, !x || !y || x === CLOTH.w - 1 || y === hem ? '#000000' : clothAt(x, y), x, y, 1, 1);
    }
    for (const x of [22, 104, 186, 268]) { // clothes pegs
        box(ctx, '#000000', x, 0, 6, 9);
        box(ctx, [6, 4, 1], x + 1, 0, 4, 8);
        box(ctx, [3, 2, 0], x + 1, 4, 4, 1);
    }
    drawRing(ctx, 236, 92, 12); // it has been on a table until just now
    drawRing(ctx, 44, 34, 11);
});

/** Something that is about as large as a cat, below the cloth: the squares go round it, light above and dark below. */
function drawBulge(ctx, cx, cy) {
    const [rx, ry] = [25, 15];
    for (let dy = -ry; dy <= ry + 4; dy++) {
        for (let dx = -rx; dx <= rx + 4; dx++) {
            const steep = (dx / rx) ** 2 + (dy / ry) ** 2;
            if (steep > 1) { // what it leaves in the shade
                if (((dx - 4) / rx) ** 2 + ((dy - 4) / ry) ** 2 <= 1) box(ctx, clothAt(cx + dx - CLOTH.x, cy + dy - CLOTH.y, true), cx + dx, cy + dy, 1, 1);
                continue;
            }
            const near = 0.5 + steep * 0.5;
            const [x, y] = [Math.round(cx + dx * near), Math.round(cy + dy * near)];
            const rim = steep > 0.82;
            if (rim && dy < -3) box(ctx, WHITE, cx + dx, cy + dy, 1, 1);
            else if (rim && dy > 4) box(ctx, [3, 0, 0], cx + dx, cy + dy, 1, 1);
            else box(ctx, clothAt(x - CLOTH.x, y - CLOTH.y, steep > 0.4 && dy > 1), cx + dx, cy + dy, 1, 1);
        }
    }
}

/** Orange, striped, and since a moment ago very well informed. (0, 0) is the middle between her eyes. */
const face = painted(27, 25, (ctx) => {
    ctx.translate(13, 13);
    const paint = (colour, x, y, w, h = 1) => box(ctx, CAT_COLOURS[colour] ?? colour, x, y, w, h);
    for (const side of [-1, 1]) for (let i = 0; i < 7; i++) { // ears
        const at = (dx, w) => (side < 0 ? -dx - w : dx);
        paint('k', at(4 + (i < 2 ? 5 : 5 - Math.min(5, i)), Math.min(9, i + 2)), -12 + i, Math.min(9, i + 2));
        if (i > 1) paint('o', at(6 + (i < 4 ? 2 : 0), i < 4 ? 2 : 4), -12 + i, i < 4 ? 2 : 4);
        if (i > 3) paint('p', at(7, 2), -12 + i, 2);
    }
    for (let dy = -8; dy <= 9; dy++) {
        const half = Math.round(10 * Math.sqrt(1 - ((dy - 0.5) / 9.6) ** 2));
        paint('k', -half - 1, dy, half * 2 + 3);
        if (dy === -8 || dy === 9) continue;
        paint('o', -half, dy, half * 2 + 1);
        if (dy < -3) for (const dx of [-4, 0, 4]) paint('O', dx - (dx ? 0 : 1), dy, dx ? 1 : 2); // stripes
        if (dy > 3) paint('w', -Math.min(5, half - 1), dy, Math.min(5, half - 1) * 2 + 1);
        if (dy === 4 || dy === 1) { paint('O', -half, dy, 2); paint('O', half - 1, dy, 2); }
    }
    paint('p', -1, 4, 3); paint('p', 0, 5, 1); paint('k', 0, 6, 1); paint('k', -2, 7, 2); paint('k', 1, 7, 2); // she says nothing
    for (const side of [-1, 1]) for (const dy of [4, 6]) paint([7, 7, 7], side < 0 ? -13 : 9, dy, 5);          // whiskers
});

/** She has seen it. She holds up the cloth with her head, and (x, y) is the hem there. */
function drawFace(ctx, x, y, time, since) {
    const up = Math.min(3, Math.floor(since * 14)) / 3;
    const r = Math.round(17 * up);
    for (let dy = -r; dy <= 0; dy++) {
        const half = Math.round(Math.sqrt(r * r - dy * dy) * 1.05);
        box(ctx, '#000000', x - half - 2, y + dy, half * 2 + 5, 1);
        box(ctx, [1, 1, 1], x - half, y + dy, half * 2 + 1, 1);
        box(ctx, WHITE_SHADE, x - half - 1, y + dy, 1, 1);
        box(ctx, WHITE_SHADE, x + half + 1, y + dy, 1, 1);
    }
    const cy = y - 3 + Math.round((1 - up) * 9);
    ctx.drawImage(face(), x - 13, cy - 13);
    const looks = [0, 1, 1, 0, -1, -1][Math.floor(time * 1.3) % 6];
    const shut = time % 3.1 < 0.1;
    for (const eye of [-7, 2]) {
        box(ctx, '#000000', x + eye, cy - 3, 6, 6);
        if (shut) { box(ctx, CAT_COLOURS.o, x + eye, cy - 3, 6, 5); continue; }
        box(ctx, [6, 7, 1], x + eye + 1, cy - 2, 4, 4);
        box(ctx, '#000000', x + eye + 2 + looks, cy - 2, 2, 4);
        box(ctx, [7, 7, 7], x + eye + 2 + looks, cy - 2, 1, 1);
    }
}

/** What still hangs out below the hem of somebody who is not there. */
function drawTail(ctx, x, y, time) {
    const swing = Math.sin(time * 5) * 4;
    for (const [grow, colour] of [[1, '#000000'], [0, CAT_COLOURS.o]]) {
        for (let i = 0; i < 15; i++) box(ctx, !grow && i % 4 === 3 ? CAT_COLOURS.O : colour, Math.round(x + swing * (i / 15) ** 2) - grow, y + i - (grow && i ? 0 : grow), 3 + grow * 2, 1 + grow);
    }
}

/** Where she is below the cloth: { x, y } of the middle of the bulge. */
export function catAt(time) {
    const t = Math.max(0, Math.min(1, (time - CAT.below) / (CAT.out - CAT.below)));
    const steps = Math.floor(Math.max(0, (t - 0.13) / 0.87) * 24) / 24; // first down, then along; and she stops to read
    const reads = steps < 0.4 ? steps : steps < 0.6 ? 0.4 : steps - 0.2;
    return { x: Math.round(ENTERS + (LEAVES - ENTERS) * (reads / 0.8)), y: BELOW_Y - Math.round(Math.max(0, 1 - t * 9) * 70) + (Math.floor(time * 6) % 2) };
}

/** @param {object} page time, mobile, next: where START leads */
export function drawCoveredTable(renderer, { time, mobile, next }) {
    const { ctx } = renderer;
    drawTentWall(ctx);
    renderer.renderStatusHeader('THE BIG SLATE', 'TOP SECRET');
    drawSlate(ctx, time, { cat: false });
    if (time < CAT.dives) drawCat(ctx, 243, SLATE.y - 3, time);

    const wanders = time >= CAT.below && time < CAT.out;
    if (wanders) drawTail(ctx, catAt(time).x + 16, CLOTH.y + CLOTH.h - 9, time);
    ctx.save();
    ctx.beginPath();
    ctx.rect(CLOTH.x, CLOTH.y, CLOTH.w, Math.ceil(Math.min(1, time / FALLS) * 5) * (CLOTH.h / 5) + 2); // it comes down in five jerks
    ctx.clip();
    ctx.drawImage(cloth(), CLOTH.x, CLOTH.y);
    ctx.restore();
    if (time >= CAT.dives && time < CAT.below) { // the rest of her is on the other side
        drawBulge(ctx, ENTERS, CLOTH.y + 18 + Math.floor((time - CAT.dives) * 40));
        drawTail(ctx, ENTERS + 2, CLOTH.y - 9 + Math.floor((time - CAT.dives) * 20), time);
    }
    if (wanders) drawBulge(ctx, catAt(time).x, catAt(time).y);
    if (time >= CAT.out) drawFace(ctx, LEAVES, CLOTH.y + CLOTH.h - 4, time, time - CAT.out);

    if (time > FALLS + 0.25) {
        drawNote(ctx, 92, 78, 136, 27);
        writeNote(ctx, ['NOBODY LOOKS UNDER IT.', 'THE INNKEEPER'], 160, 91);
    }
    if (time > CAT.knows) {
        drawNote(ctx, 84, 138, 92, 21, { tone: [7, 6, 4] });
        writeNote(ctx, ['THE CAT KNOWS.', 'SHE TAKES SAUSAGE.'], 130, 148);
    }
    drawFooterButtons(ctx, summaryButtons(next), { mobile, blink: Math.floor(time * 3) % 2 === 0 });
}
