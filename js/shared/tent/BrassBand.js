/**
 * The brass band at the back of the stage, with its conductor. It plays what really sounds:
 * the tuba moves with the bass, the trombone with the offbeat chords, the drummer hits when
 * the drums do, and whoever has the melody lifts the instrument. MusicPlayer.getNotes()
 * says who that is. The drum roll and the Tusch at the keg are sound effects, so the
 * ceremony cues those itself with roll() and tusch().
 */
import { inLight, litPainted } from '../../render/light.js';
import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { HEADS } from './schunkelSprites.js';
import { swayOffset } from './sway.js';
import { coloursOf, stamp } from './pixelMaps.js';

const LEFT = 160;
const RIGHT = 272;
const TOP = 60;
const FRONT_Y = 101; // where the front row sits
const BACK_Y = 88;
const BEATS_PER_BAR = { '2/4': 2, '3/4': 3, '4/4': 4, '6/8': 3 };
const PUT_DOWN_AFTER = 1.2; // seconds of silence until an instrument goes to the lap

/** When the chords of the Tusch sound (IntroAnimation.playBierzeltTusch): [start, length] in s. */
const TUSCH = [[0, 0.11], [0.14, 0.22], [0.42, 0.11], [0.56, 0.22], [0.86, 0.65]];
const TUSCH_END = 1.6;
const LOWERED = 0.1;        // s after the last chord of a shorter one

const UNIFORM = {
    v: [5, 0, 1], l: [3, 1, 0], s: [7, 7, 6], t: [0, 3, 1], T: [5, 4, 0],
    o: [7, 5, 0], O: [7, 7, 3], d: [4, 2, 0], n: [6, 6, 7], N: [1, 1, 2]
};
const PLAYERS = [
    { part: 'tuba', x: 164, y: BACK_Y, head: 'hat', h: [3, 1, 0] },
    { part: 'trombone', x: 184, y: BACK_Y, head: 'bald', h: [6, 6, 6] },
    { part: 'horn', x: 204, y: BACK_Y, head: 'hat', h: [5, 2, 0] },
    { part: 'drums', x: 224, y: BACK_Y, head: 'short', h: [2, 1, 0] },
    { part: 'trumpet', x: 252, y: BACK_Y, head: 'hat', h: [6, 4, 1] },
    { part: 'accordion', x: 165, y: FRONT_Y, head: 'hat', h: [5, 5, 5] },
    { part: 'horn', x: 184, y: FRONT_Y, head: 'hat', h: [2, 1, 0] },
    { part: 'clarinet', x: 203, y: FRONT_Y, head: 'braids', h: [7, 5, 1], H: [7, 7, 3] },
    { part: 'trumpet', x: 235, y: FRONT_Y, head: 'hat', h: [3, 1, 0] },
    { part: 'tuba', x: 253, y: FRONT_Y, head: 'hat', h: [4, 2, 0] }
];

/** The musicians in uniform; those of the back row are a shade darker. */
const dress = (players, backY) => players.map((player) => ({
    ...player, front: player.y !== backY, colours: coloursOf({ ...UNIFORM, ...player }, player.y === backY ? 1 : 0)
}));

const BODY = [
    '.kkkkkkkk.',
    'kwvvwwvvwk',
    'kwvvywvvwk',
    'kwvvwwvvwk',
    'kwvvywvvwk',
    'kwvvvvvvwk',
    'kkvvvvvvkk',
    '.kllllllk.',
    '.kllkkllk.'
];
const TUBA = [
    '.kkkkkkkk.',
    'kOOoooookk',
    'kkoodddokk',
    '.kkoooodk.',
    '..kOoodk..',
    '..kOoodk..',
    '..kOoodkk.',
    '.kooOoodok',
    'kookoodkok',
    'kofkoodkok',
    'kookffkook',
    '.koooooook',
    '..kkkkkkk.'
];
const HORN = ['kkkkkk', 'kOoook', '.kook.', 'kkOokk', 'kofook', 'kookok', '.kkkk.'];
const TRUMPET = [
    '.........kk',
    'kkkkkkkkkok',
    'OooooooooOk',
    'kkfokofkkok',
    '.kooook..kk',
    '..kkkk.....'
];
const TRUMPET_UP = [
    '.......kkk.',
    '......kOook',
    '.....kooOk.',
    '...kkoookk.',
    '..kofook...',
    'kkooofk....',
    'Ooookk.....',
    'kkkk.......'
];

