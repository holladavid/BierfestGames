/**
 * The sounds of the ST replayer, written the way a YM musician writes them: one value per
 * 50 Hz tick (20 ms).
 *
 *   volume   0..15, the last value holds; with `loop` the list repeats from that index
 *   pitch    semitones added on the first ticks (a scoop, a pluck, an octave "ping")
 *   vibrato  { delay, period, depth }: ticks, ticks, semitones
 *   sid      { ratio, drop }: the timer voice. A second square wave, ratio times the note,
 *            lowers the volume by `drop` steps in its low half; slightly off 1 it sweeps
 *   envelope { shape, ratio }: the envelope generator as an oscillator ("buzz"), with
 *            ratio ramps per period of the note
 *   phase    where the square wave starts with each note, 0..1. Next to an envelope this decides
 *            whether the two add up or cancel out: left to chance, every fifth bass note is lost
 *   glide    ticks to slide up or down from the previous note
 */
import { DAC } from './Ym2149.js';

export const LEADS = {
    trumpet: {
        volume: [12, 15, 15, 14, 14, 14, 13], pitch: [-0.6, -0.2],
        vibrato: { delay: 9, period: 9, depth: 0.2 }, sid: { ratio: 1.006, drop: 3 }
    },
    accordion: { // two reeds a hair apart, the musette sound
        volume: [13, 15, 15, 15, 14, 14, 14, 13], sid: { ratio: 1.004, drop: 2 }, always: true
    },
    horn: {
        volume: [10, 12, 13, 14, 14, 13, 13], pitch: [-0.3],
        vibrato: { delay: 12, period: 10, depth: 0.15 }, sid: { ratio: 0.502, drop: 2 }
    },
    brass: { volume: [13, 15, 14, 13, 13, 12, 12], pitch: [-0.3], sid: { ratio: 1.008, drop: 3 } },
    whistle: { volume: [13, 14, 14, 13], vibrato: { delay: 7, period: 8, depth: 0.25 }, grace: 2 },
    balalaika: { volume: [15, 14, 11, 9], loop: 0, pitch: [0.2] }, // tremolo at 12.5 Hz
    balalaikas: { // a whole village of them: struck together, then they hold their breath, and then it swells
        volume: [15, 14, 11, 9, 13, 12, 10, 8, 12, 11, 9, 8, 13, 12, 10, 8, 14, 13, 11, 9, 15, 14, 11, 9], loop: 20, pitch: [0.2]
    },
    domra: { volume: [12, 9, 14, 13], loop: 0, pitch: [0.2] }, // plucks whenever the balalaikas do not: together they never stop
    retour: { volume: [5, 4, 7, 5, 9, 7, 11, 9, 13, 11, 15, 12, 15, 13], loop: 10 }, // ...and what is left of them on a tape that runs backwards
    zither: { volume: [15, 14, 12, 11, 10, 10, 9, 9, 8, 8, 7, 7, 6], pitch: [12] },
    strings: { // bows, and every one of them has been in love: they slide into each note
        volume: [9, 11, 13, 14, 15, 15, 15, 14], glide: 5, vibrato: { delay: 7, period: 8, depth: 0.32 }, sid: { ratio: 1.008, drop: 4 }, always: true
    },
    banjo: { volume: [15, 15, 13, 12, 11, 10, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5], pitch: [0.35] },
    pluck: { volume: [14, 14, 13, 12, 12, 11, 11, 10, 10, 9, 9, 9, 8] },
    marimba: { volume: [15, 14, 13, 12, 11, 10, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5], pitch: [12] },
    erhu: { volume: [8, 10, 12, 13, 14, 14], vibrato: { delay: 6, period: 9, depth: 0.45 }, glide: 4 },
    vibes: { // struck, then the motor makes it shimmer
        volume: [15, 15, 14, 14, 13, 13, 12, 12, 11, 11, 10, 10], loop: 6, pitch: [12]
    },
    flute: { volume: [10, 13, 14, 14, 13], pitch: [-0.4], vibrato: { delay: 9, period: 9, depth: 0.22 } },
    sax: { // the timer voice an octave below makes it a tenor; it scoops into its notes
        volume: [10, 13, 15, 14, 14, 14, 13], pitch: [-1, -0.5, -0.2],
        vibrato: { delay: 11, period: 9, depth: 0.26 }, sid: { ratio: 0.501, drop: 4 }, always: true
    },
    organ: { // a barrel organ: the timer voice an octave above is its second row of pipes, and somebody turns the crank
        volume: [11, 14, 15, 15, 14, 13, 14], loop: 2, vibrato: { delay: 3, period: 8, depth: 0.16 }, sid: { ratio: 2.004, drop: 3 }, always: true
    },
    solo: { // the hero of the evening: slides from note to note, and the vibrato takes its time
        volume: [13, 15, 15, 15, 14, 14, 14, 14, 13], pitch: [-0.5, -0.2], glide: 2,
        vibrato: { delay: 8, period: 7, depth: 0.34 }, sid: { ratio: 1.012, drop: 4 }, always: true
    },
    lead: { volume: [13, 14, 13] }
};

export const BASSES = {
    saw: { envelope: { shape: 0x08, ratio: 1 }, phase: 0, detune: 1.003, pitch: [12] },
    tri: { envelope: { shape: 0x0a, ratio: 2 }, phase: 0.19, detune: 1.002, pitch: [12] },
    pluck: { volume: [15, 15, 14, 13, 12, 12, 11, 11, 10, 10, 9], pitch: [12] }
};

