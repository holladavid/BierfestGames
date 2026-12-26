import { rgb } from '../../../render/palette.js';
import { BLACK, CX, FEET, WHITE, ball, box, rect } from '../frontPixels.js';
import * as snd from '../rituals/sounds.js';
import { burst, cloud, crack, ease, flip, frame, hump, mark, path, say, span, ting } from '../rituals/props.js';
import * as own from './sounds.js';
import { drawVessel } from './vessels.js';

// The favourite drinks of the eight women. How one is described: index.js.

const GOLD = rgb([7, 6, 1]);
const RED = rgb([6, 0, 1]);
const gulping = (t, eyes = 'shut') => ({ eyes, mouth: 'oh', bob: -flip(t, 9), gulp: { at: (t * 3.4) % 1, hold: false } });
const drains = (t, from, to) => 1 - span(t, from, to);

// --- Vroni: the rest of ten mugs ----------------------------------------------------------

const DREGS = [[7, 5, 0], [4, 2, 1], [7, 7, 3], [5, 3, 0], [6, 6, 2]].map(rgb);

const vroni = {
    name: 'NOAGERL', about: ['WHAT IS LEFT IN TEN MUGS.', 'SHE KNOWS WHOSE IT IS.'], line: 'THE REST OF TEN MUGS',
    strength: 0.3, vessel: 'mug', seconds: 4.9,
    pose(t) {
        const pose = { act: { oneArm: t < 4.6, poured: t > 1.55 && t < 4.6 } };
        if (t < 2.1) pose.free = path(t, [[0, -15, 10], [0.45, -16, -8], [1.6, -16, -8], [2.1, -15, 10]]);
        if (t < 4.6) pose.right = path(t, [[0, 15, 10], [0.45, 9, 9], [1.7, 9, 9], [2.05, 12, -12], [2.95, 12, -12], [3.3, 19, 0], [4.2, 19, 0], [4.6, 15, 10]]);
        if (t > 0.45 && t < 1.6) Object.assign(pose, { bob: flip(t, 6), mouth: 'gap' });
        else if (t > 2.05 && t < 2.95) Object.assign(pose, gulping(t));
        else if (t >= 2.95 && t < 3.9) Object.assign(pose, { eyes: 'up', mouth: 'flat', puff: flip(t, 6) * 2 });
        else if (t >= 3.9) pose.mouth = 'gap';
        return pose;
    },
    front(ctx, t, { hand, right }) {
        if (t > 0.1 && t < 4.45) {
            const level = t < 1.9 ? 0.92 * span(t, 0.55, 1.55) : 0.92 * drains(t, 2.1, 2.9);
            drawVessel(ctx, 'mug', right.x, right.y, { mirrored: true, level, turn: -Math.round(4 * span(t, 1.95, 2.15) * (1 - span(t, 2.95, 3.15))) });
        }
        if (t > 0.5 && t < 1.6) for (let i = 0; i < 5; i++) { // five thin streams, and no two of them the same beer
            const from = 0.5 + i * 0.13;
            const [x0, y0, x1, y1] = [hand.x - 3 - i * 4, hand.y - 6 - (i % 2) * 5, right.x - 9 + i, right.y - 6];
            for (let k = 0; k < 22; k++) {
                const p = k / 21;
                const runs = span(t, from, from + 0.2) > p && span(t, from + 0.35, from + 0.55) <= p;
                if (runs) rect(ctx, DREGS[i], Math.round(x0 + (x1 - x0) * p), Math.round(y0 - Math.sin(p * Math.PI) * 9 + (y1 - y0) * p * p), 2, 2);
            }
        }
        if (t > 3.05 && t < 3.85) say(ctx, 'HMMM...', { y: 84 });
        else if (t >= 3.95) say(ctx, 'TABLE NINE.', { y: 82 });
    },
    cues: [[0.5, snd.clinks], [0.55, snd.pour], [2.1, own.swallow(4, 0.2)], [3.05, own.taste], [3.95, snd.tingle], [4.3, snd.clinks]]
};

// --- Resi: sold, to the lady with the glass ---------------------------------------------------

const CALLS = [[0.4, 'WHO GIVES 5?'], [0.85, 'ME!'], [1.15, 'WHO GIVES 6?'], [1.6, 'ME!'], [1.9, 'SOLD!!']];

