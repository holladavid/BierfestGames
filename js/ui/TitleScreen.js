/**
 * The title screen of Bierfest Games: we look into a Maßkrug. Beer from edge to edge, bubbles
 * on their way up to the foam, the logo in Bavarian lozenges, and guests on either side who
 * sway to the waltz together with it.
 */
import { rgb } from '../render/palette.js';
import { LARGE } from '../render/glyphs.js';
import { drawText, textWidth } from '../render/PixelFont.js';
import { drawMug } from '../shared/Mug.js';
import { drawGuest, swayOffset } from '../shared/tent/SchunkelCrowd.js';
import { paintedWide } from '../render/painted.js';
import { STAGE, view } from '../render/view.js';

const TOP = 24;      // below the header
const BOTTOM = 179;  // above the scroller
const BEER = [[7, 7, 2], [7, 6, 1], [7, 6, 0], [7, 5, 0], [7, 4, 0], [6, 3, 0]]; // bright at the top
const JUKEBOX = { x: 114, y: 165, w: 92, h: 12 };
const BPM = 170; // of the title waltz, should it be silent
const SCROLLER = '   BIERFEST GAMES   ***   (C) 1988 GEMINI SOFT   ***   8 PARODY SPONSORS   ***   '
    + 'UP TO 8 PLAYERS   ***   TAP THE KEG & CHUG!   ***   PROST!   ';

const BUBBLES = Array.from({ length: 46 }, (_, i) => ({ // in every 320 pixels of beer
    x: 5 + ((i * 67) % 310), start: (i * 41) % 160, speed: 9 + (i % 5) * 5, size: 1 + (i % 7 === 0 ? 2 : i % 3 === 0 ? 1 : 0)
}));

// The guests on either side of the title, from the stage outwards: as many as there is room for
const BENCH = 19;
const LEFT = ['resi', 'sepp', 'kathi', 'gustl', 'rosi', 'sigi', 'leni', 'hansi'];
const RIGHT = ['alois', 'vroni', 'hansi', 'burgl', 'franz', 'zenzi', 'gustl', 'kathi'];

/** From left to right; without wings there are two on each side. */
export function titleGuests(wing) {
    const fits = ([, x]) => x > -wing && x + 14 < STAGE.width + wing;
    return [
        ...LEFT.map((look, n) => [look, 25 - n * BENCH]).reverse(), ...RIGHT.map((look, n) => [look, 285 + n * BENCH])
    ].filter(fits);
}

/** White with blue lozenges, as on the flag; (x, y) in game pixels. */
const lozenge = (x, y) => Math.abs((x % 8) - 4) + Math.abs((y % 8) - 4) < 3.2;

export default class TitleScreen {
    constructor({ renderer, musicPlayer, isMobile }) {
        this.renderer = renderer;
        this.musicPlayer = musicPlayer;
        this.isMobile = isMobile;
        this.time = 0;
        this.logos = new Map(); // each word at each angle, painted once
    }

    update(dt) {
        this.time += dt;
    }

    hitsJukebox(x, y) {
        return x >= JUKEBOX.x - 2 && x <= JUKEBOX.x + JUKEBOX.w + 2
            && y >= JUKEBOX.y - 2 && y <= JUKEBOX.y + JUKEBOX.h + 1;
    }

    beat() {
        return this.musicPlayer?.isPlaying ? this.musicPlayer.getCurrentBeat() : (this.time * BPM) / 60;
    }

    render() {
        const { ctx } = this.renderer;
        const t = this.time;
        const beat = this.beat();

        beer(ctx);
        this.drawBubbles(ctx, t);
        this.drawFoam(ctx, t);

        const lean = swayOffset(beat, 3);
        this.drawLogo(ctx, 'BIERFEST', 41, 5, lean, (x, y) => (lozenge(x, y) ? [1, 3, 6] : [7, 7, 7]));
        const ramp = [[7, 7, 7], [6, 7, 7], [4, 6, 7], [2, 5, 7], [1, 4, 7], [0, 3, 6], [0, 2, 5]];
        this.drawLogo(ctx, 'GAMES', 83, 4, -lean, (x, y, row) => ramp[row]);

        // Two mugs that meet the logo on every downbeat
        const lift = beat % 3 < 0.5 ? 2 : 0;
        drawMug(ctx, 60 - lean, 88 - lift, false);
        drawMug(ctx, 244 - lean, 88 - lift, true);

        this.drawGuests(ctx, beat);
        this.drawPanels(ctx, t);
        this.renderer.renderStatusHeader('BIERFEST GAMES 1988', 'FESTZELT ED.');
        this.drawScroller(ctx, t);
    }