const CONDUCTOR = {
    colours: coloursOf({ h: [6, 6, 6], j: [5, 0, 1], J: [3, 0, 0], l: [1, 1, 2], d: [3, 2, 0] }),
    back: [
        '..kkkkkk..', '.khhhhhhk.', 'khhhffhhhk', 'khhffffhhk', 'khhffffhhk',
        'khhhffhhhk', 'fhhhhhhhhf', 'khhhhhhhhk', '.khhhhhhk.', '..kffffk..'
    ],
    face: [
        '..kkkkkk..', '.kffffffk.', 'khffffffhk', 'khffffffhk', 'khfeffefhk',
        'fhffFFffhf', 'khhhhhhhhk', '.kffmmffk.', '.kffffffk.', '..kffffk..'
    ],
    coat: [
        '..kkkkkkkk..', '.kjjjjjjjjk.', 'kjjjjjjjjjjk', 'kjjjjjjjjjjk', 'kjjjjjjjjjjk', 'kjjjjyyjjjjk',
        '.kjjjJJjjjk.', '.kjjjJJjjjk.', '.kjjjJJjjjk.', '.kjjjJJjjjk.', '.kjjjkkjjjk.', '.kjjkllkjjk.',
        '.kllkkkkllk.', '.kllk..kllk.', '.kllk..kllk.', '.kllk..kllk.', '.kkkk..kkkk.'
    ],
    shirt: [
        '..kkkkkkkk..', '.kjjwkkwjjk.', 'kjjjwwwwjjjk', 'kjjjjwwjjjjk', 'kjjjjyyjjjjk', 'kjjjjwwjjjjk',
        '.kjjjyyjjjk.', '.kjjjjjjjjk.', '.kjjkkkkjjk.', '.kjkllllkjk.', '.kkllllllkk.', '.kllkkkkllk.',
        '.kllk..kllk.', '.kllk..kllk.', '.kllk..kllk.', '.kllk..kllk.', '.kkkk..kkkk.'
    ]
};

/** Where the right hand is on each beat, from the shoulder: down, (out,) up. */
const STROKES = { 2: [[3, 6], [5, -8]], 3: [[3, 6], [8, -1], [5, -8]], 4: [[3, 6], [1, 2], [8, -1], [5, -8]] };

/** The conducting hand at a beat: it snaps to each point and rests there. */
export function strokeAt(beat, beatsPerBar) {
    const points = STROKES[beatsPerBar] || STROKES[2];
    const step = Math.floor(beat);
    const index = ((step % points.length) + points.length) % points.length;
    const to = points[index];
    const from = points[(index + points.length - 1) % points.length];
    const p = Math.min(1, (beat - step) * 1.8) ** 0.6;
    return [Math.round(from[0] + (to[0] - from[0]) * p), Math.round(from[1] + (to[1] - from[1]) * p)];
}

/** Which note, if any, a part of the band plays: { age, midi } or null. */
export function noteFor(part, notes) {
    if (!notes) return null;
    const { melody, second, low, drum } = notes;
    const has = (note, ...insts) => (note && insts.includes(note.inst) ? note : null);
    switch (part) {
        case 'tuba': return low?.role === 'bass' ? low : null;
        case 'trombone': return low?.role === 'stab' ? low : null;
        case 'horn': return has(second, 'horn', 'brass');
        case 'trumpet': return has(melody, 'trumpet', 'brass', 'horn');
        case 'accordion': return has(melody, 'accordion') || has(second, 'accordion');
        case 'clarinet': return melody;
        case 'drums': return drum;
        default: return null;
    }
}

