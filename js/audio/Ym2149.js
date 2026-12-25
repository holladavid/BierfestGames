/**
 * Yamaha YM2149 as the Atari ST used it: three square-wave voices, one noise generator, one
 * envelope generator and a logarithmic DAC, plus the two timer tricks of the demo scene:
 * the "SID voice" (a timer switches a voice's volume, which makes its timbre sweep) and
 * digidrums (a sample written into a volume register).
 *
 * It runs several times faster than the output and is averaged down, so that the steep edges
 * of the square waves do not fold back as noise. Periods are given as frequencies: the real
 * chip only has whole dividers, this one stays in tune.
 *
 * Plain JavaScript without any Web Audio, so that it also runs in tests.
 */

/** The 32 output levels of the DAC, as measured on a YM2149. A volume of 0..15 uses every other one. */
export const DAC = Float32Array.of(
    0.0, 0.0, 0.00465400167849, 0.00772106507973,
    0.0109559777218, 0.0139620050355, 0.0169985503929, 0.0200198367285,
    0.024368657969, 0.029694056611, 0.0350652323186, 0.0403906309606,
    0.0485389486534, 0.0583352407111, 0.0680552376593, 0.0777752346075,
    0.0925154497597, 0.111085679408, 0.129747463188, 0.148485542077,
    0.17666895552, 0.211551079576, 0.246387426566, 0.281101701381,
    0.333730067903, 0.400427252613, 0.467383840696, 0.53443198291,
    0.635172045472, 0.75800717174, 0.879926756695, 1.0
);

export const level = (volume) => (volume <= 0 ? 0 : DAC[Math.min(15, volume) * 2 + 1]);

/** Envelope level 0..31 at `step` steps after the shape was written. */
export function envelopeLevel(shape, step) {
    const segment = step >>> 5;
    const s = step & 31;
    const attack = (shape & 4) !== 0;
    if (segment === 0) return attack ? s : 31 - s;
    if ((shape & 8) === 0) return 0;
    const alternate = (shape & 2) !== 0;
    if (shape & 1) return attack !== alternate ? 31 : 0;
    const up = alternate && (segment & 1) ? !attack : attack;
    return up ? s : 31 - s;
}

function createVoice() {
    return {
        freq: 0, tone: true, noise: false, volume: 0, envelope: false,
        sidFreq: 0, sidLow: 0,
        digi: null, digiRate: 0, digiPos: 0,
        gain: 1, pan: 0,
        phase: 0, sidPhase: 0
    };
}

export default class Ym2149 {
    constructor(sampleRate, { oversample = 8 } = {}) {
        this.sampleRate = sampleRate;
        this.oversample = oversample;
        this.voices = [createVoice(), createVoice(), createVoice()];
        this.noiseFreq = 8000;
        this.noisePhase = 0;
        this.lfsr = 1;
        this.envShape = 8;
        this.envRate = 0;   // ramps (32 steps) per second
        this.envPos = 0;
        // the machine's output stage: no DC, and not quite as sharp as the chip
        this.highpass = Math.exp((-2 * Math.PI * 28) / sampleRate);
        this.lowpass = 1 - Math.exp((-2 * Math.PI * 14000) / sampleRate);
        this.filter = [0, 0, 0, 0, 0, 0]; // per side: last input, high-passed, low-passed
    }

    /** Writing the shape register restarts the envelope. */
    restartEnvelope(shape, rate) {
        this.envShape = shape;
        this.envRate = rate;
        this.envPos = 0;
    }

    /**
     * Adds `count` samples at index `from` into left and right. If `solo` is given, voice 0 is
     * also written there (it feeds the echo).
     */
    render(left, right, from, count, solo = null) {
        const osr = this.oversample;
        const rate = this.sampleRate * osr;
        const noiseStep = this.noiseFreq / rate;
        const envStep = (this.envRate * 32) / rate;
        const [a, b, c] = this.voices;
        const voices = [a, b, c];
        const toneStep = voices.map((v) => v.freq / rate);
        const sidStep = voices.map((v) => v.sidFreq / rate);
        const digiStep = voices.map((v) => v.digiRate / rate);
        const sides = voices.map((v) => [v.gain * Math.min(1, 1 - v.pan), v.gain * Math.min(1, 1 + v.pan)]);
        const sum = [0, 0, 0];
        const state = this.filter;

        for (let n = from; n < from + count; n++) {
            sum[0] = sum[1] = sum[2] = 0;
            for (let k = 0; k < osr; k++) {
                this.noisePhase += noiseStep;
                while (this.noisePhase >= 1) {
                    this.noisePhase -= 1;
                    this.lfsr = (this.lfsr >>> 1) | (((this.lfsr ^ (this.lfsr >>> 3)) & 1) << 16);
                }
                const noiseBit = this.lfsr & 1;
                this.envPos += envStep;
                if (this.envPos >= 128) this.envPos -= 64; // same phase, stays past the first ramp
                const env = envelopeLevel(this.envShape, this.envPos | 0);

                for (let i = 0; i < 3; i++) {
                    const v = voices[i];
                    v.phase += toneStep[i];
                    if (v.phase >= 1) v.phase -= Math.floor(v.phase);
                    if (v.digi) {
                        const at = v.digiPos | 0;
                        if (at < v.digi.length) sum[i] += level(v.digi[at]);
                        v.digiPos += digiStep[i];
                        continue;
                    }
                    if (v.tone && v.phase >= 0.5) continue;
                    if (v.noise && !noiseBit) continue;
                    if (v.envelope) {
                        sum[i] += DAC[env];
                        continue;
                    }
                    let volume = v.volume;
                    if (v.sidFreq > 0) {
                        v.sidPhase += sidStep[i];
                        if (v.sidPhase >= 1) v.sidPhase -= Math.floor(v.sidPhase);
                        if (v.sidPhase >= 0.5) volume = v.sidLow;
                    }
                    sum[i] += level(volume);
                }
            }

            let l = 0;
            let r = 0;
            for (let i = 0; i < 3; i++) {
                const value = sum[i] / osr;
                l += value * sides[i][0];
                r += value * sides[i][1];
            }
            if (solo) solo[n] = (sum[0] / osr) * voices[0].gain;

            for (let side = 0; side < 2; side++) {
                const x = side ? r : l;
                const base = side * 3;
                const high = x - state[base] + this.highpass * state[base + 1];
                state[base] = x;
                state[base + 1] = high;
                state[base + 2] += this.lowpass * (high - state[base + 2]);
            }
            left[n] += state[2];
            right[n] += state[5];
        }
    }
}