    drawBubbles(ctx, t) {
        const height = BOTTOM - TOP - 8;
        const glasses = view.wing ? [-310, 0, 310] : [0];
        for (const { x: place, start, speed, size, glass } of glasses.flatMap((at) => BUBBLES.map((bubble) => ({ ...bubble, glass: at })))) {
            const x = place + glass;
            if (x < view.left + 4 || x > view.right - 6) continue;
            const y = BOTTOM - ((start + t * speed) % height);
            const px = Math.round(x + Math.sin(y * 0.11 + x) * 2);
            const py = Math.round(y);
            ctx.fillStyle = rgb([7, 7, 5]);
            if (size < 3) {
                ctx.fillRect(px, py, size, size);
                continue;
            }
            ctx.fillRect(px + 1, py, 2, 1);
            ctx.fillRect(px, py + 1, 1, 2);
            ctx.fillRect(px + 3, py + 1, 1, 2);
            ctx.fillRect(px + 1, py + 3, 2, 1);
        }
    }

    drawFoam(ctx, t) {
        for (let x = view.left - (view.left % 2); x < view.right; x += 2) {
            const edge = Math.round(32 + 2.2 * Math.sin(x / 11 + t * 0.5) + 1.6 * Math.sin(x / 4.7 - t * 0.35));
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(x, TOP, 2, edge - TOP - 2);
            ctx.fillStyle = rgb([7, 7, 5]);
            ctx.fillRect(x, edge - 2, 2, 2);
            ctx.fillStyle = rgb([6, 4, 0]); // its shadow in the beer
            ctx.fillRect(x, edge, 2, 1);
        }
        ctx.fillStyle = rgb([6, 6, 6]);
        for (let i = 0; i < 26; i++) {
            const x = (i * 37 + 9) % 318;
            for (const at of [x - 320, x, x + 320]) {
                if (at >= view.left && at < view.right - 1) ctx.fillRect(at, TOP + 1 + ((i * 5) % 6), 2, 1);
            }
        }
    }

    drawLogo(ctx, text, top, scale, lean, colourAt) {
        const key = `${text}${lean}`;
        if (!this.logos.has(key)) this.logos.set(key, paintWord(text, scale, lean, colourAt));
        const word = this.logos.get(key);
        ctx.drawImage(word, Math.floor((320 - word.width) / 2), top - 1);
    }

    drawGuests(ctx, beat) {
        const round = Math.floor(beat / 12); // every four bars somebody else raises a mug
        const age = beat % 12;
        const guests = titleGuests(view.wing);
        guests.forEach(([look, x], i) => {
            const up = i % 4 === round % 4 && age < 6; // on a long bench several at a time
            const toast = up ? { age, length: 6, side: x < 160 ? 1 : -1 } : null;
            drawGuest(ctx, { row: 'front', look, x, seat: BOTTOM }, toast, beat);
        });
    }

    drawPanels(ctx, t) {
        const label = (text, y, font, colour) => {
            ctx.font = font;
            ctx.fillStyle = colour;
            drawText(ctx, text, 160, y);
        };
        const panel = (x, y, w, h, border) => {
            ctx.fillStyle = '#000000';
            ctx.fillRect(x, y, w, h);
            ctx.fillStyle = border;
            ctx.fillRect(x, y, w, 1);
            ctx.fillRect(x, y + h - 1, w, 1);
            ctx.fillRect(x, y, 1, h);
            ctx.fillRect(x + w - 1, y, 1, h);
        };
        const blink = Math.floor(t * 3) % 2 === 0;
        const gold = rgb([7, 6, 1]);
        ctx.save();
        ctx.textAlign = 'center';

        // a wooden sign, with the lozenges of the flag under it
        panel(70, 118, 180, 15, rgb([5, 3, 1]));
        ctx.fillStyle = rgb([3, 1, 0]);
        ctx.fillRect(71, 119, 178, 13);
        label('THE BEER TENT TOURNAMENT', 129, 'bold 8px monospace', rgb([7, 6, 3]));

        panel(48, 143, 224, 18, blink ? rgb([0, 7, 2]) : gold);
        if (blink) {
            label(this.isMobile() ? 'TAP THE SCREEN TO REGISTER' : 'PRESS SPACE / START TO REGISTER',
                155, 'bold 8px monospace', '#00FF00');
        }

        panel(JUKEBOX.x, JUKEBOX.y, JUKEBOX.w, JUKEBOX.h, rgb([7, 5, 0]));
        label(this.isMobile() ? 'JUKEBOX / SFX' : 'JUKEBOX [J]', 173, 'bold 6px monospace', gold);
        ctx.restore();
    }

