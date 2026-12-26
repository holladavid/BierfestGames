// Everything Chug Siphon makes you hear, synthesised on the spot.
export { playHeartbeat } from '../../shared/bodySounds.js';

const hertz = (midi) => 440 * 2 ** ((midi - 69) / 12);

/**
 * Every gulp plays the next note of the title waltz and takes as long as that note, so whoever
 * drinks cleanly drinks a song, and whoever knows the song knows when to swallow:
 * "Trink, trink, Brüderlein trink, lass doch die Sorgen zu Haus" and the line after it.
 * (Wilhelm Lindemann, free in the EU since 2012, see doc/bierfest-games-sponsors-audio.md)
 */
export const TUNE = [
    69, 69, 69, 67, 65, 60, 60, 62, 64, 65, 67, 69, 70,
    70, 70, 70, 67, 64, 60, 60, 62, 64, 65, 67, 68, 69
];
export const LINE = 13; // notes to a line; whoever coughs starts the line again
/** Beats of each note, in both lines the same: long, long, short short short, long ... and a breath. */
const BEATS = [3, 3, 1, 1, 1, 3, 1, 1, 1, 1, 1, 1, 4];
export const beatsOf = (step) => BEATS[step % LINE];

/** F major under the first line, C7 under the second: bass notes and the third below. */
const harmonyAt = (step) => (step % TUNE.length < 12 || step % TUNE.length === 25
    ? { bass: [41, 48], chord: [57, 60, 65] }
    : { bass: [48, 43], chord: [58, 60, 64] });

export function playGulp(synth, step, isPerfect) {
    if (!synth) return;
    synth.resume();
    if (!synth.ctx) return;
    const now = synth.ctx.currentTime;
    const midi = TUNE[step % TUNE.length];
    const { bass, chord } = harmonyAt(step);

    // the glug itself
    synth.playTone(392, now, 0.03, 0.18, 0, 'marimba', null, 0, { echo: 0 });
    synth.playTone(247, now + 0.03, 0.045, 0.22, 0, 'marimba', null, 0, { echo: 0 });
    // the band on top of it: tuba in turn, melody, and with a perfect gulp everybody
    synth.playTone(hertz(bass[step % 2]), now, 0.12, 0.26, 0, 'bass');
    synth.playTone(hertz(midi), now, 0.20, isPerfect ? 0.42 : 0.36, 0, 'trumpet', null, 0, { echo: 0.1 });
    if (!isPerfect) return;
    synth.playTone(hertz(midi + 12), now + 0.01, 0.12, 0.17, 0, 'whistle');
    chord.forEach((tone) => synth.playTone(hertz(tone), now + 0.01, 0.10, 0.07, 0, 'brass'));
    synth.playDrum(260, now, 0.06, 0.12, null, 'clap');
}

/** The last mouthfuls: no song any more, only up and up. `n` counts them. */
export const rushMidi = (n) => 60 + [0, 2, 4, 5, 7, 9, 10, 12][Math.min(7, n >> 1)] + (n % 2) * 12;

export function playRush(synth, n) {
    if (!synth) return;
    synth.resume();
    if (!synth.ctx) return;
    const now = synth.ctx.currentTime;
    synth.playTone(330 + n * 14, now, 0.03, 0.2, 0, 'marimba', null, 0, { echo: 0 });
    synth.playTone(hertz(rushMidi(n)), now, 0.09, 0.38, 0, 'trumpet', null, 0, { echo: 0 });
    synth.playDrum(n % 2 ? 260 : 110, now, 0.06, 0.24, null, n % 2 ? 'clap' : 'kick');
}

/** Two on one side: it goes down the wrong way, but only a little. */
export function playHiccup(synth) {
    if (!synth?.ctx) return;
    const now = synth.ctx.currentTime;
    synth.playTone(420, now, 0.05, 0.24, 0, 'whistle', null, 0, { echo: 0 });
    synth.playTone(740, now + 0.05, 0.07, 0.24, 0, 'whistle', null, 0, { echo: 0 });
}