export default class BrassBand {
    /**
     * Without options the whole band on its bandstand, as in the intro. `players` seats others
     * ({ part, x, y, head, h }), those at `backY` in the back row; then nothing else is drawn.
     */
    constructor(random = Math.random, { players = null, backY = BACK_Y } = {}) {
        this.random = random;
        this.players = dress(players || PLAYERS, backY);
        this.onStage = !players;
        this.reset();
    }

    reset() {
        this.time = 0;
        this.rollAge = Infinity;
        this.tuschAge = Infinity;
        this.tuschEnds = TUSCH_END;
        this.lastPlayed = this.players.map(() => -Infinity);
        this.notes = null;
        this.floating = []; // little notes rising from the band
        this.lastBeat = null;
    }

    /** One stroke of the drum roll before the keg is hit. */
    roll() { this.rollAge = 0; }

    /** `chords`: how many of the five; a short one is over sooner. */
    tusch(chords = TUSCH.length) {
        const [start, length] = TUSCH[chords - 1];
        this.tuschAge = 0;
        this.tuschEnds = chords < TUSCH.length ? start + length + LOWERED : TUSCH_END;
    }

    /** notes: MusicPlayer.getNotes(), or null while no music plays. */
    update(dt, { notes = null, beat = null } = {}) {
        this.time += dt;
        this.rollAge += dt;
        this.tuschAge += dt;
        this.notes = notes || this.cued();
        this.players.forEach(({ part }, i) => {
            if (noteFor(part, this.notes)) this.lastPlayed[i] = this.time;
        });

        this.floating = this.floating.filter((n) => (n.age += dt) < 1.6);
        const now = beat === null ? null : Math.floor(beat);
        if (now !== null && now !== this.lastBeat && this.random() < 0.45) {
            const sounding = this.players.filter(({ part }) => part !== 'drums' && noteFor(part, this.notes));
            const player = sounding[Math.floor(this.random() * sounding.length)];
            if (player && this.floating.length < 6) {
                this.floating.push({ x: player.x + 8, y: player.y - 20, age: 0, gold: this.random() < 0.5 });
            }
        }
        this.lastBeat = now;
    }

    /** The notes of the drum roll and the Tusch, which are not part of a song. */
    cued() {
        if (this.tuschAge < this.tuschEnds) {
            const chord = TUSCH.find(([start, length]) => this.tuschAge >= start && this.tuschAge < start + length);
            if (!chord) return null;
            const note = { age: this.tuschAge - chord[0], midi: 65 };
            return {
                melody: { ...note, inst: 'trumpet' }, second: { ...note, inst: 'horn' },
                low: { ...note, role: 'bass' }, drum: { ...note, inst: 'kick' }
            };
        }
        return this.rollAge < 0.2 ? { drum: { inst: 'snare', age: this.rollAge } } : null;
    }

    /**
     * beat: position in the music or null; meter: its time signature. swaying: the band
     * sways along. ready: the conductor holds everybody's breath (drum roll). backdrop: other light for what
     * is behind them (render/light.js), so that whoever stands in front of it can be seen. players: only these, if some have gone home.
     */
    draw(ctx, { beat = null, meter = '3/4', swaying = false, ready = false, backdrop = null, players = this.players } = {}) {
        if (this.onStage && typeof document !== 'undefined') inLight(ctx, backdrop, () => ctx.drawImage(theStage(), LEFT - 2, TOP - 4));
        const perBar = BEATS_PER_BAR[meter] || 4;

        this.players.forEach((player, i) => {
            if (!players.includes(player)) return;
            const lean = swaying && beat !== null ? swayOffset(beat, 1, player.front ? 0 : Math.PI) : 0;
            const active = this.time - this.lastPlayed[i] < PUT_DOWN_AFTER;
            const bellsUp = active && beat !== null && Math.floor(beat / perBar) % 4 === 3;
            this.drawPlayer(ctx, player, noteFor(player.part, this.notes), { lean, active, bellsUp });
        });
        if (this.onStage) this.drawConductor(ctx, { beat, perBar, ready });

        for (const n of this.floating) {
            const x = Math.round(n.x + Math.sin(n.age * 5) * 2);
            const y = Math.round(n.y - n.age * 12);
            ctx.fillStyle = '#000000';
            ctx.fillRect(x - 1, y + 2, 4, 4);
            ctx.fillRect(x + 1, y - 2, 4, 7);
            ctx.fillStyle = rgb(n.gold ? [7, 6, 1] : [7, 7, 7]);
            ctx.fillRect(x, y + 3, 2, 2);
            ctx.fillRect(x + 2, y - 1, 1, 6);
            ctx.fillRect(x + 3, y, 1, 2);
        }
    }

