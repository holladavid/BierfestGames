import { rgb } from '../../render/palette.js';
import { drawText } from '../../render/PixelFont.js';
import { poured } from '../../render/occasion.js';
import { BLACK, CX, WHITE, ball, box, rect, stick } from './frontPixels.js';

// What makes each figure one of a kind in the front view: the thing their story is about.
// The hose of Chug Siphon comes down on the right of the head, so whatever sticks out
// does so on the left.
//
// Every figure can have four layers; each gets the same `at`:
//   behind  before everything else: what is carried on the back
//   legs    right over the legs, below trousers and skirt
//   body    over the clothes, under the arms
//   front   over everything
// at: { hx, hy } top left of the 15 x 12 face, ty top of the shirt, time in seconds, look,
//     hands: false while the arms are thrown up or clutch the belly
//     rest: both arms down, nothing at the mouth; chewing: nothing at the mouth
//     left, right: how far each hand is from the hip { x, y }
//     knees [px, px]: how far each knee is pushed sideways; crouch: px the body is lower
//     tilt, lift: how far the hat has left the head
//     feet [px, px]: how far each foot is off the ground
//     out: how much wider the shoulders are than on the plain figure (builds.js), px on each side
//     floor: where the ground is; legs: { x: [left, right], w, sock } of the calves
//     mirrored: the figure is drawn the other way round
//     act: what a ritual (rituals/) or a drink (drinks/) does with the trademark; {} most of the time

const WOOD = [rgb([5, 3, 1]), rgb([3, 1, 0])];
const GOLD = rgb([7, 6, 1]);
const STEEL = [rgb([6, 6, 7]), rgb([4, 4, 5])];
const RED = rgb([6, 0, 1]);
const LEAF = rgb([1, 5, 1]);

function mug(ctx, x, y, empty = false) {
    if (empty) {
        box(ctx, rgb([5, 6, 6]), x, y, 5, 7);
        rect(ctx, rgb([3, 4, 5]), x + 1, y + 1, 3, 5);
        return;
    }
    box(ctx, poured(GOLD), x, y, 5, 7);
    rect(ctx, rgb(poured([7, 7, 4])), x + 1, y + 2, 1, 4);
    rect(ctx, rgb(poured([6, 4, 0])), x + 4, y + 2, 1, 5);
    rect(ctx, WHITE, x - 1, y - 1, 7, 2);
}

export function clover(ctx, x, y) {
    rect(ctx, BLACK, x - 1, y - 1, 7, 7);
    [[0, 0], [3, 0], [0, 3], [3, 3]].forEach(([dx, dy]) => rect(ctx, rgb([1, 6, 1]), x + dx, y + dy, 2, 2));
}

/** Rubber boots, up to the calves: whoever parks a trailer in a meadow knows why. `off`: the right one is somewhere else. */
function rubberBoots(ctx, { legs, knees, feet, act }) {
    legs.x.forEach((straight, i) => {
        if (i && act.barefoot) return;
        const [x, floor] = [straight + (feet[i] ? knees[i] : 0), 171 - feet[i]];
        box(ctx, rgb([1, 4, 1]), x - 1, floor - 14, legs.w + 2, 12);
        rect(ctx, rgb([2, 6, 2]), x - 1, floor - 14, legs.w + 2, 1);
        rect(ctx, rgb([2, 6, 2]), x, floor - 12, 1, 9);
        box(ctx, rgb([1, 4, 1]), i ? x - 1 : x - 4, floor - 4, legs.w + 5, 4);
        rect(ctx, rgb([6, 5, 3]), i ? x - 1 : x - 4, floor, legs.w + 5, 1);
    });
}

