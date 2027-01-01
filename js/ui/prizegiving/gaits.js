import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { box } from '../../render/woodwork.js';

/**
 * How each of the sixteen comes in, the way the sign-up book tells it, and what they do once they stand there. Poses are
 * those of shared/fair/folk.js. `walks`: pictures one after the other, `pace` of them a second; `greets`: for a moment on
 * arrival, and again when everybody cheers; `waits`: in between; `with`: what comes along with them.
 */
const four = (name) => [0, 1, 2, 3].map((i) => `${name}_${i}`);
const two = (name) => [0, 1].map((i) => `${name}_${i}`);
const STRIDES = { walks: four('walk'), pace: 7 };
const HURRIES = { walks: four('jog'), pace: 10 };
const DREAMS = { walks: four('dream'), pace: 6, greets: four('dream'), waits: ['dream_1'] }; // in their sleep, a hand in front of them

export const GAITS = {
    sepp: { ...STRIDES, pace: 5, greets: two('hold'), with: null },                       // the chair comes along on his back
    vroni: { ...HURRIES, greets: two('clap') },                                           // she claps for the others
    xaver: { ...STRIDES, greets: two('strong') },
    resi: { ...HURRIES, greets: two('win'), with: 'bla' },
    flori: { ...STRIDES, greets: two('win'), with: 'heart' },
    zenzi: { ...STRIDES, greets: two('cheer') },
    hias: { ...STRIDES, greets: two('strong'), with: 'puff' },
    gretl: { walks: four('duck'), pace: 9, greets: two('strong'), with: 'puff' },          // she stretches as she goes
    wastl: { ...DREAMS, with: 'z' },
    toni: { ...DREAMS, with: 'z' },
    korbi: { walks: ['walk_0', 'bang_0', 'walk_2', 'bang_1'], pace: 7, greets: two('bang'), with: 'note' },
    mitzi: { walks: four('yodel'), pace: 8, greets: ['yodel_1', 'yodel_3'], with: 'snow' },
    girgl: { ...STRIDES, greets: two('win'), with: 'clover' },
    liesl: { ...STRIDES, greets: two('cheer'), with: 'clover' },
    alois: { walks: ['stitch_0', 'walk_0', 'stitch_1', 'walk_2'], pace: 4, greets: ['stand_0'], waits: ['stand_0'], looksBack: true }, // was that the bus?
    traudl: { walks: four('pinch'), pace: 12, greets: two('cheer'), with: 'heart' }
};
const GREETS = 1.1;       // s
const DIZZY = ['dizzy_0', 'dizzy_1'];
const flip = (time, pace, of = 2) => Math.floor(time * pace) % of;

/**
 * { pose, flip, dx } of somebody `since` s after they have arrived (below 0: on the way), at `time`.
 * `merry`: from now on it is not quite straight any more; `cheers`: everybody does.
 */
export function gaitAt(look, { time, since, merry = false, cheers = false }) {
    const gait = GAITS[look] ?? STRIDES;
    const { walks, pace, greets = ['cheer_0', 'cheer_1'], waits = ['stand_0', 'stand_1'] } = gait;
    if (since < 0) {
        const step = Math.floor(time * pace);
        const sways = merry ? [0, 1, 2, 1, 0, -1, -2, -1][step % 8] : 0;
        return { pose: merry && step % 8 > 5 ? DIZZY[step % 2] : walks[step % walks.length], flip: false, dx: sways };
    }
    const shows = since < GREETS || cheers;
    const pictures = shows ? greets : waits;
    return { pose: pictures[flip(time, shows ? 5 : 1.2, pictures.length)], flip: Boolean(gait.looksBack && since > 0.4 && !flip(since, 0.5)), dx: 0 };
}

const HEART = [[0, 0, 2], [3, 0, 2], [0, 1, 5], [1, 2, 3], [2, 3, 1]];
const NOTE = [[0, 4, 2], [0, 5, 2], [2, 0, 1], [2, 1, 1], [2, 2, 1], [2, 3, 1], [2, 4, 1], [3, 1, 1]];
const CLOVER = [[1, 0, 1], [3, 0, 1], [0, 1, 5], [1, 2, 3], [0, 3, 2], [3, 3, 2], [2, 4, 1]];
const PIXELS = { heart: [HEART, [7, 0, 1]], note: [NOTE, [7, 6, 1]], clover: [CLOVER, [1, 5, 1]] };
const LETTERS = { z: ['Z', [7, 7, 7]], bla: ['BLA', [7, 7, 7]] };

/** What surrounds them; (x, ground) are their feet. It stays behind when they walk. */
export function drawWhatComesWith(ctx, look, x, ground, time) {
    const kind = GAITS[look]?.with;
    if (!kind) return;
    for (const n of [0, 1]) {
        const age = (time * 0.6 + n * 0.5) % 1;
        const [px, py] = [Math.round(x - 9 - age * 9 + Math.sin(age * 7 + n * 2) * 2), Math.round(ground - 34 - age * 16)];
        if (PIXELS[kind]) {
            const [rows, colour] = PIXELS[kind];
            for (const [dx, dy, w] of rows) box(ctx, colour, px + dx, py + dy, w, 1);
        } else if (LETTERS[kind]) {
            ctx.font = '6px monospace';
            ctx.textAlign = 'left';
            ctx.fillStyle = rgb(LETTERS[kind][1]);
            drawText(ctx, LETTERS[kind][0], px - (kind === 'bla' ? 6 : 0), py + 4);
        } else if (kind === 'puff') {
            const size = 2 + Math.round(age * 3);
            for (const [grow, colour] of [[1, [1, 3, 0]], [0, age < 0.5 ? [4, 6, 1] : [3, 5, 1]]]) box(ctx, colour, px - size - grow, ground - 18 - Math.round(age * 10) - grow, size * 2 + grow * 2, size + 1 + grow * 2);
        } else if (kind === 'snow') {
            for (let i = 0; i < 3; i++) box(ctx, [7, 7, 7], px + i * 7 - 2, Math.round(ground - 40 + ((age + i * 0.3) % 1) * 34), 2, 2);
        }
    }
}