    drawPlayer(ctx, { part, x, y, head, colours }, note, { lean, active, bellsUp }) {
        const px = (key, left, top, width, height) => {
            ctx.fillStyle = colours[key];
            ctx.fillRect(left, top, width, height);
        };
        const attack = note && note.age < 0.09 ? 1 : 0;
        const bodyY = y - BODY.length;
        const headX = x + lean;
        const headY = bodyY - 9 + (part === 'drums' ? attack : 0);
        const mouthY = headY + 8;
        stamp(ctx, BODY, x, bodyY, colours);
        stamp(ctx, HEADS.big[head], headX, headY, colours);
        if (note && !['drums', 'accordion'].includes(part)) { // puffed cheeks
            px('c', headX + 2, headY + 7, 1, 2);
            px('c', headX + 7, headY + 7, 1, 2);
        }

        if (part === 'tuba') {
            stamp(ctx, TUBA, x + 4 + lean, bodyY - 6 + (active ? 0 : 2) - attack, colours);
        } else if (part === 'horn') {
            stamp(ctx, HORN, x + 6 + lean, active ? mouthY - 3 - attack : bodyY + 3, colours);
        } else if (part === 'trumpet') {
            if (!active) {
                stamp(ctx, TRUMPET_UP, x + 2, bodyY + 1, colours);
            } else if (bellsUp) {
                stamp(ctx, TRUMPET_UP, headX + 6, mouthY - 6 - attack, colours);
            } else {
                stamp(ctx, TRUMPET, headX + 6, mouthY - 2 - attack, colours);
            }
        } else if (part === 'trombone') {
            const top = active ? mouthY : bodyY + 3;
            const slide = active ? 7 + (note ? ((note.midi * 5) % 7) : 3) : 6;
            px('k', headX - 4, top - 3, 4, 6); // bell over the shoulder
            px('o', headX - 3, top - 2, 2, 4);
            px('O', headX - 3, top - 2, 1, 4);
            px('k', headX + 5, top - 1, slide + 2, 5);
            px('o', headX + 5, top, slide + 1, 1);
            px('d', headX + 5, top + 2, slide + 1, 1);
            px('O', headX + 5 + slide, top, 1, 3);
            px('f', headX + 3 + slide, top + 1, 2, 2);
        } else if (part === 'clarinet') {
            const top = active ? mouthY + 1 - attack : bodyY + 3;
            for (let i = 0; i < 8; i++) {
                px('k', headX + 4 + (i >> 1), top + i, 3, 1);
                px('N', headX + 5 + (i >> 1), top + i, 1, 1);
            }
            px('n', headX + 6, top + 2, 1, 1);
            px('n', headX + 7, top + 5, 1, 1);
            px('k', headX + 7, top + 8, 5, 1);
            px('f', headX + 4 + attack, top + 3, 2, 1);
            px('f', headX + 7, top + 6 - attack, 2, 1);
        } else if (part === 'accordion') {
            const pull = active ? Math.round(2 + 2 * Math.sin(this.time * 6)) : 0;
            const left = x - pull;
            const width = 11 + pull * 2;
            px('k', left - 1, bodyY + 1, width + 2, 8);
            px('c', left, bodyY + 2, 3, 6);
            px('c', left + width - 3, bodyY + 2, 3, 6);
            for (let i = 3; i < width - 3; i++) px(i % 2 ? 'w' : 'm', left + i, bodyY + 2, 1, 6);
            for (let i = 0; i < 3; i++) px('w', left + width - 2, bodyY + 2 + i * 2, 2, 1);
            px('f', left - 1, bodyY + 4, 1, 3);
            px('f', left + width, bodyY + 4 - attack, 1, 3);
        } else {
            this.drawDrums(px, note, x, bodyY);
        }
    }

