// What each judge is doing at a given moment: thinking, holding up the card, reacting to
// it. Pure functions, time in and pose out; nothing here draws or makes a sound.
//
// Times are seconds since the judging screen appeared; `age` counts from the moment a
// judge's card went up, `after` from the moment it was put down on the desk.

/** When each card goes up, if nobody taps the screen, and when the total shows. */
export const REVEAL_AT = [1.2, 2.4, 3.6];
export const FINAL_AT = 4.4;
/** Seconds a card stays in the hand before it goes onto the desk. */
export const HOLD = 1.1;
/** Each judge has two ways of thinking it over. */
export const VARIANTS = 2;

/** How much a judge liked what they gave: the reaction goes with it. */
export function levelOf(score) {
    if (score >= 9.5) return 'wild';
    if (score >= 8) return 'happy';
    if (score >= 5) return 'fair';
    return score >= 3.5 ? 'poor' : 'awful';
}

const beat = (time, every) => Math.floor(time / every);
const flip = (time, every) => beat(time, every) % 2 === 1;
/** 0..1 in thirds, so that an arm has only a few pictures on its way. */
const third = (t) => Math.round(Math.max(0, Math.min(1, t)) * 3) / 3;
const shake = (time) => [[0, -1, 0, 1][beat(time, 0.11) % 4], 0];

/** An arm on its way from one position to another, `elapsed` seconds after setting off. */
function move(side, from, to, elapsed, duration = 0.18) {
    const t = third(elapsed / duration);
    return t >= 1 || from === to ? { [side]: to } : { [side]: to, [`${side}From`]: from, [`${side}T`]: t };
}

const think = {
    clara: [
        // taps her pen on the clipboard and looks up
        (time) => {
            const tapping = time % 1.1 < 0.6;
            return {
                ...move('left', 'rest', tapping && flip(time, 0.11) ? 'penTap' : 'pen', time),
                ...move('right', 'rest', 'hold', time),
                eyes: tapping ? 'open' : 'half',
                gaze: tapping ? 'u' : 'r',
                brows: 'one',
                mouth: 'closed'
            };
        },
        // a finger on her chin, eyes wandering
        (time) => ({
            ...move('left', 'rest', 'chin', time, 0.25),
            gaze: flip(time, 0.45) ? 'r' : 'l',
            brows: 'one',
            mouth: time % 1.2 > 0.8 ? 'oh' : 'closed',
            head: [flip(time, 0.9) ? 1 : 0, 0]
        })
    ],
    dieter: [
        // strokes his beard
        (time) => ({
            ...(time < 0.25
                ? move('left', 'rest', 'stroke', time, 0.25)
                : move('left', flip(time, 0.34) ? 'stroke' : 'strokeLow',
                    flip(time, 0.34) ? 'strokeLow' : 'stroke', time % 0.34, 0.34)),
            gaze: 'u',
            brows: 'one',
            mouth: 'closed'
        }),
        // takes a good swig first, then wipes the foam off
        (time) => {
            const pose = { eyes: 'open', brows: 'flat', mouth: 'closed' };
            if (time < 0.25) Object.assign(pose, move('right', 'rest', 'lift', time, 0.25));
            else if (time < 0.45) Object.assign(pose, move('right', 'lift', 'drink', time - 0.25, 0.2));
            else if (time < 1.35) Object.assign(pose, { right: 'drink', eyes: 'closed', brows: 'up', head: [0, -1] });
            else if (time < 1.55) Object.assign(pose, move('right', 'drink', 'lift', time - 1.35, 0.2), { foam: true });
            else {
                Object.assign(pose, move('right', 'lift', 'rest', time - 1.55), { eyes: 'happy', mouth: 'smile' });
                pose.foam = time < 2.15;
                if (time >= 1.9) Object.assign(pose, move('left', 'rest', 'wipe', time - 1.9, 0.15));
            }
            return pose;
        }
    ],
    svetlana: [
        // inspects her nails
        (time) => {
            const looking = time % 1.5 < 1.05;
            return {
                ...move('left', 'rest', 'nails', time, 0.25),
                eyes: looking ? 'half' : 'open',
                gaze: looking ? 'l' : 'c',
                brows: 'one',
                mouth: 'closed',
                head: [looking ? -1 : 0, 0]
            };
        },
        // fans herself
        (time) => ({
            ...(time < 0.2
                ? move('right', 'rest', 'fanA', time, 0.2)
                : { right: flip(time, 0.16) ? 'fanB' : 'fanA' }),
            eyes: 'half',
            gaze: 'r',
            mouth: 'closed',
            sway: flip(time, 0.64) ? 1 : 0,
            swing: flip(time, 0.16) ? 1 : 0
        })
    ]
};

