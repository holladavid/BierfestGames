import { drawn } from '../../render/phases.js';
import { TRICKS } from './tricks.js';
import { ease, part } from './stage.js';

// What a trick does to the two on their stools and to the innkeeper. The pictures that come with it
// are in effects.js; both work from the same clock, so everything fits together.

/** s that each of them can be seen */
export const LASTS = { regular: 2.4, turbo: 1.5, charmer: 1.7, fart: 2.3, sleeper: 2.3, yodel: 1.9, lucky: 2.4, liver: 1.4 };
/** s at which something happens in them */
export const BEATS = {
    toast: 0.55,                                    // Dieter's Mass meets one from the table
    drink: 0.25, down: 0.6, fire: 1.15,             // glass at the lips, down the neck, out again
    lands: 0.45,                                    // the heart has crossed the table
    arrives: 0.4,                                   // so has the cloud
    bell: TRICKS.sleeper.nap - 0.6,                 // the innkeeper has seen enough
    flies: TRICKS.lucky.holds                       // the angel has done its share
};

const out = (i) => (i ? 1 : -1);

/** The trick of player `i` that can be seen just now: { id, age }, or null. */
export function showOf(run, i) {
    const show = run.shows[i];
    if (!show) return null;
    const age = drawn(run.time - show.at);
    return age >= 0 && age < LASTS[show.id] ? { id: show.id, age } : null;
}

/** An iron liver, and the face that goes with it: all evening. */
export const isPoker = (run, i) => run.perks[i] === 'liver';

const DOES = {
    regular(pose, seat, age) {
        if (age > 0.3 && age < 1.7) Object.assign(pose, { eyes: 'wink', mouth: 'grin', brows: null, free: { x: -16, y: -8 - (Math.floor(age * 6) % 2) * 2 } });
    },
    turbo(pose, seat, age, i) {
        const { drink, down, fire } = BEATS;
        if (age < drink) Object.assign(pose, { free: { x: -2, y: -4 - Math.round(part(age, 0, drink) * 4) }, eyes: 'open', mouth: 'oh', puff: 0, sweat: false });
        else if (age < down) { // that is a long way down
            const t = part(age, drink, down);
            Object.assign(pose, { free: { x: -9, y: -10 }, neck: { x: 0, y: -Math.round(Math.sin(t * Math.PI) * 9) }, gulp: { at: t }, eyes: 'shut', mouth: 'flat', puff: 0 });
        } else if (age < fire) {
            seat.lean += out(i) * 7;
            Object.assign(pose, { flush: 3, red: 1, eyes: 'wide', mouth: 'blow', brows: 'worried', puff: 0, free: { x: -17, y: 2 + (Math.floor(age * 12) % 2) * 3 } });
        }
    },
    charmer(pose, seat, age, i, look) {
        if (age > 1.3) return;
        seat.lean -= out(i) * 5; // towards the other one
        if (look === 'zenzi') Object.assign(pose, { free: { x: -9, y: -14 }, eyes: 'up', mouth: 'smile', brows: null, sweat: false, bloom: Math.sin(part(age, 0, 1.2) * Math.PI) });
        else if (age < 0.25) Object.assign(pose, { free: { x: 1, y: -4 }, eyes: 'shut', mouth: 'kiss', brows: null, sweat: false });
        else Object.assign(pose, { free: { x: -14, y: 2 }, eyes: 'wink', mouth: 'smirk', brows: null, sweat: false });
    },
    fart(pose, seat, age, i) {
        if (age > 1.2) return;
        const up = age < 0.15 ? age / 0.15 : 1 - ease(part(age, 0.8, 1.2));
        seat.tipped = Math.round(up * 6);
        seat.lean -= out(i) * Math.round(up * 6);
        Object.assign(pose, age < 0.15 ? { eyes: 'strain', mouth: 'grit' } : { eyes: 'shut', mouth: 'grin', brows: null, sweat: false, free: { x: -15, y: 12 } });
    },
    sleeper(pose, seat, age, i) {
        if (age < TRICKS.sleeper.nap) {
            seat.lean += out(i) * Math.round(9 * ease(part(age, 0, 0.3)));
            Object.assign(pose, { eyes: 'shut', mouth: 'snore', brows: null, sweat: false, puff: 0, red: 0, flush: 1, flex: 0, bob: Math.floor(age * 1.6) % 2, free: { x: -7, y: 11 } });
        } else if (age < TRICKS.sleeper.nap + 0.45) { // where, who, what?
            Object.assign(pose, { eyes: 'wide', mouth: 'wail', brows: 'worried', air: age < TRICKS.sleeper.nap + 0.2 ? 5 : 0, free: { x: -18, y: -4 } });
        }
    },
    yodel(pose, seat, age, i) {
        if (age > 1.4) return;
        seat.lean += out(i) * 4;
        Object.assign(pose, { eyes: 'shut', mouth: 'yodel', brows: null, sweat: false, puff: 0, free: { x: -9, y: -7 } });
    },
    lucky(pose, seat, age, i) {
        if (age < BEATS.flies) { // held by the braces
            seat.tipped = Math.round(7 * (1 - part(age, 0.6, BEATS.flies)));
            Object.assign(pose, { eyes: 'wide', mouth: age < 0.7 ? 'wail' : 'oh', brows: 'worried', free: { x: -18, y: -6 + (Math.floor(age * 12) % 2) * 4 }, sweat: true });
        } else if (age < 2) Object.assign(pose, { eyes: 'up', mouth: 'grin', brows: null, sweat: false });
        seat.lean += out(i) * Math.round(Math.sin(age * 30) * (age < 0.7 ? 1.4 : 0));
    },
    liver() {}
};

