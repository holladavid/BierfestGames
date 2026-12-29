// What a few hundred people in a tent sound like, synthesised on the spot: single shouts,
// the count-in, and the hum of voices that grows with the excitement.

/** Formants [Hz, Hz] of the vowels a crowd shouts. */
const VOWELS = { a: [760, 1250], o: [460, 850], e: [520, 1750], u: [380, 760], i: [340, 2100] };

const CROWD = [0.5, 0.74, 0.99, 1.01, 1.27, 1.5];
/**
 * Many throats at once. pitch in Hz and where it ends (`to`), length and volume, a vowel.
 * Nobody starts together: that is what makes it a crowd. `throats`: how far each of them is off the pitch
 * (a choir is not far off), `breath` how much of it is air.
 */
export function shout(synth, delay, { pitch = 200, to = pitch * 0.92, length = 0.2, volume = 0.2, vowel = 'a', pan = 0, throats = CROWD, breath = 0.35 } = {}) {
    if (!synth) return;
    synth.resume();
    const { ctx } = synth;
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const end = now + length;

    const mouth = ctx.createGain();
    mouth.gain.value = 0.0001;
    mouth.gain.setValueAtTime(0.0001, now);
    mouth.gain.linearRampToValueAtTime(volume, now + Math.min(0.04, length * 0.3));
    mouth.gain.setValueAtTime(volume, now + length * 0.65);
    mouth.gain.exponentialRampToValueAtTime(0.0005, end + 0.06);
    const side = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    if (side.pan) side.pan.setValueAtTime(pan, now);
    mouth.connect(side);
    side.connect(synth.masterInput);

    const nodes = [mouth, side];
    const formants = VOWELS[vowel].map((frequency, i) => {
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(frequency, now);
        filter.Q.setValueAtTime(i ? 5 : 3, now);
        filter.connect(mouth);
        nodes.push(filter);
        return filter;
    });
    let last = null;
    throats.forEach((ratio, i) => {
        const throat = ctx.createOscillator();
        throat.type = 'sawtooth';
        const start = now + ((i * 7) % 5) * 0.006;
        throat.frequency.setValueAtTime(pitch * ratio, start);
        throat.frequency.exponentialRampToValueAtTime(to * ratio, end);
        formants.forEach((filter) => throat.connect(filter));
        throat.start(start);
        throat.stop(end + 0.08);
        nodes.push(throat);
        last = throat;
    });
    last.onended = () => nodes.forEach((node) => { try { node.disconnect(); } catch (_) {} });
    synth.playNoise(now, length, volume * breath, side, VOWELS[vowel][0] * 1.6, 'bandpass', 1.2);
}

let few = false;
/** In the morning there is hardly anybody in the tent (training): what follows is then done by one or two. */
export const setAudience = (hardlyAnybody) => { few = hardlyAnybody; };

/** Everybody at once, or the one voice that is there. */
function crowd(synth, delay, voice) {
    shout(synth, delay, few ? { ...voice, pitch: voice.pitch * 0.75, to: (voice.to ?? voice.pitch * 0.92) * 0.75, volume: voice.volume * 0.55, pan: -0.5 } : voice);
}

/** "Oans, zwoa, drei, g'suffa!": step 0 to 3. The last one is the start signal. */
export function playCountIn(synth, step) {
    if (step < 3) {
        shout(synth, 0, [
            { pitch: 165, length: 0.26, volume: 0.20, vowel: 'o' },
            { pitch: 185, length: 0.26, volume: 0.21, vowel: 'a' },
            { pitch: 208, length: 0.30, volume: 0.23, vowel: 'a' }
        ][step]);
        if (synth?.ctx) synth.playDrum(110, synth.ctx.currentTime, 0.12, 0.24, null, 'kick');
        return;
    }
    shout(synth, 0, { pitch: 247, length: 0.11, volume: 0.22, vowel: 'u' });
    shout(synth, 0.12, { pitch: 294, to: 247, length: 0.5, volume: 0.28, vowel: 'a' });
    if (!synth?.ctx) return;
    const now = synth.ctx.currentTime;
    synth.playTone(880, now, 0.22, 0.20, 0, 'trumpet'); // cuts through everything: go!
    synth.playDrum(110, now, 0.14, 0.26, null, 'kick');
    synth.playDrum(260, now, 0.10, 0.20, null, 'clap');
}

/** One "EX!" of the chant. */
export const playChant = (synth, pan = 0) => crowd(synth, 0.03, { pitch: 196, length: 0.09, volume: 0.17, vowel: 'e', pan });

/** The tent counts the seconds, a little higher every time. */
export const playCount = (synth, n = 0) => {
    const pitch = 175 * 2 ** (Math.min(12, n) / 24);
    crowd(synth, 0, { pitch, length: 0.16, volume: 0.21, vowel: n % 2 ? 'o' : 'a' });
};

