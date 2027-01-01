/**
 * Writes the game's music: the entrance march, the title waltz, the bossa of the lobby, the sea shanty, the toast for a new world
 * record, the songs of the events and the eight sponsor anthems.
 * The JSON files in data/music/ are its output, so change a note here and run it again.
 *
 * Usage: node tools/generate_music.mjs
 *
 * Only tunes that are in the public domain or our own (who wrote what:
 * doc/bierfest-games-sponsors-audio.md).
 *
 * A bar is [chord, melody] or [chord, melody, drums]. "Am G" changes chord half way through.
 * A note is "NAME:beats" (beats are quarter notes), a note without ":beats" lasts as long as
 * the one before it, "R" is a rest and "~" holds the note before it over the bar line.
 * "*NAME" is played by the part's `answer` instrument instead of its lead. A part's `vel` below 1
 * makes its melody quieter. A part's `second` is a second voice written out, bar by bar, with
 * `secondInst` as its instrument.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const BAR_BEATS = { '2/4': 2, '4/4': 4, '3/4': 3, '6/8': 3 };

// Root (semitones above C) and the arpeggio the synth plays for the chord: by name, or, for
// the jazz chords, as semitones from the chord's root. Those leave the root to the bass and
// keep third, seventh and ninth, each as close as possible to where the last chord had them.
// A fourth value is another bass note.
const CHORDS = {
    Bb: [10, 'maj'], C: [0, 'maj'], C7: [0, '7'], D: [2, 'maj'], D7: [2, '7'], Dm: [2, 'min'],
    E: [4, 'maj'], Em: [4, 'min'], F: [5, 'maj'], G: [7, 'maj'], G7: [7, '7'],
    A: [9, 'maj'], 'F#7': [6, '7'], F7: [5, '7'], Bm: [11, 'min'],
    A7: [9, '7'], Am: [9, 'min'], B7: [11, '7'], Gm: [7, 'min'], E7: [4, '7'], Fm: [5, 'min'], Db: [1, 'maj'],
    Dm9: [2, 'min7', [-9, -2, 2]], Dm7: [2, 'min7', [-9, -5, -2]],
    Gm9: [7, 'min7', [3, 10, 14]], Gm7: [7, 'min7', [3, 7, 10]],
    C13: [0, '7', [-2, 4, 9]], C9: [0, '7', [-2, 2, 4]],
    Fmaj9: [5, 'maj7', [-8, -1, 2]], Bbmaj9: [10, 'maj7', [-1, 2, 4]], Am7: [9, 'min7', [-2, 3, 7]],
    'Em7b5': [4, 'min7b5', [-9, -6, -2]], 'A7b9': [9, '7', [-2, 1, 4]],
    'Em7b5/A': [4, 'min7b5', [-9, -6, -2], 9]
};
const CHORD_TONES = {
    maj: [0, 4, 7], min: [0, 3, 7], 7: [0, 4, 7, 10],
    min7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], min7b5: [0, 3, 6, 10]
};

const SCALES = {
    C: [0, 2, 4, 5, 7, 9, 11],
    D: [2, 4, 6, 7, 9, 11, 1],
    Dorian: [2, 4, 5, 7, 9, 11, 0],
    F: [5, 7, 9, 10, 0, 2, 4],
    G: [7, 9, 11, 0, 2, 4, 6],
    Am: [9, 11, 0, 2, 4, 5, 7],
    Em: [4, 6, 7, 9, 11, 0, 2]
};

const BOSSA_BASS = [[0, 1.25, 'root'], [1.5, 0.5, 'root'], [2, 1.25, 'fifth'], [3.5, 0.5, 'fifth']];

// Where bass and chords fall in a bar: [beat, beats, what]. A list of bars takes turns.
const COMPING = {
    '2/4': [[0, 0.5, 'root'], [0.5, 0.5, 'chord'], [1, 0.5, 'fifth'], [1.5, 0.5, 'chord']],
    '4/4': [[0, 1, 'root'], [1, 0.5, 'chord'], [2, 1, 'fifth'], [3, 0.5, 'chord']],
    none: [],
    final: [[0, 1, 'root'], [0, 1, 'chord']],
    '3/4': [[0, 1, 'root'], [1, 0.5, 'chord'], [2, 0.5, 'chord']],
    '6/8': [
        [0, 0.5, 'root'], [0.5, 0.5, 'chord'], [1, 0.5, 'chord'],
        [1.5, 0.5, 'fifth'], [2, 0.5, 'chord'], [2.5, 0.5, 'chord']
    ],
    // a tarantella that somebody has given spurs: low on the beat, and two quick ones an octave above it
    gallop: [
        [0, 0.5, 'under'], [0, 0.5, 'chord'], [0.5, 0.25, 'over'], [0.75, 0.25, 'over'], [1, 0.5, 'over'],
        [1.5, 0.5, 'under'], [1.5, 0.5, 'chord'], [2, 0.25, 'over'], [2.25, 0.25, 'over'], [2.5, 0.5, 'over']
    ],
    // and at full speed there is no room for a breath
    gallopFull: [
        [0, 0.25, 'under'], [0, 0.5, 'chord'], [0.25, 0.25, 'under'], [0.5, 0.25, 'over'], [0.75, 0.25, 'under'], [1, 0.25, 'over'], [1.25, 0.25, 'over'],
        [1.5, 0.25, 'under'], [1.5, 0.5, 'chord'], [1.75, 0.25, 'under'], [2, 0.25, 'over'], [2.25, 0.25, 'under'], [2.5, 0.25, 'over'], [2.75, 0.25, 'over']
    ],
    tiptoe6: [[0, 0.5, 'root'], [1, 0.25, 'chord'], [1.5, 0.5, 'fifth'], [2.5, 0.25, 'chord']],
    held6: [[0, 1.5, 'under'], [0, 0.5, 'chord'], [1.5, 1.5, 'under'], [1.5, 0.5, 'chord']],
    // four chords to the bar, as a Dixieland banjo does it
    banjo: [
        [0, 1, 'root'], [0, 0.5, 'chord'], [1, 0.5, 'chord'],
        [2, 1, 'fifth'], [2, 0.5, 'chord'], [3, 0.5, 'chord']
    ],
    // the thumb walks, the fingers pull against it in a pattern of two bars
    bossa: [
        [...BOSSA_BASS, [0, 0.5, 'chord'], [1, 0.5, 'chord'], [2.5, 0.75, 'chord']],
        [...BOSSA_BASS, [0.5, 0.5, 'chord'], [1.5, 0.5, 'chord'], [3, 0.75, 'chord']]
    ],
    bossaBass: BOSSA_BASS,
    // on tiptoe, and then only a heart
    tiptoe: [[0, 0.25, 'root'], [1, 0.25, 'fifth']],
    pulse: [[0, 0.25, 'root'], [0.5, 0.25, 'root']],
    tiptoe3: [[0, 0.5, 'root'], [2, 0.25, 'chord']],
    // as they do it in Vienna: the second beat cannot wait, the third one can
    lilt3: [[0, 0.85, 'root'], [0.88, 0.6, 'chord'], [2.04, 0.45, 'chord']],
    held3: [[0, 3, 'under']],
    // a cradle: down, up, and it takes its time in between
    cradle3: [[0, 1.45, 'root'], [0.5, 0.45, 'chord'], [1.5, 0.45, 'chord'], [2, 0.5, 'fifth'], [2.5, 0.45, 'chord']],
    // pah, pah, oom
    retour3: [[0, 0.5, 'chord'], [1, 0.5, 'chord'], [2, 1, 'root']]
};

const hits = (step, ...names) => names.map((name, i) => [i * step, name]).filter(([, name]) => name);

const DRUMS = {
    none: [],
    // 2/4
    oompah: hits(0.5, 'kick', 'rim', 'kick', 'rim'),
    oompahClap: hits(0.5, 'kick', 'clap', 'kick', 'clap'),
    shuffle: hits(0.5, 'kick', 'hat', 'rim', 'hat'),
    shuffleClap: hits(0.5, 'kick', 'hat', 'clap', 'hat'),
    blocks: hits(0.5, 'woodblock', 'woodblock', 'woodblock', ''),
    lion: hits(0.5, 'kick', 'woodblock', 'kick', 'woodblock'),
    gong: hits(0.5, 'gong', 'woodblock', 'kick', 'woodblock'),
    clock: [[0, 'woodblock'], [1, 'stick']],
    clockFast: hits(0.5, 'woodblock', 'stick', 'woodblock', 'stick'),
    roll2: [[0, 'kick'], ...hits(0.25, '', '', 'snare', 'snare', 'snare', 'snare', 'snare', 'snare')],
    // 3/4
    waltz: hits(1, 'kick', 'rim', 'rim'),
    waltzClap: hits(1, 'kick', 'clap', 'clap'),
    // "No, nay, never": clap, clap, clap - clap
    nayNever: [[0, 'kick'], [1, 'clap'], [1.5, 'clap'], [2, 'clap']],
    nayNever4: [[0, 'clap'], [1, 'rim'], [2, 'rim']],
    // a roll to get everybody's attention, then one beat on the pickup note
    roll: [...hits(0.25, ...Array(12).fill('snare')), [3, 'kick']],
    thump: [[0, 'kick']],
    // a Teufelsgeige: a broomstick with a drum, a string and a lot of bottle caps
    caps: [[0, 'kick'], [1, 'cap'], [2, 'cap']],
    capsQuick: [[0, 'kick'], [1, 'cap'], [1.5, 'rim'], [2, 'cap'], [2.5, 'cap']],
    capsClap: [[0, 'kick'], [1, 'clap'], [1.5, 'cap'], [2, 'clap'], [2.5, 'cap']],
    capsAlone: [[0, 'stick'], [2, 'cap'], [2.5, 'cap']],
    sway3: [[0, 'surdo'], [0.88, 'hat'], [2.04, 'cap']],
    sway3b: [[0, 'surdo'], [0.88, 'hat'], [2.04, 'cap'], [2.5, 'hat']],
    swayClap: [[0, 'kick'], [0.88, 'clap'], [1.5, 'cap'], [2.04, 'clap']],
    swayClapB: [[0, 'kick'], [0.88, 'clap'], [1.5, 'cap'], [2.04, 'clap'], [2.5, 'cap']],
    toms3: [[0, 'kick'], [1, 'tomHigh'], [1.5, 'tomHigh'], [2, 'tomMid'], [2.5, 'tomLow']],
    retour: [[0, 'cap'], [1, 'cap'], [2, 'kick']],
    hemiola: [[0, 'kick'], [2, 'kick']],
    hemiola2: [[0, 'cap'], [1, 'kick'], [2, 'cap'], [2.5, 'cap']],
    roll3: [[0, 'kick'], ...hits(0.25, '', '', '', '', 'snare', 'snare', 'snare', 'snare', 'snare', 'snare', 'snare', 'snare')],
    timpani: [[0, 'snare'], [0.5, 'snare'], [0.75, 'snare'], [1, 'kick'], [1.5, 'kick']],
    snares: hits(0.25, ...Array(8).fill('snare')),
    chop: [[0, 'kick'], [0.5, 'rim'], [1, 'woodblock'], [1.5, 'woodblock']],
    galop: [[0, 'kick'], [0.5, 'snare'], [1, 'kick'], [1.5, 'snare'], [1.75, 'snare']],
    stinger: [[0, 'kick'], [0.5, 'snare'], [0.75, 'snare'], [1, 'gong']],
    // the whole village claps along with an old field marshal; the last bar of a line has three of them
    clapAlong: [[0, 'kick'], [0.5, 'clap'], [1, 'kick'], [1.5, 'clap']],
    clapThree: [[0, 'clap'], [0.5, 'clap'], [1, 'clap'], [1.5, 'snare'], [1.75, 'snare']],
    fanfare: [[0, 'snare'], [0.25, 'snare'], [0.5, 'kick'], [1, 'snare'], [1.25, 'snare'], [1.5, 'kick']],
    // 4/4
    march: hits(1, 'kick', 'snare', 'kick', 'snare'),
    dreimal: [[0, 'clap'], [1, 'clap'], [2, 'kick'], [2.5, 'clap'], [3, 'snare'], [3.25, 'snare'], [3.5, 'snare'], [3.75, 'snare']], // three times, and on it goes
    marchRoll: [[0, 'kick'], [1, 'snare'], [2, 'kick'], [2.5, 'snare'], [3, 'snare'], [3.5, 'snare']],
    brushes: hits(1, 'kick', 'rim', 'kick', 'rim'),
    stomp: hits(1, 'kick', 'clap', 'kick', 'clap'),
    fiesta: hits(0.5, 'kick', 'shaker', 'shaker', 'shaker', 'kick', 'shaker', 'shaker', 'shaker'),
    fiestaClap: hits(0.5, 'kick', 'shaker', 'clap', 'shaker', 'kick', 'shaker', 'clap', 'shaker'),
    // the bossa clave on the rim, three strokes and two, over a soft low drum
    clave3: [[0, 'stick'], [1.5, 'stick'], [3, 'stick']],
    clave2: [[1, 'stick'], [2.5, 'stick']],
    bossa3: [[0, 'surdoStick'], [1.5, 'surdoStick'], [2, 'surdo'], [3, 'stick'], [3.5, 'surdo']],
    bossa2: [[0, 'surdo'], [1, 'stick'], [1.5, 'surdo'], [2, 'surdo'], [2.5, 'stick'], [3.5, 'surdo']],
    bossaFill: [[0, 'surdo'], [1, 'stick'], [1.5, 'surdo'], [2, 'surdo'], [2.5, 'stick'], [3, 'tomHigh'], [3.25, 'tomHigh'],
        [3.5, 'tomMid'], [3.75, 'tomLow']],
    toms: [[0, 'surdo'], [1, 'stick'], [1.5, 'surdo'], ...['tomHigh', 'tomHigh', 'tomMid', 'tomMid', 'tomLow', 'tomLow', 'snare', 'snare']
        .map((name, i) => [2 + i * 0.25, name])],
    // 6/8
    jig: hits(0.5, 'kick', 'shaker', 'shaker', 'kick', 'shaker', 'shaker'),
    jigClap: hits(0.5, 'kick', 'shaker', 'shaker', 'clap', 'shaker', 'shaker'),
    toes6: [[0, 'stick'], [1.5, 'stick'], [2.5, 'cap']],
    heart6: [[0, 'surdo'], [2.5, 'surdo']],
    ride6: [[0, 'kick'], [0.5, 'hat'], [1, 'hat'], [1.5, 'snare'], [2, 'hat'], [2.5, 'hat']],
    ride6b: [[0, 'kick'], [0.5, 'hat'], [1, 'kick'], [1.5, 'snare'], [2, 'hat'], [2.5, 'kick']],
    party6: [[0, 'kick'], [0.5, 'cap'], [1, 'kick'], [1.5, 'clap'], [2, 'cap'], [2.5, 'kick']],
    knocks6: hits(0.5, 'tomLow', '', 'tomLow', 'tomMid', '', 'tomMid'),
    snare6: [...hits(0.5, 'kick', 'snare', 'snare', 'kick', 'snare'), [2.5, 'snare'], [2.75, 'snare']],
    toms6: [[0, 'kick'], [0.5, 'tomHigh'], [0.75, 'tomHigh'], [1, 'tomHigh'], [1.5, 'tomMid'], [2, 'tomMid'], [2.25, 'tomLow'], [2.5, 'tomLow'], [2.75, 'tomLow']],
    roll6: [[0, 'kick'], ...hits(0.25, '', '', 'snare', 'snare', 'snare', 'snare', 'snare', 'snare', 'snare', 'snare', 'snare', 'snare')]
};

const DRUM_NOTES = {
    kick: 'C3', gong: 'C3', snare: 'C4', rim: 'C4', clap: 'C4', woodblock: 'C4', hat: 'C5', shaker: 'C5',
    stick: 'C4', surdo: 'C3', surdoStick: 'C3', tomHigh: 'C4', tomMid: 'G3', tomLow: 'C3', cap: 'C5'
};

const MIX = { lead: 0.22, bass: 0.2, chords: 0.075, harmony: 0.1, drums: 0.13 };

// ---------------------------------------------------------------------------
// Names of notes, and lines of them
// ---------------------------------------------------------------------------
const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const pitchClass = (midi) => ((midi % 12) + 12) % 12;

function midiOf(name) {
    const [, letter, accidental, octave] = name.match(/^([A-G])([#b]?)(\d)$/);
    const step = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[letter];
    return (Number(octave) + 1) * 12 + step + (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0);
}

const nameOf = (midi, flats) => `${(flats ? FLATS : SHARPS)[pitchClass(midi)]}${Math.floor(midi / 12) - 1}`;

function parseBar(text, beats, where) {
    let length = 1;
    const notes = text.trim().split(/\s+/).map((token) => {
        const [name, value] = token.split(':');
        if (value) length = Number(value);
        return { name, beats: length };
    });
    const sum = notes.reduce((total, note) => total + note.beats, 0);
    if (Math.abs(sum - beats) > 1e-6) throw new Error(`${where}: "${text}" has ${sum} of ${beats} beats`);
    return notes;
}

// ---------------------------------------------------------------------------
// The tunes
// ---------------------------------------------------------------------------

// "Trink, trink, Brüderlein trink", Wilhelm Lindemann (1882-1941), words and music.
// Melody and chords as in the MIDI file from liederkiste.com; the arrangement is ours.
const TRINK_VERSE = [ // starts with a C4 on the last beat of the bar before
    ['F', 'A4 G4:1.5 F4:.5'], ['C7', 'G4 F4:1.5 E4:.5'], ['F', 'F4:3'], ['F', 'C4:2 C4:1'],
    ['Bb', 'D4 D4:1.5 D4:.5'], ['Bb', 'F4 E4:1.5 D4:.5'], ['F', 'C4:3'], ['F', '~ R C4'],
    ['C7', 'G4 G4:1.5 G4:.5'], ['C7', 'C5 C5:1.5 C5:.5'], ['F', 'A4:3'], ['Dm', 'F4:2 A4:1'],
    ['G', 'G4:1.5 A4:.5 G4:1'], ['G7', 'F4 E4 D4'], ['C', 'C4:3'], ['C7', '~ R C4'],
    ['F', 'A4 G4:1.5 F4:.5'], ['C7', 'G4 F4:1.5 E4:.5'], ['F', 'F4:3'], ['F', 'C4:2 C4:1'],
    ['Bb', 'D4 D4:1.5 D4:.5'], ['Bb', 'F4 E4:1.5 D4:.5'], ['F', 'C4:3'], ['F', '~ R C4'],
    ['C7', 'G4 G4:1.5 G4:.5'], ['C7', 'C5 C5:1.5 C5:.5'], ['F', 'A4:3'], ['Dm', 'F4:2 A4:1'],
    ['G', 'G4:1.5 A4:.5 G4:1'], ['G7', 'F4 E4 D4'], ['C', 'C4:3'], ['C7', '~ R:2']
];
const TRINK_REFRAIN = [ // "Trink, trink, Brüderlein trink, lass doch die Sorgen zu Haus"
    ['F', 'A4:3'], ['F', 'A4:3'], ['F', 'A4 G4 F4'], ['F', 'C4:3'],
    ['F', 'C4 D4 E4'], ['F', 'F4 G4 A4'], ['C7', 'Bb4:3'], ['C7', '~ R:2'],
    ['C7', 'Bb4:3'], ['C7', 'Bb4:3'], ['C7', 'Bb4 G4 E4'], ['C7', 'C4:3'],
    ['C7', 'C4 D4 E4'], ['C7', 'F4 G4 G#4'], ['F', 'A4:3'], ['F', '~ R:2']
];
const TRINK_MEIDE = [ // "Meide den Kummer und meide den Schmerz"
    ['Bb', 'D5:1.5 D5:.5 D5:1'], ['Bb', 'D5 D5 D5'], ['F', 'C5:1.5 C5:.5 C5:1'], ['F', 'C5:2 R:1'],
    ['C7', 'Bb4 Bb4 Bb4'], ['C7', 'Bb4 A4 G4'], ['F', 'C5:3'], ['F', '~ R:2'],
    ['Bb', 'D5:1.5 D5:.5 D5:1'], ['Bb', 'D5 D5 D5'], ['F', 'C5:1.5 C5:.5 C5:1'], ['F', 'C5:2 R:1'],
    ['C7', 'Bb4 Bb4 Bb4'], ['C7', 'Bb4 A4 G4'], ['F', 'F4:3'], ['F', '~ R C4']
];

// "Ein Prosit der Gemütlichkeit", Georg Kunoth (1863-1927), words and music.
// Melody as in a MIDI file supplied with the project; chords and arrangement are ours.
const PROSIT = [
    ['D', 'F#4:2 D4:1 D4'], ['G Em', 'D4:2 B3:1 E4:.75 E4:.25'], // "Pro-sit, ein Pro-sit der Ge-"
    ['G A7', 'D4:2 E4'], ['D', 'F#4:3 A3:1'], // "-müt-lich-keit, ein"
    ['D', 'F#4:2 D4:1 D4'], ['G A7', 'D4:1 G4 F#4 E4:.75 E4:.25'],
    ['A7', 'A4:2 C#4'], ['D A7', 'D4:1 R E4 R'] // "-müt-lich-keit! Schenkt"
];
const TRINKT_AUS = [ // "ein, trinkt aus, schenkt ein, trinkt aus!"
    ['D', 'F#4:1 R A4 R'], ['D A7', 'F#4:1 R E4 R'], ['D A7', 'F#4:1 R A4 R'], ['D', 'D5:4']
];

// "Bier her, Bier her, oder ich fall um", student song, author unknown. The melody is older
// than the beer: in 1842 it was in a book for nursery schools as "Stille, stille, kein Geräusch
// gemacht", in 1855 the students had it. Melody and chords as in a MIDI file supplied with the
// project; the arrangements are ours.
const BIER_HER = [
    ['D', 'A4:1 F#4'], ['D', 'A4:1 F#4'], ['A7', 'G4:.75 F#4:.25 G4:.5 A4'], ['D', 'F#4:.5 D5 A4:1'], // "... juchhe!"
    ['D', 'A4:1 F#4'], ['D', 'A4:1 F#4'], ['A7', 'G4:.75 F#4:.25 G4:.5 E4'], ['D', 'D4:1 R']         // "... oder ich fall um!"
];
const IM_KELLER = [ // "Soll das Bier im Keller liegen und ich hier die Ohnmacht kriegen?"
    ['A7', 'E4:.5 F#4 A4 E4'], ['D', 'F#4:.5 G4 A4 F#4'], ['A7', 'E4:.5 F#4 G4 E4'], ['D', 'F#4:.5 G4 A4 F#4']
];
const BIER_FLINK = [ // the same, once the flute has had one
    ['D', 'A5:.25 B5 A5 G#5 F#5 G5 F#5 E5'], ['D', 'A5:.25 D6 A5 F#5 F#5 A5 F#5 D5'],
    ['A7', 'G5:.25 A5 G5 F#5 G5 B5 A5 G5'], ['D', 'F#5:.25 A5 D6 C#6 D6:.5 A5'],
    ['D', 'A5:.25 B5 A5 G#5 F#5 G5 F#5 E5'], ['D', 'A5:.25 D6 A5 F#5 F#5 A5 F#5 D5'],
    ['A7', 'G5:.25 F#5 G5 A5 G5 F#5 E5 C#5'], ['D', 'D5:.5 A4 D5 R']
];
const BIER_HOCH = [ // and up a tone, as every band does it in the end
    ['E', 'B4:1 G#4'], ['E', 'B4:1 G#4'], ['B7', 'A4:.75 G#4:.25 A4:.5 B4'], ['E', 'G#4:.5 E5 B4:1'],
    ['E', 'B4:1 G#4'], ['E', 'B4:1 G#4'], ['B7', 'A4:.75 G#4:.25 A4:.5 F#4'], ['E', 'E4:1 R'],
    ['B7', 'F#4:.5 G#4 B4 F#4'], ['E', 'G#4:.5 A4 B4 G#4'], ['B7', 'F#4:.5 G#4 A4 F#4'], ['E', 'G#4:.5 A4 B4 G#4'],
    ['E', 'B4:1 G#4'], ['E', 'B4:1 G#4'], ['B7', 'A4:.75 G#4:.25 A4:.5 F#4'], ['E', 'E4:.5 E5 E4 R'], ['A7', 'R:2', 'roll2']
];
// Mass Lift: the arm gets heavier, so the song loses first its smile, then its breath.
const BIER_SCHWER = [ // in the minor, on tiptoe
    ['A7', 'E4:.5 F4 A4 E4'], ['Dm', 'F4:.5 G4 A4 F4'], ['A7', 'E4:.5 F4 G4 E4'], ['Dm', 'F4:.5 G4 A4 F4'],
    ['Dm', 'A4:1 F4'], ['Dm', 'A4:1 F4'], ['A7', 'G4:.75 F4:.25 G4:.5 E4'], ['Dm', 'D4:.5 R:1.5']
];
const BIER_BANG = [ // "Bier... her?"
    ['Dm', 'A4:.5 R F4 R'], ['Dm', 'R:2'], ['Dm', 'A4:.5 R F4 R'], ['Bb', 'R:1 D5:.25 C#5 D5:.5'],
    ['A7', 'A4:.5 R E4 R'], ['A7', 'R:1 C#5:.25 C5 C#5:.5'], ['Bb', 'D5:.5 R F5 R'], ['A7', 'E5:.5 R C#5 R']
];
const shiver = (high, low) => `${high}:.25 ${low} ${high} ${low} ${high} ${low} ${high} ${low}`;
const BIER_STILL = [ // a string that is about to break
    ['Dm', shiver('A5', 'G#5')], ['Dm', shiver('A5', 'G#5')], ['Bb', shiver('Bb5', 'A5')], ['Bb', shiver('Bb5', 'A5')],
    ['G7', shiver('B5', 'Bb5')], ['G7', shiver('B5', 'Bb5')], ['A7', shiver('C#6', 'C6')], ['A7', shiver('D6', 'C#6')]
];

// "Tiroler Holzhackerbuab'n", march by Josef Franz Wagner (1856-1908): the woodcutters at work
const HOLZ_AUF = [
    ['G', 'G4:1 B4:.75 B4:.25'], ['G', 'E5:.5 R:.5 E5:1'], ['D7', 'D5:1 C5:.5 F#4'], ['D7', 'A4:1.5 D4:.5'],
    ['D7', 'D4:1 F#4:.5 A4'], ['D7', 'D4:1 C5'], ['G', 'B4:1 G4:.5 E4'], ['G', 'D4:1.5 D4:.5'],
    ['G', 'G4:1 B4:.75 B4:.25'], ['G', 'E5:.5 R:.5 E5:1'], ['D7', 'D5:1 C5:.5 F#4'], ['D7', 'A4:1.5 D5:.5'],
    ['D7', 'D5:1 F#5:.5 A5'], ['D7', 'D5:1 B5'], ['G D7', 'G5:1 F#5:.5 E5:.25 F#5']
];
const HOLZ_SAGEN = [ // two at one saw
    ['A7', 'A4:.75 C#4:.25 C#4:.5 A4'], ['A7', 'G4:1.5 C#4:.25 C#4'], ['D', 'D4:.5 F#4 F#5:.75 F#5:.25'], ['D', 'D5:1.5 D5:.5'],
    ['A7', 'C#5:.75 G4:.25 G4:.5 C#5'], ['A7', 'A4:1 C#5'], ['D', 'D5:.75 F#4:.25 F#4:.5 B4'], ['D', 'A4:1.5 F#4:.5'],
    ['A7', 'A4:.75 C#4:.25 C#4:.5 A4'], ['A7', 'G4:1.5 C#4:.25 C#4'], ['D', 'D4:.5 F#4 F#5:.75 F#5:.25'], ['D', 'D5:1.5 D5:.5'],
    ['A7', 'C#5:.75 G4:.25 G4:.5 C#5'], ['A7', 'A4:1 C#5'], ['D A7', 'D5:.5 F#5:.25 G5 A5:.5 E5:.25 F#5'], ['D', 'D5:.5 A4 D4:1']
];
const HOLZ_HACKEN = [ // the axe falls on every long note
    ['C', 'C4:.75 E4:.25 G4:1'], ['C', 'C4:.75 E4:.25 G4:1'], ['G7', 'F4:.75 G4:.25 E5:1'], ['G7', 'D5:.75 B4:.25 G4:1'],
    ['G7', 'F4:.75 G4:.25 E5:1'], ['G7', 'D5:.75 B4:.25 G4:1'], ['C', 'E4:.75 G4:.25 D5:1'], ['C', 'C5:.75 A4:.25 G4:1'],
    ['C', 'C4:.75 E4:.25 G4:1'], ['C', 'C4:.75 E4:.25 G4:1'], ['G7', 'F4:.75 G4:.25 E5:1'], ['G7', 'D5:.75 B4:.25 G4:1'],
    ['G7', 'F4:.75 G4:.25 E5:1'], ['G7', 'D5:.75 B4:.25 G4:.5 B4'], ['C', 'C5:2'], ['D7', 'R:1 D4:1', 'roll2']
];

// "Fröhlicher Landmann, von der Arbeit zurückkehrend", Robert Schumann (1810-1856), Album für die Jugend, op. 68
// no. 10. Melody and chords as in a MIDI file supplied with the project; the last two rounds of variations and the
// arrangement are ours. On the piano the left hand has the tune; here the horn is allowed to do it like that once.
const LANDMANN = (last = 'C4:.5 C5:1 C4:.5') => [ // starts with a C4 on the last half beat of the bar before
    ['F', 'F4:1.5 A4:.5'], ['F', 'C5:1.5 F4:.5'], ['Bb', 'Bb4:.5 D5 F5 D5'], ['F', 'C5:1.5 A4:.5'],
    ['C7', 'Bb4:.5 G4 C4 Bb4'], ['F', 'A4:.5 F4 C4 A4'], ['C G7', 'E4:.5 G4 D4 B4'], ['C', last]
];
const LANDMANN_TIEF = [ // the left hand
    ['F', 'F3:1.5 A3:.5'], ['F', 'C4:1.5 F3:.5'], ['Bb', 'Bb3:.5 D4 F4 D4'], ['F', 'C4:1.5 A3:.5'],
    ['C7', 'Bb3:.5 G3 C3 Bb3'], ['F', 'A3:.5 F3 C3 A3'], ['C G7', 'E3:.5 *G4 D3 *B4'], ['C', 'C3:.5 *C5:1 C4:.5']
];
const LANDMANN_HEIM = [ // "and now home": both hands together
    ['C7', 'Bb4:1.5 A4:.5'], ['C7', 'G4:1.5 C4:.5'], ['C7', 'Bb4:.5 A4 G4 F4'], ['C7', 'G4:1.5 C4:.5']
];
const LANDMANN_ENDE = [
    ...LANDMANN().slice(0, 6), ['Gm C7', 'G4:1 E4:1'], ['F', 'F4:1.5 C4:.5']
];
const LANDMANN_HOPST = [ // he has had one on the way
    ['C7', 'Bb4:.25 A4 Bb4 C5 Bb4:.5 A4'], ['C7', 'G4:.25 F#4 G4 A4 G4:.5 C4'], ['C7', 'Bb4:.25 Bb4 A4 A4 G4 G4 F4 F4'], ['C7', 'G4:.25 A4 G4 E4 C4:.5 C4']
];
const LANDMANN_TANZT = [ // ...and another one
    ['F', 'F4:.25 G4 F4 G4 A4:.5 F4'], ['F', 'C5:.25 D5 C5 Bb4 A4:.5 F4'], ['Bb', 'Bb4:.25 D5 F5 D5 Bb4 D5 F5 D5'], ['F', 'C5:.25 D5 C5 Bb4 A4:.5 A4'],
    ['C7', 'Bb4:.25 A4 G4 A4 Bb4:.5 Bb4'], ['F', 'A4:.25 G4 F4 G4 A4:.5 A4'], ['Gm C7', 'G4:.25 A4 Bb4 G4 E4 F4 G4 E4'], ['F', 'F4:.5 F5 F4 C4', 'stinger']
];

// "Galop infernal" from "Orphée aux enfers", Jacques Offenbach (1819-1880), 1858: everybody calls it the can-can.
// Melody and chords as in a MIDI file supplied with the project; order, voices, the build-up and the arrangement are ours.
// The Fair Run plays it faster and faster, the higher the pulse.
const CANCAN = [ // legs up
    ['D', 'D5:2'], ['A7', 'E5:.5 G5 F#5 E5'], ['D', 'A5:1 A5'], ['D', 'A5:.5 B5 F#5 G5'],
    ['A7', 'E5:1 E5'], ['A7', 'E5:.5 G5 F#5 E5'], ['D', 'D5:.5 D6 C#6 B5'], ['A7', 'A5:.5 G5 F#5 E5'],
    ['D', 'D5:2'], ['A7', 'E5:.5 G5 F#5 E5'], ['D', 'A5:1 A5'], ['D', 'A5:.5 B5 F#5 G5'],
    ['A7', 'E5:1 E5'], ['A7', 'E5:.5 G5 F#5 E5'], ['D A7', 'D5:.5 A5 E5 F#5'], ['D', 'D5:1 R']
];
const CANCAN_TIEF = [ // the tuba has had enough of "oom" and wants to have a go
    ['D', 'D3:.5 R D3 A3'], ['A7', 'E3:.5 G3 F#3 E3'], ['D', 'A3:.5 *A5:.25 *A5 A3:.5 *A5'], ['D', 'A3:.5 B3 F#3 G3'],
    ['A7', 'E3:.5 *C#5:.25 *C#5 E3:.5 *C#5'], ['A7', 'E3:.5 G3 F#3 E3'], ['D', 'D3:.5 D4 C#4 B3'], ['A7', 'A3:.5 G3 F#3 E3'],
    ['D', 'D3:.5 R D3 A3'], ['A7', 'E3:.5 G3 F#3 E3'], ['D', 'A3:.5 *A5:.25 *A5 A3:.5 *A5'], ['D', 'A3:.5 B3 F#3 G3'],
    ['A7', 'E3:.5 *C#5:.25 *C#5 E3:.5 *C#5'], ['A7', 'E3:.5 G3 F#3 E3'], ['D A7', 'D3:.5 A3 E3 F#3'], ['D', 'D3:.5 *D5 *D6 R']
];
const CANCAN_TRIPPELT = [ // on tiptoe past the innkeeper
    ['A7', 'A4:.5 E5 E5 F#5:.25 F#5'], ['D', 'E5:.5 D5 D5 F#5'], ['G', 'G5:.5 B5 D6 B5'], ['D', 'B5:.5 A5 A5 R'],
    ['A7', 'B5:.5 C#5 C#5 B5:.25 B5'], ['D', 'A5:.5 D5 D5 F#5:.25 G#5'], ['E', 'F#5:.5 E5:.25 G#5 F#5:.5 E5:.25 G#5'], ['A7', 'F#5:.5 E5:.25 G#5 F#5:.5 E5'],
    ['A7', 'A4:.5 E5 E5 F#5:.25 F#5'], ['D', 'E5:.5 D5 D5 F#5'], ['G', 'G5:.5 B5 D6 B5'], ['D', 'B5:.5 A5 A5 R'],
    ['A7', 'B5:.5 C#5 C#5 B5:.25 B5'], ['D', 'A5:.5 D5 D5 F#5:.25 G#5'], ['A7', 'F#5:.5 E5:.25 G#5 F#5:.5 E5'], ['D', 'E5:.5 D5 D5 R']
];
const CANCAN_STOLZ = [
    ['D', 'F#5:1 D5'], ['A7', 'B4:1 A4'], ['A7', 'A4:.5 E4 F#4 G4'], ['D', 'F#4:.5 E4 D4:1'],
    ['D', 'F#5:1 D5'], ['A7', 'B4:1 A4'], ['A7', 'G#4:.5 A4 B4 C#5'], ['D', 'E5:.5 D5 D5:1'],
    ['D', 'F#5:1 D5'], ['A7', 'B4:1 A4'], ['A7', 'A4:.5 E4 F#4 G4'], ['D', 'F#4:.5 E4 D4:1'],
    ['D', 'F#5:1 D5'], ['A7', 'B4:1 A4'], ['A7', 'G#4:.5 A4 B4 C#5'], ['D A7', 'D5:.5 A4 C#5 A4']
];
const CANCAN_KIRRT = [ // whoever still has breath screams now
    ['A7', 'E6:1 F#6'], ['Em', 'A5:.5 G5 C#6 B5'], ['A7', 'A5:.5 G5 F#5 E5'], ['D', 'D5:1 D6'],
    ['A7', 'E6:1 F#6'], ['Em', 'A5:.5 G5 C#6 B5'], ['A7', 'A5:.5 G5 F#5 E5'], ['D', 'D5:.5 G#4:.25 A4 B4 A4 G#4 A4'],
    ['A7', 'B4:.25 A4 G#4 A4 B4 A4 G#4 A4'], ['A7', 'B4:.25 A4 G#4 A4 B4 A4 G#4 A4'], ['A7', 'D5:.5 G#5:.25 A5 B5 A5 G#5 A5'], ['A7', 'G#5:.25 A5 B5 A5 G#5 A5 B5 C#6', 'roll2']
];

// "Morgenstimmung" (Peer Gynt Suite No. 1), Edvard Grieg (1843-1907), 1875, a tone lower. The notes as in a MIDI file supplied with the
// project. The flute is the only one who is awake; the horn follows her in his sleep. The last note is never played: at 7.5 s
// somebody hits the big drum (ui/prizegiving/script.js).
const MORGEN = [
    ['D', 'A5:.5 F#5 E5 D5 E5 F#5'], ['D', 'A5:.5 F#5 E5 D5 E5:.25 F#5 E5 F#5'], ['D', 'A5:.5 F#5 A5 B5 F#5 B5'], ['D', 'A5:.5 F#5 E5 R:1.5']
];
const MORGEN_HORN = ['R:3', 'R:1.5 D4:1.5', 'D4:1.5 G4:1.5', 'F#4:1.5 R:1.5'];

// "Hoch soll er leben", nobody knows by whom; sung by 1900 at the latest. Five notes are enough for it, and everybody has them.
// The melody as at melodiemeister.com (there in F); chords, drums and what the flute makes of it are ours.
const HOCH = [ // "Hoch soll er leben, hoch soll er leben, drei-mal hoch!"
    ['Bb', 'Bb4:1 Bb4:.5 Bb4 Bb4:1 F4'], ['Bb', 'D5:1 D5:.5 D5 D5:1 Bb4'], ['F7 Bb', 'F5:1 A4 Bb4:2', 'dreimal']
];
const LEBE_HOCH = [ // "Er le-be hoch, er le-be hoch, er le-be drei-mal hoch!"
    ['Bb', 'F4:1 F4:.5 F4 Bb4:2'], ['Bb', 'Bb4:1 F4:.5 Bb4 D5:2'], ['Bb F7', 'D5:1 Bb4:.5 D5 F5:1 A4'], ['Bb', 'Bb4:2 R', 'dreimal']
];
const HOCH_FLINK = [ // whoever plays the flute has had two already
    ['Bb', 'Bb5:.5 D5:.25 F5 Bb5:.5 F5 D5:.25 Eb5 D5 C5 Bb4:.5 F5'], ['Bb', 'D6:.5 Bb5:.25 F5 D6:.5 Bb5 F5:.25 G5 F5 Eb5 D5:.5 F5'], ['F7 Bb', 'A5:.25 G5 F5 Eb5 D5 C5 A4 C5 Bb4:1 R', 'dreimal']
];

// "Guten Abend, gut' Nacht" (Wiegenlied op. 49 no. 4), Johannes Brahms (1833-1897), 1868; here in D. The melody as in Simon Wascher's
// ABC on folktunefinder.com; chords, voices and the tuba who stays when all the others have gone home are ours.
const GUT_NACHT = (last = 'D4:2 F#4:.5 F#4') => [ // starts with two F#4 on the last beat of the bar before
    ['D', 'A4:1.5 F#4:.5 F#4:1'], ['D', 'A4:2 F#4:.5 A4'], ['G', 'D5:1 C#5:1.5 B4:.5'], ['D', 'B4:1 A4 E4:.5 F#4'],
    ['A7', 'G4:1 E4 E4:.5 F#4'], ['A7', 'G4:2 E4:.5 G4'], ['A7', 'C#5:.5 B4 A4:1 C#5'], ['D', 'D5:2 D4:.5 D4'],
    ['G', 'D5:2 B4:.5 G4'], ['D', 'A4:2 F#4:.5 D4'], ['A7', 'G4:1 A4 B4'], ['D', 'A4:2 D4:.5 D4'], // "Morgen früh, wenn Gott will"
    ['G', 'D5:2 B4:.5 G4'], ['D', 'A4:2 F#4:.5 D4'], ['A7', 'G4:1 F#4 E4'], ['D', last]
];
const GUT_NACHT_AUFTAKT = [['D', 'R:2 F#4:.5 F#4']];

// "Radetzky-Marsch" op. 228, Johann Strauss the Elder (1804-1849), 1848. Melody, chords and the call of the trumpets as in a MIDI
// file supplied with the project; two notes there are one beat here. Drums, voices and who has which line are ours.
const RADETZKY_RUF = [ // up, all of you
    ['D', 'D5:.25 D5 D5:.5 D5:.25 D5 D5:.5'], ['D Bm', 'F#5:.5 E5 D5:.75 C#5:.25'], ['E7', 'B4:.25 Bb4 B4 C#5 D5:.5 E5'], ['A7', 'A4:.5 R:1 F#4:.25 F4', 'roll2']
];
const TRAPP = 'F#4:.4375 G4:.0625 F#4:.25 F4 F#4:.4375 G4:.0625 F#4:.25 F4'; // the hoof that never comes down on the beat
const RADETZKY = (last = 'D4:.5 D4 D4 D5:.25 C#5') => [ // starts with F#4, F4 on the last half beat of the bar before
    ['D', TRAPP], ['D A7', 'F#4:.5 E4 D4:.4375 G4:.0625 F#4:.25 F4'], ['D', TRAPP], ['D', 'F#4:.5 B4 A4 A4:.25 F#4'],
    ['A7', 'G4:.5 B4 A4 A4:.25 E4'], ['D', 'F#4:.5 B4 A4 A4:.25 F#4'], ['A E7', 'E4:.5 C#5 D4 B4'], ['A7', 'C#4:.5 A4:.25 G#4 A4 B4 A4 G4'],
    ['D', TRAPP], ['D A7', 'F#4:.5 E4 D4:.4375 G4:.0625 F#4:.25 F4'], ['D', TRAPP], ['D', 'F#4:.5 B4 A4 A4:.25 F#4'],
    ['E7 A7', 'G#4:.5 F#5 E5 G4:.25 E4'], ['D', 'F#4:.5 E5 D5:1'], ['G A7', 'C#5:.75 B4:.25 A4 G4 F#4 E4'], ['D', last, 'clapThree']
];
const RADETZKY_FLINK = [ // starts with D5, C#5
    ['G', 'D5:.4375 E5:.0625 D5:.25 C#5 D5:.4375 E5:.0625 D5:.25 C#5'], ['G', 'D5:.5 G5 B4:.4375 E5:.0625 D5:.25 C#5'],
    ['D', 'D5:.4375 E5:.0625 D5:.25 C#5 D5:.4375 E5:.0625 D5:.25 C#5'], ['D', 'D5:.5 F#5 A4 R:.25 A5']
];
const RADETZKY_STOLZ = [ // chin up; starts with an A5
    ['D', 'A5:1 G5:.5 R:.25 B5'], ['A7', 'B5:1 A5:.5 F#5:.25 D6'], ['A7', 'C#6:.5 C#6:.25 B5 A5:.5 G5'], ['A7', 'B5:.5 B5:.25 A5 G5:.5 F#5:.25 A5'],
    ['D', 'A5:1 G5:.5 R:.25 B5'], ['A7', 'B5:1 A5:.5 F#5:.25 D6'], ['F#7 Bm', 'C#6:.5 C#6:.25 Bb5 B5:.5 D6'], ['F#7 Bm', 'C#6:.5 C#6:.25 Bb5 B5:.5 D6']
];
const RADETZKY_HUFE = [ // and back into step
    ['F#7 Bm', 'F#5:.5 F#5:.25 F#5 F#5:.5 F#5:.25 F#5'], ['F#7 Bm', 'F#5:.5 F#5:.25 F#5 F#5:.5 F#5:.25 F#5'], ['A7', 'F#5:.5 R:1 F#4:.25 F4', 'roll2']
];

// "Über den Wellen" ("Sobre las olas"), waltz by Juventino Rosas (1868-1894), 1888. Melody and chords as in a MIDI file
// supplied with the project; the barrel organ, the drums and the way back are ours. The chairoplane plays it at 0.9 s a bar.
const WELLEN = [ // starts on the first beat
    ['C', 'E4:3'], ['C', 'Eb4:1 E4 G4'], ['C', 'C5:3'], ['C', '~:1 B4 C5'],
    ['C', 'D5:1 C5 B4'], ['C', 'C5:1 E4 G4'], ['G7', 'B4:3'], ['G7', '~:2 R:1'],
    ['G7', 'F4:3'], ['G7', 'E4:1 F4 G4'], ['G7', 'B4:3'], ['G7', '~:1 Bb4 B4'],
    ['G7', 'C5:1 B4 Bb4'], ['G7', 'B4:1 F4 B4'], ['C', 'E4:3'], ['C', '~:2 R:1']
];
const WELLEN_ZWEITE = [ // whoever sits next to them, a third or a sixth below
    'C4:3', '~:1 C4 E4', 'E4:3', '~:1 D4 E4', 'F4:1 E4 D4', 'E4:1 C4 E4', 'F4:3', '~:2 R:1',
    'D4:3', 'C4:1 D4 D4', 'F4:3', '~:1 E4 F4', 'F4:1 F4 E4', 'F4:1 D4 F4', 'C4:3', '~:2 R:1'
];
const WELLEN_HOCH = [ // the second time it is worth the money
    ['C', 'E4:3'], ['C', 'Eb4:1 E4 G4'], ['C', 'C5:3'], ['C', '~:1 B4 C5'],
    ['C', 'D5:1 C5 B4'], ['C', 'C5:1 E4 A4'], ['Dm', 'A4:3'], ['Dm', '~:2 R:1'],
    ['F', 'A4:3'], ['Dm', 'D5:1 F5 A5'], ['C', 'G5:3'], ['C', '~:1 F5 E5'],
    ['G7', 'D5:1 C5 B4'], ['G7', 'A4:1 B4 D5'], ['C', 'C5:3'], ['C', '~:2 R:1']
];
const WELLEN_TANZT = [
    ['C', 'E5:1 Eb5 E5'], ['C', 'C6:1 B5:1.5 A5:.5'], ['C', 'C6:3'], ['C', '~:1 B5 A5'],
    ['C', 'E5:1 Eb5 E5'], ['C', 'A5:1 G5:1.5 F5:.5'], ['G7', 'B4:3'], ['G7', '~:2 R:1'],
    ['G7', 'B4:1 Bb4 B4'], ['G7', 'A5:1 G5 F#5'], ['G7', 'A5:3'], ['G7', '~:1 G5 F5'],
    ['G7', 'B4:1 Bb4 B4'], ['G7', 'F5:1 E5 D5'], ['C', 'C5:3'], ['C', '~:2 R:1']
];
const WELLEN_FLINK = [ // what a flute has to say about the first tune, while somebody else plays it
    'E5:.5 G5 C6 G5 E5 G5', 'C6:.5 A5 C6 G5 E5 C5', 'E5:.5 G5 C6 E6 C6 G5', 'E6:.5 C6 B5 G5 C6 E6',
    'F5:.5 A5 E5 G5 D5 F5', 'E5:.5 G5 C6 B5 A5 G5', 'B5:.25 C6 B5 A5 B5:.5 G5 F5 D5', 'B4:.5 D5 F5 G5 B5 D6',
    'D6:.5 B5 G5 F5 G5 B5', 'C6:.5 B5 A5 B5 G5 A5', 'G5:.5 F5 D5 F5 G5 B5', 'G5:.5 B5 C#6 E6 D6 F6',
    'E6:.5 C6 D6 B5 C#6 E6', 'D6:.5 B5 G5 F5 G5 B5', 'C6:.5 G5 E5 G5 C6 E6', 'G6:1 E6:.5 C6 G5 E5'
];
// the chains creak, a zither runs up the mast, and thirty balalaikas take a breath: the two bars until the church tower
const WELLEN_START = [['G7', 'G3:.5 B3 D4 F4 G4 B4', 'none'], ['G7', 'D5:2.5 R:.5', 'thump']];
/** Up and down again in every bar, over the notes of its chord: the waves that the song is about. */
const waves = (bars) => bars.map(([symbols]) => {
    const [root, quality] = CHORDS[symbols.split(' ')[0]];
    const [, third, fifth, seventh = 12] = CHORD_TONES[quality];
    const from = 48 + root + (root < 5 ? 12 : 0);
    return `${[0, third, fifth, seventh, fifth, third].map((step, i) => nameOf(from + step, false) + (i ? '' : ':.5')).join(' ')}`;
});
/** Where a line holds its breath somebody else says something: withRuns(bars, { 7: 'the whole bar' }) */
const withRuns = (bars, runs) => bars.map((bar, i) => (runs[i] ? [bar[0], runs[i], ...bar.slice(2)] : bar));
/** The same paper through the organ from the other end: the last note first, and every note begins where it used to stop. */
function backwards(bars, beats = 3) {
    const notes = [];
    bars.forEach(([, melody], bar) => {
        let at = bar * beats;
        let long = 1;
        for (const word of melody.split(' ')) {
            const [name, length] = word.split(':');
            long = Number(length ?? long);
            if (name === '~') notes.at(-1).long += long;
            else notes.push({ name, at, long });
            at += long;
        }
    });
    const end = bars.length * beats;
    const list = bars.map(([chord]) => [chord, []]).reverse();
    for (const { name, at, long } of notes.reverse()) { // cut at the bar lines
        let from = end - at - long;
        let left = long;
        let word = name;
        while (left > 1e-9) {
            const bar = Math.floor(from / beats + 1e-9);
            const part = Math.min(left, (bar + 1) * beats - from);
            list[bar][1].push(`${word}:${part}`);
            word = name === 'R' ? 'R' : '~';
            from += part;
            left -= part;
        }
    }
    return list.map(([chord, words]) => [chord, words.join(' ')]);
}