const resi = {
    name: 'RÜSCHERL', about: ['COGNAC AND COLA. SOLD TO THE', 'LADY WITH THE GLASS: HER.'], line: 'SOLD TO MYSELF',
    strength: 0.4, vessel: 'balloon', seconds: 4.7,
    pose(t) {
        const bids = [0.85, 1.6].some((from) => t > from && t < from + 0.28);
        const pose = { mouth: 'talk' };
        if (t < 3.3) pose.right = path(t, [[0, 15, 10], [0.35, 22, -5], [2.05, 22, -5], [2.3, 9, -11], [2.75, 9, -11], [3.05, 22, -2], [3.3, 15, 10]]);
        if (t < 2.05) pose.free = bids ? { x: -17, y: -13 } : path(t, [[0, -15, 10], [0.4, -20, 2], [1.9, -20, 2], [2.05, -15, 10]]);
        if (bids) Object.assign(pose, { air: 4, eyes: 'wide' });
        else if (t < 2.05) pose.eyes = 'side';
        if (t > 2.25 && t < 2.8) Object.assign(pose, gulping(t, 'wide'));
        else if (t >= 2.8 && t < 4.2) Object.assign(pose, { eyes: 'chase', bob: flip(t, 12), flush: 2, sway: flip(t, 9) });
        else if (t >= 4.2) Object.assign(pose, { eyes: 'open', mouth: 'grin', flush: 1 });
        return pose;
    },
    front(ctx, t, { right, mouth }) {
        if (t > 0.1 && t < 3.2) drawVessel(ctx, 'balloon', right.x, right.y - 1, { mirrored: true, turn: -Math.round(5 * span(t, 2.2, 2.35) * (1 - span(t, 2.75, 2.95))), level: 0.8 * drains(t, 2.3, 2.7) });
        const call = CALLS.findLast(([from]) => t > from);
        if (call && t < 2.25) say(ctx, call[1], { x: CX + 21, y: call[1] === 'ME!' ? 76 : 80, small: call[1].length > 8, colour: call[1].endsWith('!!') ? RED : BLACK });
        if (t > 2.8 && t < 4.2) for (let i = 0; i < 9; i++) { // words, faster than they can be read
            const age = (t * 2.6 + i / 9) % 1;
            const angle = -0.9 + ((i * 5) % 9) * 0.17;
            mark(ctx, ['BLA', 'AND', 'SO', 'BUT', 'YES', 'BLA', '50!', 'NO', 'OH'][i], Math.round(mouth.x + 10 + Math.cos(angle) * age * 56), Math.round(mouth.y - 2 + Math.sin(angle) * age * 44), i % 3 ? WHITE : GOLD, '6px monospace');
        }
        if (t > 4.25) say(ctx, 'NEXT LOT?', { y: 84, small: true });
    },
    cues: [[0.4, snd.babble], [0.85, own.bid(0)], [1.6, own.bid(1)], [1.95, snd.gavel], [2.3, snd.glug], [2.8, own.chatter], [4.25, snd.tingle]]
};

// --- Zenzi: Gertrud first --------------------------------------------------------------------------

