/**
 * The title screen of Bierfest Games: we look into a Maßkrug. Beer from edge to edge, bubbles
 * on their way up to the foam, the logo in Bavarian lozenges, the master of ceremonies and his
 * lady left and right of the signs, and guests on either side who sway to the waltz with them.
 */
import { rgb } from '../render/palette.js';
import { LARGE } from '../render/glyphs.js';
import { drawText, textWidth } from '../render/PixelFont.js';
import { drawMug } from '../shared/Mug.js';
import { drawGuest, swayOffset } from '../shared/tent/SchunkelCrowd.js';
import { paintedWide } from '../render/painted.js';
import { STAGE, view } from '../render/view.js';
import { drawShelf, drawSign } from '../render/woodwork.js';
import { drawHorn, ticker } from '../shared/inn/announcements.js';
import { COPYRIGHT, SQUIRREL, companyWidth, drawCompany, drawSquirrel } from './company.js';
import { drawFlotsam } from './inTheBeer.js';
import Actor from './opening/Actor.js';
import { drawFeeling } from './opening/feelings.js';
import { MAID, MASTER } from './opening/leads.js';

const TOP = 24;      // below the header
const BOTTOM = 179;  // above the scroller
const BEER = [[7, 7, 2], [7, 6, 1], [7, 6, 0], [7, 5, 0], [7, 4, 0], [6, 3, 0]]; // bright at the top
const SIGNS = { training: { x: 66, y: 165, w: 60, h: 12 }, jukebox: { x: 130, y: 165, w: 60, h: 12 }, intro: { x: 194, y: 165, w: 60, h: 12 } };
const LABELS = { training: ['TRAINING', 'T'], jukebox: ['MUSIC BOX', 'J'], intro: ['INTRO', 'I'] };
const ROW = ['signup', ...Object.keys(SIGNS)];  // what one can choose, from one to the next
const BPM = 170; // of the title waltz, should it be silent
const IMPRINT = `BIERFEST GAMES   ***   ${COPYRIGHT}   ***   8 PARODY SPONSORS   ***   UP TO 8 PLAYERS   ***   ATTENTION, PLEASE:   `;

const BUBBLES = Array.from({ length: 46 }, (_, i) => ({ // in every 320 pixels of beer
    x: 5 + ((i * 67) % 310), start: (i * 41) % 160, speed: 9 + (i % 5) * 5, size: 1 + (i % 7 === 0 ? 2 : i % 3 === 0 ? 1 : 0)
}));

// The guests on either side of the title, from the stage outwards: as many as there is room for
const BENCH = 19;
const HIS_PLACE = 37;   // the middle of his feet, and of hers
const HER_PLACE = 283;
/**
 * What the two of them do while the waltz plays, in beats (two times eight bars): [from, his pose, her pose, what one
 * of them feels]. He has his beer, and she has another one.
 */
const TWOSOME = [
    [0, 'cheer', 'wave'], [6, 'sip', 'clap'], [12, 'admire', 'twirl'], [18, 'gaze', 'kiss', 'his'], [24, 'bow', 'curtsy'],
    [27, 'cheer', 'grab'], [30, 'sip', 'drink'], [36, 'puzzled', 'ahh', 'hers'], [42, 'admire', 'stand']
];
const ROUND = 48;
export function twosomeAt(beat) {
    const at = ((beat % ROUND) + ROUND) % ROUND;
    const [from, he, she, love = null] = TWOSOME.findLast(([start]) => at >= start);
    return { he, she, love, age: at - from };
}

const LEFT = ['resi', 'sepp', 'kathi', 'gustl', 'rosi', 'sigi', 'leni', 'hansi'];
const RIGHT = ['alois', 'vroni', 'hansi', 'burgl', 'franz', 'zenzi', 'gustl', 'kathi'];

/** From left to right; without wings there is one on each side. */
export function titleGuests(wing) {
    const fits = ([, x]) => x > -wing && x + 14 < STAGE.width + wing;
    return [
        ...LEFT.map((look, n) => [look, 3 - n * BENCH]).reverse(), ...RIGHT.map((look, n) => [look, 303 + n * BENCH])
    ].filter(fits);
}

/** A long line word by word, so that only what can be seen has to be drawn. */
export function layOut(text, font) {
    const space = textWidth('A A', font) - textWidth('AA', font);
    let at = 0;
    const words = [];
    for (const word of text.split(' ')) {
        if (word) {
            const long = textWidth(word, font);
            words.push({ word, at, long });
            at += long + 1;
        }
        at += space;
    }
    return { words, wide: at };
}

/** Where the foam ends at `x`. */
const foamEdge = (x, t) => Math.round(34 + 2.2 * Math.sin(x / 11 + t * 0.5) + 1.6 * Math.sin(x / 4.7 - t * 0.35));

/** White with blue lozenges, as on the flag; (x, y) in game pixels. */
const lozenge = (x, y) => Math.abs((x % 8) - 4) + Math.abs((y % 8) - 4) < 3.2;

