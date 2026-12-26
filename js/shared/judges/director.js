// What each judge is doing at a given moment: thinking, holding up the card, reacting to
// it. Pure functions, time in and pose out; nothing here draws or makes a sound.
//
// Times are seconds since the judging screen appeared; `age` counts from the moment a
// judge's card went up, `after` from the moment it was put down on the desk.

/** When each card goes up, if nobody taps the screen, and when the total shows. */
export const REVEAL_AT = [1.8, 3.1, 4.6];
export const FINAL_AT = 5.7;
/**
 * The two ways to show it: in full to whoever sees the jury for the first few times, brisk later.
 * `tug`: from when to when the tent pulls the rope meanwhile (shared/tug/TugOfWar.js).
 */
export const PACES = {
    full: { cards: REVEAL_AT, total: FINAL_AT, tug: [0.5, FINAL_AT - 0.6] },
    brisk: { cards: [1.1, 1.9, 2.7], total: 3.7, tug: [0.4, 3.1] }
};
/** Seconds a card stays in the hand before it goes onto the desk. */
export const HOLD = 1.1;
/** Each judge has three ways of thinking it over. */
export const VARIANTS = 3;
/** Seconds per letter of a comment. */
export const LETTER = 0.035;
/** The puck of the high striker: 0..1 of the way after `t` 0..1 of the time, and that time. */
export const flight = (t) => 1 - (1 - Math.max(0, Math.min(1, t))) ** 2;
export const flightTime = (score) => 0.3 + score * 0.055;
/** For how long the others look over when somebody holds up a card. */
const GLANCE = 0.8;
/** Svetlana: from the hand on her brow to the floor. */
const SWOON = 0.9;
const FALL = 0.32;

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

const YAWN = 2.1;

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
        }),
        // goes through the split times, line by line
        (time) => ({
            ...move('left', 'rest', 'read', time, 0.25),
            ...move('right', 'rest', 'read', time, 0.25),
            eyes: time % 1.6 < 1.3 ? 'half' : 'wide',
            gaze: time % 1.6 < 1.3 ? ['l', 'c', 'r'][beat(time, 0.16) % 3] : 'c',
            brows: time % 1.6 < 1.3 ? 'flat' : 'up',
            mouth: 'closed',
            head: [0, time % 1.6 < 1.3 ? 1 : 0]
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
        },
        // nods off
        (time) => ({
            eyes: time < 0.4 ? 'half' : 'closed',
            brows: 'flat',
            mouth: time > 0.5 && flip(time, 0.5) ? 'oh' : 'closed',
            head: [0, Math.min(2, beat(time, 0.3)) + (time > 0.9 ? beat(time, 0.5) % 2 : 0)]
        })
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
        }),
        // yawns behind her hand
        (time) => {
            const t = time % YAWN;
            if (t < 0.3) return { ...move('left', 'rest', 'lips', t, 0.3), eyes: 'half', mouth: 'closed', brows: 'up' };
            if (t < 1.2) return { left: 'lips', eyes: 'closed', mouth: 'oh', brows: 'up', head: [0, -1] };
            return { ...move('left', 'lips', 'rest', t - 1.2, 0.3), eyes: 'half', gaze: 'r', mouth: 'closed' };
        }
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

/** Clara takes a deep breath, blows her whistle and shows a card of the other kind. */
const BOOKED = 0.9;
const book = (t, from, colour) => ({
    ...move('left', from, 'book', t),
    booking: t > 0.1 ? colour : null,
    blow: true,
    eyes: t < 0.5 ? 'closed' : 'open',
    brows: 'angry',
    head: [0, t < 0.5 && flip(t, 0.06) ? 1 : 0]
});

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
        // shakes her head, then it is yellow
        poor: (after) => (after < BOOKED
            ? { ...move('left', 'card', 'rest', after), head: shake(after), mouth: 'frown', brows: 'angry' }
            : book(after - BOOKED, 'rest', 'gold')),
        // cannot look; then she does, and it is red
        awful: (after) => (after < BOOKED
            ? { ...move('left', 'card', 'face', after, 0.25), eyes: 'closed', mouth: 'frown', brows: 'sad', head: [0, 2] }
            : book(after - BOOKED, 'face', 'red'))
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
        awful: (after) => {
            if (after >= SWOON + FALL) {
                const down = after - SWOON - FALL;
                return { fainted: true, kick: down < 0.7 && flip(down, 0.12), waft: flip(down, 0.2) };
            }
            return {
                ...move('right', 'card', 'rest', after),
                ...move('left', 'rest', 'brow', after, 0.3),
                eyes: 'closed',
                mouth: 'oh',
                brows: 'sad',
                head: after > 0.3 ? [-2, 2] : [0, 0],
                sway: -1,
                fall: after < SWOON ? 0 : 1 + beat(after - SWOON, FALL / 4)
            };
        }
    }
};