const zenzi = {
    name: 'MAIBOWLE', about: ['WOODRUFF PUNCH. GERTRUD', 'SAYS IT TASTES OF COUSINS.'], line: 'GERTRUD GOES FIRST',
    strength: 0.2, vessel: 'punch', seconds: 5,
    pose(t) {
        const out = ease(span(t, 0.6, 1.05)) * (1 - ease(span(t, 2, 2.4)));
        const pose = { bloom: out * 0.9, act: { grown: Math.round(3 * ease(span(t, 1.2, 1.9)) * (1 - ease(span(t, 4.3, 4.7)))) }, eyes: 'up' };
        if (t < 3.9) pose.right = path(t, [[0, 15, 10], [0.4, 29, -9], [2.35, 29, -9], [2.7, 10, -10], [3.35, 10, -10], [3.9, 15, 10]]);
        if (t > 1.1 && t < 2) Object.assign(pose, { eyes: 'wide', mouth: 'flat', brows: 'worried' });
        else if (t > 2.65 && t < 3.35) Object.assign(pose, gulping(t));
        else if (t >= 3.35) Object.assign(pose, { eyes: 'up', mouth: 'grin', flush: 1, sway: Math.round(Math.sin(t * 5) * 2) * (t < 4.7 ? 1 : 0) });
        return pose;
    },
    front(ctx, t, { right, head }) {
        if (t > 0.1 && t < 3.75) {
            const level = t < 2.4 ? 1 - 0.55 * span(t, 1.15, 1.95) : 0.45 * drains(t, 2.7, 3.3);
            const [x, y] = [right.x + (t < 2.4 ? 2 : 0), right.y];
            drawVessel(ctx, 'punch', x, y, { mirrored: true, level, turn: -Math.round(4 * span(t, 2.6, 2.75) * (1 - span(t, 3.35, 3.5))) });
            if (t < 2.5) { // a strawberry on the rim
                ball(ctx, RED, x + 5, y - 6, 2);
                rect(ctx, rgb([1, 5, 1]), x + 4, y - 9, 3, 1);
            }
            if (t > 1.1 && t < 2) for (let i = 0; i < 4; i++) {
                const p = (t * 3 + i / 4) % 1;
                rect(ctx, rgb([5, 7, 2]), Math.round(x - 6 + i * 4), Math.round(y - 7 - Math.sin(p * Math.PI) * 6), 1, 1);
            }
        }
        if (t > 1.15 && t < 2) mark(ctx, 'SLURP', 212, 92, rgb([5, 7, 2]));
        if (t > 2.45 && t < 3.3) say(ctx, 'COUSIN HEINZ!', { x: head.x + 24, y: 74, small: true });
        if (t > 3.5 && t < 3.85) mark(ctx, 'HIC!', head.x + 28, head.y - 7, rgb([7, 6, 1]));
        burst(ctx, head.x + 5, head.y - 10, t - 3.5, { count: 9, speed: 34, fall: 40, seconds: 0.8, colours: [rgb([7, 5, 0]), rgb([7, 6, 0])] }); // petals
        if (t > 4 && t < 4.35) mark(ctx, 'HIC!', head.x + 32, head.y + 10, WHITE);
    },
    cues: [[0.65, snd.grow], [1.15, own.slurp(0.8)], [2.45, snd.squeal], [2.7, own.swallow(3, 0.2)], [3.5, own.hic(880)], [4, own.hic(494)]]
};

// --- Gretl: the wine goes down better when down is up ------------------------------------------------

const gretl = {
    name: 'FEDERWEISSER', about: ['NEW WINE. IT IS STILL', 'FERMENTING. SO IS SHE.'], line: 'HEADSTAND, THEN SIP',
    strength: 0.3, vessel: 'bottle', seconds: 5.1,
    pose(t) {
        const pose = { eyes: 'shut', mouth: 'smile' };
        const jumps = Math.max(hump(t, 0.35, 0.35), hump(t, 3.75, 0.35));
        pose.headstand = t > 0.52 && t < 3.92;
        if (t < 0.35 || (t >= 4.1 && t < 4.25)) pose.crouch = 4;
        if (pose.headstand) {
            Object.assign(pose, { bob: 0, air: -Math.round(jumps * 22), free: { x: -9, y: t > 3.25 ? 8 : 4 }, right: { x: t > 3.25 ? 19 : 9, y: t > 3.25 ? -4 : 6 } });
            if (t > 1.15 && t < 2.55) Object.assign(pose, { mouth: 'oh', gulp: { at: 1 - ((t * 3) % 1), hold: false }, knees: [flip(t, 4), -flip(t, 4)] });
            else if (t >= 2.55 && t < 3.25) Object.assign(pose, { eyes: 'wide', mouth: 'puffed', puff: 1 + flip(t, 10), belly: 2 + flip(t, 7), flush: 2 });
            else if (t >= 3.25) Object.assign(pose, { eyes: 'shut', mouth: 'grin', flush: 1 });
        } else if (t < 0.6) Object.assign(pose, { air: Math.round(jumps * 22) });
        else Object.assign(pose, { air: Math.round(jumps * 22), flush: 1, mouth: t > 4.3 ? 'grin' : 'smile', eyes: t > 4.3 ? 'open' : 'shut' });
        return pose;
    },
    /** Upside down like herself, so it runs uphill. */
    held(ctx, t, { mouth }) {
        if (t > 0.6 && t < 3.2) drawVessel(ctx, 'bottle', mouth.x - 1, mouth.y + (t > 1.1 && t < 2.55 ? 12 : 17), { level: drains(t, 1.2, 2.5), up: -1 });
    },
    front(ctx, t) {
        if (t > 1.2 && t < 2.6) for (let i = 0; i < 5; i++) { // up it goes, to the feet
            const age = (t * 1.4 + i / 5) % 1;
            ball(ctx, rgb([7, 7, 4]), CX - 4 + ((i * 7) % 11), Math.round(142 - age * 58), i % 2);
        }
        if (t > 1.3 && t < 2.5) mark(ctx, 'GLUCK', 194, 120 - Math.round(((t * 2) % 1) * 12), WHITE);
        if (t > 2.6 && t < 3.25) mark(ctx, 'GRUMMEL', 196, 118 + flip(t, 9), rgb([5, 6, 2]));
        if (t >= 3.2 && t < 3.95) { // it was still fermenting
            const p = span(t, 3.2, 3.9);
            const [x, y] = [Math.round(146 - p * 26), Math.round(134 - p * p * 150)];
            for (let i = 0; i < 12; i++) rect(ctx, i % 2 ? WHITE : rgb([7, 7, 3]), x - 2 + ((i * 5 + Math.floor(t * 12)) % 6), y + 8 + i * 3, i % 3 ? 2 : 3, 2);
            if (y > 34) drawVessel(ctx, 'bottle', x, y, { level: 0 });
        }
        burst(ctx, 146, 140, t - 3.2, { count: 14, speed: 50, fall: 90, seconds: 0.6, colours: [WHITE, rgb([7, 7, 3])] });
        if (t > 4.3) say(ctx, 'NAMASTE. HIC.', { x: CX + 22, y: 84, small: true });
    },
    cues: [[0.35, snd.swish], [0.6, snd.pat], [1.2, own.swallow(6, 0.2)], [2.6, own.blubber], [3.2, own.rocket], [3.8, snd.swish], [4.1, snd.pat], [4.3, own.hic(587)]]
};