// The face that goes with the card
const FACES = {
    clara: {
        wild: { eyes: 'happy', mouth: 'laugh', brows: 'up' },
        happy: { mouth: 'grin', brows: 'up' },
        fair: { mouth: 'smile' },
        poor: { mouth: 'closed', brows: 'sad' },
        awful: { mouth: 'frown', brows: 'angry' }
    },
    dieter: {
        wild: { eyes: 'happy', mouth: 'laugh', brows: 'up' },
        happy: { mouth: 'smile', brows: 'up' },
        fair: { mouth: 'closed' },
        poor: { mouth: 'frown', brows: 'sad' },
        awful: { eyes: 'half', mouth: 'frown', brows: 'angry' }
    },
    svetlana: {
        wild: { eyes: 'wink', mouth: 'kiss', brows: 'up' },
        happy: { mouth: 'smile', brows: 'up' },
        fair: { mouth: 'closed' },
        poor: { eyes: 'half', mouth: 'closed', brows: 'one' },
        awful: { eyes: 'closed', mouth: 'frown', brows: 'angry' }
    }
};

// The arm that holds up the card, and what a trick makes of the other one
const CARD_ARM = { clara: 'left', dieter: 'left', svetlana: 'right' };

const TRICK_HOLD = {
    dieter: { regular: { right: 'toast', eyes: 'happy', mouth: 'laugh', brows: 'up' } },
    clara: { fart: { right: 'nose', eyes: 'closed', mouth: 'frown', brows: 'sad' } },
    svetlana: {
        charmer: { left: 'cheek', eyes: 'happy', mouth: 'smile', brows: 'up' },
        yodel: { left: 'ear', eyes: 'closed', mouth: 'frown', brows: 'sad' }
    }
};

// A trick that reaches a judge wins over what the score would have done
const TRICK_REACT = {
    // Dieter's drinking buddy: Prost, again and again
    regular: (after) => ({
        ...move('right', flip(after, 0.35) ? 'toast' : 'lift', flip(after, 0.35) ? 'lift' : 'toast', after % 0.35, 0.2),
        left: 'thumb',
        eyes: 'happy',
        mouth: 'laugh',
        brows: 'up'
    }),
    // Svetlana melts
    charmer: (after) => ({
        ...move('left', 'rest', 'cheek', after, 0.2),
        eyes: after % 1.4 < 0.9 ? 'happy' : 'wink',
        mouth: 'smile',
        brows: 'up',
        head: [1, 0],
        swing: flip(after, 0.5) ? 1 : 0
    }),
    // Clara holds her nose
    fart: (after) => ({
        ...move('left', 'card', 'nose', after, 0.2),
        eyes: after % 1.6 < 1.3 ? 'closed' : 'half',
        mouth: 'frown',
        brows: 'sad',
        head: [-1, 0]
    }),
    // Svetlana covers her ears
    yodel: (after) => ({
        ...move('left', 'ear', 'ear', after),
        ...move('right', 'card', 'ear', after, 0.2),
        eyes: 'closed',
        mouth: 'frown',
        brows: 'sad',
        head: shake(after)
    })
};