/** The offbeat chord on the bass voice: its notes one after the other, a tick each. */
export const STAB = { volume: [14, 14, 13, 12, 11, 11, 10, 10, 9, 9, 8], arpTicks: 1 };

/** The held chord that shimmers under the melody when there is no second voice. */
export const PAD = { volume: [9, 10, 11, 11, 10], arpTicks: 1 };

/** A guitar on the chord voice: three notes in turn, so fast that they are one chord. */
export const COMP = { volume: [14, 13, 12, 12, 11, 10, 10, 9, 8, 7, 6], arpTicks: 1 };

/**
 * The shaker in the gaps of the guitar: volumes per tick, for the beat and between the beats.
 * Where a note is sounding, only its first tick turns to noise: a scratch on the string.
 */
export const SHAKER = { noise: 24000, volume: [[8, 6], [10, 8, 5]] };

/** Drums made of register writes: [noise clock in Hz, volume per tick]. */
export const NOISES = {
    hat: { noise: 40000, volume: [12, 8] },
    shaker: { noise: 26000, volume: [10, 9, 7] },
    rim: { noise: 9000, volume: [13] }
};

export const GONG = {
    noise: 5200, note: 43, // G2
    volume: [15, 15, 15, 14, 14, 14, 13, 13, 13, 13, 12, 12, 12, 12, 11, 11, 11, 11,
        10, 10, 10, 10, 9, 9, 9, 9, 8, 8, 8, 7, 7, 7, 6, 6, 5, 5, 4, 3, 2, 1]
};

// ---------------------------------------------------------------------------
// Digidrums: tiny samples in the chip's 16 volume steps, made here from scratch
// ---------------------------------------------------------------------------
export const DIGI_RATE = 11025;

/** The volume step whose output level is closest to x (0..1). */
function step(x) {
    let best = 0;
    for (let v = 1; v < 16; v++) {
        if (Math.abs(DAC[v * 2 + 1] - x) < Math.abs(DAC[best * 2 + 1] - x)) best = v;
    }
    return best;
}

/** Repeatable noise, so that every render of a song is the same. */
function noiseSource(seed) {
    let state = seed >>> 0;
    return () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 2147483648 - 1;
    };
}

function sample(seconds, wave) {
    const data = new Uint8Array(Math.round(seconds * DIGI_RATE));
    for (let i = 0; i < data.length; i++) {
        const t = i / DIGI_RATE;
        const tail = Math.min(1, (data.length - i) / (0.008 * DIGI_RATE));
        const x = Math.max(-1, Math.min(1, wave(t)));
        // around the middle of the DAC, settling back to zero at the end
        data[i] = step((0.5 + 0.5 * x) * tail);
    }
    return data;
}

function makeDrums() {
    const noise = noiseSource(2149);
    let phase = 0;
    let low = 0;
    const stick = (t) => (Math.sin(2 * Math.PI * 1720 * t) + 0.5 * Math.sin(2 * Math.PI * 640 * t)) * Math.exp(-t * 130);
    const surdo = (t) => {
        low = t === 0 ? 0 : low + (2 * Math.PI * (52 + 60 * Math.exp(-t * 45))) / DIGI_RATE;
        return 1.1 * Math.sin(low) * Math.exp(-t * 22);
    };
    const tom = (hertz) => sample(0.085, (t) => {
        low = t === 0 ? 0 : low + (2 * Math.PI * hertz * (1 + 0.6 * Math.exp(-t * 40))) / DIGI_RATE;
        return 1.2 * Math.sin(low) * Math.exp(-t * 20) + noise() * 0.25 * Math.exp(-t * 90);
    });
    return {
        kick: sample(0.065, (t) => {
            phase += (2 * Math.PI * (48 + 170 * Math.exp(-t * 55))) / DIGI_RATE;
            return 1.6 * Math.sin(phase) * Math.exp(-t * 24) + (t < 0.003 ? noise() * 0.6 : 0);
        }),
        snare: sample(0.072, (t) => noise() * 1.1 * Math.exp(-t * 30)
            + 0.7 * Math.sin(2 * Math.PI * 190 * t) * Math.exp(-t * 38)),
        clap: sample(0.07, (t) => {
            const burst = t < 0.03 ? Math.exp(-(t % 0.011) * 320) : Math.exp(-(t - 0.03) * 42);
            return noise() * 1.2 * burst;
        }),
        woodblock: sample(0.05, (t) => Math.sin(2 * Math.PI * 930 * t) * Math.exp(-t * 75)
            + 0.3 * Math.sin(2 * Math.PI * 1480 * t) * Math.exp(-t * 110)),
        // for the bossa: the stick across the rim, a soft low drum, and both at once
        stick: sample(0.035, stick),
        surdo: sample(0.075, surdo),
        surdoStick: sample(0.075, (t) => 0.75 * surdo(t) + 0.6 * stick(t)),
        // two bottle caps on a nail
        cap: sample(0.06, (t) => 0.8 * Math.sin(2 * Math.PI * 3150 * t) * Math.exp(-t * 55) + 0.6 * Math.sin(2 * Math.PI * 4430 * t) * Math.exp(-t * 80)
            + (t > 0.018 ? 0.6 * Math.sin(2 * Math.PI * 3560 * t) * Math.exp(-(t - 0.018) * 70) : 0) + noise() * 0.3 * Math.exp(-t * 200)),
        tomHigh: tom(190),
        tomMid: tom(140),
        tomLow: tom(100)
    };
}

let drums = null;

export function digidrum(name) {
    drums ||= makeDrums();
    return drums[name] || null;
}