// --- Toni: the bottle has to show its passport ---------------------------------------------------------

const toni = {
    name: 'WHISKY', about: ['AGED 18 YEARS. SHE HAS', 'CHECKED ITS PASSPORT.'], line: 'HOW OLD ARE YOU?',
    strength: 0.4, vessel: 'flask', seconds: 4.8,
    pose(t) {
        const pose = { mouth: 'flat', act: { fog: t < 3.1 ? 0 : t < 3.3 ? 2 : t < 3.95 ? 5 : t < 4.1 ? 2 : 0 } };
        if (t < 3.35) pose.free = path(t, [[0, -15, 10], [0.35, -21, -5], [1.95, -21, -5], [2.2, -11, -12], [2.85, -11, -12], [3, -20, -9], [3.35, -15, 10]]);
        if (t < 1.75 && t > 0.4) Object.assign(pose, { brows: 'angry', neck: { x: -2, y: 1 }, slip: t < 1.2 ? 3 : 0, eyes: 'side' });
        else if (t >= 1.75 && t < 2) pose.bob = 3; // that will do
        else if (t >= 2.2 && t < 2.85) Object.assign(pose, { mouth: 'oh', bob: -1, gulp: { at: (t * 3.4) % 1, hold: false } });
        return pose;
    },
    front(ctx, t, { hand, head }) {
        if (t > 0.1 && t < 2.98) drawVessel(ctx, 'flask', hand.x + 1, hand.y - 2, { turn: Math.round(5 * span(t, 2.1, 2.25)), level: 0.9 * drains(t, 2.25, 2.8) });
        else if (t >= 2.98 && t < 3.6) { // over the shoulder, and none of her business any more
            const p = span(t, 2.98, 3.6);
            drawVessel(ctx, 'flask', Math.round(138 - p * 58), Math.round(112 - Math.sin(p * 2.2) * 46 + p * p * 60), { turn: -Math.floor(p * 18), level: 0 });
        }
        if (t > 0.45 && t < 1.2) say(ctx, 'PASSPORT?', { y: 84 });
        if (t > 1.2 && t < 1.95) {
            mark(ctx, '18', 124, 96, GOLD, 'bold 12px monospace');
            ting(ctx, 138, 113, span(t, 1.2, 1.65), 6);
        }
        if (t > 1.8 && t < 2.2) say(ctx, 'GO IN.', { y: 84 });
        ting(ctx, head.x + 11, head.y + 3, span(t, 4.05, 4.45), 7);
        if (t > 3.75 && t < 4.2) mark(ctx, 'MIAOOW', 124, 120, WHITE, '7px monospace');
        if (t > 4.3) say(ctx, 'NEXT.', { y: 84, small: true });
    },
    cues: [[0.45, snd.next], [1.2, snd.tingle], [1.8, snd.next], [2.25, own.swallow(3, 0.18)], [2.98, snd.swish], [3.6, own.farAway], [4.05, snd.tingle]]
};