/** Two of them, a long one and a round one, and one uniform. */
const fireman = {
    body(ctx, { ty }) { // two rows of buttons, and a belt that has carried people
        for (const x of [CX - 5, CX + 4]) for (let y = ty + 2; y < ty + 11; y += 3) rect(ctx, GOLD, x, y, 2, 2);
        rect(ctx, BLACK, CX - 12, ty + 11, 25, 4);
        rect(ctx, rgb([6, 1, 0]), CX - 12, ty + 12, 25, 2);
        rect(ctx, GOLD, CX - 2, ty + 11, 5, 4);
    },
    front(ctx, { hx, hy, tilt, lift }) { // the helmet of his grandfather
        const [x, y] = [hx + tilt, hy + lift];
        box(ctx, rgb([6, 0, 1]), x + 6, y - 11, 3, 6);
        box(ctx, GOLD, x + 1, y - 7, 13, 3);
        box(ctx, GOLD, x - 1, y - 5, 17, 5);
        rect(ctx, rgb([7, 7, 5]), x + 2, y - 6, 4, 2);
        rect(ctx, rgb([5, 3, 0]), x + 12, y - 5, 4, 5);
        box(ctx, rgb([5, 3, 0]), x - 3, y, 21, 1);
        rect(ctx, rgb([6, 0, 1]), x + 6, y - 4, 4, 3);
    }
};

