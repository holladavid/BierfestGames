import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { angel, bubble, clink, halo, heart, ironLiver, note, sparks } from '../../shared/trickArt.js';
import { GROUND, X } from './scene.js';

// The pictures of the tricks that are not part of the pose (figure.js). run.anchors says where
// head, mouth, hands and Mass are in this very frame, so everything stays with the figure.

const put = (ctx, colour, x, y, w, h) => {
    ctx.fillStyle = Array.isArray(colour) ? rgb(colour) : colour;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
};
const ease = (t) => { const p = Math.max(0, Math.min(1, t)); return p * p * (3 - 2 * p); };

/** The regular: Dieter's Mass comes over from the left. */
function toast(ctx, run, age) {
    if (run.player.look === 'vroni') { // her five against his one
        const { hand } = run.anchors;
        sparks(ctx, hand.x - 14, hand.y - 8, age - 0.22);
    }
    clink(ctx, 104, 119, age, 2);
    if (run.player.look === 'sepp' && age > 0.35 && age < 2.1) bubble(ctx, 'AAAH...', 148, 88 + (Math.floor(age * 3) % 2), 44, rgb([5, 3, 1]));
}

/** The charmer: what he blows lands in the crowd; with her it is Gertrud who does it. */
function kiss(ctx, run, age) {
    const { hand, mouth } = run.anchors;
    if (run.player.look === 'zenzi') {
        if (age > 0.6 && age < 1.9) {
            const { x, y } = run.anchors.mass;
            bubble(ctx, 'MWAH!', x - 16, y - 62 - (Math.floor(age * 4) % 2), 36, rgb([7, 0, 3]));
        }
        return;
    }
    if (age > 0.5 && age < 1.5 && hand) {
        const t = age - 0.5;
        heart(ctx, Math.round(hand.x - 12 - t * 70), Math.round(hand.y - 10 - Math.sin(t * 3) * 12), { size: t < 0.4 ? 2 : 3 });
    }
    if (age < 0.5) sparks(ctx, mouth.x - 2, mouth.y - 3, age - 0.1);
    const twinkle = age % 0.7;
    if (age < 1.9 && twinkle < 0.3) { // the wink has a star of its own
        const { x, y } = run.anchors.head;
        put(ctx, '#FFFFFF', x + 15, y - 1, 5, 1);
        put(ctx, '#FFFFFF', x + 17, y - 3, 1, 5);
    }
}

/** The secret sip: straight down that very long neck. */
function slurp(ctx, run, age) {
    const { mouth } = run.anchors;
    if (age > 0.4 && age < 1.15) {
        bubble(ctx, 'SLUUURP!', mouth.x - 60, mouth.y - 44 - (Math.floor(age * 12) % 2), 52, rgb([2, 6, 7]));
        for (let i = 0; i < 3; i++) { // gulps on their way
            const t = ((age - 0.4) * 2.4 + i / 3) % 1;
            put(ctx, [7, 5, 0], mouth.x - 8 - t * (mouth.x - X - 6), mouth.y - 9 - Math.sin(t * Math.PI) * 7 + t * 12, 3, 3);
        }
    }
}

function hiccup(ctx, run) {
    if (run.hiccupAt === null) return;
    const age = run.time - run.hiccupAt;
    if (age > 0.5) return;
    const { x, y } = run.anchors.head;
    bubble(ctx, 'HIC!', x - 28, y - 12 - Math.round(age * 12), 26, rgb([7, 4, 0]));
    put(ctx, [5, 7, 7], x + 20 + age * 10, y + 2 - age * 20, 3, 3);
}

/** The rocket fart: a jet to stand on. */
function jet(ctx, run, age) {
    if (age > 1.55) return;
    const floor = GROUND;
    const from = run.anchors.belt.y + 8;
    const flicker = Math.floor(run.time * 30) % 3;
    for (let y = from; y < floor; y++) {
        const t = (y - from) / (floor - from);
        const half = 3 + t * 8 + ((y * 3 + flicker * 2) % 3);
        put(ctx, [2, 5, 1], X - half, y, half * 2, 1);
        put(ctx, [4, 7, 1], X - half * 0.6, y, half * 1.2, 1);
        if (t < 0.7) put(ctx, [7, 7, 4], X - half * 0.25, y, half * 0.5, 1);
    }
    for (let i = 0; i < 6; i++) { // rolling away over the boards
        const out = ((age * 1.3 + i / 6) % 1);
        const size = 4 + Math.round(out * 7);
        for (const side of [-1, 1]) {
            const x = X + side * (10 + out * 52) - size / 2;
            put(ctx, i % 2 ? [2, 5, 1] : [3, 6, 2], x, floor - size + 1, size, size - 2);
            put(ctx, [5, 7, 3], x + 1, floor - size, Math.max(1, size - 3), 1);
        }
    }
    bubble(ctx, 'PFFFRT!', 164, 146 - flicker, 46, rgb([3, 5, 1]));
}

