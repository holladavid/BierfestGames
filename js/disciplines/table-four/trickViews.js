import { drawn } from '../../render/phases.js';
import { box } from '../../render/woodwork.js';
import { drawFrontFigure } from '../../shared/athlete/front.js';
import { lipOf } from '../../shared/athlete/drinks/vessels.js';
import { DIETER_LOOK } from '../../shared/athlete/looks.js';
import { angel, billow, heart, ironLiver, nightcap, note, snoreBubble, sparks } from '../../shared/trickArt.js';
import { ME, floorOf } from './table.js';
import { DOES } from './Toast.js';
import { BEATS, ease, echoOf, liftOf, part, showOf } from './trickPoses.js';
import { CHARMED } from './tricks.js';

// The pictures of the tricks that are not part of a pose (trickPoses.js). `at` is what drawCompany() has returned: where
// everybody's head, mouth and hands are in this very frame.

const flip = (time, pace) => Math.floor(time * pace) % 2;
const FINE = [6, 6, 7];

// --- Behind the bench: Dieter ------------------------------------------------------------------------

const DIETER = ME + 24;         // between two heads there is just enough room for a third one

/** He has heard "horn", and he has brought a straw. */
export function drawBehindTrick(ctx, run, at) {
    const show = showOf(run);
    if (show?.id !== 'regular') return;
    const { age } = show;
    const { up, sips, down } = BEATS;
    const out = ease(part(age, 0, up)) - ease(part(age, down, down + 0.25));
    if (out <= 0) return;
    const drinks = age >= up && age < sips;
    at.set('dieter', drawFrontFigure(ctx, DIETER_LOOK, DIETER, floorOf(DIETER_LOOK) - 13 + Math.round((1 - out) * 52), {
        time: age, shadow: false, act: { handsFree: true }, sway: drinks ? -3 : 0, neck: drinks ? { x: -2, y: 1 } : undefined, free: { x: -9, y: 17 }, right: { x: 9, y: 17 },
        eyes: drinks ? 'shut' : age > 0.9 ? 'wink' : 'side', mouth: drinks ? 'kiss' : 'grin', puff: drinks ? 1 + flip(age, 10) : 0, gulp: drinks ? { at: (age * 5) % 1 } : null, flush: age > sips ? 2 : 1
    }));
}

/** Red and white, and longer than any straw has to be. What goes up in it is not lemonade. */
function drawStraw(ctx, { age }, run, at) {
    const dieter = at.get('dieter');
    const horn = at.get('me')?.right;
    if (!dieter || !horn || age < BEATS.up || age > BEATS.sips + 0.12) return;
    const rim = lipOf('kantsi', horn.x, horn.y, { turn: -1 });
    const [from, to] = [{ x: rim.x + 1, y: rim.y + 2 }, dieter.mouth];
    const point = (p) => ({ x: Math.round(from.x + (to.x - from.x) * p), y: Math.round(from.y + (to.y - from.y) * p - Math.sin(p * Math.PI) * 13) });
    const steps = 26;
    for (let i = 0; i <= steps; i++) { const { x, y } = point(i / steps); box(ctx, '#000000', x - 1, y - 1, 4, 4); }
    for (let i = 0; i <= steps; i++) {
        const { x, y } = point(i / steps);
        const wine = age < BEATS.sips && (i + 40 - Math.floor(age * 60)) % 7 < 4;
        box(ctx, wine ? [5, 0, 2] : (i >> 1) % 2 ? [7, 2, 2] : '#FFFFFF', x, y, 2, 2);
    }
}

// --- In front of everybody ---------------------------------------------------------------------------