/** ...and to the other one. */
const SUFFERS = {
    charmer(pose, seat, age, i) {
        if (age < BEATS.lands || age > 1.55) return;
        seat.lean -= out(i) * 6;
        Object.assign(pose, { eyes: 'hearts', mouth: 'smile', brows: 'worried', flush: 2, sweat: false, puff: 0, red: 0, flex: 0, bob: Math.floor(age * 5) % 2, free: { x: 1, y: 9 } });
    },
    fart(pose, seat, age, i) {
        if (age < BEATS.arrives || age > 2) return;
        seat.lean += out(i) * 6;
        Object.assign(pose, { sick: true, eyes: Math.floor(age * 3) % 2 ? 'strain' : 'wide', brows: 'worried', mouth: 'flat', puff: 3, sweat: true, free: { x: 3, y: -4 } });
    },
    sleeper(pose, seat, age) {
        if (age > 0.25 && age < 0.9) Object.assign(pose, { eyes: 'side', brows: 'worried' }); // is he...?
    },
    yodel(pose, seat, age, i) {
        if (age > TRICKS.yodel.startles + 0.1) return;
        seat.lean += out(i) * 9;
        Object.assign(pose, { arms: 'rest', right: { x: 13, y: -8 }, free: { x: -13, y: -8 }, eyes: 'wide', mouth: 'oh', brows: 'worried', air: age < 0.25 ? 4 : 0, puff: 0 });
    },
    lucky(pose, seat, age) {
        if (age < BEATS.flies) Object.assign(pose, { eyes: 'wide', mouth: 'oh', brows: 'worried' }); // that was won!
    },
    liver(pose, seat, age) {
        if (age > 0.12 && age < 0.8) Object.assign(pose, { eyes: 'wide', brows: 'worried' });
    }
};

/** Changes what seated() in pullers.js has worked out for player `i`. */
export function trickPose(run, i, seat) {
    const { pose } = seat;
    if (isPoker(run, i)) { // two pair, or four aces, or nothing at all
        Object.assign(pose, { red: 0, flex: 0, puff: 0, sweat: false, bob: 0, flush: 0, eyes: null, brows: null, mouth: 'flat', free: { x: -8, y: 7 } });
    }
    const act = run.acts[i];
    if (act?.act === 'hiccup' && run.time - act.at < 0.3) {
        Object.assign(pose, { air: run.time - act.at < 0.16 ? 6 : 2, eyes: 'wide', mouth: 'oh', brows: 'worried', lift: run.time - act.at < 0.16 ? -4 : 0 });
    }
    const [mine, theirs] = [showOf(run, i), showOf(run, 1 - i)];
    if (theirs) SUFFERS[theirs.id]?.(pose, seat, theirs.age, i);
    if (mine) DOES[mine.id](pose, seat, mine.age, i, run.players[i].look);
}

/** What the innkeeper makes of it: a pose for him, or null. `busy`: now he cannot even drink. */
export function hostReacts(run) {
    for (const side of [0, 1]) {
        const show = showOf(run, side);
        if (!show) continue;
        const { id, age } = show;
        const flip = Math.floor(age * 12) % 2;
        switch (id) {
            case 'regular': if (age > 0.25 && age < 2) return { eyes: 'side', brows: 'angry', mouth: age < 0.9 ? 'oh' : 'flat' }; break;
            case 'charmer': if (age > BEATS.lands) return { eyes: 'up', mouth: 'smile', free: { x: 2, y: 9 } }; break;
            case 'fart': if (age > 0.3) return { free: { x: 3, y: -4 }, eyes: 'strain', brows: 'worried', mouth: 'flat', puff: 2, sway: side ? -3 : 3 }; break;
            case 'sleeper': // he reaches over with a cowbell
                if (age > BEATS.bell && age < TRICKS.sleeper.nap + 0.35) return { mirrored: side === 1, sway: -9, free: { x: -20, y: -5 + flip * 5 }, mouth: 'oh', brows: 'angry', eyes: 'open', rings: true, busy: true };
                break;
            case 'yodel': if (age < 1.5) return { free: { x: -9, y: -9 }, right: { x: 9, y: -9 }, eyes: 'strain', mouth: 'grit', puts: true, busy: true }; break;
            case 'lucky': if (age > 0.1) return age < BEATS.flies ? { eyes: 'wide', mouth: 'oh' } : { eyes: 'up', mouth: 'flat', free: { x: -9, y: 15 } }; break;
            case 'liver': if (age > 0.12) return { eyes: 'wide', mouth: 'oh', brows: 'worried' }; break;
            default:
        }
    }
    return null;
}

/** ...and the fireman behind player `side`: a pose, or null. A cowbell does not wake him; he lives next to a cow. */
export function firemanReacts(run, side) {
    const shows = [0, 1].map((i) => showOf(run, i));
    if (shows.some((show) => show?.id === 'fart' && show.age > 0.3)) return { free: { x: 3, y: -4 }, right: { x: 15, y: 9 }, eyes: 'strain', mouth: 'flat', puff: 2 };
    if (shows.some((show) => show?.id === 'yodel' && show.age < 1.5)) return { free: { x: -9, y: -9 }, right: { x: 9, y: -9 }, eyes: 'wide', mouth: 'grit' };
    const own = shows[side];
    if (own?.id === 'turbo' && own.age > BEATS.down) return { free: { x: -14, y: -7 }, right: { x: 14, y: -7 }, eyes: 'wide', mouth: 'oh', lift: -3 }; // fire!
    return null;
}