export const QUIRKS = {
    burgl: {
        legs: rubberBoots,
        front(ctx, { hx, hy }) { // she has slept in the hay, and it does not want to leave her
            for (const [dx, dy, w] of [[-2, -4, 4], [5, -5, 3], [11, -4, 5], [15, 1, 3]]) rect(ctx, rgb([7, 7, 2]), hx + dx, hy + dy, w, 1);
        }
    },
    vitus: {
        legs: rubberBoots,
        front(ctx, { hx, hy, tilt, lift }) { // the cap of the club, the wrong way round
            const [x, y] = [hx + tilt, hy + lift];
            box(ctx, rgb([1, 4, 1]), x, y - 5, 15, 6);
            rect(ctx, rgb([2, 6, 2]), x + 1, y - 5, 13, 1);
            box(ctx, rgb([7, 6, 1]), x + 4, y - 1, 7, 2);
        }
    },
    host: {
        body(ctx, { ty }) { // his apron, and the cloth he wipes everything with
            const [green, dark] = [rgb([0, 3, 1]), rgb([0, 2, 0])];
            box(ctx, green, CX - 12, ty + 13, 25, 20);
            rect(ctx, dark, CX - 12, ty + 13, 25, 2);
            rect(ctx, dark, CX - 12, ty + 15, 2, 18);
            rect(ctx, rgb([7, 6, 1]), CX - 1, ty + 13, 3, 2);
            box(ctx, WHITE, CX + 5, ty + 16, 5, 9);
            rect(ctx, rgb([3, 4, 7]), CX + 5, ty + 22, 5, 1);
        }
    },
    fireman, fireman_round: fireman,
    clara: {
        behind(ctx, { hx, hy }) { // the pony tail
            const [hair, dark] = [rgb([7, 3, 0]), rgb([5, 1, 0])];
            for (const [dx, dy, w, h] of [[13, -5, 7, 5], [17, -3, 6, 13], [18, 9, 5, 8], [19, 16, 3, 5]]) box(ctx, hair, hx + dx, hy + dy, w, h);
            rect(ctx, dark, hx + 18, hy, 1, 14);
        },
        body(ctx, { ty }) { // the jacket of her club: the zip, two stripes down either side, and a whistle
            const [green, light] = [rgb([1, 5, 2]), rgb([7, 7, 7])];
            rect(ctx, green, CX - 8, ty, 17, 12);
            rect(ctx, light, CX, ty, 1, 12);
            for (const x of [CX - 7, CX + 7]) rect(ctx, light, x, ty, 1, 12);
            rect(ctx, RED, CX - 3, ty, 1, 4); rect(ctx, RED, CX + 3, ty, 1, 4);
            box(ctx, STEEL[0], CX - 2, ty + 4, 4, 2);
        },
        front(ctx, { hx, hy }) { // what the sweatband does not hold
            const hair = rgb([7, 3, 0]);
            box(ctx, hair, hx + 1, hy - 5, 13, 4);
            rect(ctx, rgb([4, 6, 7]), hx, hy - 1, 15, 1);
            for (const dx of [-1, 14]) rect(ctx, hair, hx + dx, hy + 1, 2, 7);
        }
    },
    smith: { // the pride of the Lower Village: a leather apron, and the small hammer
        body(ctx, { ty }) {
            const [leather, seam] = [rgb([4, 2, 1]), rgb([2, 1, 0])];
            box(ctx, leather, CX - 6, ty + 4, 13, 10);
            box(ctx, leather, CX - 10, ty + 14, 21, 17);
            rect(ctx, leather, CX - 6, ty + 12, 13, 4);
            rect(ctx, seam, CX - 10, ty + 14, 21, 1);
            rect(ctx, seam, CX - 1, ty + 20, 6, 5); // the pocket
            for (const x of [CX - 9, CX + 7]) rect(ctx, seam, x, ty, 3, 5);
            stick(ctx, WOOD[0], CX + 1, ty + 13, CX + 1, ty + 21, 2);
            box(ctx, STEEL[1], CX - 2, ty + 10, 8, 4);
        }
    },
    sepp: {
        behind(ctx, { ty: shoulders, act, out }) { // his chair, strapped to his back; now and then it hiccups
            const ty = shoulders - (act.hic ?? 0);
            for (const x of [CX - 19 - out, CX + 17 + out]) {
                box(ctx, WOOD[0], x, ty - 15, 3, 46);
                rect(ctx, WOOD[1], x + 2, ty - 15, 1, 46);
                if (!act.open || x > CX) ball(ctx, WOOD[0], x + 1, ty - 17, 2);
                else rect(ctx, BLACK, x, ty - 16, 3, 1);
            }
            for (const y of [ty - 12, ty - 4]) {
                box(ctx, WOOD[0], CX - 16 - out, y, 33 + out * 2, 4);
                rect(ctx, WOOD[1], CX - 16 - out, y + 3, 33 + out * 2, 1);
            }
        },
        body(ctx, { ty }) { // years of badges
            [[-10, 3, RED], [-10, 7, GOLD], [9, 4, STEEL[0]]].forEach(([dx, dy, c]) => box(ctx, c, CX + dx, ty + dy, 2, 2));
        }
    },
    vroni: {
        front(ctx, { hx, hy, ty, hands, rest, left, right, act, out }) {
            stick(ctx, GOLD, hx - 5, hy - 1, hx - 1, hy + 4); // pencil behind the ear
            rect(ctx, rgb([7, 2, 3]), hx - 5, hy - 1, 1, 1);
            [[2, 6], [4, 7], [11, 6], [13, 7]].forEach(([dx, dy]) => rect(ctx, rgb([5, 2, 0]), hx + dx, hy + dy, 1, 1));
            if (!hands || act.handsFree) return;
            for (const side of rest && !act.oneArm ? [-1, 1] : [-1]) {
                const by = (side < 0 ? left : right).x || side * out; // a hand that rests is as far out as the shoulders
                const at = (dx) => (side < 0 ? CX - dx : CX + dx - 4) + by;
                [[22, 5], [28, 5], [31, 12], [25, 12], [19, 12]].forEach(([dx, dy]) =>
                    mug(ctx, at(dx), ty + dy + (side < 0 ? left : right).y, act.poured));
            }
        }
    },
    xaver: {
        behind(ctx, { ty, act }) { // the last sword, across his back
            if (act.drawn) return;
            stick(ctx, STEEL[0], CX - 13, ty - 5, CX + 21, ty + 33, 3);
            for (let i = 0; i < 34; i++) rect(ctx, STEEL[1], CX - 12 + i, ty - 3 + Math.round(i * 1.1), 1, 1);
            stick(ctx, GOLD, CX - 19, ty + 1, CX - 10, ty - 9, 2);
            stick(ctx, RED, CX - 20, ty - 12, CX - 16, ty - 7, 2);
            ball(ctx, GOLD, CX - 21, ty - 14, 2);
        },
        front(ctx, { hx, hy }) { // the waxed ends of the moustache, and an earring
            const hair = rgb([7, 3, 0]);
            [[-4, 6, 5, 2], [-5, 3, 2, 4], [14, 6, 5, 2], [18, 3, 2, 4]].forEach(([dx, dy, w, h]) => box(ctx, hair, hx + dx, hy + dy, w, h));
            rect(ctx, hair, hx - 3, hy + 6, 21, 2);
            rect(ctx, GOLD, hx - 2, hy + 9, 2, 2);
        }
    },
    resi: {
        behind(ctx, { hx, hy }) { // fork and spoon hold the bun
            stick(ctx, STEEL[0], hx - 1, hy - 13, hx + 14, hy - 3);
            [[-3, -14], [-2, -15], [-1, -16]].forEach(([dx, dy]) => rect(ctx, STEEL[0], hx + dx, hy + dy, 2, 1));
            stick(ctx, WOOD[0], hx + 15, hy - 13, hx, hy - 3);
            ball(ctx, WOOD[0], hx + 15, hy - 13, 1);
        },
        front(ctx, { hx, hy }) { // hoops that ring when she talks
            for (const x of [hx - 4, hx + 15]) {
                rect(ctx, GOLD, x, hy + 8, 4, 1);
                rect(ctx, GOLD, x, hy + 12, 4, 1);
                rect(ctx, GOLD, x, hy + 8, 1, 5);
                rect(ctx, GOLD, x + 3, hy + 8, 1, 5);
            }
        }
    },
    flori: {
        body(ctx, { ty, look }) { // shirt open, gold chain, heart on his trousers
            const skin = rgb(look.skin.base);
            [[4, 9], [3, 7], [3, 7], [2, 5], [1, 3]].forEach(([dx, w], dy) => rect(ctx, skin, CX - dx, ty + dy, w, 1));
            [[-3, 1], [-2, 2], [-1, 3], [0, 4], [1, 3], [2, 2], [3, 1]].forEach(([dx, dy]) => rect(ctx, GOLD, CX + dx, ty + dy, 1, 1));
            rect(ctx, RED, CX - 9, 143, 2, 2);
            rect(ctx, RED, CX - 6, 143, 2, 2);
            rect(ctx, RED, CX - 9, 144, 5, 2);
            rect(ctx, RED, CX - 8, 146, 3, 1);
            rect(ctx, RED, CX - 7, 147, 1, 1);
        },
        front(ctx, { hx, hy }) { // a rose behind the ear
            box(ctx, LEAF, hx - 6, hy + 5, 3, 2);
            ball(ctx, RED, hx - 3, hy + 1, 2);
            rect(ctx, rgb([7, 3, 4]), hx - 4, hy, 2, 1);
            rect(ctx, rgb([4, 0, 0]), hx - 3, hy + 2, 2, 1);
        }
    },
    zenzi: {
        front(ctx, { hx, hy, time, tilt, lift, bloom, act }) { // Gertrud, who can grow if she likes somebody
            const root = { x: hx + 3 + tilt, y: hy - 6 + lift };
            const x = root.x + Math.round(Math.sin(time * 1.6) + bloom * 40);
            const y = root.y - 3 - Math.round(Math.sin(bloom * Math.PI) * 14 - bloom * 7);
            if (bloom > 0) {
                const steps = 24;
                const stem = Array.from({ length: steps }, (_, i) => {
                    const t = i / steps;
                    return [Math.round(root.x + (x - root.x) * t), Math.round(root.y + (y - root.y) * t - Math.sin(t * Math.PI) * 19 * bloom)];
                });
                stem.forEach(([sx, sy]) => rect(ctx, BLACK, sx - 1, sy - 1, 4, 4));
                stem.forEach(([sx, sy], i) => rect(ctx, i % 3 ? LEAF : rgb([0, 3, 0]), sx, sy, 2, 2));
                const [lx, ly] = stem[12];
                box(ctx, LEAF, lx - 2, ly - 5, 5, 3);
            }
            const full = Math.round(act.grown ?? 0); // px she has put on since the last watering
            ball(ctx, rgb([7, 6, 0]), x, y, 4 + full);
            [[-6, 0], [6, 0], [0, -6], [-4, -4], [4, -4], [-4, 4], [4, 4]].forEach(([dx, dy]) =>
                box(ctx, rgb([7, 5, 0]), x + dx + Math.sign(dx) * full - 1, y + dy + Math.sign(dy) * full - 1, 2 + (full >> 1), 2 + (full >> 1)));
            ball(ctx, rgb([7, 6, 0]), x, y, 4 + full);
            rect(ctx, rgb([4, 2, 0]), x - 3 - (full >> 1), y - 2 - (full >> 1), 7 + (full >> 1) * 2, 5 + (full >> 1) * 2);
            const eye = full > 2 ? 2 : 1;
            rect(ctx, WHITE, x - 1 - eye, y - eye, eye, eye);
            rect(ctx, WHITE, x + 2, y - eye, eye, eye);
            rect(ctx, rgb([7, 2, 2]), x - eye, y + eye, eye * 2 + 1, Math.floor(time * 3) % 3 ? 1 : 2);
        }
    },
    hias: {
        front(ctx, { hx, hy, time, chewing, act }) {
            if (chewing) stick(ctx, rgb([7, 6, 3]), hx - 6, hy + 13, hx + 3, hy + 10); // a straw
            for (const [n, speed] of act.noFlies ? [] : [[0, 2.3], [1, -1.7]]) { // his flies
                const angle = time * speed + n * 2.5;
                const x = Math.round(hx + 7 + Math.cos(angle) * 14);
                const y = Math.round(hy - 5 + Math.sin(angle * 1.3) * 6);
                rect(ctx, rgb([6, 6, 7]), x - 1, y - 1, 3, 1);
                rect(ctx, BLACK, x, y, 2, 2);
            }
        }
    },
    gretl: {
        behind(ctx, { ty }) { // the yoga mat
            box(ctx, rgb([0, 5, 6]), CX - 22, ty - 6, 45, 6);
            rect(ctx, rgb([0, 3, 5]), CX - 22, ty - 2, 45, 2);
            for (const x of [CX - 22, CX + 19]) {
                box(ctx, rgb([3, 7, 7]), x, ty - 6, 4, 6);
                rect(ctx, rgb([0, 3, 5]), x + 1, ty - 4, 2, 2);
            }
        },
        legs(ctx, { knees, feet, legs }) { // leg warmers
            legs.x.forEach((x, side) => [159, 161, 163, 165].forEach((y, i) => {
                if (y - feet[side] > 155) rect(ctx, i % 2 ? rgb([7, 2, 5]) : rgb([0, 6, 7]), x + knees[side], y - feet[side], legs.w, 2);
            }));
        }
    },
    wastl: {
        legs(ctx, { knees, feet, legs }) { // rainbow socks
            legs.x.forEach((x, side) => [[7, 0, 0], [7, 4, 0], [7, 7, 0], [0, 6, 1], [1, 4, 7], [5, 1, 6]]
                .forEach((c, i) => { if (i * 2 < 12 - feet[side]) rect(ctx, rgb(c), x + knees[side], 154 + i * 2, legs.w, 2); }));
        },
        body(ctx, { ty }) { // the medallion of peace
            stick(ctx, GOLD, CX - 5, ty, CX - 1, ty + 5);
            stick(ctx, GOLD, CX + 5, ty, CX + 1, ty + 5);
            ball(ctx, GOLD, CX, ty + 8, 4);
            ball(ctx, rgb([2, 0, 4]), CX, ty + 8, 2);
            rect(ctx, GOLD, CX, ty + 5, 1, 7);
            rect(ctx, GOLD, CX - 1, ty + 9, 3, 1);
        },
        front(ctx, { hx, hy, look, act }) { // a thin goatee with a bead in it
            if (act.eye) { // the third one opens: 1 a slit, 2 wide; 3 looks left, 4 looks right
                box(ctx, WHITE, hx + 4, hy + (act.eye > 1 ? 0 : 1), 7, act.eye > 1 ? 4 : 1);
                if (act.eye > 1) box(ctx, rgb([5, 0, 6]), hx + [6, 6, 5, 8][act.eye - 1], hy + 1, 2, 2);
            }
            box(ctx, rgb(look.hair[0]), hx + 6, hy + 12, 3, 6);
            rect(ctx, GOLD, hx + 6, hy + 15, 3, 1);
        }
    },
    toni: {
        body(ctx, { mirrored }) { // her place of work, on the apron
            ctx.save();
            if (mirrored) { // it can be read all the same
                ctx.translate(2 * CX, 0);
                ctx.scale(-1, 1);
            }
            ctx.textAlign = 'center';
            ctx.font = '6px monospace';
            ctx.fillStyle = BLACK;
            drawText(ctx, 'VIP', CX, 151);
            ctx.restore();
        },
        front(ctx, { hx, hy, ty }) { // the wire in her ear and a plaster on her cheek
            [[-3, 6], [-4, 8], [-3, 10], [-4, 12], [-3, 14], [-2, 16]].forEach(([dx, dy]) => rect(ctx, WHITE, hx + dx, hy + dy, 1, 2));
            rect(ctx, WHITE, hx - 2, ty - 1, 2, 1);
            rect(ctx, rgb([7, 6, 4]), hx + 10, hy + 9, 4, 2);
            rect(ctx, rgb([5, 3, 1]), hx + 11, hy + 9, 1, 2);
        }
    },
    korbi: {
        body(ctx, { ty }) { // studs
            [2, 9, 12].forEach((dy) => [CX - 6, CX + 6].forEach((x) => rect(ctx, WHITE, x, ty + dy, 1, 1)));
        },
        front(ctx, { hx, hy }) { // spiked collar, rings in nose and brow
            box(ctx, rgb([1, 1, 1]), CX - 5, hy + 14, 11, 2);
            [-5, -2, 1, 4].forEach((dx) => rect(ctx, STEEL[0], CX + dx, hy + 13, 2, 3));
            rect(ctx, STEEL[0], hx + 7, hy + 8, 2, 1);
            rect(ctx, STEEL[0], hx + 2, hy + 2, 1, 2);
            rect(ctx, STEEL[0], hx - 2, hy + 7, 1, 2);
        }
    },
    mitzi: {
        front(ctx, { hx, hy, act }) { // snow on the summit, goggles, and the flag of the Alpine Club
            const top = hy - 10;
            const melt = act.melt ?? 0; // 0..1: how much of the snow is water by now
            [5, 7, 9, 10, 11].forEach((half, i) => { if (i < 5 - melt * 5) rect(ctx, WHITE, hx + 7 - half + Math.round(melt * 4), top + i, (half - Math.round(melt * 4)) * 2 + 1, 1); });
            [[-3, 3], [1, 2], [5, 4], [9, 2], [13, 4], [16, 2]].forEach(([dx, h], i) => { if (i % 3 >= melt * 3.2 - 0.2) rect(ctx, WHITE, hx + dx, top + 5, 2, Math.ceil(h * (1 - melt))); });
            if (melt < 0.3) rect(ctx, rgb([5, 6, 7]), hx - 2, top + 4, 8, 1);
            stick(ctx, WOOD[0], hx + 7, top - 7, hx + 7, top);
            box(ctx, RED, hx + 1, top - 8, 6, 4);
            rect(ctx, WHITE, hx + 1, top - 6, 6, 1);
            const down = Math.round(act.goggles ?? 0); // px, and higher glasses once they are on
            const tall = down > 3 ? 1 : 0;
            box(ctx, rgb([1, 1, 2]), hx - 1, hy - 2 + down, 17, 4 + tall);
            rect(ctx, rgb([7, 4, 0]), hx + 1, hy - 1 + down, 6, 2 + tall);
            rect(ctx, rgb([7, 4, 0]), hx + 8, hy - 1 + down, 6, 2 + tall);
            rect(ctx, rgb([7, 7, 4]), hx + 2, hy - 1 + down, 2, 1);
            rect(ctx, rgb([7, 7, 4]), hx + 9, hy - 1 + down, 2, 1);
        }
    },
    girgl: {
        behind(ctx, { ty, floor }) { // the brush
            const [x, y] = [CX - 17, ty - 20];
            stick(ctx, WOOD[0], x, y, x, floor - 8, 2);
            for (let i = 0; i < 12; i++) {
                const angle = (i / 12) * Math.PI * 2;
                stick(ctx, rgb(i % 2 ? [3, 3, 4] : [4, 4, 5]), x, y, x + Math.cos(angle) * 9, y + Math.sin(angle) * 9);
            }
            ball(ctx, rgb([2, 2, 2]), x, y, 3);
        },
        front(ctx, { hx, hy, act }) { // red neckerchief, and soot
            box(ctx, RED, CX - 5, hy + 13, 11, 3);
            box(ctx, RED, CX - 2, hy + 17, 4, 3);
            const soot = rgb([2, 1, 1]);
            if (act.clean) return; // for once
            [[1, 6, 3, 2], [2, 8, 2, 1], [10, 1, 3, 1], [12, 8, 2, 2], [7, 6, 2, 1]].forEach(([dx, dy, w, h]) => rect(ctx, soot, hx + dx, hy + dy, w, h));
        }
    },
    liesl: {
        front(ctx, { hx, hy, ty, time, tilt, lift, act, out, mirrored }) { // Gustl looks over her shoulder and chews a ticket
            const chew = act.gape ? 2 : Math.floor(time * (act.munches ? 9 : 4)) % 2;
            const [x, y] = [CX - 23 - out + (act.reach ?? 0), ty - 15];
            const [coat, shade] = [rgb([7, 7, 6]), rgb([5, 5, 5])];
            stick(ctx, WOOD[0], x + 2, y - 5, x + 3, y - 1);
            stick(ctx, WOOD[0], x + 8, y - 5, x + 7, y - 1);
            box(ctx, coat, x - 3, y + 2, 4, 2);
            box(ctx, coat, x + 10, y + 2, 4, 2);
            box(ctx, coat, x + 1, y, 9, 8);
            box(ctx, coat, x + 2, y + 7 + chew, 7, 5);
            rect(ctx, coat, x + 2, y + 5, 7, 4);
            [x + 2, x + 7].forEach((ex) => { rect(ctx, GOLD, ex, y + 3, 2, 2); rect(ctx, BLACK, ex, y + 4, 2, 1); });
            rect(ctx, BLACK, x + 4, y + 8, 1, 1);
            rect(ctx, BLACK, x + 6, y + 8, 1, 1);
            box(ctx, shade, x + 4, y + 13 + chew, 3, 4); // beard
            if (!act.gape) box(ctx, act.munches === 'gold' ? GOLD : rgb([7, 3, 5]), x - 3, y + 9 + chew, 5, 3);
            box(ctx, WHITE, hx + 10 + tilt, hy - 9 + lift, 4, 7); // her lucky ticket, tucked into the scarf
            rect(ctx, RED, hx + 11 + tilt, hy - 7 + lift, 2, 1);
            rect(ctx, RED, hx + (mirrored ? 11 : 12) + tilt, hy - 6 + lift, 1, 3); // number 7, from either side
        }
    },
    alois: {
        front(ctx, { hx, hy, ty, look, hands, left, act, out, floor }) {
            // sixty years of beard, tied up so that nobody treads on it
            const [hair, shade] = look.hair.map(rgb);
            const rolled = act.rolled ?? 0; // 0..1: the beard goes up like a blind
            const rows = [[1, 13, 8], [2, 11, 4], [3, 9, 4], [4, 7, 4]].slice(0, 4 - Math.floor(rolled * 3.5));
            const end = rows.reduce((y, [dx, w, h]) => {
                box(ctx, hair, hx + dx, y, w, h);
                return y + h;
            }, hy + 13);
            rect(ctx, hair, hx + 1, hy + 12, 13, 2); // grows out of the beard in front.js
            for (let i = 0; i < 6 - Math.floor(rolled * 5); i++) rect(ctx, shade, hx + 4 + (i % 3) * 3, hy + 14 + i * 2, 1, 3);
            if (rolled) box(ctx, shade, hx + 1, end - 2, 13, 3); // the roll
            const bow = rolled ? end + 1 : hy + 29;
            box(ctx, RED, hx + 3, bow, 3, 3);
            box(ctx, RED, hx + 9, bow, 3, 3);
            rect(ctx, RED, hx + 6, bow + 1, 3, 1);
            if (!hands) return;
            const [x, top] = [CX - 21 + (act.leans ? -out : left.x || -out), ty + 12 + (act.leans ? 0 : left.y)];
            stick(ctx, WOOD[0], x, top, x, floor - 2 + (act.leans ? 0 : Math.min(0, left.y)), 2); // walking stick with badges
            stick(ctx, WOOD[0], x - 4, top, x, top, 2);
            [[8, STEEL[0]], [13, GOLD], [18, RED]].forEach(([dy, c]) => rect(ctx, c, x, top + dy, 2, 3));
        }
    },
    traudl: {
        body(ctx) { // the heart drops
            box(ctx, rgb([4, 2, 0]), CX - 3, 145, 7, 8);
            box(ctx, WHITE, CX - 1, 142, 3, 2);
            rect(ctx, WHITE, CX - 2, 147, 5, 4);
            rect(ctx, RED, CX - 1, 147, 1, 2);
            rect(ctx, RED, CX + 1, 147, 1, 2);
            rect(ctx, RED, CX, 148, 1, 2);
        }
    }
};