// --- Mitzi: it begins to thaw ------------------------------------------------------------------------------

const mitzi = {
    name: 'JAGATEE', about: ['HUNTERS CALL IT TEA. IT IS', 'RUM. MELTS SNOW ON A ROOF.'], line: 'IT BEGINS TO THAW',
    strength: 0.3, vessel: 'enamel', seconds: 5.1,
    pose(t) {
        const melt = Math.round(5 * ease(span(t, 1.8, 2.9)) * (1 - span(t, 4, 4.7))) / 5;
        const pose = { act: { melt } };
        if (t < 3.4) {
            const y = [[0, 10], [0.4, 2], [0.85, 2], [1.15, -10], [2, -10], [2.35, 3], [3, 3], [3.4, 10]];
            pose.free = path(t, y.map(([at, dy]) => [at, dy > 5 ? -15 : -9, dy]));
            pose.right = path(t, y.map(([at, dy]) => [at, dy > 5 ? 15 : 10, dy]));
        }
        if (t < 1.15) Object.assign(pose, { eyes: 'open', mouth: t > 0.5 ? 'blow' : 'smile' });
        else if (t < 2) Object.assign(pose, gulping(t));
        else if (t < 3.5) Object.assign(pose, { eyes: 'shut', mouth: 'grin', flush: 2, sway: Math.round(Math.sin(t * 4)) });
        else if (t < 4.75) Object.assign(pose, { eyes: 'up', mouth: 'flat', brows: 'worried', flush: 1 });
        else pose.mouth = 'grin';
        return pose;
    },
    behind(ctx, t) {
        const wide = Math.round(26 * ease(span(t, 2.1, 3.1)) * (1 - span(t, 4.4, 5)));
        if (wide > 0) { // it has to go somewhere
            rect(ctx, rgb([3, 5, 7]), CX - wide, FEET - 1, wide * 2, 3);
            rect(ctx, rgb([6, 7, 7]), CX - wide + 4, FEET - 1, wide, 1);
        }
    },
    front(ctx, t, { hand, right, head }) {
        if (t > 0.15 && t < 3.25) {
            const [x, y] = [CX - 1, Math.round((hand.y + right.y) / 2)];
            drawVessel(ctx, 'enamel', x, y, { level: drains(t, 1.2, 1.95) });
            for (const at of [hand.x, right.x]) box(ctx, rgb([4, 2, 1]), at - 2, y - 2, 4, 5);
            if (t < 1.1) for (let i = 0; i < 2; i++) cloud(ctx, x - 3 + i * 5, y - 6, (t * 0.9 + i * 0.5) % 1, [rgb([6, 6, 6])], { dx: 4, dy: -16, size: 3, puffs: 2 });
        }
        if (t > 1.9 && t < 3.3) {
            for (let i = 0; i < 9; i++) { // off the roof
                const p = (t * 1.7 + i * 0.37) % 1;
                rect(ctx, rgb([3, 6, 7]), head.x - 7 + ((i * 11) % 30), Math.round(head.y - 2 + p * p * (frame.floor - 6 - head.y)), 1, 3);
            }
            for (const side of [-1, 1]) cloud(ctx, head.x + (side < 0 ? -4 : 18), head.y + 5, (t * 0.9 + (side > 0 ? 0.4 : 0)) % 1, [rgb([6, 6, 6])], { dx: side * 12, dy: -10, size: 3, puffs: 2 });
        }
        if (t > 2.35 && t < 3.4) say(ctx, 'AAAH. SUMMER.', { x: CX + 18, y: 86, small: true });
        if (t > 3.3 && t < 4.85) { // but not for her
            const x = Math.round(214 - 55 * ease(span(t, 3.3, 3.85)) + 60 * ease(span(t, 4.55, 4.85)));
            const y = 76;
            for (const [dx, dy, r] of [[-11, 2, 5], [11, 2, 5], [-4, -2, 7], [5, -1, 6]]) ball(ctx, rgb([5, 5, 6]), x + dx, y + dy, r);
            for (const [dx, dy, r] of [[-11, 1, 4], [11, 1, 4], [-4, -3, 6], [5, -2, 5]]) ball(ctx, WHITE, x + dx, y + dy, r - 1);
            rect(ctx, rgb([5, 5, 6]), x - 15, y + 5, 31, 2);
            if (t > 3.85 && t < 4.6) for (let i = 0; i < 12; i++) {
                const p = (t * 2 + i * 0.29) % 1;
                rect(ctx, WHITE, x - 13 + ((i * 7) % 27), Math.round(y + 8 + p * 22), i % 3 ? 1 : 2, i % 3 ? 1 : 2);
            }
        }
        if (t > 3.95 && t < 4.55) say(ctx, 'NOT AGAIN.', { x: CX + 20, y: 92, small: true });
    },
    cues: [[0.5, snd.breeze], [1.2, own.slurp(0.7)], [2, own.thaw], [2.4, snd.bliss], [3.4, snd.breeze], [3.9, own.flurry], [4.3, own.flurry]]
};