export default class TitleScreen {
    constructor({ renderer, musicPlayer, isMobile }) {
        this.renderer = renderer;
        this.musicPlayer = musicPlayer;
        this.isMobile = isMobile;
        this.time = 0;
        this.news = layOut(IMPRINT + ticker(Math.floor(Math.random() * 20)), 'bold 8px monospace');
        this.logos = new Map(); // each word at each angle, painted once
        this.master = new Actor(MASTER);
        this.maid = new Actor(MAID);
        this.chosen = 0;        // of ROW: for whoever has no finger and no mouse
    }

    /** Somebody is back, or here for the first time: the big board first. */
    enter() { this.chosen = 0; }

    /** The next one, or the one before. */
    choose(step) { this.chosen = (this.chosen + step + ROW.length) % ROW.length; }

    /** Where START leads: 'signup', 'training', 'jukebox' or 'intro'. */
    get choice() { return ROW[this.chosen]; }

    update(dt) {
        this.time += dt;
        const { he, she } = twosomeAt(this.beat());
        this.master.play(he);
        this.maid.play(she, { once: ['curtsy', 'drink'].includes(she) });
        this.master.update(dt);
        this.maid.update(dt);
    }

    /** Which of the small signs is at (x, y): 'training', 'jukebox', 'intro' or null. */
    signAt(vx, vy) {
        const hit = Object.entries(SIGNS).find(([, { x, y, w, h }]) => vx >= x - 1 && vx <= x + w + 1 && vy >= y - 2 && vy <= y + h + 3);
        return hit?.[0] ?? null;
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
        drawFlotsam(ctx, t, { top: TOP + 14, bottom: BOTTOM - 12, surface: (x) => foamEdge(x, t) });

        const lean = swayOffset(beat, 3);
        this.drawLogo(ctx, 'BIERFEST', 41, 5, lean, (x, y) => (lozenge(x, y) ? [1, 3, 6] : [7, 7, 7]));
        const ramp = [[7, 7, 7], [6, 7, 7], [4, 6, 7], [2, 5, 7], [1, 4, 7], [0, 3, 6], [0, 2, 5]];
        this.drawLogo(ctx, 'GAMES', 83, 4, -lean, (x, y, row) => ramp[row]);

        // Two mugs that meet the logo on every downbeat
        const lift = beat % 3 < 0.5 ? 2 : 0;
        drawMug(ctx, 60 - lean, 88 - lift, false);
        drawMug(ctx, 244 - lean, 88 - lift, true);

        this.drawGuests(ctx, beat);
        this.drawTwosome(ctx, beat);
        this.drawPanels(ctx, t);
        this.renderer.renderStatusHeader('BIERFEST GAMES 1988', '');
        this.drawMakers(ctx, t);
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
            const edge = foamEdge(x, t);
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

    /** They look at each other over the whole length of the signs. */
    drawTwosome(ctx, beat) {
        const { love, age } = twosomeAt(beat);
        const lean = swayOffset(beat, 1);
        this.master.draw(ctx, HIS_PLACE + lean, BOTTOM, { blush: love === 'his' ? Math.min(1, age / 2) : 0 });
        this.maid.draw(ctx, HER_PLACE + lean, BOTTOM, { flip: true });
        if (love) drawFeeling(ctx, 'heart_red', (love === 'his' ? HIS_PLACE : HER_PLACE) + lean, BOTTOM - 47, this.time);
    }

    /** The company has its own place on the beam. */
    drawMakers(ctx, t) {
        const x = Math.min(226, view.info - companyWidth());
        drawSquirrel(ctx, x - SQUIRREL.small.w - 3, 5, { time: t });
        drawCompany(ctx, x + 1, 15, '#000000');
        drawCompany(ctx, x, 14, rgb([7, 6, 1]));
    }

    drawPanels(ctx, t) {
        const blink = Math.floor(t * 3) % 2 === 0;
        drawSign(ctx, { x: 70, y: 118, w: 180, h: 15 }, 'THE BEER TENT TOURNAMENT', { font: 'bold 8px monospace', base: 11 });
        drawSign(ctx, { x: 62, y: 143, w: 196, h: 18 }, this.isMobile() ? 'TAP THE SCREEN TO SIGN UP' : 'PRESS SPACE / START TO SIGN UP', {
            kind: 'go', hot: blink && this.choice === 'signup', font: 'bold 8px monospace', base: 13
        });
        for (const [name, place] of Object.entries(SIGNS)) {
            const [label, key] = LABELS[name];
            drawSign(ctx, place, this.isMobile() ? label : `${label} [${key}]`, { hot: blink && this.choice === name, font: 'bold 6px monospace', base: 8 });
        }
    }

    /** Whatever the loudspeaker has to say this evening. */
    drawScroller(ctx, t) {
        drawShelf(ctx);
        ctx.save();
        ctx.beginPath();
        ctx.rect(view.left + 24, 181, view.width - 30, 18);
        ctx.clip();
        ctx.font = 'bold 8px monospace';
        const { words, wide } = this.news;
        const from = view.right - Math.floor((t * 44) % (wide + view.width));
        for (const { word, at, long } of words) {
            const x = from + at;
            if (x > view.right || x + long < view.left) continue;
            ctx.fillStyle = '#000000';
            drawText(ctx, word, x + 1, 194);
            ctx.fillStyle = rgb([7, 7, 5]);
            drawText(ctx, word, x, 193);
        }
        ctx.restore();
        drawHorn(ctx, view.left + view.edge + 6, 185, t, true);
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