// "O du lieber Augustin", Viennese folk song, in print since about 1800, author unknown. Melody as
// in a MIDI file supplied with the project; chords, variations and arrangement are ours.
const AUGUSTIN = (start = 'C5', first = 'F') => [
    [first, `${start}:1.5 D5:.5 C5 Bb4`], ['F', 'A4:1 F4 F4'], ['C7', 'G4:1 C4 C4'], ['F', 'A4:1 F4 F4']
];
const ALLES_IST_HIN = [['F', 'C5:1.5 D5:.5 C5 Bb4'], ['F', 'A4:1 F4 F4'], ['C7', 'G4:1 C4 C4'], ['F', 'F4:2 R:1']];
const GELD_IST_WEG = [['C7', 'G4:1 C4 C4'], ['F', 'A4:1 F4 F4'], ['C7', 'G4:1 C4 C4:.5 C4'], ['F', 'A4:1 F4 A4']];
const AUGUSTIN_FLOTT = [ // the flute has been in Venice for the carnival
    ['F', 'C6:.5 B5 C6 D6 C6 Bb5'], ['F', 'A5:.5 G#5 A5 F5 C5 F5'], ['C7', 'G5:.5 F#5 G5 E5 C5 E5'], ['F', 'A5:.5 C6 F6 C6 A5 F5'],
    ['F', 'C6:.5 B5 C6 D6 C6 Bb5'], ['F', 'A5:.5 G#5 A5 F5 C5 A5'], ['C7', 'G5:.5 A5 Bb5 G5 E5 C5'], ['F', 'F5:.5 A5 C6 F6 R:1'],
    ['C7', 'G5:.25 A5 G5 F5 E5:.5 G5 Bb5 G5'], ['F', 'A5:.25 Bb5 A5 G5 F5:.5 A5 C6 A5'],
    ['C7', 'G5:.25 A5 G5 F5 E5:.5 G5 C6 Bb5'], ['F', 'A5:.5 C6 F6 E6 F6 C6'],
    ['F', 'C6:.5 B5 C6 D6 C6 Bb5'], ['F', 'A5:.5 G#5 A5 F5 C5 A5'], ['C7', 'G5:.25 A5 Bb5 B5 C6:.5 Bb5 G5 E5'], ['F', 'F5:.5 C6 A5 C6 F5:1']
];
const AUGUSTIN_ARM = [ // no money, no girl, no Augustin
    ['Dm', 'A4:1.5 Bb4:.5 A4 G4'], ['Dm', 'F4:1 D4 D4'], ['A7', 'E4:1 C#4 C#4'], ['Dm', 'F4:1 D4 D4'],
    ['Dm', 'A4:1.5 Bb4:.5 A4 G4'], ['Bb', 'F4:1 D4 F4'], ['A7', 'E4:1 A4 C#4'], ['Dm', 'D4:2 R:1']
];
const AUGUSTIN_ORGEL = [ // but he has still got the barrel organ
    ['F', 'C6:1.5 D6:.5 C6 Bb5'], ['F', 'A5:.5 C6 F5 A5 F5 C5'], ['C7', 'G5:.5 Bb5 C5 E5 C5 E5'], ['F', 'A5:.5 C6 F5 A5 F5 C5'],
    ['F', 'C6:1.5 D6:.5 C6 Bb5'], ['F', 'A5:.5 C6 F5 A5 F5 A5'], ['C7', 'G5:.5 Bb5 C5 E5 G5 E5'], ['F', 'F5:.5 A5 F5 C5 F5:1'],
    ['C7', 'G5:.5 C6 C5 G5 C5 E5'], ['F', 'A5:.5 C6 F5 C6 F5 A5'], ['C7', 'G5:.5 C6 C5 G5 C5 E5'], ['F', 'A5:.5 F5 A5 C6 F6 C6'],
    ['F', 'C6:1.5 D6:.5 C6 Bb5'], ['F', 'A5:.5 C6 F5 A5 F5 A5'], ['C7', 'G5:.5 Bb5 C5 E5 G5 E5'], ['F', 'F5:1 D5:.5 E5 F#5 A5', 'toms3']
];
const AUGUSTIN_HOCH = [ // up a tone, and at the end everybody holds on to the table: two bars in three slow beats
    ['G', 'D5:1.5 E5:.5 D5 C5'], ['G', 'B4:1 G4 G4'], ['D7', 'A4:1 D4 D4'], ['G', 'B4:1 G4 G4'],
    ['G', 'D5:1.5 E5:.5 D5 C5'], ['G', 'B4:1 G4 G4'], ['D7', 'A4:1 D4 D4'], ['G', 'G4:2 R:1'],
    ['D7', 'A4:1 D4 D4'], ['G', 'B4:1 G4 G4'], ['D7', 'A4:1 D4 D4:.5 D4'], ['G', 'B4:1 G4 B4'],
    ['G', 'D5:1.5 E5:.5 D5 C5'], ['G', 'B4:1 G4 G4'], ['D7', 'A4:2 D4:1', 'hemiola'], ['D7', '~:1 D4:2', 'hemiola2'], ['G', 'G4:3'], ['C7', 'G4:.5 F4 E4 D4 C4 R', 'roll3']
];