    drawDrums(px, note, x, bodyY) {
        const age = note ? note.age : Infinity;
        const big = age < 0.12 && ['kick', 'gong'].includes(note.inst);
        const small = age < 0.05 && !big;
        // the snare in front, the cymbal beside it
        px('k', x - 2, bodyY + 3, 10, 7);
        px('w', x - 1, bodyY + 4, 8, 1);
        px('c', x - 1, bodyY + 5, 8, 3);
        px('y', x - 1, bodyY + 8, 8, 1);
        const shiver = big ? 1 : 0;
        px('d', x + 24, bodyY - 5, 1, 14);
        px('O', x + 20, bodyY - 6 - shiver, 5, 1);
        px('o', x + 24, bodyY - 6 + shiver, 5, 1);
        // the big drum with blue and white lozenges
        const top = bodyY - 3;
        px('k', x + 10, top + 1, 14, 11);
        px('k', x + 12, top - 1, 10, 15);
        px(big ? 'O' : 'w', x + 11, top + 2, 12, 9);
        px(big ? 'O' : 'w', x + 13, top, 8, 13);
        px('c', x + 14, top + 3, 6, 5);
        px('w', x + 16, top + 3, 2, 5); // a red cross-band
        // sticks: one always up, the other on the skin
        const left = small || (age < 0.2 && Math.floor(this.time * 20) % 2);
        px('d', x, bodyY + (left ? 0 : -4), 1, 5);
        px('f', x, bodyY + (left ? 0 : -4), 2, 2);
        px('d', x + 5, bodyY + (small ? -3 : 0), 1, 4);
        px('d', x + 8, bodyY + (big ? 0 : -5), 3, 1);
        px('f', x + 7, bodyY + (big ? 0 : -5), 2, 2);
        px('w', x + 11, bodyY - 1 + (big ? 0 : -5), 3, 3);
    }

    drawConductor(ctx, { beat, perBar, ready }) {
        const x = 217;
        const y = 90;
        const { colours, back, face, coat, shirt } = CONDUCTOR;
        const px = (key, left, top, width = 1, height = 1) => {
            ctx.fillStyle = colours[key];
            ctx.fillRect(Math.round(left), Math.round(top), width, height);
        };
        // now and then he turns round and conducts the tent instead
        const turned = beat !== null && Math.floor(beat / perBar) % 16 >= 12;

        let hand = [1, 8];
        if (this.tuschAge < this.tuschEnds) hand = this.cued() ? [7, 1] : [6, -8];
        else if (beat !== null) hand = strokeAt(beat, perBar);
        else if (ready) hand = [6, -7 + (Math.floor(this.time * 14) % 2)];
        const nod = beat !== null && beat % perBar < 0.3 ? 1 : 0;

        px('k', x - 2, y + 25, 16, 4); // his box
        px('d', x - 1, y + 26, 14, 2);
        stamp(ctx, turned ? shirt : coat, x, y + 9, colours);
        stamp(ctx, turned ? face : back, x + 1, y + nod, colours);

        for (const side of [1, -1]) {
            const shoulder = [side > 0 ? x + 9 : x + 1, y + 11];
            const reach = [shoulder[0] + side * hand[0], shoulder[1] + hand[1]];
            for (const [key, size] of [['k', 4], ['j', 2]]) {
                for (let i = 0; i <= 10; i++) {
                    const bend = Math.sin((i / 10) * Math.PI) * 1.5; // the elbow
                    px(key,
                        shoulder[0] + ((reach[0] - shoulder[0]) * i) / 10 + side * bend - (size - 2) / 2,
                        shoulder[1] + ((reach[1] - shoulder[1]) * i) / 10 + bend - (size - 2) / 2,
                        size, size);
                }
            }
            px('w', reach[0], reach[1], 2, 2);
            if (side === (turned ? -1 : 1)) { // the baton
                for (let i = 1; i <= 7; i++) px('p', reach[0] + side * i * 0.6 + 1, reach[1] - i);
            }
        }
    }
}