const react = {
    clara: {
        wild: (after) => ({
            ...move('left', 'card', 'cheer', after),
            ...move('right', 'rest', 'cheer', after),
            lift: [0, 2, 4, 2][beat(after, 0.09) % 4],
            sway: [0, 1, 0, -1][beat(after, 0.18) % 4],
            eyes: 'happy',
            mouth: 'laugh',
            brows: 'up'
        }),
        happy: (after) => ({
            ...move('left', 'card', 'thumb', after),
            eyes: after > 0.4 && after < 0.75 ? 'wink' : 'open',
            mouth: 'grin',
            brows: 'up',
            head: [0, after < 0.8 && flip(after, 0.2) ? 1 : 0]
        }),
        // writes the time down
        fair: (after) => ({
            ...move('left', 'card', after % 1.6 < 1.0 && flip(after, 0.11) ? 'penTap' : 'pen', after),
            ...move('right', 'rest', 'hold', after),
            eyes: after % 1.6 < 1.0 ? 'half' : 'open',
            gaze: after % 1.6 < 1.0 ? 'r' : 'c',
            mouth: 'smile'
        }),
        poor: (after) => ({
            ...move('left', 'card', 'rest', after),
            head: after < 1 ? shake(after) : [0, 0],
            mouth: 'frown',
            brows: 'angry'
        }),
        awful: (after) => ({
            ...move('left', 'card', 'face', after, 0.25),
            eyes: 'closed',
            mouth: 'frown',
            brows: 'sad',
            head: [0, 2]
        })
    },
    dieter: {
        wild: (after) => ({
            ...move('left', 'card', 'fist', after),
            ...(after < 0.2
                ? move('right', 'rest', 'cheer', after, 0.2)
                : { right: flip(after, 0.18) ? 'toast' : 'cheer' }),
            eyes: 'happy',
            mouth: 'laugh',
            brows: 'up'
        }),
        // Prost, then down the hatch
        happy: (after) => {
            const t = after % 2.6;
            const pose = { ...move('left', 'card', 'rest', after), eyes: 'happy', mouth: 'smile', brows: 'up' };
            if (t < 0.9) Object.assign(pose, move('right', 'rest', 'toast', t, 0.2));
            else if (t < 1.2) Object.assign(pose, move('right', 'toast', 'drink', t - 0.9, 0.2));
            else if (t < 1.9) Object.assign(pose, { right: 'drink', eyes: 'closed' });
            else Object.assign(pose, move('right', 'drink', 'rest', t - 1.9, 0.25), { mouth: 'grin', foam: t < 2.4 });
            return pose;
        },
        fair: (after) => ({
            ...move('left', 'card', flip(after, 0.5) ? 'strokeLow' : 'stroke', after),
            mouth: 'closed',
            head: [0, after < 0.8 && flip(after, 0.2) ? 1 : 0]
        }),
        poor: (after) => ({
            ...move('left', 'card', 'rest', after),
            head: after < 1 ? shake(after) : [0, 0],
            mouth: 'frown',
            brows: 'sad'
        }),
        // sinks down behind the desk
        awful: (after) => ({
            ...move('left', 'card', 'rest', after),
            sink: Math.min(14, beat(after, 0.05)),
            eyes: 'closed',
            mouth: 'frown',
            brows: 'sad'
        })
    },
    svetlana: {
        // blows a kiss, and another one
        wild: (after) => {
            const t = after % 1.6;
            const pose = { swing: flip(after, 0.4) ? 1 : 0, ...move('right', 'card', 'rest', after) };
            if (t < 0.45) Object.assign(pose, move('left', 'rest', 'lips', t), { eyes: 'closed', mouth: 'kiss' });
            else if (t < 1.15) {
                Object.assign(pose, move('left', 'lips', 'throwKiss', t - 0.45), { eyes: 'wink', mouth: 'smile', brows: 'up' });
            } else Object.assign(pose, move('left', 'throwKiss', 'rest', t - 1.15), { mouth: 'grin' });
            return pose;
        },
        happy: (after) => ({
            ...move('right', 'card', 'rest', after),
            ...move('left', 'rest', 'cheek', after, 0.2),
            eyes: after % 1.8 > 0.4 && after % 1.8 < 0.8 ? 'wink' : 'open',
            mouth: 'smile',
            brows: 'up',
            swing: flip(after, 0.45) ? 1 : 0
        }),
        // a shrug, then back to the nails
        fair: (after) => (after < 0.9
            ? {
                ...move('right', 'card', 'shrug', after),
                ...move('left', 'rest', 'shrug', after),
                mouth: 'closed',
                brows: 'up',
                head: [1, 0]
            }
            : {
                ...move('right', 'shrug', 'rest', after - 0.9),
                ...move('left', 'shrug', 'nails', after - 0.9),
                eyes: 'half',
                gaze: 'l',
                mouth: 'closed'
            }),
        // hides behind her fan
        poor: (after) => ({
            ...move('right', 'card', 'hide', after),
            eyes: 'half',
            gaze: 'r',
            brows: 'angry',
            mouth: 'closed'
        }),
        // faints, the way a diva does
        awful: (after) => ({
            ...move('right', 'card', 'rest', after),
            ...move('left', 'rest', 'brow', after, 0.3),
            eyes: 'closed',
            mouth: 'oh',
            brows: 'sad',
            head: after > 0.3 ? [-2, 2] : [0, 0],
            sway: -1
        })
    }
};