// "Drunken Sailor", sea shanty
const SAILOR = [
    ['Dm', 'A4:1 A4:.5 A4 A4:1 A4:.5 A4'], ['Dm', 'A4:1 D4 F4 A4'],
    ['C', 'G4:1 G4:.5 G4 G4:1 G4:.5 G4'], ['C', 'G4:1 C4 E4 G4'],
    ['Dm', 'A4:1 A4:.5 A4 A4:1 A4:.5 A4'], ['Dm', 'A4:1 B4 C5 D5'],
    ['C', 'C5:1 A4 G4 E4'], ['Dm', 'D4:2 D4']
];
const HOORAY = [ // "Hoo-ray and up she rises"
    ['Dm', 'A4:2 A4:1.5 A4:.5'], ['Dm', 'A4:1 D4 F4 A4'],
    ['C', 'G4:2 G4:1.5 G4:.5'], ['C', 'G4:1 C4 E4 G4'],
    ['Dm', 'A4:2 A4:1.5 A4:.5'], ['Dm', 'A4:1 B4 C5 D5'],
    ['C', 'C5:1 A4 G4 E4'], ['Dm', 'D4:2 D4']
];

// "The Wild Rover", traditional; an octave up, where a tin whistle lives
const ROVER_VERSE = [
    ['G', 'G5:1.5 A5:.5 G5:1'], ['G', 'F#5:1 D5 B5'], ['G', 'B5:.5 A5:1.5 B5:1'], ['C', 'C6:3'],
    ['C', 'C6:2 B5:.5 C6'], ['D', 'D6:1 B5 D6'], ['D', 'C6:.5 A5:1.5 F#5:1'], ['D', 'D5:1 B5 A5'],
    ['G', 'G5:1 F#5 G5'] // "... beer, and it's"
];
const NO_NAY_NEVER = [
    ['D', 'A5:3'], ['D', 'A5:3'], ['D', 'F#5:1 D5:2'], ['D', '~:3', 'nayNever'],
    ['G', 'R:1 B5 B5', 'nayNever4'], ['G', 'B5:1 A5 B5'], ['C', 'C6:3'], ['C', '~:1 B5 C6'],
    ['G', 'D6:3'], ['G', '~:1 B5 G5'], ['C', 'F#5:1 E5:2'], ['C', '~:1 R E5'],
    ['D', 'D5:1 B5:2'], ['D', '~:2 A5:1'], ['G', 'G5:3'], ['G', 'R:2 D5:1']
];