const CAP = [[0, 15], [1, 14], [2, 12], [3, 11], [4, 9], [5, 7]];

/** The sleep drinker: a nightcap, a bubble at the nose, and a padlock on the elbow. */
function nap(ctx, run, age) {
    const { head, fist } = run.anchors;
    const fall = Math.round((1 - ease(age / 0.25)) * -40);
    nightcap(ctx, head.x, head.y + fall, 0);

    const size = Math.round(2 + (Math.sin(age * 4.2) * 0.5 + 0.5) * 5); // breathes in and out
    const [bx, by] = [head.x + 9, head.y + 7];
    ring(ctx, bx + size, by, size);

    const [lx, ly] = [Math.round((head.x + 24 + fist.x) / 2), fist.y - 13];
    const click = age < 0.18 ? 3 : 0;
    put(ctx, '#000000', lx - 1, ly - 6 - click, 8, 7);
    put(ctx, [6, 6, 7], lx, ly - 5 - click, 6, 6);
    put(ctx, '#000000', lx + 2, ly - 3 - click, 2, 4);
    put(ctx, '#000000', lx - 3, ly, 12, 10);
    put(ctx, [7, 5, 0], lx - 2, ly + 1, 10, 8);
    put(ctx, [7, 7, 3], lx - 2, ly + 1, 10, 1);
    put(ctx, '#000000', lx + 2, ly + 3, 2, 4);
    if (click === 0) sparks(ctx, lx + 3, ly + 4, age - 0.18);

    ctx.fillStyle = '#FFFFFF';
    [[-14, 'bold 7px monospace'], [-19, 'bold 8px monospace'], [-23, 'bold 12px monospace']].forEach(([dx, font], i) => {
        ctx.font = font;
        drawText(ctx, 'Z', head.x + dx, head.y - 2 - i * 9 - (Math.floor(run.time * 4 + i) % 2) * 2);
    });
    // a night sky, just for one
    [[96, 40], [128, 34], [170, 46], [204, 36], [150, 62], [188, 70], [112, 66]].forEach(([x, y], i) => {
        if (Math.floor(run.time * 3 + i) % 3) put(ctx, [7, 7, 5], x, y, 1 + (i % 2), 1 + (i % 2));
    });
    for (let dy = -7; dy <= 7; dy++) {
        const half = Math.floor(Math.sqrt(49 - dy * dy));
        const bite = Math.floor(Math.sqrt(Math.max(0, 36 - dy * dy)));
        if (half * 2 > bite) put(ctx, [7, 7, 4], 186 - half, 54 + dy, Math.max(1, half - bite + 4), 1);
    }
}

function nightcap(ctx, x, y, flap) {
    CAP.forEach(([row, w], i) => {
        put(ctx, '#000000', x + i - 1, y - 2 - row * 2, w + 3, 2);
        put(ctx, i % 2 ? [7, 7, 7] : [6, 0, 1], x + i, y - 2 - row * 2, w + 1, 2);
    });
    put(ctx, '#000000', x - 2, y - 1, 19, 4);
    put(ctx, [7, 7, 7], x - 1, y, 17, 2);
    // the tip hangs over to the left
    [[4, -13], [0, -12], [-4, -10], [-7, -7]].forEach(([dx, dy], i) => {
        put(ctx, '#000000', x + dx - 1, y + dy - 1 + flap, 6, 6);
        put(ctx, i % 2 ? [7, 7, 7] : [6, 0, 1], x + dx, y + dy + flap, 4, 4);
    });
    put(ctx, '#000000', x - 11, y - 4 + flap, 7, 7);
    put(ctx, [7, 7, 7], x - 10, y - 3 + flap, 5, 5);
}