/** The trombone's comment on a cough. */
export function playWahWah(synth, delay = 0.35) {
    if (!synth?.ctx) return;
    const now = synth.ctx.currentTime + delay;
    [[233, 0.16], [220, 0.16], [196, 0.42]].reduce((at, [freq, length]) => {
        synth.playTone(freq, at, length, 0.17, 0, 'horn', null, 0.5);
        return at + length;
    }, now);
}

/** A music box, for as long as somebody naps. */
export function playLullaby(synth) {
    if (!synth?.ctx) return;
    const now = synth.ctx.currentTime + 0.15;
    [77, 81, 84, 81, 79].forEach((midi, i) => synth.playTone(hertz(midi), now + i * 0.21, 0.3, 0.10, 0, 'marimba'));
}

export function playReadyTick(synth) {
    if (!synth) return;
    synth.resume();
    if (!synth.ctx) return;
    const now = synth.ctx.currentTime;
    // "You may tap again": the most important sound of the run, so short, high and loud.
    synth.playTone(1568, now, 0.045, 0.70, 0, 'lead', null, 0, { echo: 0 });
}

export function playBubble(synth) {
    if (!synth) return;
    synth.resume();
    if (!synth.ctx) return;
    const now = synth.ctx.currentTime;
    synth.playTone(250, now, 0.06, 0.20, 0, 'marimba');
    synth.playTone(360, now + 0.07, 0.06, 0.22, 0, 'marimba');
    synth.playTone(490, now + 0.14, 0.08, 0.24, 0, 'marimba');
}

export function playChoke(synth) {
    if (!synth) return;
    synth.resume();
    if (!synth.ctx) return;
    const now = synth.ctx.currentTime;
    synth.playTone(160, now, 0.14, 0.26, 0, 'lead');
    synth.playTone(110, now + 0.10, 0.20, 0.26, 0, 'lead');
    synth.playNoise(now, 0.28, 0.20, null, 1400, 'bandpass');
}

export function playBellyRumble(synth) {
    if (!synth) return;
    synth.resume();
    if (!synth.ctx) return;
    const now = synth.ctx.currentTime;
    synth.playTone(88, now, 0.28, 0.22, 0, 'bass', null, 0.8);
}

const FANFARE_DELAY = 0.68; // after the burp has died down

/** The Tusch of the band after the burp: [start, length, notes, everybody]. */
const FANFARE = [
    [0, 0.10, [72]], [0.11, 0.10, [72]], [0.22, 0.10, [72]], [0.33, 0.22, [77, 69, 72], true],
    [0.57, 0.10, [72]], [0.69, 0.10, [77]], [0.81, 0.82, [81, 77, 72], true]
];

function playFanfare(synth, delay) {
    const start = synth.ctx.currentTime + delay;
    for (const [after, length, notes, everybody] of FANFARE) {
        notes.forEach((midi, i) => synth.playTone(hertz(midi), start + after, length, i ? 0.14 : 0.22, 0, i ? 'brass' : 'trumpet'));
        if (!everybody) continue;
        synth.playTone(hertz(41), start + after, length, 0.24, 0, 'bass');
        synth.playDrum(110, start + after, 0.13, 0.22, null, 'kick');
        synth.playDrum(260, start + after, 0.10, 0.16, null, 'clap');
    }
}

/** What the musicians have to do `age` seconds after the burp, as BrassBand reads it. */
export function fanfareNotes(age) {
    const at = age - FANFARE_DELAY;
    const now = FANFARE.find(([start, length]) => at >= start && at < start + length);
    if (!now) return null;
    const note = { age: at - now[0], midi: now[2][0] };
    return {
        melody: { ...note, inst: 'trumpet' }, second: now[3] ? { ...note, inst: 'horn' } : null,
        low: now[3] ? { ...note, role: 'bass' } : null, drum: { ...note, inst: now[3] ? 'kick' : 'snare' }
    };
}