// "Al die willen te kap'ren varen", Flemish sea song, printed 1856
const KAPER_VERSE = [
    ['Am G', 'A4:1 C5:.5 B4 C5 D5'], ['Am', 'C5:1 B4:.5 A4:1 E4:.5'],
    ['Am G', 'A4:1 C5:.5 B4 C5 D5'], ['Am', 'C5:1 B4:.5 A4:1.5']
];
const JAN_PIER = [ // "Jan, Pier, Tjoris en Corneel"
    ['C', 'C5:1 D5:.5 E5:1 D5:.5'], ['C E', 'C5:1 D5:.5 E5:1.5'],
    ['Am G', 'A4:.5 B4 C5 B4:1 B4:.5'], ['G Am', 'B4:.5 C5 D5 C5:1 A4:.5'],
    ['C', 'C5:1 D5:.5 E5:1 D5:.5'], ['C E', 'C5:1 D5:.5 E5:1.5'],
    ['Am G', 'A4:.5 B4 C5 B4 C5 D5'], ['Am', 'C5:1 B4:.5 A4:1.5']
];

// "Ein Jäger aus Kurpfalz", German hunting song
const JAEGER_VERSE = [
    ['G', 'G4:.5 B4 B4 B4'], ['G', 'B4:1.5 D5:.5'], ['D7', 'D5:.5 C5 C5 B4'], ['D7', 'B4:.5 A4 A4 G4'],
    ['D7', 'F#4:.5 A4 A4 A4'], ['D7', 'A4:1.5 D5:.5'], ['G D7', 'B4:.5 B4 A4 A4'], ['G', 'G4:1 R:.5 D5']
];
const juja = (lastBar) => [ // "Ju-ja, ju-ja, gar lustig ist die Jägerei"
    ['D7', 'D5:1.5 C5:.5'], ['G', 'B4:1.5 D5:.5'], ['G', 'G5:.5 D5 D5 B4'], ['D7', 'B4:.5 A4 A4 G4'],
    ['D7', 'F#4:.5 A4 A4 A4'], ['D7', 'A4:1.5 D5:.5'], ['G D7', 'B4:.5 B4 A4 A4'], ['G', lastBar]
];