function ring(ctx, x, y, size) {
    for (let dy = -size; dy <= size; dy++) {
        const half = Math.floor(Math.sqrt(size * size - dy * dy + 0.5));
        put(ctx, [4, 6, 7], x - half, y + dy, half * 2 + 1, 1);
        if (Math.abs(dy) < size && half > 1) put(ctx, [6, 7, 7], x - half + 1, y + dy, half * 2 - 1, 1);
    }
    put(ctx, '#FFFFFF', x - Math.floor(size / 2), y - Math.floor(size / 2), 2, 1);
}

/** Good morning: the bubble bursts and the cap goes its own way. */
function wake(ctx, run, age) {
    const { head } = run.anchors;
    nightcap(ctx, Math.round(head.x - age * 60), Math.round(head.y - 14 - age * 70 + age * age * 120), Math.floor(age * 12) % 2);
    sparks(ctx, head.x + 14, head.y + 6, age);
    if (age < 0.5) bubble(ctx, 'POP!', head.x + 20, head.y - 8, 26, rgb([4, 6, 7]));
}

/** The yodeller: rings of sound from the mouth, and what the mountains answer. */
function yodel(ctx, run, age) {
    const { mouth, head } = run.anchors;
    const punk = run.player.look === 'korbi';
    const colours = punk ? [[1, 7, 4], [7, 0, 5], [7, 7, 0]] : [[7, 7, 7], [4, 6, 7], [6, 7, 7]];
    for (let i = 0; i < 4; i++) {
        const radius = ((age * 26 + i * 14) % 56) + 6;
        const c = rgb(colours[i % 3]);
        for (let k = -7; k <= 7; k++) {
            const angle = Math.PI + k * 0.11; // to the left, away from the Mass
            put(ctx, c, mouth.x - 6 + Math.cos(angle) * radius, mouth.y - 4 + Math.sin(angle) * radius, radius > 34 ? 1 : 2, 2);
        }
    }
    for (let i = 0; i < 6; i++) {
        const t = (age * 0.55 + i / 6) % 1;
        note(ctx, Math.round(mouth.x - 14 - t * 74 + Math.sin(t * 13 + i) * 4), Math.round(mouth.y - 8 - t * 40), rgb(colours[(i + 1) % 3]));
    }
    if (punk) { // grandma's fourth chord, and three thousand volts
        for (let i = 0; i < 5; i++) {
            if ((Math.floor(run.time * 14) + i) % 3) continue;
            const x = head.x + 1 + i * 3;
            put(ctx, [7, 7, 3], x, head.y - 20 - (i % 2) * 3, 1, 6);
            put(ctx, '#FFFFFF', x + 1, head.y - 17 - (i % 2) * 3, 1, 4);
        }
    } else avalanche(ctx, age);
    // the echo comes back later and smaller
    const word = punk ? 'OI!' : 'HO!';
    [0.8, 1.25, 1.65].forEach((delay, i) => {
        const t = (age % 2.4) - delay;
        if (t < 0 || t > 0.38) return;
        const answer = `${'HOLLA-'.slice(i * 2)}${word}`;
        const width = answer.length * 6 + 8;
        bubble(ctx, answer, 316 - width - i * 14, 90 - i * 9, width, rgb([3, 4, 6]));
    });
}

/** That is how it happened to her the first time. */
function avalanche(ctx, age) {
    const deep = Math.min(7, age * 1.6);
    for (let x = 107; x < 213; x++) {
        const high = Math.round(deep * (0.55 + 0.45 * Math.sin(x * 0.21) ** 2));
        put(ctx, [5, 6, 7], x, GROUND + 3 - high, 1, high);
        put(ctx, '#FFFFFF', x, GROUND + 3 - high, 1, Math.max(0, high - 1));
    }
    for (let i = 0; i < 46; i++) {
        const t = (age * (0.5 + (i % 5) * 0.08) + i * 0.37) % 1;
        const size = i % 7 === 0 ? 3 : i % 3 === 0 ? 2 : 1;
        if (age > 0.3 || i % 3 === 0) put(ctx, '#FFFFFF', 107 + ((i * 41 + Math.round(Math.sin(t * 9 + i) * 4) + 106) % 106), 34 + t * 138, size, size);
    }
}

