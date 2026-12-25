/**
 * What makes the opening ceremony feel like a beer tent: warm lamplight and haze, a hop
 * garland along the stage, gingerbread hearts, a waitress with full mugs, and the sound of a
 * few hundred people talking.
 */
import { rgb } from '../../render/palette.js';
import { HEADS, BODIES, MUG } from './schunkelSprites.js';
import { coloursOf, stamp } from './pixelMaps.js';
import { view } from '../../render/view.js';

// The waitress from the neck down, with either foot in front, and one of her arms
const STRIDES = ['..kk..lk..', '..kl..kk..'].map((feet) => {
    const body = BODIES.big.dirndl;
    return [...body, body[8], body[8], body[8], '..kl..lk..', feet];
});
const SLEEVE = ['kbk', 'kbk', 'kfk'];
const WAITRESS = coloursOf({
    h: [6, 3, 0], H: [7, 4, 0], b: [7, 7, 6], v: [0, 3, 1], a: [6, 6, 5], l: [7, 7, 7]
});
const TABLE_X = 82;   // how far she walks
const TOUR = { in: 7, serve: 2, out: 6, away: 5 }; // seconds, if the picture begins at 0

export const HEART = [
    '.kkk.kkk.', 'kbbbkbbbk', 'kbwbbbwbk', 'kbbrbrbbk', 'kbbrrrbbk', '.kbbrbbk.', '..kbwbk..', '...kbk...', '....k....'
];
export const HEART_COLOURS = { k: '#000000', b: rgb([4, 2, 0]), w: rgb([7, 7, 7]), r: rgb([7, 1, 3]) };

/**
 * Where the waitress is after `time` seconds: { x, left: walking back, mugs } or null when away.
 * `edge` is where the picture begins: from further out she walks longer, not faster.
 */
export function waitressAt(time, edge = 0) {
    const from = edge - 20;
    const span = TABLE_X - from;
    const longer = span / (TABLE_X + 20);
    const { serve, away } = TOUR;
    const [come, out] = [TOUR.in * longer, TOUR.out * longer];
    const t = time % (come + serve + out + away);
    if (t < come) return { x: from + (span * t) / come, left: false, mugs: true, walking: true };
    if (t < come + serve) return { x: TABLE_X, left: false, mugs: t < come + serve / 2, walking: false };
    if (t < come + serve + out) {
        return { x: TABLE_X - (span * (t - come - serve)) / out, left: true, mugs: false, walking: true };
    }
    return null;
}

export default class BeerTent {
    constructor(random = Math.random) {
        this.random = random;
        this.garland = null;
        this.lamp = null;
        this.murmur = null;
        this.nextSound = 1;
    }

    // --- Sound --------------------------------------------------------------

    /** Starts the hum of voices; returns the nodes to stop when the ceremony is over. */
    startMurmur(synth) {
        if (!synth?.ctx || !synth.masterInput) return [];
        const { ctx } = synth;
        const now = ctx.currentTime;
        const level = ctx.createGain();
        level.gain.setValueAtTime(0.0001, now);
        level.gain.linearRampToValueAtTime(1, now + 1.2);
        level.connect(synth.masterInput);
        const noise = synth.createNoiseBuffer();
        // two crowds: low voices and higher ones, each swelling at the pace of speech
        const nodes = [];
        for (const [rate, frequency, volume, pace] of [[0.61, 420, 0.075, 2.3], [0.83, 1050, 0.035, 3.7]]) {
            const source = ctx.createBufferSource();
            source.buffer = noise;
            source.loop = true;
            source.playbackRate.setValueAtTime(rate, now);
            const voice = ctx.createBiquadFilter();
            voice.type = 'bandpass';
            voice.frequency.setValueAtTime(frequency, now);
            voice.Q.setValueAtTime(1.6, now);
            const gain = ctx.createGain();
            gain.gain.setValueAtTime(volume, now);
            const talk = ctx.createOscillator();
            talk.frequency.setValueAtTime(pace, now);
            const depth = ctx.createGain();
            depth.gain.setValueAtTime(volume * 0.4, now);
            talk.connect(depth).connect(gain.gain);
            source.connect(voice).connect(gain).connect(level);
            source.start(now);
            talk.start(now);
            nodes.push(source, talk);
        }
        return nodes;
    }