/** The little things that fly about a booth, in the judge's own 72 x 72 picture. */
function effects(id, time, age, level, trick, asleep) {
    const fx = [];
    if (age < 0 && asleep) {
        for (let i = 0; i < 2; i++) {
            const t = ((time - 0.6) / 1.4 + i / 2) % 1;
            if (time > 0.6 + i * 0.7) fx.push({ kind: 'z', x: Math.round(56 + t * 9), y: Math.round(20 - t * 14), big: t > 0.5 });
        }
        return fx;
    }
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
    if (id === 'svetlana' && level === 'awful' && after > SWOON + FALL && after < SWOON + FALL + 0.5) {
        const t = after - SWOON - FALL; // the dust she raises
        for (let i = 0; i < 6; i++) fx.push({ kind: 'dust', x: Math.round(32 + (i - 2.5) * (8 + t * 14)), y: Math.round(62 - t * 14 + (i % 2) * 4) });
    }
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
 * @param {'l'|'r'|null} glance     where a card has just gone up, if it is somebody else's
 * @returns {{pose: object, fx: object[], onDesk: boolean}}
 */
export function direct(judge, time, revealedAt, variant = 0, glance = null) {
    const { id, score, trick } = judge;
    const level = levelOf(score);
    const age = revealedAt === null ? -1 : time - revealedAt;
    const asleep = id === 'dieter' && variant % VARIANTS === 2;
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
            ...TRICK_HOLD[id]?.[trick],
            ...(asleep && age < 0.4 && { eyes: 'wide', brows: 'up', head: [0, -1] }) // who? what? oh
        };
    } else {
        pose = (TRICK_REACT[trick] ?? react[id][level])(age - HOLD);
    }

    // a look at what the others say
    if (glance && (pose.eyes === undefined || pose.eyes === 'open' || pose.eyes === 'half')) {
        Object.assign(pose, { eyes: 'open', gaze: glance });
    }
    // they breathe, blink, and move their lips while their words are on the screen
    const clock = time + SEED[id];
    if (!pose.lift && !pose.fainted) pose.bob = beat(clock, 0.9) % 2;
    if ((pose.eyes === undefined || pose.eyes === 'open' || pose.eyes === 'half') && clock % 3.1 < 0.12) {
        pose.eyes = 'closed';
    }
    if (age > 0.2 && age < 1.3 && pose.mouth !== 'kiss' && !pose.blow && flip(time, 0.13)) pose.mouth = 'talk';

    return { pose, fx: effects(id, time, age, level, trick, asleep), onDesk: age >= HOLD };
}

/** Where judge number `seat` looks: at the last card, if it was somebody else's and just went up. */
export function glanceOf(seat, reveals, time) {
    let glance = null;
    let latest = -1;
    reveals.forEach((at, other) => {
        if (other === seat || at === null || time - at < 0.12 || time - at > GLANCE || at < latest) return;
        latest = at;
        glance = other < seat ? 'l' : 'r';
    });
    return glance;
}

/**
 * What can be heard while a judge thinks: [{at, sound}], `sound` naming a function in
 * sounds.js.
 */
export function thinkingCues(id, variant = 0) {
    const cues = {
        clara: [
            [{ at: 0.2, sound: 'ticks' }],
            [{ at: 0.3, sound: 'hmmClara' }],
            [{ at: 0.3, sound: 'rustle' }]
        ],
        dieter: [
            [{ at: 2.0, sound: 'hmmDieter' }],
            [{ at: 0.55, sound: 'gulps' }, { at: 1.6, sound: 'aah' }],
            [{ at: 0.7, sound: 'snore' }, { at: 2.05, sound: 'snore' }]
        ],
        svetlana: [
            [{ at: 3.6, sound: 'hmmSvetlana' }],
            [{ at: 1.1, sound: 'whoosh' }, { at: 3.6, sound: 'hmmSvetlana' }],
            [{ at: YAWN + 0.3, sound: 'yawn' }]
        ]
    };
    return cues[id][variant % VARIANTS];
}

/** What can be heard of a reaction; `at` counts from the moment the card lies on the desk. */
export function reactionCues(id, level, trick = null) {
    if (TRICK_REACT[trick]) return [];
    const cues = {
        clara: {
            wild: [{ at: 0, sound: 'yippee' }],
            happy: [{ at: 0.1, sound: 'snap' }],
            fair: [{ at: 0.1, sound: 'ticks' }],
            poor: [{ at: 0, sound: 'tut' }, { at: BOOKED, sound: 'referee' }],
            awful: [{ at: 0.1, sound: 'slap' }, { at: BOOKED, sound: 'referee' }]
        },
        dieter: {
            wild: [{ at: 0, sound: 'hohoho' }],
            happy: [{ at: 1.15, sound: 'gulps' }, { at: 1.95, sound: 'aah' }],
            fair: [{ at: 0.2, sound: 'hmmDieter' }],
            poor: [{ at: 0.1, sound: 'grumble' }],
            awful: [{ at: 0, sound: 'sink' }]
        },
        svetlana: {
            wild: [{ at: 0.4, sound: 'kiss' }],
            happy: [{ at: 0.1, sound: 'giggle' }],
            fair: [{ at: 0.1, sound: 'sigh' }],
            poor: [{ at: 0, sound: 'fanSnap' }],
            awful: [{ at: 0, sound: 'swoon' }, { at: SWOON + FALL, sound: 'thump' }]
        }
    };
    return cues[id][level];
}
