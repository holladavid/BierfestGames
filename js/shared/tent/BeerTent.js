/**
 * What makes the opening ceremony feel like a beer tent: a hop garland along the stage,
 * gingerbread hearts, and the sound of a few hundred people talking.
 */
import { rgb } from '../../render/palette.js';

export const HEART = [
    '.kkk.kkk.', 'kbbbkbbbk', 'kbwbbbwbk', 'kbbrbrbbk', 'kbbrrrbbk', '.kbbrbbk.', '..kbwbk..', '...kbk...', '....k....'
];
export const HEART_COLOURS = { k: '#000000', b: rgb([4, 2, 0]), w: rgb([7, 7, 7]), r: rgb([7, 1, 3]) };

export default class BeerTent {
    constructor(random = Math.random) {
        this.random = random;
        this.garland = null;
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

    /** Hop garland along the edge of the stage. */
    drawDecoration(ctx) {
        this.garland ||= paintGarland();
        if (this.garland) ctx.drawImage(this.garland, 0, 0);
    }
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
    return canvas;
}