    /** Mugs clinking and somebody laughing, somewhere in the tent. */
    updateSounds(dt, synth) {
        this.nextSound -= dt;
        if (this.nextSound > 0 || !synth?.ctx) return [];
        this.nextSound = 0.9 + this.random() * 2.2;
        const now = synth.ctx.currentTime;
        const pan = this.random() * 1.2 - 0.9;
        if (this.random() < 0.65) {
            const pitch = 1900 + this.random() * 900;
            return [
                ...synth.playTone(pitch, now, 0.07, 0.035, 0, 'pluck', null, 0, { pan }),
                ...synth.playTone(pitch * 1.34, now + 0.03, 0.09, 0.025, 0, 'pluck', null, 0, { pan })
            ];
        }
        const pitch = 150 + this.random() * 130;
        return [0, 1, 2, 3].flatMap((i) => // ho, ho, ho, ho
            synth.playTone(pitch * 0.94 ** i, now + i * 0.15, 0.08, 0.035, 0, 'horn', null, 0, { pan }));
    }

    // --- Picture ------------------------------------------------------------

    /** Lamplight over the tables, brighter once everybody dances; drawn right after the background. */
    drawLight(ctx, time, party) {
        this.lamp ||= checker('rgba(255, 150, 50, 0.17)');
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(70, 30, 4, 0.30)';
        ctx.fillRect(0, 23, 146, 145);
        ctx.fillStyle = this.lamp;
        const flicker = Math.sin(time * 5) + Math.sin(time * 7.3) > 1.2 ? 1 : 0;
        for (const [x, y] of [[36, 50], [88, 46]]) {
            for (const r of party ? [22, 38, 56] : [18, 32]) {
                for (let dy = -r; dy < r; dy += 4) {
                    const half = Math.floor(Math.sqrt(r * r - dy * dy)) - flicker;
                    const top = y + 14 + dy;
                    if (top >= 23) ctx.fillRect(x - half, top, half * 2, 4);
                }
            }
        }
        // smoke and steam under the roof
        for (let i = 0; i < 7; i++) {
            const x = ((i * 47 + time * (3 + (i % 3))) % 200) - 45;
            const y = 62 + ((i * 13) % 30) + Math.round(Math.sin(time * 0.6 + i) * 2);
            ctx.fillStyle = 'rgba(200, 150, 100, 0.09)';
            ctx.fillRect(Math.floor(x), y, 44, 3);
            ctx.fillRect(Math.floor(x) + 7, y - 2, 26, 7);
        }
        ctx.restore();
    }

    /** Hop garland along the edge of the stage and hearts on the post. */
    drawDecoration(ctx) {
        this.garland ||= paintGarland();
        if (this.garland) ctx.drawImage(this.garland, 0, 0);
    }

    /** She walks behind the front table, brings the mugs and goes for more. */
    drawWaitress(ctx, time) {
        const walk = waitressAt(time, view.left);
        if (!walk) return;
        const step = walk.walking ? Math.floor(time * 5) % 2 : 0;
        const x = Math.round(walk.x);
        const y = 137 - step;
        stamp(ctx, STRIDES[step], x, y + 9, WAITRESS);
        stamp(ctx, HEADS.big.braids, x, y, WAITRESS, walk.left);
        stamp(ctx, SLEEVE, x - 1, y + 11, WAITRESS);
        stamp(ctx, SLEEVE, x + 8, y + 11, WAITRESS);
        if (walk.mugs) for (const dx of [-5, -1, 6, 10]) stamp(ctx, MUG.small, x + dx, y + 12, WAITRESS);
    }
}

function checker(colour) {
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 2;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, 1, 1);
    ctx.fillRect(1, 1, 1, 1);
    return ctx.createPattern(canvas, 'repeat');
}

function paintGarland() {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 200;
    const ctx = canvas.getContext('2d');
    const box = (colour, x, y, w, h) => {
        ctx.fillStyle = rgb(colour);
        ctx.fillRect(x, y, w, h);
    };
    for (let x = 194; x < 274; x++) {
        const edge = 131 + (x - 194) * 0.155;
        const hang = Math.round(edge + 1 + Math.abs(Math.sin(((x - 194) * Math.PI) / 20)) * 2);
        box([0, 0, 0], x, hang + 4, 1, 1);
        box(x % 3 ? [0, 3, 1] : [2, 5, 1], x, hang, 1, 3 + (x % 2));
        if ((x * 5) % 11 === 0) box([5, 6, 2], x, hang + 2, 2, 2); // hops
    }
    for (let x = 194; x < 274; x += 20) { // bows
        const y = Math.round(131 + (x - 194) * 0.155);
        box([1, 4, 7], x - 2, y, 5, 3);
        box([7, 7, 7], x, y, 1, 3);
        box([1, 4, 7], x - 2, y + 3, 2, 4);
        box([7, 7, 7], x + 1, y + 3, 2, 4);
    }
    for (const [x, y] of [[133, 60], [135, 76]]) {
        box([6, 0, 1], x + 4, y - 6, 1, 7);
        stamp(ctx, HEART, x, y, HEART_COLOURS);
    }
    return canvas;
}