/** What drifts up beside them in the lobby: BLA, Zzz, a puff, notes, hearts, luck. */
const AURAS = {
    resi: 'BLA', wastl: 'Z', toni: 'Z', hias: 'puff', gretl: 'puff', korbi: 'note', mitzi: 'note',
    flori: 'heart', traudl: 'heart', girgl: 'clover', liesl: 'clover'
};

/** (x, y) is the ground under the figure, as for drawFrontFigure(). */
export function drawAura(ctx, look, x, y, time) {
    const kind = AURAS[look.id];
    if (!kind) return;
    for (const n of [0, 1]) {
        const age = (time * 0.45 + n * 0.5) % 1;
        const px = Math.round(x + 22 + n * 6 + Math.sin(age * 7 + n) * 3);
        const py = Math.round(y - 52 - age * 26);
        if (kind === 'puff') {
            const size = 2 + Math.round(age * 4);
            rect(ctx, rgb(age < 0.6 ? [3, 5, 1] : [2, 3, 1]), px - size, y - 26 - Math.round(age * 14), size * 2, size + 1);
        } else if (kind === 'heart') {
            rect(ctx, RED, px, py, 2, 2);
            rect(ctx, RED, px + 3, py, 2, 2);
            rect(ctx, RED, px, py + 1, 5, 2);
            rect(ctx, RED, px + 1, py + 3, 3, 1);
            rect(ctx, RED, px + 2, py + 4, 1, 1);
        } else if (kind === 'note') {
            rect(ctx, GOLD, px, py + 4, 2, 2);
            rect(ctx, GOLD, px + 2, py, 1, 6);
            rect(ctx, GOLD, px + 3, py + 1, 1, 2);
        } else if (kind === 'clover') {
            clover(ctx, px, py);
        } else {
            ctx.font = kind === 'Z' ? '8px monospace' : '6px monospace';
            ctx.textAlign = 'left';
            ctx.fillStyle = kind === 'Z' ? rgb([5, 6, 7]) : WHITE;
            drawText(ctx, kind, px, py);
        }
    }
}
