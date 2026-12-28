import { shout } from '../../shared/tent/tentSounds.js';
import { at } from '../../shared/trickSounds.js';

// What there is to hear at table four: five ways to say the same thing, and what it is drunk from.

const dry = { echo: 0 };
/** Where somebody sits, from the left speaker to the right one. */
const panOf = (seat) => Math.max(-0.7, Math.min(0.7, (seat - 160) / 170));

/** The word itself, syllable by syllable, in the voice of whoever has called it; `soft` for whoever only whispers it. */
export function playCall(synth, { voice, seat }, { delay = 0, volume = 0.21, soft = false } = {}) {
    let when = delay;
    for (const [vowel, pitch, length, pause] of voice) {
        shout(synth, when, { pitch, to: pitch * (length > 0.3 ? 0.9 : 1.02), length, volume: soft ? volume * 0.4 : volume, vowel, pan: panOf(seat) });
        when += length + pause;
    }
}

/** ...and the bell in it: this one is meant for you. */
export function playRises(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    [1319, 1976].forEach((freq, i) => synth.playTone(freq, now + i * 0.035, 0.16, 0.15, 0, 'marimba', null, 0, dry));
    synth.playNoise(now, 0.04, 0.3, null, 700, 'bandpass', 1.4); // a bench is pushed back
}

/** The band stops in the middle of it: a cymbal in somebody's hand, and one tuba that has not noticed. */
export function playStop(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.05, 0.22, null, 6000, 'highpass', 1);
    synth.playNoise(now, 0.03, 0.3, null, 900, 'bandpass', 1.2);
    synth.playTone(117, now + 0.16, 0.16, 0.17, 0, 'brass', null, 0, dry);
    synth.playTone(110, now + 0.3, 0.1, 0.07, 0, 'brass', null, 0, dry);
}

/** Two mats on wood. */
export function playMats(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    [0, 0.06].forEach((after, i) => synth.playNoise(now + after, 0.04, 0.42, null, i ? 1350 : 1150, 'bandpass', 1.6));
}

/** Traditional, Sweden, first heard of in an operetta of the 1840s: "Helan går, sjung hopp..." [semitones above C, eighths from the start, how long]. */
const HELAN = [[4, 0, 1.6], [7, 1.6, 1.6], [0, 3.2, 1.6], [4, 5, 0.5], [2, 5.6, 0.8], [2, 6.4, 0.4]];

/** Somebody does something, and it has nothing to do with you. */
export function playFeint(synth, { voice, seat }, how) {
    const now = at(synth, 0);
    const pan = panOf(seat);
    if (now === null) return;
    const [[vowel, pitch]] = voice;
    if (how === 'hums') { // the first line of "Helan går", as far as she gets
        for (const [semitones, beat, long] of HELAN) synth.playTone(523.25 * 2 ** (semitones / 12), now + beat * 0.15, long * 0.14, 0.12, 0, 'whistle', null, 0, { echo: 0, pan });
        return;
    }
    if (how === 'polishes') {
        for (let i = 0; i < 5; i++) synth.playTone(1760 + (i % 2) * 240, now + i * 0.15, 0.07, 0.06, 0, 'whistle', null, 0, { echo: 0, pan });
        return;
    }
    if (how === 'hat') synth.playNoise(now, 0.12, 0.16, null, 1900, 'bandpass', 1, pan);
    const words = { hat: 2, counts: 3, speech: 4 }[how] ?? 2;
    for (let i = 0; i < words; i++) shout(synth, 0.05 + i * (how === 'counts' ? 0.24 : 0.17), { pitch: pitch * (1 + ((i * 5) % 3) * 0.06), length: 0.1, volume: 0.09, vowel: i % 2 ? 'e' : vowel, pan });
}

/** A full glass comes over the table; a horn has to fly. */
export function playServed(synth, vessel) {
    const now = at(synth, 0.02);
    if (now === null) return;
    synth.playNoise(now, 0.2, vessel === 'kantsi' ? 0.3 : 0.2, null, vessel === 'kantsi' ? 1100 : 1500, 'bandpass', 1.6);
    if (vessel !== 'kantsi') synth.playTone(vessel === 'masu' ? 440 : 1760, now + 0.2, 0.06, 0.12, 0, 'marimba', null, 0, dry);
}

/** What it is made of can be heard: glass, more glass, horn, very thin glass, wood. */
const RINGS = { lage: [1568, 2349, 3136], tumbler: [1175, 1760, 2217], kantsi: [294, 440], shot: [2637, 3951], masu: [523, 392] };
export function playClink(synth, vessel, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    const wood = vessel === 'kantsi' || vessel === 'masu';
    RINGS[vessel].forEach((freq, i) => synth.playTone(freq, now + i * 0.018, wood ? 0.09 : 0.3, 0.17, 0, 'marimba', null, 0, dry));
    synth.playNoise(now, 0.03, wood ? 0.4 : 0.2, null, wood ? 900 : 4200, 'bandpass', 1.4);
}