/** A piece of ice on its way: one can follow it from outside. */
function drawIce(ctx, { age }, run, at) {
    const { ice, melts } = BEATS;
    const me = at.get('me');
    if (age < ice * 0.6 || age > melts + 0.7) return;
    if (age < melts) {
        const p = part(age, ice * 0.6, melts);
        const steps = Math.floor(p * 5) / 5 + Math.min(0.2, (p * 5 % 1) * 0.3); // from rib to rib
        const [x, y] = [me.mouth.x - 4 + flip(p * 5, 2), Math.round(me.mouth.y + 5 + steps * (118 - me.mouth.y))];
        box(ctx, '#000000', x - 1, y - 1, 11, 10);
        box(ctx, [4, 6, 7], x, y, 9, 8);
        box(ctx, [6, 7, 7], x, y, 9, 2);
        box(ctx, '#FFFFFF', x + 1, y + 1, 3, 2);
        box(ctx, [3, 5, 7], x + 5, y + 5, 3, 1);
    }
    for (let i = 0; i < 4; i++) { // one could hang up a ham in there
        const t = (age * 1.6 + i / 4) % 1;
        if (age > ice) box(ctx, i % 2 ? '#FFFFFF' : [5, 7, 7], me.mouth.x + 5 + Math.round(t * 16), me.mouth.y - 2 - Math.round(t * 7) + i, 4 - Math.round(t * 2), 3 - Math.round(t * 2));
    }
    if (age > ice) for (const [dx, h] of [[-7, 3], [-3, 5], [1, 4], [5, 3]]) { // icicles under the nose
        box(ctx, '#000000', me.mouth.x + dx, me.mouth.y - 3, 3, h + 1);
        box(ctx, [5, 7, 7], me.mouth.x + dx + 1, me.mouth.y - 3, 1, h);
    }
}

/** Over whatever and whoever is between them. */
function drawFlirt(ctx, { age }, run, at) {
    const guest = at.get(run.caller ?? run.last?.guest.id);
    if (!guest) return;
    const from = { x: at.get('me').head.x + 7, y: at.get('me').head.y + (run.player.look === 'zenzi' ? -10 : 6) };
    const to = { x: guest.head.x + 7, y: guest.head.y + 4 };
    const { lands } = BEATS;
    if (age > 0.12 && age < lands) {
        const t = part(age, 0.12, lands);
        const size = t < 0.3 ? 1 : 2;
        const y = (p) => Math.round(from.y + (to.y - from.y) * p - Math.sin(p * Math.PI) * 24);
        for (let i = 1; i < 5; i++) {
            const s = Math.max(0, t - i * 0.1);
            box(ctx, i % 2 ? [7, 5, 6] : [7, 7, 3], Math.round(from.x + (to.x - from.x) * s), y(s) + (i % 2) * 3, 2, 2);
        }
        heart(ctx, Math.round(from.x + (to.x - from.x) * t) - 3 * size, y(t) - 3 * size, { size });
    }
    const since = age - lands;
    if (since < 0) return;
    sparks(ctx, to.x, to.y, since);
    for (let i = 0; i < 4; i++) {
        const t = since * 0.9 - i * 0.16;
        if (t > 0 && t < 1) heart(ctx, Math.round(to.x - 3 + (i % 2 ? 1 : -1) * (12 + i * 2) + Math.sin(t * 8 + i) * 2), Math.round(to.y + 4 - t * 26), { big: t < 0.6 });
    }
}

/** What has come out of the cabbage field; the candle of table four has an opinion on it. */
function drawCloud(ctx, { age, how }, run, at) {
    const fades = part(age, 1.2, 1.8);
    const puffs = [];
    for (let i = 0; i < 13; i++) {
        const t = part(age, i * 0.022, 0.4 + i * 0.03);
        if (t <= 0) continue;
        const side = i % 2 ? 1 : -1;
        const r = Math.round((3 + ((i * 5) % 5)) * Math.min(1, t * 1.6) * (1 - fades));
        if (r > 0) puffs.push({ x: Math.round(ME - 1 + side * t * (6 + i * 3.4)), y: Math.round(124 - t * ((i * 7) % 20) - fades * 14 - Math.sin(age * 3 + i) * 1.5), r });
    }
    billow(ctx, puffs);
    if (age > 0.22 && age < 0.62) { // there is a candle on this table
        const high = Math.round(Math.sin(part(age, 0.22, 0.62) * Math.PI) * 40);
        for (let i = 0; i < high; i++) {
            const half = Math.max(1, Math.round((1 - i / high) * 7 + Math.sin(i * 0.9 + age * 40) * 1.4));
            box(ctx, [7, 2, 0], 104 - half, 124 - i, half * 2, 1);
            if (half > 2) box(ctx, [7, 5, 0], 104 - half + 2, 124 - i, half * 2 - 4, 1);
            if (half > 4) box(ctx, [7, 7, 4], 104 - half + 4, 124 - i, half * 2 - 8, 1);
        }
    }
    const me = at.get('me');
    const lift = liftOf(age);
    if (lift > 2) for (let i = 0; i < 3; i++) box(ctx, [5, 7, 2], me.head.x + [-10, 24, 7][i], 112 + Math.round((age * 50 + i * 7) % 14), 2, 4);
    if (how === 'custom' && age < 0.45) { // back in with you
        const glass = me.right ?? me.head;
        for (let i = 0; i < 8; i++) {
            const t = Math.min(1, age * 2.6 + i * 0.03);
            const [x, y] = [me.head.x + 7 + (((i * 37) % 21) - 10) * 1.6, 118 - (i % 3) * 5];
            box(ctx, i % 3 ? [6, 7, 7] : [7, 6, 1], Math.round(x + (glass.x - x) * t), Math.round(y + (glass.y - 6 - y) * t - Math.sin(t * Math.PI) * 14), 2, 2);
        }
    }
}