// --- Liesl: and the cup for Gustl ------------------------------------------------------------------------------

const liesl = {
    name: 'EIERLIKÖR', about: ['SHE WON 40 BOTTLES OF IT.', 'GUSTL HAD THE OTHER 37.'], line: 'A CUP TO EAT',
    strength: 0.2, vessel: 'eggflask', seconds: 5,
    pose(t) {
        const pose = { act: {} };
        if (t < 2) pose.free = path(t, [[0, -15, 10], [0.4, -7, -7], [1.55, -7, -7], [2, -15, 10]]);
        if (t < 3.6) pose.right = path(t, [[0, 15, 10], [0.4, 8, 6], [1.6, 8, 6], [1.9, 9, -10], [2.45, 9, -10], [2.85, -4, -5], [3.15, -4, -5], [3.6, 15, 10]]);
        if (t > 2.6 && t < 3.1) Object.assign(pose.act, { gape: true, reach: 6 });
        else if (t >= 3.1 && t < 4.1) pose.act.munches = 'gold';
        if (t < 1.6) pose.eyes = 'side';
        else if (t < 2.45) Object.assign(pose, gulping(t));
        else if (t < 3.15) pose.mouth = 'grin';
        else if (t < 4.2) Object.assign(pose, { eyes: 'wide', mouth: 'oh', brows: 'worried' });
        else pose.mouth = 'grin';
        return pose;
    },
    front(ctx, t, { hand, right, mouth }) {
        if (t > 0.1 && t < 1.85) drawVessel(ctx, 'eggflask', hand.x, hand.y - 2, { turn: Math.round(6 * span(t, 0.35, 0.5) * (1 - span(t, 1.5, 1.6))), level: 0.95 - 0.35 * span(t, 0.6, 1.5) });
        if (t > 0.6 && t < 1.55) { // it takes its time
            const long = Math.round((right.y - 3 - hand.y) * span(t, 0.6, 0.95));
            rect(ctx, rgb([7, 5, 0]), right.x - 1 + flip(t, 4), hand.y + 1, 3, long);
            rect(ctx, GOLD, right.x - 1 + flip(t, 4), hand.y + 1, 2, long);
        }
        if (t > 0.3 && t < 3.1) drawVessel(ctx, 'wafer', right.x, right.y - 1, { mirrored: true, turn: -Math.round(3 * span(t, 1.8, 1.95) * (1 - span(t, 2.45, 2.6))), level: t < 1.7 ? span(t, 0.9, 1.5) : drains(t, 1.95, 2.4) });
        if (t > 2.4 && t < 4.4) { // a moustache for her...
            rect(ctx, GOLD, mouth.x - 4, mouth.y - 3, 8, 1);
            rect(ctx, GOLD, mouth.x - 5, mouth.y - 2, 2, 1);
            rect(ctx, GOLD, mouth.x + 3, mouth.y - 2, 2, 1);
        }
        for (const from of [3.15, 3.45, 3.75]) burst(ctx, 141, 121, t - from, { count: 5, speed: 22, fall: 120, size: 1, seconds: 0.4, colours: [rgb([6, 4, 1]), GOLD] });
        if (t > 3.25 && t < 4.15) say(ctx, 'THE CUP, TOO?', { y: 84, small: true });
        if (t > 4.3) mark(ctx, 'MEEE-HIC.', 124, 98, WHITE); // ...and a hiccup for him
    },
    cues: [[0.4, own.cork], [0.6, own.gloop], [1.95, own.slurp(0.45)], [3.15, own.crunch], [3.45, own.crunch], [3.75, own.crunch], [4.3, snd.bleat], [4.72, own.hic(660)]]
};