const LADDER = [262, 294, 330, 392, 440, 523, 587, 659];
/** Glug: the emptier, the higher. */
export function playGulp(synth, left) {
    const now = at(synth, 0);
    if (now === null) return;
    const freq = LADDER[Math.min(LADDER.length - 1, Math.floor((1 - left) * LADDER.length))];
    synth.playTone(freq, now, 0.05, 0.17, 0, 'whistle', null, 0, dry);
    synth.playTone(freq * 1.498, now + 0.045, 0.04, 0.12, 0, 'whistle', null, 0, dry);
    synth.playNoise(now, 0.07, 0.12, null, 800 + (1 - left) * 700, 'bandpass', 4);
}

/** Down with it, and out with what has been held in. */
export function playEmpty(synth, vessel) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.06, 0.5, null, 520, 'bandpass', 1.2);
    if (vessel !== 'kantsi') synth.playTone(RINGS[vessel][0] / 2, now, 0.08, 0.18, 0, 'marimba', null, 0, dry);
    shout(synth, 0.09, { pitch: 233, to: 165, length: 0.36, volume: 0.2, vowel: 'a' });
}

/** The answer to a question that nobody has asked. */
export function playEarly(synth) {
    shout(synth, 0, { pitch: 220, to: 330, length: 0.2, volume: 0.24, vowel: 'o' });
    const now = at(synth, 0.24);
    if (now === null) return;
    synth.playNoise(now, 0.05, 0.26, null, 1500, 'bandpass', 2); // somebody has dropped a fork
    [2093, 1760, 1976].forEach((freq, i) => synth.playTone(freq, now + i * 0.05, 0.04, 0.11, 0, 'marimba', null, 0, dry));
}

/** The right answer, somewhere else. */
export function playWrong(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    [330, 311, 294, 220].forEach((freq, i) => synth.playTone(freq, now + i * 0.12, i === 3 ? 0.34 : 0.1, 0.17, 0, 'trombone', null, 0, dry));
}

/** "Hm." It can mean one thing or the other; `good` says which one. */
export function playVerdict(synth, { voice, seat }, good) {
    const pitch = voice[0][1];
    shout(synth, 0.12, { pitch, to: good ? pitch * 1.12 : pitch * 0.78, length: 0.13, volume: 0.17, vowel: good ? 'a' : 'o', pan: panOf(seat) });
    shout(synth, 0.3, { pitch: good ? pitch * 1.2 : pitch * 0.8, to: good ? pitch : pitch * 0.66, length: 0.2, volume: 0.19, vowel: good ? 'a' : 'o', pan: panOf(seat) });
}

/** Six fists on one table, and everything on it jumps. */
export function playThump(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    synth.playNoise(now, 0.07, 0.55, null, 300, 'bandpass', 1);
    synth.playNoise(now, 0.03, 0.3, null, 1000, 'bandpass', 1.4);
    [1865, 2489].forEach((freq, i) => synth.playTone(freq, now + 0.05 + i * 0.03, 0.05, 0.08, 0, 'marimba', null, 0, dry));
}

/** One more stroke on the mat. */
export function playStroke(synth) {
    const now = at(synth, 0.05);
    if (now === null) return;
    for (let i = 0; i < 3; i++) synth.playNoise(now + i * 0.025, 0.03, 0.2, null, 2600 + i * 300, 'bandpass', 2.4);
}

/** One beat of the count, in her voice and on glass; the last one is where the glasses meet. */
export function playBeat(synth, { voice, seat }, beat) {
    const [vowel, pitch] = voice[beat];
    shout(synth, 0, { pitch, to: beat === 3 ? pitch * 0.9 : pitch, length: beat === 3 ? 0.34 : 0.13, volume: beat === 3 ? 0.22 : 0.15, vowel, pan: panOf(seat) });
    const now = at(synth, 0);
    if (now === null) return;
    synth.playTone(beat === 3 ? 1760 : 1175, now, beat === 3 ? 0.3 : 0.06, 0.12, 0, 'marimba', null, 0, dry);
    synth.playNoise(now, 0.03, 0.26, null, beat === 3 ? 3600 : 900, 'bandpass', 1.6);
}