/** With a cap from home. Grandpa thought that was his job. */
function drawNap(ctx, { age }, run, at) {
    const { head, mouth } = at.get('me');
    const { toast, time } = run;
    if (!toast.asleep) {
        const since = toast.does === DOES.CLINK ? toast.age : toast.does === DOES.DRINK ? toast.age + 0.4 : 9;
        if (since > 0.9) return;
        nightcap(ctx, head.x + Math.round(since * 50), Math.round(head.y - 12 - since * 90 + since * since * 130), flip(age, 12));
        sparks(ctx, head.x + 7, head.y + 4, since);
        return;
    }
    nightcap(ctx, head.x, head.y - Math.round((1 - ease(part(age, 0, 0.2))) * 34));
    if (toast.does === DOES.CALL) return;
    const size = 2 + Math.round((Math.sin(drawn(time) * 2.4 + Math.PI) + 1) * 2); // whenever grandpa breathes in, he breathes out
    snoreBubble(ctx, mouth.x + 5 + size, mouth.y - 3, size);
}

/** Notes in five colours that belong to nobody in particular. */
const VOICES = [[7, 7, 7], [7, 5, 0], [7, 2, 3], [4, 6, 7], [7, 6, 1]];
function drawYodel(ctx, { age }, run, at) {
    const { mouth } = at.get('me');
    const calls = run.toast?.does === DOES.CALL;
    if (calls || run.toast?.does === DOES.CLINK) {
        for (let i = 0; i < 4; i++) for (const side of [-1, 1]) {
            const radius = 10 + ((age * 90 + i * 20) % 80);
            if (radius > age * 200 + 10) continue;
            const high = Math.min(14, Math.round(radius * 0.4));
            for (let dy = -high; dy <= high; dy++) box(ctx, VOICES[(i + 1) % 5], Math.round(mouth.x + side * Math.sqrt(radius * radius - dy * dy)), mouth.y - 22 + dy, 2, 1);
        }
    }
    const since = echoOf(run);
    if (since === null) return;
    ['hinnerk', 'lan', 'giorgi', 'astrid', 'tanaka'].forEach((id, i) => {
        const t = since - i * BEATS.echo;
        if (t < 0 || t > 0.7) return;
        const { head } = at.get(id);
        note(ctx, head.x + 3 + (i % 2) * 8, Math.round(head.y - 22 - t * 26), `rgb(${VOICES[i].map((c) => Math.round((c * 255) / 7)).join(',')})`);
    });
}

/** Who else would it be. She has her own mug with her, and it is always half full. */
function drawAngel(ctx, { age, how }, run, at) {
    const { head, mouth } = at.get('me');
    const wings = flip(age, 14) === 1;
    const comes = ease(part(age, 0, 0.14));
    const leaves = part(age, 1, 1.5);
    const place = { early: [head.x + 12, head.y + 2], word: [head.x + 16, head.y - 6], custom: [head.x + 12, mouth.y + 5] }[how];
    const [x, y] = [Math.round(place[0] + (1 - comes) * 30 + leaves * 40), Math.round(place[1] - (1 - comes) * 60 - leaves * leaves * 110)];
    if (how === 'custom' && age < 0.5) for (let i = 0; i < 6; i++) { // not a drop
        const t = (age * 3 + i / 6) % 1;
        box(ctx, i % 2 ? [7, 6, 1] : '#FFFFFF', Math.round(mouth.x + (x + 14 - mouth.x) * t), Math.round(mouth.y + (y + 6 - mouth.y) * t - Math.sin(t * Math.PI) * 6), 2, 2);
    }
    if (how === 'early' && age < 0.95) { // two small hands
        box(ctx, '#000000', mouth.x - 4, mouth.y - 3, 11, 6);
        box(ctx, [7, 5, 3], mouth.x - 3, mouth.y - 2, 9, 4);
        box(ctx, [6, 4, 2], mouth.x + 1, mouth.y - 2, 1, 4);
    }
    angel(ctx, x, y, wings, 1, true);
    if (leaves > 0) for (let i = 0; i < 4; i++) box(ctx, i % 2 ? '#FFFFFF' : [7, 7, 3], x + 6 + ((i * 7) % 11), y + 14 + i * 4, 1, 2);
}