/** The little things that fly about a booth, in the judge's own 72 x 72 picture. */
function effects(id, time, age, level, trick) {
    const fx = [];
    if (age < 0) { // ". . ." while the jury is out
        const x = id === 'dieter' ? 62 : 3;
        for (let i = 0; i < beat(time, 0.3) % 4; i++) fx.push({ kind: 'dot', x: x + i * 3, y: 6 });
        return fx;
    }
    const after = age - HOLD;
    if (after < 0 || TRICK_REACT[trick]) return fx;
    if (id === 'dieter' && level === 'wild') {
        for (let i = 0; i < 4; i++) {
            const t = (after * 2 + i / 4) % 1;
            fx.push({ kind: 'foam', x: 53 + (i - 2) * 5 + Math.round((i - 1.5) * t * 6), y: 12 - Math.round(t * 14 - t * t * 16) });
        }
    }
    if (id === 'svetlana' && level === 'wild') {
        const t = (after % 1.6) - 0.55;
        if (t > 0) fx.push({ kind: 'heart', x: Math.round(8 - t * 6 + Math.sin(t * 9) * 3), y: Math.round(24 - t * 24) });
    }
    if (id === 'clara' && level === 'poor') fx.push({ kind: 'sweat', x: 50, y: 20 + (beat(after, 0.08) % 10) });
    return fx;
}

const SEED = { clara: 0, dieter: 1.3, svetlana: 2.2 };

/**
 * One judge at one moment.
 *
 * @param {object} judge {id, score, trick} from ScoringScreen.evaluate
 * @param {number} time
 * @param {number|null} revealedAt  when the card went up, null while it is still hidden
 * @param {number} variant          which way of thinking
 * @returns {{pose: object, fx: object[], onDesk: boolean}}
 */
export function direct(judge, time, revealedAt, variant = 0) {
    const { id, score, trick } = judge;
    const level = levelOf(score);
    const age = revealedAt === null ? -1 : time - revealedAt;
    let pose;

    if (age < 0) {
        pose = think[id][variant % VARIANTS](time);
    } else if (age < HOLD) {
        // the card goes up, from wherever the arm was while thinking
        const before = think[id][variant % VARIANTS](revealedAt);
        const [side, other] = CARD_ARM[id] === 'left' ? ['left', 'right'] : ['right', 'left'];
        pose = {
            ...move(side, before[side] ?? 'rest', 'card', age),
            ...move(other, before[other] ?? 'rest', 'rest', age),
            card: age >= 0.06,
            ...FACES[id][level],
            ...TRICK_HOLD[id]?.[trick]
        };
    } else {
        pose = (TRICK_REACT[trick] ?? react[id][level])(age - HOLD);
    }

    // they breathe, blink, and move their lips while their words are on the screen
    const clock = time + SEED[id];
    if (!pose.lift) pose.bob = beat(clock, 0.9) % 2;
    if ((pose.eyes === undefined || pose.eyes === 'open' || pose.eyes === 'half') && clock % 3.1 < 0.12) {
        pose.eyes = 'closed';
    }
    if (age > 0.2 && age < 1.3 && pose.mouth !== 'kiss' && flip(time, 0.13)) pose.mouth = 'talk';

    return { pose, fx: effects(id, time, age, level, trick), onDesk: age >= HOLD };
}

/**
 * What can be heard while a judge thinks: [{at, sound}], `sound` naming a function in
 * sounds.js.
 */
export function thinkingCues(id, variant = 0) {
    const cues = {
        clara: [
            [{ at: 0.2, sound: 'ticks' }],
            [{ at: 0.3, sound: 'hmmClara' }]
        ],
        dieter: [
            [{ at: 0.9, sound: 'hmmDieter' }],
            [{ at: 0.55, sound: 'gulps' }, { at: 1.6, sound: 'aah' }]
        ],
        svetlana: [
            [{ at: 2.6, sound: 'hmmSvetlana' }],
            [{ at: 1.9, sound: 'whoosh' }, { at: 2.7, sound: 'hmmSvetlana' }]
        ]
    };
    return cues[id][variant % VARIANTS];
}