// "Little Brown Jug", J. E. Winner, 1869
const BROWN_JUG = [
    ['D', 'F#4:.5 A4 A4:1'], ['G', 'G4:.5 B4 B4:1'], ['A7', 'C#5:.5 C#5:.25 C#5 B4:.5 C#5'], ['D', 'D5:.5 E5 F#5:1'],
    ['D', 'F#4:.5 A4 A4:1'], ['G', 'G4:.5 B4 B4:1'], ['A7', 'C#5:.5 C#5:.25 C#5 B4:.5 C#5'], ['D', 'E5:.5 D5 D5:1']
];

// "La Cucaracha", Mexican folk song
const CUCARACHA_VERSE = [
    ['F', 'R:.5 C4:1 C4:.5 F4 F4 A4 A4'], ['F', 'C5:1.5 A4 R:1'],
    ['F', 'R:.5 C5:1 D5:.5 C5 Bb4 A4 C5'], ['C7', 'Bb4:1 G4 R:2'],
    ['C7', 'R:.5 C4:1 C4:.5 E4 E4 G4 G4'], ['C7', 'Bb4:1.5 G4 R:1'],
    ['C7', 'R:.5 C5:1 D5:.5 C5 Bb4 A4 G4'], ['F', 'F4:2 R:.5 C4 C4 C4']
];
const cucaracha = (lastBar) => [
    ['F', 'F4:1.5 A4:.5 R C4 C4 C4'], ['F', 'F4:1.5 A4:.5 R:2'],
    ['F', 'R:.5 F4 F4 F4 E4 E4 D4 D4'], ['C7', 'C4:2 R:.5 C4 C4 C4'],
    ['C7', 'E4:1.5 G4:.5 R C4 C4 C4'], ['C7', 'E4:1.5 G4:.5 R:2'],
    ['C7', 'R:.5 C5:1 D5:.5 C5 Bb4 A4 G4'], ['F', lastBar]
];

// "When the Saints Go Marching In", American spiritual
const SAINTS_START = [
    ['C', 'G4:4'], ['C', 'R:1 C4 E4 F4'], ['C', 'G4:4'], ['C', 'R:1 C4 E4 F4'],
    ['C', 'G4:2 E4'], ['C', 'C4:2 E4'], ['G7', 'D4:4']
];
const SAINTS_END = [
    ['C', 'C4:3 C4:1'], ['C7', 'E4:2 G4:1 G4'], ['F', 'G4:1 F4:3'], ['F', 'R:2 E4:1 F4'],
    ['C', 'G4:2 E4'], ['C G7', 'C4:2 D4'], ['C', 'C4:4', 'marchRoll'], ['C', 'R:1 C4 E4 F4']
];

// "Kalinka", Ivan Larionov, 1860
const kalinka = (lastBar) => [
    ['B7', 'A4:1 F#4:.5 G4'], ['B7', 'A4:1 F#4:.5 G4'], ['B7', 'A4:1 G4:.5 F#4'], ['Em', 'E4:1 B4:.5 B4'],
    ['B7', 'A4:.75 G4:.25 F#4:.5 G4'], ['B7', 'A4:1 F#4:.5 G4'], ['B7', 'A4:1 G4:.5 F#4'], ['Em', lastBar]
];
const KALINKA_VERSE = [
    ['Em', 'E5:2'], ['D7', 'D5:2'],
    ['G D7', 'B4:.5 D5 C5 B4:.25 A4'], ['G', 'G4:1 D4'], ['G D7', 'B4:.5 D5 C5 B4:.25 A4'], ['G', 'G4:1 D4'],
    ['C', 'E4:1 E4:.5 F#4'], ['A7', 'A4:.5 G4 F#4 E4'], ['D', 'D4:1 D4'], ['D', 'D4:1 D5'],
    ['G D7', 'B4:.5 D5 A4 B4'], ['G', 'G4:1 D4'], ['G D7', 'B4:.5 D5 A4 B4'], ['G', 'G4:1 D4'],
    ['C', 'E4:1 E4:.5 F#4'], ['A7', 'A4:.5 G4 F#4 E4'], ['D Am', 'D5:1 C5'], ['B7', 'B4:2']
];

// "Rasa Sayang", Malay folk song
const rasaSayang = (lastBar) => [
    ['C', 'C5:.5 C5 D5 C5'], ['C', 'A4:.5 G4 E4 G4'], ['F', 'A4:.5 C5 C5 D5'], ['C7', 'C5:1 G4:.5 A4'],
    ['F', 'C5:.5 C5 D5 C5'], ['C', 'A4:.5 G4 E4 G4'], ['G7', 'A4:.5 C5 E5 D5'], ['C', lastBar]
];

// "Einzug der Gladiatoren" (Entry of the Gladiators), Julius Fucik (1872-1916), op. 68: the end
// of the introduction and the first eight bars of the march. Melody and chords as in the MIDI
// file supplied with the project, written in 2/4 with halved values; the arrangement is ours.
const GLADIATORS_CALL = [['G7', 'G4:1.5 G4:.25 G4']];
const GLADIATORS_RUN = [
    ['G7', 'G3:.25 G#3 A3 Bb3 B3 C4 C#4 D4'], ['G7', 'D#4:.25 E4 F4 F#4 G4 G#4 A4 B4']
];
const GLADIATORS = [ // an octave lower than written, for the trumpets
    ['C', 'C5:.25 R B4 R Bb4 B4 Bb4 A4'], ['C', 'G#4:.25 R G4 R F#4:.5 G4'],
    ['C', 'A4:.25 R G#4 R G4 G#4 G4 F#4'], ['C', 'F4:.25 R E4 R D#4:.5 E4']
];
const GLADIATORS_HIGH = [ // and the piccolo answers where it is written
    ['G7', 'G5:.25 R F5 F5 C#5:.5 D5'], ['G7', 'G5:.25 R F5 F5 C#5:.5 D5'],
    ['G7', 'B4:.25 C5 C#5 D5 D#5 E5 F5 F#5'], ['G7', 'G5:.25 G#5 A5 B5 A5:.5 G5']
];

// "Bossa Noagerl", our own, for the lobby. (A Noagerl is the stale last sip in a Bavarian mug.)
// Its theme keeps coming back to A, whatever the chord makes of that note, until the A turns
// out to be the first note of "Trink, trink, Bruederlein trink": the refrain of the title waltz
// (W. Lindemann, see above) with the same notes, but in four, against the beat and in minor.
const NOAGERL_INTRO = [
    ['Dm9', 'R:4'], ['Dm9', 'R:4'],
    ['Dm9', 'R:1.5 A5:.5 R:2'], ['A7b9', 'R:2 E4:.5 G4 Bb4 C#5']
];
const NOAGERL = [
    ['Dm7', 'R:.5 A4 D5 E5:1 F5:.5 E5 C5'], ['Dm9', 'A4:2 R:.5 G4 A4 Bb4'],
    ['Gm7', 'R:.5 G4 Bb4 C5:1 D5:.5 C5 Bb4'], ['C13', 'A4:2 R:.5 G4 A4 Bb4'],
    ['Fmaj9', 'R:.5 C5 E5 G5:1 A5:.5 G5 E5'], ['Bbmaj9', 'F5:1.5 D5:.5 C5:1 A4']
];
const NOAGERL_ASKS = [['Em7b5', 'R:.5 G4 Bb4 D5:1 E5:.5 D5 Bb4'], ['A7b9', 'C#5:1.5 Bb4:.5 A4:1 R']];
const NOAGERL_CLOSES = [['Em7b5 A7b9', 'R:.5 E5 D5 C#5:1 Bb4:.5 G4 E4'], ['Dm9', 'F4:.5 E4:1 D4 R:1.5', 'bossaFill']];
const NOAGERL_TRINK = [ // the tenor sax remembers a song; the vibes answer
    ['Dm9', 'A4:1.5 A4 A4:.5 G4'], ['Bbmaj9', 'F4:.5 C4:2 *D5:.25 *F5 *A5 *C6 R:.5'],
    ['Gm7', 'R:.5 C4 D4 E4 F4 G4 A4 Bb4'], ['C9', '~:2 R:.5 *Bb5:.25 *A5 *E5 *D5 R:.5'],
    ['Gm7', 'Bb4:1.5 Bb4 Bb4:.5 G4'], ['C13', 'E4:.5 C4:2 *E5:.25 *G5 *Bb5 *D6 R:.5'],
    ['C13', 'R:.5 C4 D4 E4 F4 G4 G#4 A4'], ['Fmaj9', '~:2 *A5:.25 *G5 *E5 *C5 *A4:.5 R', 'bossaFill']
];
const NOAGERL_BRASS = [ // now the brass band has it, and stops on the wrong chord
    ['Dm9', 'A5:1.5 A5 A5:.5 G5'], ['Bbmaj9', 'F5:.5 C5:2.5 R:1'],
    ['Gm9', 'R:.5 C5 D5 E5 F5 G5 A5 Bb5'], ['C9', '~:2.5 R:1.5'],
    ['Gm7', 'Bb5:1.5 Bb5 Bb5:.5 G5'], ['Am7', 'E5:.5 C5:2.5 R:1'],
    ['Em7b5 A7b9', 'R:.5 Bb4 D5 E5 F5 G5 G#5 A5'], ['A7b9', '~:2.5 R:1.5']
];
const NOAGERL_BUILD = [ // over one bass note: who will it be?
    ['Em7b5/A', 'E5:.5 R D5 R E5 R G5:1'], ['A7b9', 'F5:.5 R E5 R C#5:1 Bb4'],
    ['Em7b5/A', 'G5:.5 R F5 R G5 R Bb5:1'], ['A7b9', 'A5:.5 R G5 R E5:1 C#5'],
    ['Em7b5/A', 'E4:.25 G4 Bb4 D5 G4 Bb4 D5 E5 Bb4 D5 E5 G5 D5 E5 G5 Bb5'],
    ['A7b9', 'C#5:.25 E5 G5 Bb5 E5 G5 Bb5 C#6 A5:.5 R A5 R', 'toms']
];
const NOAGERL_BREAK = [['A7b9', 'A5:.5 R:3.5', 'bossa3'], ['A7b9', 'R:2 E4:.5 G4 Bb4 C#5']];

// "Funiculì, Funiculà", Luigi Denza (1846-1922), 1880, for the opening of the funicular on Vesuvius; the words are by Peppino
// Turco (1846-1903). Melody, chords and the thirds of the refrain as in John Chambers' ABC on folktunefinder.com, but in
// phrases of eight bars. A sixteenth is a quarter of a beat here, and a bar has two pulses. It is what hangs over the wall of
// photographs: verses on tiptoe, then somebody steps on it.
const FUNI_AUF = [ // "Some think the world is made for fun and frolic"; starts with a C5 on the last eighth of the bar before
    ['F', 'F5:3'], ['F', '~:1 F5:.5 E5:1 E5:.5'], ['F', 'C5:1 C5:.5 D5:1 D5:.5'], ['F', 'A4:1.5 A4'],
    ['F C7', '~:1 A4:.5 G4:1 F4:.5'], ['F', 'F4:3'], ['F C7', 'R:1 A4:.5 G4:1 F4:.5'], ['F', 'F4:2 R:.5 C5']
];
const FUNI_AUF_TERZ = ['A4:3', '~:1 A4:.5 C5:1 C5:.5', 'A4:1 A4:.5 Bb4:1 Bb4:.5', 'F4:1.5 F4', '~:1 F4:.5 E4:1 C4:.5', 'C4:3', 'R:1 F4:.5 E4:1 C4:.5', 'C4:2 R:1'];
const FUNI_MOLL = [ // "But I, I love to spend my time in singing"; an A4 before it
    ['Am', 'A4:3'], ['Am E7', '~:1 A4:.5 B4:1 B4:.5'], ['Am E7', 'A4:1 A4:.5 B4:1 B4:.5'], ['Am', 'A4:1.5 A4'],
    ['Am E7', '~:1 E4:.5 E4:1 E4:.5'], ['Am', 'E4:3'], ['Am E7', 'R:1 E4:.5 E4:1 E4:.5'], ['Am', 'E4:2 R:.5 C5']
];
const FUNI_STEIGT = [ // "To set the air with music bravely ringing"
    ['C', 'C5:3'], ['C G7', '~:1 C5:.5 D5:1 D5:.5'], ['C G7', 'C5:1 C5:.5 D5:1 D5:.5'], ['C', 'C5:1.5 C5'],
    ['C G7', '~:1 G4:.5 G4:1 G4:.5'], ['C', 'G4:3'], ['C G7', 'R:1 G4:.5 G4:1 G4:.5'], ['C7', 'G4:1 *C5:.25 *E5 *G5 *Bb5 *C6 *E6 *G6:.5', 'roll6']
];
const FUNI_JAMME = [ // "Jamme, jamme, 'ncoppa jamme ja": and in every gap somebody runs up the stairs
    ['C7', 'E5:1.5 D5:.5 *Bb5:.25 *G5 *E5 *C5'], ['C7', 'E5:1.5 D5:.5 *G5:.25 *Bb5 *C6 *E6'], ['C7', 'F5:1 E5:.5 D5:1 F5:.5'], ['C7', 'E5:1.5 *C6:.25 *Bb5 *G5 *E5 *D5 *C5'],
    ['C7', 'E5:1.5 D5:.5 *Bb5:.25 *G5 *E5 *C5'], ['C7', 'E5:1.5 D5:.5 *G5:.25 *Bb5 *C6 *E6'], ['C7', 'F5:1 E5:.5 D5:1 F5:.5'], ['F', 'C5:1 A4:.5 A4:1 A4:.5']
];
const FUNI_REFRAIN = [ // "Funiculì, funiculà, funiculì, funiculàaa!"
    ['A7', 'A4:1 A4:.5 A4:1 A4:.5'], ['Dm', 'A4:1 A4:.5 A4:1 A4:.5'], ['A7', 'A4:1 A4:.5 A4:1 A4:.5'], ['Dm', 'F5:3', 'toms6'],
    ['Bb', 'G5:1 F5:.5 D5:1 F5:.5'], ['F', 'C5:1 A4:.5 A4:1 Bb4:.5'], ['C7', 'C5:1 Bb4:.5 A4:1 G4:.5'], ['F', 'F4:1.5 *C5:.25 *F5 *A5 *C6 *F6:.5', 'toms6']
];
const FUNI_JAMME_TERZ = [
    'C5:1.5 Bb4:.5 R:1', 'C5:1.5 Bb4:.5 R:1', 'D5:1 C5:.5 Bb4:1 D5:.5', 'C5:1.5 R', 'C5:1.5 Bb4:.5 R:1', 'C5:1.5 Bb4:.5 R:1', 'D5:1 C5:.5 Bb4:1 D5:.5', 'A4:1 F4:.5 F4:1 F4:.5',
    'G4:1 G4:.5 G4:1 G4:.5', 'F4:1 F4:.5 F4:1 F4:.5', 'G4:1 G4:.5 E4:1 E4:.5', 'D5:3', 'D5:1 D5:.5 Bb4:1 D5:.5', 'A4:1 F4:.5 F4:1 G4:.5', 'A4:1 G4:.5 F4:1 E4:.5', 'C4:1.5 R'
];
const FUNI_FINSTER = [ // the same as at the beginning, but the lamp has gone out
    ['Fm', 'F4:3'], ['Fm', '~:1 F4:.5 Eb4:1 Eb4:.5'], ['Fm Db', 'C4:1 C4:.5 Db4:1 Db4:.5'], ['Fm', 'Ab3:1.5 Ab3'],
    ['Fm C7', '~:1 Ab4:.5 G4:1 F4:.5'], ['Fm', 'F4:3'], ['Fm C7', 'R:1 Ab4:.5 G4:1 F4:.5'], ['Fm', 'F4:2 R:.5 C5']
];
const FUNI_KURBELT = [ // and up again, a tone higher than anybody thought: the last two bars are in another key
    ...FUNI_STEIGT.slice(0, 6), ['D7', 'D5:.25 F#5 A5 C6 F#5 A5 C6 D6 A5 C6 D6 F#6', 'toms6'], ['D7', 'A5:1 *D5:.25 *F#5 *A5 *C6 *D6 *F#6 *A6:.5', 'roll6']
];
const FUNI_HEIM = [['C7', 'Bb4:1 Bb4:.5 Bb4:1 Bb4:.5', 'snare6'], ['C7', 'Bb4:1 Bb4:.5 R:1 C5:.5', 'roll6']]; // back to where it began
const FUNI_START = [ // the wheel is turned, and then the car jerks
    ['A7', 'A3:1 A3:.5 A3:1 A3:.5'], ['Dm', 'A3:1 A3:.5 A3:1 A3:.5'], ['A7', 'A4:1 A4:.5 A4:1 A4:.5'], ['Dm', 'F5:3', 'toms6'],
    ['Bb', 'G5:1 F5:.5 D5:1 F5:.5'], ['F', 'C5:1 A4:.5 A4:1 Bb4:.5'], ['C7', 'C5:1 Bb4:.5 A4:1 G4:.5', 'roll6'], ['F', 'F4:1 R:1.5 C5:.5', 'thump']
];