    drawScroller(ctx, t) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(view.left, BOTTOM + 1, view.width, 20);
        ctx.fillStyle = rgb([7, 5, 0]);
        ctx.fillRect(view.left, BOTTOM, view.width, 1);

        ctx.save();
        ctx.beginPath();
        ctx.rect(view.left + 6, 181, view.width - 12, 18);
        ctx.clip();
        ctx.font = 'bold 8px monospace';
        ctx.fillStyle = '#FFFFFF';
        drawText(ctx, SCROLLER, view.right - Math.floor((t * 44) % (textWidth(SCROLLER, ctx.font) + view.width)), 193);
        ctx.restore();
    }
}

/**
 * A word in big bitmap letters with a black outline. They lean over like people on a bench, the
 * head further than the feet. colourAt(x, y, row) gives the colour of each pixel in them.
 */
function paintWord(text, scale, lean, colourAt) {
    const margin = 5;
    const canvas = document.createElement('canvas');
    canvas.width = text.length * 6 * scale - scale + 2 * margin;
    canvas.height = 7 * scale + 4;
    const ctx = canvas.getContext('2d');
    const cells = [...text].flatMap((char, n) => LARGE[char].split(' ').flatMap((row, r) =>
        [...row].flatMap((bit, c) => (bit === '#' ? [{ x: (n * 6 + c) * scale, y: r * scale, r }] : []))));
    const shift = (r) => margin + Math.round((lean * (6 - r)) / 6);

    ctx.fillStyle = '#000000';
    for (const { x, y, r } of cells) {
        ctx.fillRect(shift(r) + x - 1, y, scale + 2, scale + 2);
        ctx.fillRect(shift(r) + x + 2, y + 3, scale, scale);
    }
    for (const { x, y, r } of cells) {
        for (let i = 0; i < scale * scale; i++) {
            const [dx, dy] = [i % scale, Math.floor(i / scale)];
            ctx.fillStyle = rgb(colourAt(x + dx, y + dy, r));
            ctx.fillRect(shift(r) + x + dx, y + dy + 1, 1, 1);
        }
    }
    return canvas;
}

/** Stepped bands from gold to amber, dithered into each other, and light on the glass. */
const beer = paintedWide(200, (ctx, from, to) => {
    const width = to - from;
    const band = (BOTTOM - TOP) / BEER.length;
    for (let y = TOP; y < BOTTOM; y++) {
        const depth = (y - TOP) / band;
        const index = Math.floor(depth);
        const next = BEER[Math.min(BEER.length - 1, index + 1)];
        ctx.fillStyle = rgb(BEER[index]);
        ctx.fillRect(from, y, width, 1);
        const share = depth - index; // more and more of the next colour
        if (share < 0.55) continue;
        ctx.fillStyle = rgb(next);
        const step = share < 0.78 ? 4 : 2;
        for (let x = (y % 2) - Math.ceil(-from / 4) * 4; x < to; x += step) ctx.fillRect(x, y, 1, 1);
    }
    ctx.fillStyle = rgb([7, 7, 4]);
    ctx.fillRect(from + 3, TOP, 2, BOTTOM - TOP);
    ctx.fillRect(from + 7, TOP, 1, BOTTOM - TOP);
    ctx.fillStyle = rgb([5, 2, 0]);
    ctx.fillRect(to - 4, TOP, 4, BOTTOM - TOP);
});
