import { shout } from '../../shared/tent/tentSounds.js';
import { at } from '../../shared/trickSounds.js';
export { playHeartbeat as playHeart } from '../../shared/bodySounds.js';

// Everything Mass Lift makes you hear apart from the song (data/music/mass_lift.json).
// A phone speaker plays little below 400 Hz, so whatever matters has something up there.

const hertz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const dry = { echo: 0 };

/** Where the song is after so many beats: past its end it goes round in its last part. */
export function songBeat(track, beats) {
    const { total_beats: total, loop_start_beat: from = 0 } = track;
    return beats < total ? beats : from + ((beats - from) % (total - from));
}

// --- The Mass ----------------------------------------------------------------------

/** Glass on wood: here you are. */
export function playClunk(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playTone(1480, now, 0.12, 0.12, 0, 'marimba');
    synth.playTone(740, now + 0.01, 0.10, 0.16, 0, 'marimba');
    synth.playNoise(now, 0.03, 0.22, null, 1400, 'bandpass', 1.5);
}

/** The arm goes up, and somewhere in it something creaks. */
export function playCreak(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 9; i++) synth.playTone(300 + i * 34 + (i % 2) * 60, now + i * 0.045, 0.028, 0.13, 0, 'lead', null, 0, dry);
}

export function playSpill(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.10, 0.34, null, 2400, 'bandpass', 0.8);
    synth.playNoise(now + 0.12, 0.26, 0.26, null, 1100, 'bandpass', 1.2);
    [720, 540, 610, 430].forEach((freq, i) => synth.playTone(freq, now + 0.14 + i * 0.06, 0.05, 0.13, 0, 'marimba', null, 0, dry));
    whistle(synth, now + 0.42);
}

/** The referee has seen it. */
function whistle(synth, start) {
    for (let i = 0; i < 9; i++) synth.playTone(i % 2 ? 2640 : 2350, start + i * 0.028, 0.03, 0.11, 0, 'whistle', null, 0, dry);
}

/** Beer out of a jug: the glass fills, so the gurgle rises. */
export function playPour(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 1.15, 0.13, null, 1500, 'bandpass', 0.9);
    for (let i = 0; i < 15; i++) {
        synth.playTone(420 + i * 38 + ((i * 7) % 4) * 45, now + i * 0.075, 0.05, 0.15, 0, 'marimba', null, 0, dry);
    }
    synth.playNoise(now + 1.1, 0.35, 0.09, null, 5200, 'highpass'); // the foam settles
}

/** Two and a half kilos of glass against two and a half kilos of glass. */
export function playHardClink(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    [[1760, 0.16], [2637, 0.12], [3951, 0.07]].forEach(([freq, volume]) => synth.playTone(freq, now, 0.32, volume, 0, 'marimba'));
    synth.playNoise(now, 0.03, 0.34, null, 4200, 'bandpass', 1);
    synth.playNoise(now + 0.05, 0.22, 0.14, null, 2600, 'bandpass', 1);
}

// --- The lungs -----------------------------------------------------------------------

export function playBreath(synth, good = true) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 6; i++) synth.playNoise(now + i * 0.035, 0.05, 0.07 + i * 0.02, null, 1300 + i * 260, 'bandpass', 2); // in...
    synth.playNoise(now + 0.24, 0.14, 0.38, null, 2300, 'bandpass', 1.1);                                                     // ...and out
    synth.playNoise(now + 0.34, 0.34, 0.24, null, 1100, 'bandpass', 1.1);
    if (!good) return;
    [659, 880].forEach((freq, i) => synth.playTone(freq, now + 0.3 + i * 0.07, 0.14, 0.16, 0, 'pluck')); // that helped
}

/** Not yet: there is no air in there. */
export function playWheeze(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    [880, 830, 740].forEach((freq, i) => synth.playTone(freq, now + i * 0.05, 0.05, 0.10, 0, 'whistle', null, 0, dry));
}

export function playSteam(synth) {
    const now = at(synth, 0.22);
    if (now === null) return;
    synth.playNoise(now, 0.6, 0.12, null, 4800, 'highpass', 0.8);
    [1975, 2093].forEach((freq) => synth.playTone(freq, now, 0.5, 0.06, 0, 'whistle', null, 0, dry)); // like a kettle
}

// --- The visitors --------------------------------------------------------------------

/** A wasp for so many seconds: near, far, near. */
export function playBuzz(synth, seconds) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < seconds / 0.09; i++) {
        const near = 0.5 + 0.5 * Math.sin(i * 0.33);
        synth.playTone(430 + near * 70 + (i % 2) * 26, now + i * 0.09, 0.085, 0.05 + near * 0.09, 0, 'lead', null, 0, dry);
    }
}