/** Iron on glass. The glass is offended. */
function drawClang(ctx, { age, first }, run, at) {
    const hand = at.get('me').right;
    if (hand) {
        sparks(ctx, hand.x + 6, hand.y - 6, age);
        if (age < 0.12) for (const [dx, dy, w, h] of [[-8, -1, 6, 2], [6, -1, 6, 2], [-1, -9, 2, 6], [-1, 4, 2, 6]]) box(ctx, [7, 7, 3], hand.x + 6 + dx, hand.y - 6 + dy, w, h);
    }
    const guest = at.get(run.caller ?? run.last?.guest.id);
    if (guest && age < 0.75) for (let i = 0; i < 3; i++) for (const side of [-1, 1]) { // one can see it ring
        const [x, y] = [guest.head.x + 7 + side * (14 + i * 4 + flip(age, 12) * 2), guest.head.y + 2 + i];
        box(ctx, i % 2 ? '#FFFFFF' : FINE, x, y, 1, 8 - i * 2);
    }
    if (!first || age > 0.95) return;
    const { belt } = at.get('me');
    ironLiver(ctx, belt.x - 13, 108 - Math.round((1 - part(age, 0, 0.12)) * 26), { shine: (age - 0.25) / 0.5 });
}

const DRAWS = { regular: drawStraw, turbo: drawIce, charmer: drawFlirt, fart: drawCloud, sleeper: drawNap, yodel: drawYodel, lucky: drawAngel, liver: drawClang };

export function drawTrick(ctx, run, at) {
    const show = showOf(run);
    if (show && at.get('me')) DRAWS[show.id](ctx, show, run, at);
}

const ECHO = ['HOL-', '-LA-', '-DI-', '-HO-', '-O!'];

/** Who says what about it: [who, text, how], or nothing. Whoever is next to the mouth of somebody comes first. */
export function trickTalk(run) {
    const show = showOf(run);
    if (!show) return [];
    const { id, age, how } = show;
    const { toast, last } = run;
    const guest = toast?.plan.guest ?? last?.guest;
    const word = guest?.word.split(/[!,]/)[0];
    if (id === 'regular') return age > 0.1 && age < 1.15 ? [['dieter', 'ME TOO!']] : [];
    if (id === 'turbo') return age > 0.7 && age < 1.6 ? [['me', 'BRRR!']] : [];
    if (id === 'charmer') return age < 1.7 ? [[guest.id, age > BEATS.lands ? CHARMED[guest.id] : '']] : []; // with something like that in the air nobody talks
    if (id === 'fart') return age < 0.8 ? [['me', 'PFFFRT!']] : age < 1.7 ? [['giorgi', 'WHO WAS THAT?']] : [];
    if (id === 'sleeper') {
        if (toast?.asleep && toast.does === DOES.CALL && toast.age > 0.2) return [['me', `${word}... ZZZ`]];
        return toast?.asleep && !toast.feint && age < 1.1 ? [['opa', 'THAT IS MY JOB!']] : [];
    }
    if (id === 'yodel') {
        const since = echoOf(run);
        if (since === null) return [];
        return ['hinnerk', 'lan', 'giorgi', 'astrid', 'tanaka'].map((who, i) => [who, ECHO[i], i]).filter(([, , i]) => since >= i * BEATS.echo && since < i * BEATS.echo + 0.4).map(([who, text]) => [who, text]);
    }
    if (id === 'lucky') return age > 0.1 && age < 1 ? [['me', { early: 'MMPF!', word: `${word}?`, custom: 'OH!' }[how]], ...(how === 'early' ? [] : [[guest.id, 'CLOSE ENOUGH!']])] : [];
    return age > 0.1 && age < 0.85 ? [['me', 'CLANG!']] : [];
}