/** The guardian angel rides on the Mass until it is needed. */
function guardian(ctx, run) {
    const { mass } = run.anchors;
    if (!mass) return;
    const flap = Math.floor(run.time * 3) % 2 === 1;
    if (!run.played.lucky) {
        if (run.started) angel(ctx, mass.x + 4, mass.y - 28 + Math.round(Math.sin(run.time * 3) * 0.6), flap);
        return;
    }
    if (run.effect !== 'rescue') return;
    const age = run.effectAge;
    const busy = Math.floor(run.time * 16) % 2 === 1;
    if (age < 1.15) { // below it, and up!
        const heave = Math.round((1 - ease(age / 0.5)) * 22 + Math.sin(age * 34));
        angel(ctx, mass.x - 6, mass.y + 12 + heave, busy, 2);
        [[-9, 4], [38, 8], [-6, 15]].forEach(([dx, dy], i) => put(ctx, [3, 6, 7], mass.x + dx, mass.y + 14 + dy + ((age * 40 + i * 5) % 12), 2, 3));
        halo(ctx, mass.x + 14, mass.y - 20 + Math.round(Math.sin(run.time * 8)));
        sparks(ctx, mass.x + 14, mass.y + 10, age - 0.1);
    } else { // that was enough for tonight
        const t = age - 1.15;
        angel(ctx, Math.round(mass.x + 6 + t * 50), Math.round(mass.y + 14 - t * 150), busy);
        if (t < 0.5) bubble(ctx, 'PHEW!', Math.round(mass.x + 26), Math.round(mass.y - 6 - t * 60), 32, rgb([4, 5, 7]));
    }
}

/** The iron liver: it lets off steam from both ears. */
function steam(ctx, run, age) {
    const { head, belt } = run.anchors;
    for (const side of [-1, 1]) {
        const ear = head.x + (side < 0 ? -4 : 19);
        for (let i = 0; i < 7; i++) {
            const t = age * 2.4 - i * 0.16;
            if (t < 0 || t > 1.1 || age > 1.05) continue;
            const size = 2 + Math.round(t * 6);
            put(ctx, i % 3 ? [7, 7, 7] : [5, 6, 6], ear + side * (2 + t * 30) - size / 2, head.y + 4 - t * 12 - size / 2 + Math.sin(t * 9 + i) * 2, size, size);
        }
    }
    if (run.breaths > 1) return;
    const drop = Math.round(Math.max(0, 1 - age / 0.12) * 18);
    ironLiver(ctx, belt.x - 15, belt.y - 13 - drop, { shine: (age - 0.3) / 0.6 }); // right where it belongs
    sparks(ctx, belt.x, belt.y - 7, age - 0.12);
    if (age > 0.12) bubble(ctx, 'CLANG!', 74, belt.y - 42, 44, rgb([4, 4, 5]));
}

/** Traudl does not breathe without her drops. */
function drops(ctx, run) {
    if (run.player.look !== 'traudl' || !run.breath || run.breath.age > 0.7 || !run.anchors.hand) return;
    const { x, y } = run.anchors.hand;
    put(ctx, '#000000', x - 2, y - 11, 7, 9);
    put(ctx, [4, 2, 0], x - 1, y - 10, 5, 7);
    put(ctx, [7, 7, 7], x, y - 8, 3, 3);
    put(ctx, [6, 0, 1], x + 1, y - 7, 1, 2);
    put(ctx, [7, 7, 7], x + 4, y - 9, 2, 2);
}

const PICTURES = { toast, kiss, slurp, jet, nap, wake, yodel, steam };

export function drawTrickEffects(ctx, run) {
    if (!run.anchors) return;
    run.hearts.forEach((h) => {
        const t = run.time - h.born;
        if (t < 0 || (t > 1.2 && Math.floor(t * 20) % 2 === 0)) return; // flickers out
        heart(ctx, Math.round(h.x + Math.sin(t * 6) * 3), Math.round(h.y - t * 30), { big: t < 0.8 });
    });
    if (run.perk === 'lucky' && run.finishedFor === null) guardian(ctx, run);
    PICTURES[run.effect]?.(ctx, run, run.effectAge);
    if (run.perk === 'turbo') hiccup(ctx, run);
    drops(ctx, run);
}