/** "Prost!", from one table. */
export const playProst = (synth) => {
    crowd(synth, 0.1, { pitch: 220, to: 262, length: 0.3, volume: 0.2, vowel: 'o', pan: 0.5 });
};

/** "Oooh!": something went down the wrong way. */
export const playGroan = (synth) => crowd(synth, 0.12, { pitch: 262, to: 131, length: 0.65, volume: 0.17, vowel: 'o' });

/** "Aah!": everybody breathes in. */
export const playGasp = (synth) => crowd(synth, 0, { pitch: 196, to: 277, length: 0.28, volume: 0.12, vowel: 'a' });

/** "Eeeww!" */
export const playYuck = (synth) => {
    crowd(synth, 0.45, { pitch: 294, to: 330, length: 0.16, volume: 0.13, vowel: 'e', pan: -0.4 });
    crowd(synth, 0.62, { pitch: 311, to: 156, length: 0.55, volume: 0.15, vowel: 'u' });
};

/** A long roar with clapping hands: `power` 0..1. */
export function playOvation(synth, power = 1, delay = 0) {
    crowd(synth, delay, { pitch: 262, to: 220, length: 0.7 + power * 0.6, volume: 0.12 + power * 0.10, vowel: 'a' });
    if (power > 0.6) crowd(synth, delay + 0.35, { pitch: 330, to: 277, length: 0.9, volume: 0.13, vowel: 'a', pan: 0.4 });
    if (!synth?.ctx) return;
    const now = synth.ctx.currentTime + delay;
    if (few) { // two hands, and they take their time
        for (let i = 0; i < 3 + Math.round(power * 3); i++) synth.playNoise(now + 0.3 + i * 0.27, 0.05, 0.16, null, 1700 + (i % 2) * 260, 'bandpass', 1.6, -0.5);
        return;
    }
    const hands = Math.round(14 + power * 34);
    for (let i = 0; i < hands; i++) {
        const at = now + (i / hands) * (0.9 + power * 0.9) + ((i * 37) % 11) * 0.004;
        synth.playNoise(at, 0.03, 0.05 + power * 0.05, null, 1500 + ((i * 53) % 9) * 160, 'bandpass', 1.4, ((i * 29) % 17) / 8.5 - 1);
    }
}

/** Shh! */
export function playHush(synth) {
    if (!synth?.ctx) return;
    synth.resume();
    synth.playNoise(synth.ctx.currentTime, 0.42, 0.15, null, 4600, 'bandpass', 1.2);
}

/** The hum of the tent. setHeat() makes it swell from a murmur to a roar. */
export class TentHum {
    constructor() {
        this.nodes = [];
        this.level = null;
        this.pitch = [];
        this.synth = null;
    }

    start(synth) {
        if (!synth?.ctx || !synth.masterInput || this.nodes.length) return;
        const { ctx } = synth;
        const now = ctx.currentTime;
        this.synth = synth; // for whoever in the tent has something to say
        this.ctx = ctx;
        this.level = ctx.createGain();
        this.level.gain.setValueAtTime(0.0001, now);
        this.level.connect(synth.masterInput);
        const noise = synth.createNoiseBuffer();
        for (const [rate, frequency, volume, pace] of [[0.61, 420, 0.10, 2.3], [0.83, 1000, 0.05, 3.7]]) {
            const source = ctx.createBufferSource();
            source.buffer = noise;
            source.loop = true;
            source.playbackRate.setValueAtTime(rate, now);
            const voices = ctx.createBiquadFilter();
            voices.type = 'bandpass';
            voices.Q.setValueAtTime(1.5, now);
            voices.frequency.setValueAtTime(frequency, now);
            const gain = ctx.createGain();
            gain.gain.setValueAtTime(volume, now);
            const talk = ctx.createOscillator();
            talk.frequency.setValueAtTime(pace, now);
            const depth = ctx.createGain();
            depth.gain.setValueAtTime(volume * 0.4, now);
            talk.connect(depth).connect(gain.gain);
            source.connect(voices).connect(gain).connect(this.level);
            source.start(now);
            talk.start(now);
            this.nodes.push(source, talk);
            this.pitch.push({ param: voices.frequency, frequency });
        }
    }

    /** heat 0..1; 0 is silence, 0.1 a murmur. */
    setHeat(heat) {
        if (!this.level) return;
        const now = this.ctx.currentTime;
        this.level.gain.setTargetAtTime(heat <= 0 ? 0.0001 : 0.25 + heat * 0.42, now, 0.12);
        this.pitch.forEach(({ param, frequency }) => param.setTargetAtTime(frequency * (1 + heat * 0.5), now, 0.15));
    }

    stop() {
        this.nodes.forEach((node) => { try { node.stop(); node.disconnect(); } catch (_) {} });
        try { this.level?.disconnect(); } catch (_) {}
        this.nodes = [];
        this.pitch = [];
        this.level = null;
        this.synth = null;
    }
}
