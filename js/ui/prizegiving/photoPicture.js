import { painted } from '../../render/painted.js';
import { inRaster } from '../../render/raster.js';
import { textWidth } from '../../render/PixelFont.js';
import { view } from '../../render/view.js';
import { box, drawWall } from '../../render/woodwork.js';
import { bubble } from '../../shared/tent/pixelMaps.js';
import { drawTheHen } from '../../shared/tent/tableLife.js';
import { CUT, EDGE, PRINT, drawGroup, takePhoto } from './groupPhoto.js';

// The picture in which one is taken: the anthem plays on, everybody has a mug and nobody holds still, and then there is a word that three
// of them have been waiting for all evening.

/** s: he asks for attention, says the word, they come up one after the other, the flash, and the picture hangs on a wall. */
export const PHOTO = { looks: 1.3, cheese: 2.7, pops: [3.15, 3.35, 3.55], flash: 4.4, hangs: 4.6, croaks: 5.7, lasts: 7.7 };
const DEVELOPS = 0.9;     // s until everything can be seen
const TRIPOD = 129;       // x, between two of the front row
const RISE = 0.18;        // s in which somebody comes up

const flip = (time, pace) => Math.floor(time * pace) % 2;
const PUFFS = [[0, 0, 9], [-9, -5, 7], [10, -4, 8], [-3, -12, 7], [6, -14, 6], [-15, 1, 5], [17, 2, 5]];

/** From behind: a black cloth with somebody below it, a tripod, a pan with powder, and on top the hen. A birdie was not to be had. */
function drawPhotographer(ctx, time) {
    const x = TRIPOD;
    const bends = time > PHOTO.cheese ? 1 : 0;
    for (const [dx, foot] of [[-9, -17], [9, 17], [0, 2]]) for (let i = 0; i < 22; i++) { box(ctx, '#000000', Math.round(x + dx + ((foot - dx) * i) / 22) - 1, 178 + i, 4, 1); box(ctx, [6, 4, 1], Math.round(x + dx + ((foot - dx) * i) / 22), 178 + i, 2, 1); }
    for (let i = 0; i < 40; i++) { // the cloth
        const half = Math.round(12 + Math.min(1, i / 9) * 5 + i * 0.12);
        box(ctx, '#000000', x - half - 1, 157 + bends + i, half * 2 + 3, 1);
        box(ctx, [1, 0, 2], x - half, 157 + bends + i, half * 2 + 1, 1);
        for (const fold of [-9, -2, 6, 12]) if (i > 6) box(ctx, [2, 1, 3], x + fold + (i >> 4), 157 + bends + i, 1, 1);
    }
    box(ctx, [2, 1, 3], x - 11, 157 + bends, 22, 1);
    // the hand with the pan, up between two heads
    const px = x + 9;
    box(ctx, '#000000', px - 1, 134, 9, 30);
    box(ctx, [7, 7, 7], px, 144, 7, 19);
    box(ctx, [5, 5, 6], px, 144, 2, 19);
    box(ctx, [7, 5, 3], px, 136, 7, 8);
    box(ctx, '#000000', px - 9, 131, 25, 6);
    box(ctx, [5, 5, 6], px - 8, 132, 23, 4);
    box(ctx, [7, 7, 7], px - 8, 132, 23, 1);
    if (time < PHOTO.flash) for (let i = 0; i < 7; i++) box(ctx, [7, 7, 5], px - 6 + i * 3, 130 - (i % 2), 2, 2);
    drawTheHen(ctx, x - 7, 157 + bends, { kind: time > PHOTO.looks && time < PHOTO.cheese ? 'stands' : flip(time, 1.3) ? 'pecks' : 'stands' });
}

function drawSmoke(ctx, since) {
    if (since < 0 || since > 1) return;
    for (const [dx, dy, r] of PUFFS) {
        const size = Math.round(r * (1 + since) * (1 - since * 0.3));
        const [cx, cy] = [TRIPOD + 13 + Math.round(dx * (1 + since)), 128 + Math.round(dy * (1 + since) - since * 26)];
        for (let y = -size; y <= size; y++) for (let x = -size; x <= size; x++) if (x * x + y * y <= size * size && (since < 0.4 || inRaster(cx + x, cy + y))) box(ctx, y < 0 ? '#FFFFFF' : [6, 6, 7], cx + x, cy + y, 1, 1);
    }
}

const says = (ctx, text, x, y) => bubble(ctx, text, Math.round(Math.max(view.left + 4, Math.min(view.right - 8 - textWidth(text, '6px monospace'), x - textWidth(text, '6px monospace') / 2))), y, x);

/** What there is of the white paper before the picture has come through: all of it, half of it, and a quarter. */
const PAPERS = [() => true, (x, y) => inRaster(x, y), (x, y) => inRaster(x, y, 4)].map((white) => painted(CUT.w, CUT.h, (ctx) => {
    for (let y = 0; y < CUT.h; y++) for (let x = 0; x < CUT.w; x++) if (white(x, y)) box(ctx, [7, 7, 6], x, y, 1, 1);
}));

/** The photograph on the wall of the clubhouse. `since`: s since it has been hung there, or Infinity when it has been there for a while. */
export function drawPhotoOnWall(ctx, photo, since = Infinity) {
    drawWall(ctx);
    const [x, y] = [160 - (PRINT.w >> 1), 25];
    box(ctx, '#000000', x - 1, y, PRINT.w + 3, PRINT.h + 1);
    ctx.drawImage(photo, x, y);
    for (const px of [x + 3, x + PRINT.w - 6]) { box(ctx, '#000000', px - 1, y - 1, 5, 5); box(ctx, [7, 1, 1], px, y, 3, 3); } // drawing pins
    const seen = Math.floor((since / DEVELOPS) * PAPERS.length); // it comes slowly, as they did then
    if (seen < PAPERS.length) ctx.drawImage(PAPERS[seen](), x + EDGE.side, y + EDGE.side);
}

/** `photo`: from PHOTO.flash on, takePhoto(); beat: of the anthem. */
export function drawPhotoPicture(ctx, { time, players, beat, photo, sparks = () => {} }) {
    if (time >= PHOTO.hangs && photo) {
        drawPhotoOnWall(ctx, photo, time - PHOTO.hangs);
        if (time > PHOTO.croaks && time < PHOTO.croaks + 1.2) says(ctx, 'QUAK.', 142, 98);
        return;
    }
    if (time >= PHOTO.flash) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(view.left, 24, view.width, 176);
        drawSmoke(ctx, (time - PHOTO.flash) * 2);
        return;
    }
    const holds = time > PHOTO.cheese + 0.25;
    const cheeses = PHOTO.pops.map((from) => Math.max(0, Math.min(1, (time - from) / RISE)));
    const heads = drawGroup(ctx, { players, time, beat: holds ? null : beat ?? time * 2, cheeses });
    sparks();
    drawPhotographer(ctx, time);
    const words = time > PHOTO.looks && time < PHOTO.cheese - 0.1 ? 'EVERYBODY LOOK AT THE HEN!' : time >= PHOTO.cheese && time < PHOTO.pops[0] + 0.6 ? 'SAY CHEESE!' : null;
    if (words) bubble(ctx, words, TRIPOD - 20 - textWidth(words, '6px monospace'), 184); // from below the cloth, and nobody's face is behind it
    heads.forEach((head, i) => { if (head && time > PHOTO.pops[i] + RISE) says(ctx, 'YES?', head.x, head.y - 14); });
}

export { takePhoto };