export function playBark(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    for (const start of [0, 0.22]) {
        [620, 780, 520].forEach((freq, i) => synth.playTone(freq, now + start + i * 0.028, 0.035, 0.26, 0, 'lead', null, 0, dry));
        synth.playNoise(now + start, 0.09, 0.26, null, 1200, 'bandpass', 1.4);
    }
}

export function playYelp(synth) {
    const now = at(synth, 0.3);
    if (now === null) return;
    [1100, 1500, 1750, 1500, 1200, 950].forEach((freq, i) => synth.playTone(freq, now + i * 0.04, 0.045, 0.18, 0, 'whistle', null, 0, dry));
    for (let i = 0; i < 6; i++) synth.playNoise(now + 0.3 + i * 0.07, 0.03, 0.12, null, 2600, 'bandpass', 2); // claws on wood
}

/** Snap, and a growl with a full mouth. */
export function playBite(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playNoise(now, 0.05, 0.42, null, 1900, 'bandpass', 1.2);
    synth.playTone(330, now, 0.05, 0.24, 0, 'marimba', null, 0, dry);
    [0.14, 0.27, 0.40].forEach((after) => synth.playNoise(now + after, 0.06, 0.24, null, 850, 'bandpass', 2));
}

export function playSteps(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 6; i++) synth.playNoise(now + i * 0.13, 0.035, 0.34 + i * 0.04, null, i % 2 ? 900 : 1200, 'bandpass', 2);
}

// --- The tricks ------------------------------------------------------------------------

/** Rubber: a neck gets longer. */
export function playStretch(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 11; i++) synth.playTone(330 * 1.09 ** i, now + i * 0.035, 0.04, 0.15, 0, 'whistle', null, 0, dry);
}

export function playHiccup(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playTone(590, now, 0.045, 0.26, 0, 'lead', null, 0, dry);
    synth.playTone(1180, now + 0.045, 0.06, 0.26, 0, 'lead', null, 0, dry);
}

/** Something wants to get out. */
export function playStrain(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 12; i++) synth.playTone(196 + i * 13 + (i % 2) * 18, now + i * 0.04, 0.036, 0.15, 0, 'lead', null, 0, dry);
}

/** ...and out it is: thrust. */
export function playJet(synth) {
    const now = at(synth, 0.08);
    if (now === null) return;
    synth.playNoise(now, 1.2, 0.26, null, 620, 'bandpass', 0.8);
    synth.playNoise(now, 0.9, 0.12, null, 2100, 'bandpass', 0.8);
    for (let i = 0; i < 16; i++) synth.playTone(150 + (i % 3) * 34, now + i * 0.07, 0.05, 0.16, 0, 'lead', null, 0, dry);
    synth.playNoise(now + 1.4, 0.06, 0.34, null, 500, 'bandpass', 1.5); // touchdown
}

export function playYawn(synth) {
    shout(synth, 0, { pitch: 233, to: 330, length: 0.35, volume: 0.14, vowel: 'a' });
    shout(synth, 0.35, { pitch: 330, to: 165, length: 0.5, volume: 0.14, vowel: 'o' });
}

/** "Stille, stille, kein Geräusch gemacht", 1842: it was a lullaby before it was about beer. */
const LULLABY = [[81, 0], [78, 0.2], [81, 0.4], [78, 0.6], [79, 0.8], [78, 0.95], [79, 1.05], [81, 1.15], [78, 1.3]];

export function playLullaby(synth) {
    const now = at(synth, 0.08);
    if (now === null) return;
    LULLABY.forEach(([midi, start], i) => {
        synth.playTone(hertz(midi), now + start, 0.4, 0.17, 0, 'marimba');
        if (i % 2 === 0) synth.playTone(hertz(midi - 12), now + start, 0.3, 0.07, 0, 'marimba');
    });
}

export function playPop(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playTone(1400, now, 0.025, 0.34, 0, 'marimba', null, 0, dry);
    synth.playNoise(now, 0.03, 0.4, null, 3000, 'bandpass', 1);
    shout(synth, 0.05, { pitch: 294, to: 440, length: 0.22, volume: 0.17, vowel: 'a' });
}

/** Chest, head, chest, and twice more from far away. */
export function playYodelEcho(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    const call = [[587, 0, 0.12], [880, 0.12, 0.12], [740, 0.24, 0.12], [1175, 0.36, 0.34]];
    [[0, 1], [0.8, 0.45], [1.45, 0.22]].forEach(([delay, volume]) => call.forEach(([freq, start, length]) => {
        synth.playTone(freq, now + delay + start, length, 0.24 * volume, 0, 'whistle');
        synth.playTone(freq / 2, now + delay + start, length, 0.12 * volume, 0, 'brass');
    }));
}