/** Every note of a line up by so many semitones; with the chords, if there are any. */
const WELLEN_UP = { C: 'D', G7: 'A7', Dm: 'Em', F: 'G' };
const UP_A_TONE = { F: 'G', C7: 'D7', A7: 'B7', Dm: 'Em', Bb: 'C' };
const lineUp = (line, semitones) => line.replace(/[A-G][#b]?\d/g, (name) => nameOf(midiOf(name) + semitones, false));
const barsUp = (bars, semitones, chords = {}) => bars.map(([symbols, line, ...more]) => [symbols.split(' ').map((one) => chords[one] ?? one).join(' '), lineUp(line, semitones), ...more]);
const WELLEN_ENDE = [...barsUp(WELLEN_HOCH, 2, WELLEN_UP).slice(0, 15), ['G7', '~:1 G4:.5 B4 D5 F5', 'roll3']]; // and down again, to where it began
/** The melody of somebody who sings the same, `beats` later: the voice of the chip that has nothing else to do. */
function later(bars, beats, barBeats) {
    const notes = [{ name: 'R', beats }];
    for (const [, line] of bars) for (const { name, beats: long } of parseBar(line, barBeats, 'canon')) {
        const clean = name.replace('*', '');
        if (clean === '~') notes.at(-1).beats += long;
        else notes.push({ name: clean, beats: long });
    }
    const lines = [];
    let [room, line] = [barBeats, []];
    for (const { name, beats: long } of notes) {
        let left = long;
        let first = true;
        while (left > 1e-6 && lines.length < bars.length) {
            const here = Math.min(left, room);
            line.push(`${first || name === 'R' ? name : '~'}:${here}`);
            [first, left, room] = [false, left - here, room - here];
            if (room < 1e-6) { lines.push(line.join(' ')); [room, line] = [barBeats, []]; }
        }
    }
    return lines;
}

/** Swaps the drums of single bars: withDrums(bars, { 0: 'gong' }) */
const withDrums = (bars, drums) => bars.map((bar, i) => (drums[i] ? [bar[0], bar[1], drums[i]] : bar));

// ---------------------------------------------------------------------------
// The arrangements. "once" bars lead in and are skipped when the track loops;
// "pickup" is how many beats before its first bar line the chorus starts.
// ---------------------------------------------------------------------------
const SONGS = [
    {
        file: 'data/music/einzug.json', id: 'einzug', title: 'Einzug der Gladiatoren', loop: false,
        meter: '2/4', bpm: 120, gain: 0.74, scale: 'C', chords: 'brass', harmony: 'horn',
        parts: [
            { section: 'VERSE', lead: 'trumpet', comping: 'final', drums: 'timpani', harmony: true, bars: GLADIATORS_CALL },
            { section: 'VERSE', lead: 'trumpet', comping: 'final', drums: 'snares', bars: GLADIATORS_RUN },
            { section: 'CHORUS', lead: 'trumpet', drums: 'galop', harmony: true, bars: GLADIATORS },
            { section: 'CHORUS', lead: 'whistle', drums: 'galop', harmony: true, bars: GLADIATORS_HIGH },
            {
                section: 'CHORUS', lead: 'trumpet', comping: 'final', drums: 'stinger', harmony: true,
                bars: [['C', 'C5:.5 C5:.25 C5 C5:.75 R:.25']]
            }
        ]
    },
    {
        file: 'data/music/title_waltz.json', id: 'title_waltz', title: 'Trink, Brüderlein, trink',
        meter: '3/4', bpm: 170, gain: 0.88, scale: 'F', flats: true, chords: 'brass', harmony: 'accordion',
        parts: [
            // the refrain first: it is what everybody sings
            { section: 'CHORUS', lead: 'trumpet', drums: 'waltz', harmony: true, bars: TRINK_REFRAIN },
            { section: 'CHORUS', lead: 'trumpet', drums: 'waltzClap', harmony: true, bars: TRINK_MEIDE },
            { section: 'VERSE', lead: 'accordion', drums: 'waltz', bars: TRINK_VERSE }
        ]
    },
    {
        file: 'data/music/bossa_noagerl.json', id: 'bossa_noagerl', title: 'Bossa Noagerl',
        meter: '4/4', bpm: 136, gain: 0.88, scale: 'F', flats: true, chords: 'pluck', harmony: 'horn',
        ym: { bass: 'tri', comp: true, shaker: 8, syncopated: true, fills: false, hats: false, echo: 0.3, mix: [1.2, 1.35, 0.7] },
        parts: [
            { once: true, lead: 'vibes', comping: 'bossaBass', drums: ['clave3', 'clave2'], bars: NOAGERL_INTRO.slice(0, 2) },
            { once: true, lead: 'vibes', comping: 'bossa', drums: ['clave3', 'bossaFill'], bars: NOAGERL_INTRO.slice(2) },
            { section: 'VERSE', lead: 'vibes', comping: 'bossa', drums: ['bossa3', 'bossa2'], bars: [...NOAGERL, ...NOAGERL_ASKS] },
            { section: 'VERSE', lead: 'flute', harmony: true, comping: 'bossa', drums: ['bossa3', 'bossa2'], bars: [...NOAGERL, ...NOAGERL_CLOSES] },
            { section: 'CHORUS', lead: 'sax', answer: 'vibes', comping: 'bossa', drums: ['bossa3', 'bossa2'], bars: NOAGERL_TRINK },
            { section: 'CHORUS', lead: 'trumpet', harmony: true, comping: 'bossa', drums: ['bossa3', 'bossa2'], bars: NOAGERL_BRASS },
            { section: 'VERSE', lead: 'pluck', comping: 'bossa', drums: ['bossa3', 'bossa2'], bars: NOAGERL_BUILD },
            { section: 'VERSE', lead: 'pluck', comping: 'none', drums: ['clave3', 'clave2'], bars: NOAGERL_BREAK.slice(0, 1) },
            { section: 'VERSE', lead: 'vibes', comping: 'bossaBass', drums: ['clave2'], bars: NOAGERL_BREAK.slice(1) }
        ]
    },
    {
        // the wall of photographs in the lobby
        file: 'data/music/funiculi.json', id: 'funiculi', title: 'Funiculì, Funiculà',
        meter: '6/8', bpm: 201, gain: 0.71, scale: 'F', flats: true, chords: 'brass', harmony: 'horn',
        ym: { bass: 'saw', delay: 1, echo: 0.3, arp: 2 },
        parts: [
            { once: true, lead: 'horn', comping: 'held6', drums: 'knocks6', bars: FUNI_START.slice(0, 4) },
            { once: true, lead: 'trumpet', comping: 'gallop', drums: 'ride6', bars: FUNI_START.slice(4) },
            { section: 'VERSE', lead: 'balalaika', comping: 'tiptoe6', drums: ['toes6'], bars: FUNI_AUF },
            { section: 'VERSE', lead: 'flute', second: FUNI_AUF_TERZ, secondInst: 'balalaika', drums: ['jig'], bars: withDrums([...FUNI_AUF.slice(0, 7), ['F', 'F4:2 R:.5 A4']], { 7: 'toms6' }) },
            { section: 'VERSE', lead: 'solo', comping: 'gallop', drums: ['ride6', 'ride6b'], bars: FUNI_MOLL },
            { section: 'VERSE', lead: 'solo', answer: 'whistle', comping: 'gallop', drums: ['snare6'], second: later(FUNI_STEIGT.slice(0, 7), 1, 3).concat('R:3'), secondInst: 'pluck', bars: FUNI_STEIGT },
            { section: 'CHORUS', lead: 'trumpet', answer: 'whistle', comping: 'gallopFull', drums: ['ride6', 'ride6b'], bars: [...FUNI_JAMME, ...FUNI_REFRAIN] },
            { section: 'CHORUS', lead: 'solo', answer: 'whistle', comping: 'gallopFull', drums: ['party6'], second: FUNI_JAMME_TERZ, secondInst: 'trumpet', bars: [...FUNI_JAMME, ...barsUp(FUNI_REFRAIN.slice(0, 7), 12), ['F', 'F5:1.5 *F6:.25 *C6 *A5 *F5 *C5:.5', 'toms6']] },
            { section: 'VERSE', lead: 'sax', comping: 'held6', drums: ['heart6'], second: later(FUNI_FINSTER, 3, 3), secondInst: 'vibes', bars: FUNI_FINSTER },
            { section: 'VERSE', lead: 'solo', answer: 'whistle', comping: 'gallop', drums: ['snare6'], bars: FUNI_KURBELT },
            { section: 'CHORUS', lead: 'trumpet', answer: 'whistle', comping: 'gallopFull', drums: ['party6', 'ride6b'], second: FUNI_JAMME_TERZ.map((line, i) => (i < 8 ? 'R:3' : lineUp(line, 2))), secondInst: 'horn', bars: barsUp([...FUNI_JAMME, ...FUNI_REFRAIN], 2, UP_A_TONE) },
            { section: 'VERSE', lead: 'trumpet', comping: 'gallop', drums: ['snare6'], bars: FUNI_HEIM }
        ]
    },
    {
        file: 'data/music/ein_prosit.json', id: 'ein_prosit', title: 'Ein Prosit', loop: false,
        meter: '4/4', bpm: 132, gain: 0.89, scale: 'D', chords: 'brass', harmony: 'horn',
        ym: { bass: 'tri', pad: false, fills: false, hats: false },
        parts: [
            { section: 'CHORUS', lead: 'trumpet', comping: 'none', drums: 'roll', bars: [['A7', 'R:3 A3:1']] },
            { section: 'CHORUS', lead: 'trumpet', drums: 'march', harmony: true, bars: PROSIT },
            { section: 'CHORUS', lead: 'trumpet', drums: 'stomp', harmony: true, bars: TRINKT_AUS },
            { section: 'CHORUS', lead: 'trumpet', comping: 'final', drums: 'thump', bars: [['D', '~:1 R:3']] }
        ]
    },
    {
        file: 'data/music/bier_her.json', id: 'bier_her', title: 'Bier her!',
        meter: '2/4', bpm: 126, gain: 0.79, scale: 'D', chords: 'brass', harmony: 'horn',
        ym: { bass: 'tri' },
        parts: [
            { section: 'CHORUS', lead: 'trumpet', drums: 'oompahClap', harmony: true, bars: [...BIER_HER, ...IM_KELLER, ...BIER_HER.slice(4)] },
            { section: 'VERSE', lead: 'flute', drums: 'shuffle', bars: BIER_FLINK },
            { section: 'VERSE', lead: 'accordion', drums: 'shuffle', harmony: true, bars: [...IM_KELLER, ...BIER_HER.slice(4)] },
            { section: 'CHORUS', lead: 'trumpet', drums: 'oompahClap', harmony: true, bars: BIER_HOCH }
        ]
    },
    {
        // two beats are a second: the tent counts along
        file: 'data/music/mass_lift.json', id: 'mass_lift', title: 'Bier her! (Mass Lift)',
        meter: '2/4', bpm: 120, gain: 0.58, scale: 'D', flats: true, chords: 'pluck', harmony: 'horn',
        ym: { bass: 'tri', fills: false, hats: false, sid: 'never' },
        parts: [
            { once: true, section: 'CHORUS', lead: 'trumpet', drums: 'oompahClap', harmony: true, bars: BIER_HER },
            { once: true, section: 'VERSE', lead: 'pluck', drums: 'blocks', bars: BIER_SCHWER },
            { once: true, section: 'VERSE', lead: 'vibes', comping: 'tiptoe', drums: 'clock', bars: BIER_BANG },
            { section: 'VERSE', lead: 'flute', vel: 0.3, comping: 'pulse', drums: 'clock', bars: BIER_STILL },
            { section: 'VERSE', lead: 'flute', vel: 0.4, comping: 'pulse', drums: 'clockFast', bars: BIER_STILL }
        ]
    },
    {
        // Finger Pull starts it with one of its parts and makes it faster and faster
        file: 'data/music/holzhackerbuam.json', id: 'holzhackerbuam', title: "Tiroler Holzhackerbuab'n",
        meter: '2/4', bpm: 120, gain: 0.8, scale: 'G', chords: 'brass', harmony: 'horn',
        ym: { bass: 'tri', fills: false },
        pickup: 1,
        parts: [
            { once: true, lead: 'trumpet', drums: 'thump', comping: 'none', bars: [['D7', 'R:1 D4:1']] },
            { section: 'CHORUS', lead: 'trumpet', drums: 'oompahClap', harmony: true, bars: [...HOLZ_AUF, ['G', 'G5:1 R:1']] },
            { section: 'VERSE', lead: 'accordion', drums: 'shuffle', harmony: true, bars: HOLZ_SAGEN },
            { section: 'CHORUS', lead: 'trumpet', drums: 'galop', harmony: true, bars: [...HOLZ_AUF, ['G', 'G5:1 R:1', 'stinger']] },
            { section: 'VERSE', lead: 'horn', drums: 'chop', harmony: true, bars: HOLZ_HACKEN }
        ]
    },
    {
        // Bottle Caps jumps to the bars after "hin" when a cap falls off the table (HIN in its sounds.js)
        file: 'data/music/augustin.json', id: 'augustin', title: 'O du lieber Augustin',
        meter: '3/4', bpm: 162, gain: 0.8, scale: 'F', flats: true, chords: 'accordion', harmony: 'accordion',
        ym: { bass: 'tri', fills: false, echo: 0.28 },
        parts: [
            { section: 'CHORUS', lead: 'accordion', drums: ['caps', 'capsQuick'], harmony: true, bars: [...AUGUSTIN(), ...ALLES_IST_HIN, ...GELD_IST_WEG, ...ALLES_IST_HIN] },
            { section: 'VERSE', lead: 'flute', drums: 'caps', bars: AUGUSTIN_FLOTT },
            { section: 'VERSE', lead: 'horn', comping: 'none', drums: 'none', harmony: true, bars: [['C7', 'G4:1 C4 C4'], ['F', 'F4:2 R:1', 'thump']] },
            { section: 'VERSE', lead: 'sax', comping: 'tiptoe3', drums: 'capsAlone', bars: AUGUSTIN_ARM },
            { section: 'CHORUS', lead: 'organ', drums: ['caps', 'capsQuick'], harmony: true, bars: AUGUSTIN_ORGEL },
            { section: 'CHORUS', lead: 'trumpet', drums: ['caps', 'capsClap'], harmony: true, bars: AUGUSTIN_HOCH }
        ]
    },
    {
        // Can Stab hears it through the canvas, and properly whenever that opens
        file: 'data/music/landmann.json', id: 'landmann', title: 'Fröhlicher Landmann',
        meter: '2/4', bpm: 108, gain: 0.8, scale: 'F', flats: true, chords: 'accordion', harmony: 'horn',
        ym: { bass: 'tri', fills: false, echo: 0.2 },
        pickup: 0.5,
        parts: [
            { once: true, lead: 'trumpet', drums: 'thump', comping: 'none', bars: [['C7', 'R:1.5 C4:.5']] },
            { section: 'CHORUS', lead: 'trumpet', drums: 'oompah', harmony: true, bars: LANDMANN() },
            { section: 'VERSE', lead: 'horn', answer: 'accordion', drums: 'chop', bars: LANDMANN_TIEF },
            { section: 'VERSE', lead: 'accordion', drums: 'shuffle', harmony: true, bars: LANDMANN_HEIM },
            { section: 'CHORUS', lead: 'trumpet', drums: 'oompahClap', harmony: true, bars: LANDMANN_ENDE },
            { section: 'VERSE', lead: 'flute', drums: 'shuffleClap', harmony: true, bars: LANDMANN_HOPST },
            { section: 'CHORUS', lead: 'accordion', drums: 'galop', harmony: true, bars: LANDMANN_TANZT }
        ]
    },
    {
        // the Fair Run: its pace is the pulse of whoever runs
        file: 'data/music/cancan.json', id: 'cancan', title: 'Can-Can (Galop infernal)',
        meter: '2/4', bpm: 138, gain: 0.76, scale: 'D', chords: 'brass', harmony: 'horn',
        ym: { bass: 'tri' },
        parts: [
            { once: true, lead: 'trumpet', comping: 'final', drums: 'snares', bars: [['A7', 'A4:.25 A4 A4 A4 A4 A4 A4 A4'], ['A7', 'A4:.25 B4 C#5 D5 E5 F#5 G5 G#5', 'roll2']] },
            { section: 'CHORUS', lead: 'trumpet', drums: 'galop', harmony: true, bars: CANCAN },
            { section: 'VERSE', lead: 'flute', drums: 'shuffle', bars: CANCAN_TRIPPELT },
            { section: 'VERSE', lead: 'accordion', drums: 'oompahClap', harmony: true, bars: CANCAN_STOLZ },
            { section: 'CHORUS', lead: 'horn', answer: 'whistle', drums: 'chop', bars: CANCAN_TIEF },
            { section: 'CHORUS', lead: 'trumpet', drums: 'galop', harmony: true, bars: CANCAN_KIRRT }
        ]
    },
    {
        // the morning after, in front of the podium: everybody is asleep (ui/prizegiving/)
        file: 'data/music/morgenstimmung.json', id: 'morgenstimmung', title: 'Morgenstimmung', loop: false,
        meter: '6/8', bpm: 84, gain: 1, scale: 'D', chords: 'horn', harmony: 'horn',
        ym: { bass: 'tri', fills: false, hats: false, pad: false, echo: 0.3 },
        parts: [{ section: 'CHORUS', lead: 'flute', comping: 'none', drums: 'none', second: MORGEN_HORN, secondInst: 'horn', bars: MORGEN }]
    },
    {
        // everybody marches in, and the village claps
        file: 'data/music/radetzky.json', id: 'radetzky', title: 'Radetzky-Marsch',
        meter: '2/4', bpm: 104, gain: 0.73, scale: 'D', chords: 'brass', harmony: 'horn',
        ym: { bass: 'tri' },
        parts: [
            { once: true, lead: 'trumpet', comping: 'final', drums: 'fanfare', harmony: true, bars: RADETZKY_RUF },
            { section: 'CHORUS', lead: 'trumpet', drums: 'clapAlong', harmony: true, bars: RADETZKY() },
            { section: 'VERSE', lead: 'flute', drums: 'galop', harmony: true, bars: RADETZKY_FLINK },
            { section: 'VERSE', lead: 'trumpet', drums: 'galop', harmony: true, bars: RADETZKY_STOLZ },
            { section: 'VERSE', lead: 'trumpet', comping: 'final', drums: 'fanfare', harmony: true, bars: RADETZKY_HUFE },
            { section: 'CHORUS', lead: 'whistle', drums: 'oompah', second: RADETZKY().map(([, line]) => line), secondInst: 'accordion', bars: barsUp(RADETZKY('D4:.5 D4 D4 F#4:.25 F4'), 12) }
        ]
    },
    {
        // three cheers for whoever has won: the podium only needs the first three bars (ui/prizegiving/honours.js)
        file: 'data/music/hoch.json', id: 'hoch', title: 'Hoch soll er leben',
        meter: '4/4', bpm: 126, gain: 0.8, scale: 'F', flats: true, chords: 'brass', harmony: 'horn',
        ym: { bass: 'tri' },
        parts: [
            { section: 'CHORUS', lead: 'trumpet', drums: 'stomp', harmony: true, bars: HOCH },
            { section: 'CHORUS', lead: 'accordion', drums: 'stomp', harmony: true, bars: HOCH },
            { section: 'VERSE', lead: 'horn', answer: 'trumpet', drums: 'march', harmony: true, bars: LEBE_HOCH },
            { section: 'VERSE', lead: 'flute', drums: 'march', bars: HOCH_FLINK },
            { section: 'CHORUS', lead: 'trumpet', drums: 'stomp', harmony: true, bars: [...HOCH, ...LEBE_HOCH] }
        ]
    },
    {
        // the last dance: the band goes home one after the other during the first verse, and then there is only the tuba (ui/prizegiving/lastDance.js)
        file: 'data/music/gute_nacht.json', id: 'gute_nacht', title: 'Guten Abend, gut\' Nacht',
        meter: '3/4', bpm: 92, gain: 0.9, scale: 'D', chords: 'pluck', harmony: 'accordion',
        ym: { bass: 'tri', fills: false, hats: false, delay: 1, echo: 0.35 },
        parts: [
            { once: true, lead: 'horn', comping: 'cradle3', drums: 'none', bars: GUT_NACHT_AUFTAKT },
            { once: true, lead: 'horn', comping: 'lilt3', drums: ['sway3', 'sway3b'], harmony: true, bars: GUT_NACHT().slice(0, 8) },
            { once: true, lead: 'strings', comping: 'lilt3', drums: ['sway3', 'sway3b'], harmony: true, bars: GUT_NACHT('D4:2 F#3:.5 F#3').slice(8) },
            { section: 'VERSE', lead: 'horn', comping: 'none', drums: 'none', bars: barsUp(GUT_NACHT('D4:2 F#6:.5 F#6'), -12) },
            { section: 'CHORUS', lead: 'zither', comping: 'cradle3', drums: 'none', bars: barsUp(GUT_NACHT('D4:2 F#3:.5 F#3'), 12) },
            { section: 'CHORUS', lead: 'strings', comping: 'cradle3', drums: ['thump', 'none'], harmony: true, bars: GUT_NACHT('D4:2 F#3:.5 F#3') }
        ]
    },
    {
        // the chairoplane of the Fair Run: a second is a bar, and the first two are until the church tower comes past (stations/Ride.js)
        file: 'data/music/wellen.json', id: 'wellen', title: 'Über den Wellen',
        meter: '3/4', bpm: 180, gain: 0.69, scale: 'C', chords: 'accordion', harmony: 'domra',
        ym: { bass: 'tri', fills: false, delay: 1, echo: 0.3, arp: 1, mix: [1, 1.35, 1.1] },
        parts: [
            { once: true, lead: 'zither', comping: 'held3', drums: 'none', bars: WELLEN_START.slice(0, 1) },
            { once: true, lead: 'balalaikas', comping: 'held3', drums: 'thump', second: ['F4:2.5 R:.5'], bars: WELLEN_START.slice(1) },
            { // balalaikas, two by two
                section: 'CHORUS', lead: 'balalaikas', answer: 'zither', comping: 'lilt3', drums: ['sway3', 'sway3b'], second: WELLEN_ZWEITE,
                bars: withRuns(WELLEN, { 7: '~:1.5 *B4:.5 *D5 *F5', 15: '~:1.5 *C5:.5 *E5 *G5' })
            },
            { // the violins stand up, and below them the waves
                section: 'CHORUS', lead: 'strings', comping: 'lilt3', drums: ['sway3', 'sway3b'], second: waves(WELLEN_HOCH), secondInst: 'zither', bars: WELLEN_HOCH
            },
            { // a horn remembers it, and a flute knows better
                section: 'VERSE', lead: 'horn', comping: 'lilt3', drums: ['sway3', 'sway3b'], second: WELLEN_FLINK, secondInst: 'flute', bars: WELLEN
            },
            { // now the benches as well
                section: 'CHORUS', lead: 'balalaikas', answer: 'whistle', comping: 'lilt3', drums: ['swayClap', 'swayClapB'], harmony: true,
                bars: withRuns(WELLEN_TANZT, { 7: '~:1.5 *D5:.5 *F5 *G5', 15: '~:1 *A4:.5 *C#5 *E5 *G5' }).map((bar, i) => (i === 15 ? ['A7', bar[1], 'roll3'] : bar))
            },
            { // and everybody, a tone higher
                section: 'CHORUS', lead: 'strings', answer: 'whistle', comping: 'lilt3', drums: ['swayClap', 'swayClapB'], second: WELLEN_ZWEITE.map((line) => lineUp(line, 2)), secondInst: 'balalaikas',
                bars: withRuns(barsUp(WELLEN, 2, WELLEN_UP), { 7: '~:1.5 *E5:.5 *G5 *A5', 15: '~:1.5 *D5:.5 *F#5 *A5' })
            },
            {
                section: 'CHORUS', lead: 'strings', comping: 'lilt3', drums: ['swayClap', 'swayClapB'], second: waves(WELLEN_ENDE), secondInst: 'zither', bars: WELLEN_ENDE
            }
        ]
    },
    {
        // ...and in reverse gear
        file: 'data/music/wellen_retour.json', id: 'wellen_retour', title: 'nelleW ned rebÜ',
        meter: '3/4', bpm: 180, gain: 0.69, scale: 'C', chords: 'accordion', harmony: 'domra',
        ym: { bass: 'tri', fills: false, delay: 1, echo: 0.3, arp: 1, mix: [1, 1.35, 1.1] },
        parts: [
            { section: 'CHORUS', lead: 'retour', drums: 'retour', comping: 'retour3', second: backwards(WELLEN_ZWEITE.map((line) => ['C', line])).map(([, line]) => line), bars: backwards(WELLEN) },
            { section: 'CHORUS', lead: 'retour', drums: 'retour', comping: 'retour3', harmony: true, bars: backwards(WELLEN_HOCH) }
        ]
    },
    {
        file: 'data/music/intro_theme.json', id: 'intro_theme', title: 'Drunken Sailor',
        meter: '4/4', bpm: 132, gain: 0.79, swing: 0.08, scale: 'Dorian', chords: 'pluck', harmony: 'whistle',
        parts: [
            { section: 'VERSE', lead: 'accordion', drums: 'brushes', bars: SAILOR },
            { section: 'CHORUS', lead: 'accordion', drums: 'stomp', harmony: true, bars: HOORAY }
        ]
    },
    {
        file: 'data/music/anthems/grinness.json', id: 'grinness', title: 'The Wild Rover',
        meter: '3/4', bpm: 176, gain: 0.85, scale: 'G', chords: 'pluck', harmony: 'accordion',
        ym: { bass: 'tri' },
        pickup: 2, drone: ['G2', 'D3'],
        parts: [
            { once: true, lead: 'whistle', drums: 'waltz', bars: [['G', 'R:2 D5:1']] },
            { section: 'VERSE', lead: 'whistle', drums: 'waltz', bars: ROVER_VERSE },
            { section: 'CHORUS', lead: 'whistle', drums: 'waltzClap', harmony: true, bars: NO_NAY_NEVER }
        ]
    },
    {
        file: 'data/music/anthems/heineklon.json', id: 'heineklon', title: 'Al die willen (Kaperfahrt)',
        meter: '6/8', bpm: 165, gain: 0.84, scale: 'Am', chords: 'pluck', harmony: 'brass',
        parts: [
            { section: 'VERSE', lead: 'accordion', drums: 'jig', bars: [...KAPER_VERSE, ...KAPER_VERSE] },
            { section: 'CHORUS', lead: 'accordion', drums: 'jigClap', harmony: true, bars: JAN_PIER }
        ]
    },
    {
        file: 'data/music/anthems/jaegerkleister.json', id: 'jaegerkleister', title: 'Ein Jäger aus Kurpfalz',
        meter: '2/4', bpm: 112, gain: 0.86, scale: 'G', chords: 'accordion', harmony: 'horn',
        ym: { bass: 'tri' },
        pickup: 0.5,
        parts: [
            { once: true, lead: 'horn', drums: 'oompah', bars: [['G', 'R:1.5 D4:.5']] },
            { section: 'VERSE', lead: 'horn', drums: 'oompah', bars: JAEGER_VERSE },
            { section: 'CHORUS', lead: 'horn', drums: 'oompahClap', harmony: true, bars: juja('G4:1 R:.5 D5') },
            { section: 'CHORUS', lead: 'trumpet', drums: 'oompahClap', harmony: true, bars: juja('G4:1 R:.5 D4') }
        ]
    },
    {
        file: 'data/music/anthems/mack_damions_no8.json', id: 'mack_damions_no8', title: 'Little Brown Jug',
        meter: '2/4', bpm: 116, gain: 0.99, swing: 0.16, scale: 'D', chords: 'pluck', harmony: 'pluck',
        ym: { bass: 'pluck' },
        parts: [
            { section: 'VERSE', lead: 'banjo', drums: 'shuffle', bars: BROWN_JUG },
            { section: 'CHORUS', lead: 'banjo', drums: 'shuffleClap', harmony: true, bars: BROWN_JUG },
            { section: 'CHORUS', lead: 'trumpet', drums: 'shuffleClap', harmony: true, bars: BROWN_JUG }
        ]
    },
    {
        file: 'data/music/anthems/caronas_extra.json', id: 'caronas_extra', title: 'La Cucaracha',
        ym: { bass: 'pluck' },
        meter: '4/4', bpm: 176, gain: 0.91, scale: 'F', flats: true, transpose: 12,
        chords: 'pluck', harmony: 'trumpet', pickup: 2,
        parts: [
            { once: true, lead: 'trumpet', drums: 'fiesta', bars: [['F', 'R:4']] },
            { section: 'VERSE', lead: 'trumpet', drums: 'fiesta', bars: CUCARACHA_VERSE },
            { section: 'CHORUS', lead: 'trumpet', drums: 'fiestaClap', harmony: true, bars: cucaracha('F4:2 R:.5 C4 C4 C4') },
            { section: 'CHORUS', lead: 'trumpet', drums: 'fiestaClap', harmony: true, bars: cucaracha('F4:2 R') }
        ]
    },
    {
        file: 'data/music/anthems/budweicher.json', id: 'budweicher', title: 'When the Saints',
        meter: '4/4', bpm: 200, gain: 0.84, scale: 'C', transpose: 12, chords: 'banjo', harmony: 'brass',
        ym: { bass: 'tri' },
        pickup: 3,
        parts: [
            { once: true, lead: 'trumpet', drums: 'brushes', bars: [['C', 'R:1 C4 E4 F4']] },
            { section: 'VERSE', lead: 'trumpet', drums: 'brushes', bars: [...SAINTS_START, ['C', 'R:1 C4 E4 F4']] },
            {
                section: 'CHORUS', lead: 'trumpet', drums: 'march', harmony: true, comping: 'banjo',
                bars: [...SAINTS_START, ['G7', 'R:2 E4:1 D4'], ...SAINTS_END]
            }
        ]
    },
    {
        file: 'data/music/anthems/schmirnoffski.json', id: 'schmirnoffski', title: 'Kalinka',
        meter: '2/4', bpm: 138, gain: 0.77, scale: 'Em', chords: 'accordion', harmony: 'accordion',
        ym: { sid: 'always' },
        pickup: 1, accelerando: { per_loop: 0.09, max: 0.32 },
        parts: [
            { once: true, lead: 'balalaika', drums: 'oompah', bars: [['B7', 'R:1 B4']] },
            { section: 'CHORUS', lead: 'balalaika', drums: 'oompahClap', bars: kalinka('E4:1 B4') },
            { section: 'CHORUS', lead: 'balalaika', drums: 'oompahClap', harmony: true, bars: kalinka('E4:1 R') },
            { section: 'VERSE', lead: 'balalaika', drums: 'oompah', bars: KALINKA_VERSE }
        ]
    },
    {
        file: 'data/music/anthems/tyger_brew.json', id: 'tyger_brew', title: 'Rasa Sayang',
        meter: '2/4', bpm: 108, gain: 0.86, scale: 'C', chords: 'pluck', harmony: 'marimba',
        ym: { bass: 'pluck', echo: 0.34 },
        pickup: 1,
        parts: [
            { once: true, lead: 'marimba', drums: 'blocks', bars: [['C', 'R:1 G4:.5 A4']] },
            { section: 'VERSE', lead: 'marimba', drums: 'blocks', bars: rasaSayang('C5:1 G4:.5 A4') },
            {
                section: 'CHORUS', lead: 'erhu', drums: 'lion', harmony: true,
                bars: withDrums(rasaSayang('C5:1 G4:.5 A4'), { 0: 'gong' })
            },
            {
                section: 'CHORUS', lead: 'erhu', drums: 'lion', harmony: true,
                bars: withDrums(rasaSayang('C5:1 G4:.5 A4'), { 0: 'gong' })
            }
        ]
    }
];

// ---------------------------------------------------------------------------
// From bars to the track format of js/audio/MusicPlayer.js
// ---------------------------------------------------------------------------
/** A second voice under the melody: the next note of the chord, else a third down the scale. */
function below(midi, [root, quality], scale) {
    const tones = CHORD_TONES[quality].map((step) => pitchClass(root + step));
    if (tones.includes(pitchClass(midi))) {
        for (let m = midi - 3; m >= midi - 9; m--) if (tones.includes(pitchClass(m))) return m;
    }
    let m = midi;
    for (let steps = 0; steps < 2;) if (scale.includes(pitchClass(--m))) steps++;
    return m;
}

function chordAt(symbols, beat, barBeats, where) {
    const names = symbols.split(' ');
    const name = names[beat < barBeats / 2 ? 0 : names.length - 1];
    if (!CHORDS[name]) throw new Error(`${where}: unknown chord "${name}"`);
    return CHORDS[name];
}

/** Bass between E2 and F#3, chords between G3 and F#4. */
const bassRoot = (root) => (root < 7 ? 48 : 36) + root;
const bassFifth = (root) => bassRoot(root) + (root < 7 ? -5 : 7);
/** For a bass that jumps: between C2 and B2, and an octave above that. */
const bassUnder = (root) => 36 + root;
const chordRoot = (root) => (root < 7 ? 60 : 48) + root;

/** A pattern of one bar, or the one of several whose turn it is. */
const inTurn = (pattern, index) => (Array.isArray(pattern[0]?.[0]) ? pattern[index % pattern.length] : pattern);

/** Puts timed events into one bar of a channel and fills the gaps with rests. */
function fill(events, barBeats) {
    const steps = [];
    let cursor = 0;
    const rest = (until) => {
        if (until - cursor > 1e-6) steps.push({ note: 'REST', duration: until - cursor });
    };
    for (const { at, beats, ...step } of events) {
        rest(at);
        steps.push({ ...step, duration: beats });
        cursor = at + beats;
    }
    rest(barBeats);
    return steps;
}

function build(song) {
    const barBeats = BAR_BEATS[song.meter];
    const scale = SCALES[song.scale];
    const transpose = song.transpose || 0;
    const leadName = song.parts.find((part) => !part.once).lead;
    const useHarmony = song.parts.some((part) => part.harmony || part.second);
    const channels = { lead: [], bass: [], chords: [], harmony: [], drums: [] };
    const sections = [];
    let bars = 0;
    let onceBeats = 0;
    let held = null; // the last melody and harmony note, for "~"
    let lastBass = null;

    for (const part of song.parts) {
        if (part.section && sections.at(-1)?.name !== part.section) {
            sections.push({ name: part.section, startBeat: bars * barBeats });
        }
        part.bars.forEach(([symbols, melody, drums], index) => {
            const where = `${song.id}, ${part.section || 'lead-in'} bar ${index + 1}`;
            const inst = { ...(part.lead !== leadName && { inst: part.lead }), ...(part.vel && { vel: part.vel }) };
            const lead = [];
            const second = [];
            let at = 0;
            for (const { name: token, beats } of parseBar(melody, barBeats, where)) {
                const answers = token.startsWith('*');
                const name = answers ? token.slice(1) : token;
                if (name === '~') {
                    held.lead.duration += beats;
                    lead.push({ at, beats, tied: true });
                    // the second voice only holds on if it was singing
                    if (held.harmony && !part.second) {
                        held.harmony.duration += beats;
                        second.push({ at, beats, tied: true });
                    }
                } else if (name !== 'R') {
                    const midi = midiOf(name) + transpose;
                    lead.push({ at, beats, note: nameOf(midi, song.flats), ...(answers ? { inst: part.answer } : inst) });
                    if (part.harmony) {
                        const under = below(midi, chordAt(symbols, at, barBeats, where), scale);
                        second.push({ at, beats, note: nameOf(under, song.flats) });
                    }
                }
                at += beats;
            }

            if (part.second) {
                let on = 0;
                for (const { name, beats } of parseBar(part.second[index], barBeats, `${where}, second voice`)) {
                    if (name === '~') {
                        held.harmony.duration += beats;
                        second.push({ at: on, beats, tied: true });
                    } else if (name !== 'R') second.push({ at: on, beats, note: nameOf(midiOf(name) + transpose, song.flats), ...(part.secondInst && { inst: part.secondInst }) });
                    on += beats;
                }
            }

            // A held note lives in an earlier bar, so this bar of the channel starts later.
            const emit = (events) => {
                const tied = events.filter((e) => e.tied).reduce((sum, e) => sum + e.beats, 0);
                const own = events.filter((e) => !e.tied).map((e) => ({ ...e, at: e.at - tied }));
                return fill(own, barBeats - tied);
            };
            const leadSteps = emit(lead);
            const harmonySteps = emit(second);
            channels.lead.push(leadSteps);
            channels.harmony.push(harmonySteps);
            const lastNote = (steps) => [...steps].reverse().find((s) => s.note !== 'REST');
            held = {
                lead: lastNote(leadSteps) || held?.lead,
                harmony: lastNote(harmonySteps) || (second.some((e) => e.tied) ? held.harmony : null)
            };

            const bass = [];
            const chords = [];
            for (const [beat, beats, what] of inTurn(COMPING[part.comping || song.meter], index)) {
                const [chord, quality, arp = quality, root = chord] = chordAt(symbols, beat, barBeats, where);
                if (what === 'chord') {
                    chords.push({ at: beat, beats, note: nameOf(chordRoot(chord), song.flats), arp });
                    continue;
                }
                // A fifth only alternates with the root of the same chord; in waltz time it
                // takes every other bar.
                const sameChord = lastBass === root;
                const fifth = sameChord && (what === 'fifth' || (song.meter === '3/4' && index % 2 === 1));
                const jumps = { under: bassUnder(root), over: bassUnder(root) + 12 }[what];
                bass.push({ at: beat, beats, note: nameOf(jumps ?? (fifth ? bassFifth(root) : bassRoot(root)), song.flats) });
                lastBass = root;
            }
            channels.bass.push(fill(bass, barBeats));
            channels.chords.push(fill(chords, barBeats));

            const patterns = [part.drums].flat();
            const beatName = drums || patterns[index % patterns.length];
            const pattern = DRUMS[beatName];
            if (!pattern) throw new Error(`${where}: unknown drums "${beatName}"`);
            channels.drums.push(fill(pattern.map(([beat, name], i) => ({
                at: beat,
                beats: (pattern[i + 1]?.[0] ?? barBeats) - beat,
                note: DRUM_NOTES[name],
                inst: name
            })), barBeats));
        });
        bars += part.bars.length;
        if (part.once) onceBeats += part.bars.length * barBeats;
    }

    const mix = { ...MIX, ...song.mix };
    const channel = (instrument, volume, track) => ({ instrument, volume, track });
    const chorus = sections.find((section) => section.name === 'CHORUS');
    const header = {
        id: song.id,
        title: song.title,
        tempo_bpm: song.bpm,
        meter: song.meter,
        swing: song.swing || 0,
        loop: song.loop ?? true,
        loop_start_beat: onceBeats,
        total_beats: bars * barBeats,
        gain: song.gain,
        ...(song.accelerando && { accelerando: song.accelerando }),
        ...(song.drone && { drone: { from_beat: chorus.startBeat, notes: song.drone } }),
        chorus_start_beat: chorus.startBeat - (song.pickup || 0),
        ...(song.ym && { ym: song.ym }),
        sections
    };
    return {
        header,
        channels: {
            channel_A: channel(leadName, mix.lead, channels.lead),
            channel_B: channel('bass', mix.bass, channels.bass),
            channel_C: channel(song.chords, mix.chords, channels.chords),
            ...(useHarmony && { channel_D: channel(song.harmony, mix.harmony, channels.harmony) }),
            noise_drums: channel('shaker', mix.drums, channels.drums)
        }
    };
}

/** One bar per line, so that a diff shows which bar changed. */
function format({ header, channels }) {
    const value = (v) => JSON.stringify(v);
    const step = (s) => `{ ${Object.entries(s).map(([k, v]) => `${value(k)}: ${value(v)}`).join(', ')} }`;
    const head = Object.entries(header).map(([k, v]) => `  ${value(k)}: ${value(v)}`).join(',\n');
    const body = Object.entries(channels).map(([name, { instrument, volume, track }]) => {
        const lines = track.filter((bar) => bar.length).map((bar) => `        ${bar.map(step).join(', ')}`);
        return `    ${value(name)}: {\n      "instrument": ${value(instrument)},\n      "volume": ${volume},\n`
            + `      "track": [\n${lines.join(',\n')}\n      ]\n    }`;
    }).join(',\n');
    return `{\n${head},\n  "ym2149_channels": {\n${body}\n  }\n}\n`;
}

for (const song of SONGS) {
    const track = build(song);
    fs.writeFileSync(path.join(ROOT, song.file), format(track));
    const { total_beats: beats, tempo_bpm: bpm } = track.header;
    console.log(`${song.file.padEnd(44)} ${song.title.padEnd(30)} ${((beats * 60) / bpm).toFixed(1)} s`);
}