const KEPT = {
    /** Korn runs into beer: up it goes, like everything that is poured. */
    lage(synth, now) {
        for (let i = 0; i < 9; i++) synth.playTone(660 * 2 ** (i / 9), now + i * 0.032, 0.035, 0.12, 0, 'whistle', null, 0, dry);
        synth.playNoise(now, 0.3, 0.14, null, 2400, 'bandpass', 1.4);
    },
    /** The ice falls back where it belongs. */
    tumbler(synth, now) {
        [2349, 1865, 2637].forEach((freq, i) => synth.playTone(freq, now + i * 0.05, 0.12, 0.16, 0, 'marimba', null, 0, dry));
        synth.playNoise(now + 0.08, 0.12, 0.22, null, 1300, 'bandpass', 1.2);
    },
    /** Blubb. There is no other word for it. */
    kantsi(synth, now) {
        [[196, 0], [247, 0.06], [330, 0.12]].forEach(([freq, after]) => {
            synth.playTone(freq, now + after, 0.07, 0.24, 0, 'whistle', null, 0, dry);
            synth.playTone(freq * 3, now + after + 0.02, 0.04, 0.13, 0, 'whistle', null, 0, dry);
        });
        synth.playNoise(now, 0.16, 0.24, null, 560, 'bandpass', 4);
    },
    /** Two pairs of eyes. */
    shot(synth, now) {
        [1319, 1661, 1976, 2637].forEach((freq, i) => synth.playTone(freq, now + (i >> 1) * 0.14 + (i % 2) * 0.02, 0.34, 0.13, 0, 'marimba'));
    },
    /** Wood on wood, and nothing to say about it. */
    masu(synth, now) {
        [0, 0.09].forEach((after, i) => {
            synth.playTone(i ? 659 : 494, now + after, 0.08, 0.22, 0, 'marimba', null, 0, dry);
            synth.playNoise(now + after, 0.03, 0.34, null, 1100, 'bandpass', 1.8);
        });
    }
};
/** It has been done as it is done at home. */
export function playCustom(synth, vessel) {
    const now = at(synth, 0);
    if (now !== null) KEPT[vessel](synth, now);
}

/** Down the sleeve, on the shirt, against the nose. */
export function playMissed(synth, vessel) {
    const now = at(synth, 0);
    if (now === null) return;
    if (vessel === 'tumbler') [2637, 2489].forEach((freq, i) => synth.playTone(freq, now + i * 0.03, 0.08, 0.18, 0, 'marimba', null, 0, dry));
    synth.playNoise(now, 0.24, 0.34, null, 1500, 'bandpass', 0.9);
    for (let i = 0; i < 4; i++) synth.playTone(988 - i * 150, now + 0.05 + i * 0.05, 0.045, 0.14, 0, 'whistle', null, 0, dry);
    shout(synth, 0.05, { pitch: 294, to: 220, length: 0.18, volume: 0.17, vowel: 'u' });
}

/** A thumb that nobody has asked for. */
export function playFumble(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playTone(185, now, 0.07, 0.2, 0, 'brass', null, 0, dry);
    synth.playNoise(now, 0.04, 0.3, null, 800, 'bandpass', 1.6);
}

/** Six people who sing the same note, or what they take for it; `vowel` is all that is left of the words. */
export function playSing(synth, midi, vowel) {
    const pitch = 440 * 2 ** ((midi - 69) / 12);
    const low = pitch > 330 ? pitch / 2 : pitch; // nobody here is a soprano
    shout(synth, 0, { pitch: low, to: low, length: 0.26, volume: 0.075, vowel, pan: -0.25, throats: [0.5, 0.998, 1.004], breath: 0.1 });
    shout(synth, 0.02, { pitch: low, to: low, length: 0.24, volume: 0.06, vowel, pan: 0.3, throats: [1, 2.006, 1.995], breath: 0.1 });
}

/** The tuba has seen a colleague. */
export function playTuba(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (const [after, length] of [[0, 0.16], [0.24, 0.5]]) {
        for (const [freq, volume] of [[87, 0.2], [175, 0.18], [349, 0.12], [523, 0.07]]) synth.playTone(freq, now + after, length, volume, 0, 'brass', null, 0, { echo: 0, pan: 0.6 });
        synth.playNoise(now + after, 0.05, 0.16, null, 420, 'bandpass', 2, 0.6);
    }
}

/** Grandpa reads aloud, with his mouth on the page. */
export function playMumble(synth, delay = 0) {
    ['u', 'o', 'a', 'u'].forEach((vowel, i) => shout(synth, delay + i * 0.15, { pitch: 110 - i * 5, to: 98 - i * 4, length: 0.13, volume: 0.12, vowel, pan: 0.65 }));
}

/** The fly takes off from one of the mats. */
export function playBuzz(synth, side) {
    const now = at(synth, 0.05);
    if (now === null) return;
    for (let i = 0; i < 9; i++) { // an octave above a real one: a phone would not know that there is a fly
        synth.playTone(494 + Math.sin(i * 1.3) * 52 + i * 18, now + i * 0.05, 0.05, 0.13 - i * 0.007, 0, 'lead', null, 0, { echo: 0, pan: (side ? 0.2 : -0.2) + i * 0.05 });
    }
}

/** From behind the bench, and they all know better. */
export function playShout(synth, text) {
    const syllables = Math.min(4, Math.max(1, Math.round(text.length / 4)));
    for (let i = 0; i < syllables; i++) shout(synth, i * 0.12, { pitch: 230 + ((text.charCodeAt(i) * 7) % 70), length: 0.09, volume: 0.1, vowel: 'eiao'[(text.charCodeAt(i * 2) || 0) % 4], pan: 0.2 });
}