/** The same for gulp number `step`, `age` seconds ago. */
export function gulpNotes(step, age, isPerfect, rush = null) {
    if (age > 0.22) return null;
    const note = { age, midi: rush === null ? TUNE[step % TUNE.length] : rushMidi(rush) };
    return {
        melody: { ...note, inst: 'trumpet' }, second: isPerfect ? { ...note, inst: 'horn' } : null,
        low: { ...note, role: step % 2 ? 'stab' : 'bass' }, drum: { ...note, inst: isPerfect ? 'kick' : 'hat' }
    };
}

export function playMegaBurp(synth) {
    if (!synth) return;
    synth.resume();
    if (!synth.ctx) return;

    const ctx = synth.ctx;
    const now = ctx.currentTime;
    const dest = synth.masterInput || synth.masterGain || ctx.destination;

    // 1. Authentic guttural "Elk-Roar" Burp (0.00 -> 0.56s)
    const voice = ctx.createOscillator();
    voice.type = 'sawtooth';
    voice.frequency.setValueAtTime(142, now);
    voice.frequency.exponentialRampToValueAtTime(82, now + 0.22);
    voice.frequency.exponentialRampToValueAtTime(56, now + 0.54);

    const rattle = ctx.createOscillator();
    rattle.type = 'triangle';
    rattle.frequency.setValueAtTime(34, now);
    rattle.frequency.linearRampToValueAtTime(24, now + 0.52);
    const rattleGain = ctx.createGain();
    rattleGain.gain.setValueAtTime(26, now);
    rattleGain.gain.linearRampToValueAtTime(16, now + 0.50);
    rattle.connect(rattleGain);
    rattleGain.connect(voice.frequency);

    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.Q.setValueAtTime(5.2, now);
    formant.frequency.setValueAtTime(340, now);
    formant.frequency.linearRampToValueAtTime(640, now + 0.16);
    formant.frequency.exponentialRampToValueAtTime(250, now + 0.54);

    const burpEnv = ctx.createGain();
    burpEnv.gain.setValueAtTime(0.001, now);
    burpEnv.gain.linearRampToValueAtTime(0.55, now + 0.045);
    burpEnv.gain.setValueAtTime(0.46, now + 0.30);
    burpEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.56);

    const sub = ctx.createOscillator();
    sub.type = 'square';
    sub.frequency.setValueAtTime(71, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.50);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.18, now);
    sub.connect(subGain);
    subGain.connect(formant);

    voice.connect(formant);
    formant.connect(burpEnv);
    burpEnv.connect(dest);

    voice.onended = () => {
        [voice, sub, rattle, rattleGain, subGain, formant, burpEnv].forEach(n => {
            try { n.disconnect(); } catch (_) {}
        });
    };

    voice.start(now);
    sub.start(now);
    rattle.start(now);
    voice.stop(now + 0.58);
    sub.stop(now + 0.56);
    rattle.stop(now + 0.58);

    synth.playNoise(now + 0.02, 0.50, 0.18, dest, 520, 'bandpass', 2.2);

    playFanfare(synth, FANFARE_DELAY);
}

/** Karl jumps, and arrives: up, and a plop. */
export function playLeap(synth) {
    if (!synth?.ctx) return;
    synth.resume();
    const now = synth.ctx.currentTime;
    [660, 880, 1175].forEach((pitch, i) => synth.playTone(pitch, now + i * 0.05, 0.05, 0.10, 0, 'whistle', null, 0, { echo: 0 }));
    synth.playTone(420, now + 0.74, 0.05, 0.2, 0, 'whistle', null, 0, { echo: 0 });
    synth.playTone(760, now + 0.79, 0.07, 0.16, 0, 'whistle', null, 0, { echo: 0 });
    synth.playNoise(now + 0.74, 0.09, 0.14, null, 1500, 'bandpass', 2);
}