/** Better than somebody else; or better than everybody, ever. */
export function playOvertake(synth, record) {
    const now = at(synth, 0);
    if (now === null) return;
    const notes = record ? [74, 78, 81, 86, 81, 86] : [74, 78, 81];
    notes.forEach((midi, i) => synth.playTone(hertz(midi), now + i * 0.09, i === notes.length - 1 ? 0.4 : 0.1, 0.24, 0, 'trumpet'));
    if (record) [62, 66, 69].forEach((midi) => synth.playTone(hertz(midi), now + 0.45, 0.4, 0.10, 0, 'brass'));
}

// --- The end -----------------------------------------------------------------------------

/** Down it goes... */
export function playFall(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    for (let i = 0; i < 12; i++) synth.playTone(1500 * 0.9 ** i, now + i * 0.028, 0.03, 0.17, 0, 'whistle', null, 0, dry);
}

/** ...and there it lies. */
export function playSmash(synth) {
    const now = at(synth, 0);
    if (now === null) return;
    synth.playDrum(90, now, 0.16, 0.34, null, 'kick');
    synth.playNoise(now, 0.07, 0.5, null, 3400, 'bandpass', 0.7);
    synth.playNoise(now + 0.03, 0.4, 0.26, null, 5200, 'highpass');
    [2960, 3730, 2490, 4430, 3320, 2790, 3950, 2350].forEach((freq, i) => {
        synth.playTone(freq, now + 0.04 + i * 0.05 + (i % 3) * 0.014, 0.12, 0.10 - i * 0.008, 0, 'marimba');
    });
    synth.playNoise(now + 0.12, 0.5, 0.2, null, 900, 'bandpass', 1); // two litres of splash
}

/** The last line of the song, as the tent sings it: [syllable, midi, start, length]. */
export const LAST_LINE = [
    ['...O-', 67, 0, 0.32], ['DER', 66, 0.375, 0.1], ['I', 67, 0.5, 0.2], ['FALL', 64, 0.75, 0.22], ['UM!!', 62, 1.0, 0.75]
];

/** What they sing `age` seconds into it, or null. */
export function syllableAt(age) {
    const now = LAST_LINE.filter(([, , start]) => age >= start).at(-1);
    return now && age < now[2] + now[3] + 0.1 ? now[0] : null;
}

export function playLastLine(synth) {
    const vowels = ['o', 'e', 'i', 'a', 'u'];
    LAST_LINE.forEach(([, midi, start, length], i) => {
        const pitch = hertz(midi - 5); // sung in A, for throats; the band plays along
        const last = i === LAST_LINE.length - 1;
        shout(synth, start, { pitch, to: last ? pitch * 0.8 : pitch, length, volume: last ? 0.27 : 0.2, vowel: vowels[i] === 'i' ? 'e' : vowels[i] });
    });
    const now = at(synth, 0);
    if (now === null) return;
    LAST_LINE.forEach(([, midi, start, length], i) => {
        synth.playTone(hertz(midi + 7), now + start, length, 0.2, 0, 'trumpet');
        synth.playTone(hertz([45, 45, 40, 40, 33][i]), now + start, length, 0.22, 0, 'bass');
    });
    synth.playDrum(80, now + 1.0, 0.3, 0.36, null, 'kick');
    synth.playNoise(now + 1.0, 0.8, 0.14, null, 5000, 'highpass'); // cymbal
}

/** The same for the musicians on the stage, as BrassBand reads it. */
export function lastLineNotes(age) {
    const now = age < 0 ? null : LAST_LINE.find(([, , start, length]) => age >= start && age < start + length);
    if (!now) return null;
    const note = { age: age - now[2], midi: now[1] + 7 };
    return { melody: { ...note, inst: 'trumpet' }, second: { ...note, inst: 'horn' }, low: { ...note, role: 'bass' }, drum: { ...note, inst: now[0] === 'UM!!' ? 'kick' : 'hat' } };
}

/** Eighty kilos of contestant on oak. */
export function playThud(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    synth.playDrum(62, now, 0.3, 0.42, null, 'kick');
    synth.playNoise(now, 0.12, 0.42, null, 480, 'bandpass', 1);
    synth.playNoise(now + 0.03, 0.4, 0.2, null, 1300, 'bandpass', 0.8); // into the puddle
    [1568, 1865, 2093].forEach((freq, i) => synth.playTone(freq, now + 0.3 + i * 0.12, 0.1, 0.09, 0, 'marimba')); // the little birds
}