/** Backdrop, risers and the blue and white front of the bandstand. */
const theStage = litPainted(RIGHT - LEFT + 4, 64, (ctx) => {
    ctx.translate(2 - LEFT, 4 - TOP);
    const box = (colour, x, y, w, h) => {
        ctx.fillStyle = rgb(colour);
        ctx.fillRect(x, y, w, h);
    };
    const width = RIGHT - LEFT;

    // a painted view of the Alps in the evening
    box([1, 0, 0], LEFT - 2, TOP - 1, width + 4, 43);
    [[1, 1, 3], [2, 1, 3], [4, 2, 2], [5, 3, 1]].forEach((c, i) => box(c, LEFT, TOP + i * 7, width, 7));
    for (let x = LEFT; x < RIGHT; x++) {
        const peak = (centre, height, slope) => height - Math.abs(x - centre) * slope;
        const rise = Math.max(peak(180, 21, 0.8), peak(212, 25, 0.9), peak(246, 23, 0.75), peak(268, 16, 0.6), 6);
        const y = Math.round(BACK_Y - rise);
        box([2, 2, 3], x, y, 1, BACK_Y - y);
        if (rise > 14) box([5, 5, 6], x, y, 1, Math.min(4, Math.round(rise - 13) + (x % 3 === 0 ? 1 : 0)));
        const hill = 7 + Math.round(2 * Math.sin(x / 7));
        box([0, 1, 1], x, BACK_Y - hill, 1, hill);
    }

    // the riser of the back row
    box([1, 0, 0], LEFT, BACK_Y, width, FRONT_Y - BACK_Y);
    box([4, 2, 0], LEFT, BACK_Y, width, 1);
    for (let x = LEFT + 6; x < RIGHT; x += 9) box([2, 1, 0], x, BACK_Y + 1, 1, FRONT_Y - BACK_Y - 1);

    // front with lozenges
    box([0, 0, 0], LEFT - 2, FRONT_Y - 1, width + 4, 18);
    box([5, 3, 1], LEFT - 1, FRONT_Y, width + 2, 2);
    box([1, 3, 6], LEFT, FRONT_Y + 3, width, 11);
    for (let x = LEFT; x < RIGHT; x++) {
        for (let y = 0; y < 11; y++) {
            const u = (x - LEFT) % 8;
            if (Math.abs(u - 4) + Math.abs(y % 6 - 3) * 1.3 < 3.4) box([6, 6, 7], x, FRONT_Y + 3 + y, 1, 1);
        }
    }
    box([3, 1, 0], LEFT - 1, FRONT_Y + 14, width + 2, 2);

    // frame with fir twigs, and the name of the band
    box([3, 1, 0], LEFT - 2, TOP - 2, width + 4, 2);
    box([3, 1, 0], LEFT - 2, TOP, 2, FRONT_Y - TOP);
    box([3, 1, 0], RIGHT, TOP, 2, FRONT_Y - TOP);
    for (let x = LEFT - 2; x < RIGHT + 2; x++) {
        box(x % 3 ? [0, 3, 1] : [1, 5, 1], x, TOP - 3 + (x % 2), 1, 3 + ((x * 7) % 3));
        if (x % 13 === 5) box([6, 0, 1], x, TOP, 2, 2);
    }
    box([0, 0, 0], 174, TOP + 1, 84, 9);
    box([4, 2, 0], 175, TOP + 2, 82, 7);
    ctx.font = '6px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = rgb([7, 6, 3]);
    drawText(ctx, 'DIE BLECHSCHÄDEL', 216, TOP + 8);
});