// --- Traudl: just for the vitamins -----------------------------------------------------------------------------------

const traudl = {
    name: 'RUMTOPF', about: ['FRUIT IN RUM. IT WENT IN', 'IN 1974 AND LIKES IT THERE.'], line: 'ONLY THE FRUIT',
    strength: 0.4, vessel: 'crock', seconds: 5,
    pose(t) {
        const spins = t > 3.1 && t < 4.2;
        const pose = { act: { spring: spins ? 6 + Math.round(Math.sin(t * 24) * 4 * (1 - span(t, 3.1, 4.2))) : 0 } };
        const crock = [[0, 10], [0.4, 8], [1.7, 8], [2.05, -9], [3, -9], [3.35, 8], [4.1, 8], [4.45, 10]];
        if (t < 4.45) {
            const hands = (side) => path(t, crock.map(([at, dy]) => [at, side * (dy > 9 ? 15 : 12), dy]));
            pose.right = hands(1);
            pose.free = t > 0.75 && t < 1.6 ? path(t, [[0.75, -12, 8], [0.9, -4, 2], [1.05, -4, 2], [1.25, -4, -11], [1.4, -4, -11], [1.6, -12, 8]]) : hands(-1);
        }
        if (t > 1.25 && t < 1.7) Object.assign(pose, { mouth: flip(t, 8) ? 'grit' : 'kiss', eyes: 'shut' });
        else if (t > 2 && t < 3) Object.assign(pose, gulping(t), { crouch: flip(t, 5) });
        else if (t >= 3 && t < 4.2) Object.assign(pose, { mouth: t < 3.5 ? 'oh' : 'grin', flush: 3, slip: flip(t, 9), air: Math.round(hump(t, 3.05, 0.35) * 5) });
        else if (t >= 4.2) Object.assign(pose, { mouth: 'grin', flush: 1 });
        return pose;
    },
    front(ctx, t, { hand, right, mouth }) {
        if (t > 0.12 && t < 4.35) {
            const y = Math.round(right.y) - 1;
            const level = t < 2 ? 1 : 0.15 + 0.85 * drains(t, 2.1, 2.9);
            if (t > 0.65 && t < 1.7) for (const [dx, colour] of [[-5, [7, 0, 1]], [1, [7, 4, 0]], [5, [5, 0, 3]]]) ball(ctx, rgb(colour), CX + dx, y - 9, 2); // floating since 1974
            drawVessel(ctx, 'crock', CX, y, { level });
            for (const at of [t > 0.75 && t < 1.6 ? null : hand.x, right.x]) if (at !== null) box(ctx, rgb([7, 5, 3]), at - 2, y - 2, 4, 5);
            if (t < 0.7) box(ctx, rgb([5, 5, 5]), CX - 9 - Math.round(span(t, 0.5, 0.7) * 24), y - 11 - Math.round(span(t, 0.5, 0.7) * 9), 18, 2); // the lid
        }
        if (t > 0.95 && t < 1.3) ball(ctx, rgb([7, 0, 1]), hand.x + 1, hand.y - 4, 2);
        burst(ctx, mouth.x, mouth.y + 1, t - 1.35, { count: 6, speed: 20, fall: 110, size: 1, seconds: 0.4, colours: [rgb([7, 0, 1]), rgb([7, 4, 4])] });
        if (t > 1.3 && t < 1.95) say(ctx, 'VITAMIN C!', { y: 82 });
        if (t > 2.1 && t < 3) mark(ctx, 'GLUCK', 198, 98 - Math.round(((t * 2.5) % 1) * 9), WHITE);
        if (t > 3.05 && t < 3.6) crack(ctx, mouth.x, mouth.y - 14, (t - 3.05) % 0.3);
        if (t > 3.5) say(ctx, 'ALL FRUIT.', { y: 82, small: true });
    },
    cues: [[0.5, own.lid], [1, snd.plop], [1.3, snd.munch], [1.45, snd.munch], [2.1, own.swallow(5, 0.18)], [3.05, snd.boing], [3.3, own.hic(520)], [3.9, snd.tingle]]
};

export const WOMEN = { vroni, resi, zenzi, gretl, toni, mitzi, liesl, traudl };
