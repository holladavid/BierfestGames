/**
 * The medal ceremony: the three best in full size, whoever they are; medals that move with the
 * chest they hang on and are handed over from bronze to gold; beer that is gold.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOOKS } from '../js/shared/athlete/looks.js';
import { textWidth } from '../js/render/PixelFont.js';
import { MUGS, SIZE, TABLE, goldAt } from '../js/ui/GoldenBeer.js';
import VictoryPodium from '../js/ui/VictoryPodium.js';
import Fireworks from '../js/ui/prizegiving/Fireworks.js';
import Wish from '../js/ui/prizegiving/Wish.js';
import { BLOCK_W, MAST, SPOTS } from '../js/ui/ceremonyStage.js';
import { glintAt } from '../js/ui/medals.js';
import { HANDS, honoursOf, medalHeight } from '../js/ui/prizegiving/honours.js';

/** Notes where everything lands on the stage, pictures included. */
function recorder() {
    const boxes = [];
    const stack = [];
    let [dx, dy, fill] = [0, 0, ''];
    return {
        boxes, font: '', textAlign: '', canvas: { width: 320, height: 200 },
        save() { stack.push([dx, dy]); }, restore() { [dx, dy] = stack.pop(); },
        translate(x, y) { dx += x; dy += y; }, clearRect() {}, scale() {},
        set fillStyle(value) { fill = value; }, get fillStyle() { return fill; },
        fillRect(x, y, w, h) { boxes.push({ x: x + dx, y: y + dy, w, h, fill }); },
        drawImage(image, x, y) { boxes.push({ x: x + dx, y: y + dy, w: image.width, h: image.height, fill: 'picture' }); }
    };
}
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: recorder }) };

const PLAN = honoursOf();
/** A ceremony at one moment: beat, seconds since it began, promille of all three. */
function ceremony(looks, { beat = 0, phase = 'CELEBRATE', promille = 0, timer = 50, plan = PLAN } = {}) {
    return Object.assign(Object.create(VictoryPodium.prototype), {
        timer, scenery: timer, phase, plan, winner: null, wish: new Wish(), bodies: [], facts: new Map(),
        topThree: looks.map((look) => ({ look: look.id, player_name: look.name, promille, calculated_score: 9 })),
        musicPlayer: { isPlaying: true, getCurrentBeat: () => beat }
    });
}
const drawn = (podium, rank, beat) => {
    const ctx = recorder();
    podium.drawAthlete(ctx, rank, beat);
    return ctx.boxes;
};

test('all sixteen fit on every place: below the headline, off the flag, inside the picture', () => {
    for (const look of LOOKS) {
        for (const rank of [0, 1, 2]) {
            for (const beat of [0.25, 1.25, 4.25, 5.6]) {
                for (const [timer, phase] of [[50, 'CELEBRATE'], [50.7, 'CELEBRATE'], [53, 'CELEBRATE'], [24, 'HOIST'], [PLAN.hoch + 0.15, 'HONOURS'], [PLAN.calls[rank] + 1.2, 'HONOURS']]) {
                    const boxes = drawn(ceremony([look, look, look], { beat, promille: 2.5, timer, phase }), rank, beat);
                    const where = `${look.id} on place ${rank + 1}`;
                    assert.ok(Math.min(...boxes.map((b) => b.y)) >= 24, `${where}: head in the headline`);
                    assert.ok(Math.min(...boxes.map((b) => b.x)) >= -6, `${where}: cut off on the left`);
                    assert.ok(Math.max(...boxes.map((b) => b.x + b.w)) <= MAST.x + 6, `${where}: in front of the flag`);
                }
            }
        }
    }
});

test('the beam says whose turn it is, from bronze to gold; what stands in for somebody is announced as well', () => {
    const says = (looks, timer) => ceremony(looks, { timer, phase: 'HONOURS' }).announcement();
    const three = LOOKS.slice(0, 3);
    const { calls, rolls, hush, hoch } = PLAN;
    assert.deepEqual([0.2, calls[2] + 0.01, rolls[1][0] + 0.01, calls[1] + 0.01, hush[0] + 0.01, rolls[0][0] + 0.01, calls[0] + 0.01, hoch + 0.01].map((timer) => says(three, timer)),
        ['WHO IS IT?', `THIRD: ${three[2].name}`, 'WHO IS IT?', `SECOND: ${three[1].name}`, 'NOT A SOUND!', 'WHO IS IT?', `FIRST: ${three[0].name}`, 'HOCH! HOCH! HOCH!']);
    assert.equal(says(LOOKS.slice(0, 1), calls[2] + 0.01), 'THIRD: A PRETZEL');
    const anthem = [0, 0.6, 1.4, 2.7].map((bac) => `${VictoryPodium.prototype.getBacLabel(bac)} ${bac.toFixed(1)}‰`);
    for (const info of ['SECOND: MAXIMILIAN', 'HOCH! HOCH! HOCH!', ...anthem]) assert.ok(textWidth('THE PRIZE-GIVING', '8px monospace') + textWidth(info, '8px monospace') < 220, `${info}: both fit on the beam`);
});

test('the medal stays where it is on the chest, whatever the chest does', () => {
    const middle = ({ x, y, w, h }) => [x + w / 2, y + h / 2];
    for (const look of LOOKS) {
        for (const rank of [0, 1, 2]) {
            const places = new Set();
            for (const [beat, timer] of [[0, 50], [0.25, 50.3], [0.6, 50.7], [1.25, 51], [5.25, 52], [5.75, 53.1]]) {
                const at = { beat, timer, promille: 2.5 };
                const without = drawn(ceremony([look, look, look], { ...at, plan: { ...PLAN, calls: [Infinity, Infinity, Infinity] } }), rank, beat);
                const boxes = drawn(ceremony([look, look, look], at), rank, beat);
                const medal = boxes.find((box, i) => JSON.stringify(box) !== JSON.stringify(without[i])); // the first strip of its ribbon
                const [wide, high] = [9 + look.build.throat * 2, 7 + look.build.neck];
                const [neck] = boxes.filter((b) => b.w === wide && b.h === high && b.fill === '#000000').sort((a, b) => a.y - b.y); // not the shoes
                places.add(String([middle(medal)[0] - middle(neck)[0], middle(medal)[1] - middle(neck)[1]]));
            }
            assert.equal(places.size, 1, `${look.id} on place ${rank + 1}: ${[...places].join(' | ')}`);
        }
    }
});

test('nothing stands in the way of anything else', () => {
    const [first, second, third] = SPOTS.map(({ x }) => [x - BLOCK_W / 2, x + BLOCK_W / 2]);
    assert.ok(second[0] > 0 && second[1] < first[0] && first[1] < third[0] && third[1] < MAST.x);
    assert.ok(SPOTS[0].y < SPOTS[1].y && SPOTS[1].y < SPOTS[2].y, 'the winner stands highest');
    assert.ok(MUGS[0] >= TABLE.x && MUGS.at(-1) + SIZE.w < TABLE.x + TABLE.w && TABLE.x + TABLE.w < 320);
    const name = (text) => textWidth(text, 'bold 8px monospace');
    assert.ok(name('MMMMMMMMMM') <= BLOCK_W - 2, 'ten letters, as many as a name may have');
});

test('no place stays empty: a full Mass and a pretzel step in, and get their medals', () => {
    const podium = Object.assign(ceremony([LOOKS[0]]), { awarded: 0, sparks: new Fireworks(), band: { tusch() {} } });
    assert.deepEqual([0, 1, 2].map((rank) => podium.placeOf(rank).name), ['SEPP', 'FULL MASS', 'A PRETZEL']);
    for (const rank of [1, 2]) {
        const ctx = recorder();
        podium.drawStandIn(ctx, rank);
        assert.ok(ctx.boxes.length > 20, 'the prize and its medal');
    }
    const rings = [];
    for (const rank of [2, 1, 0]) { podium.award(rank); rings.push(podium.sparks.particles.length, podium.awarded); }
    assert.deepEqual(rings, [10, 1, 20, 2, 30, 3]);
    assert.ok([1, 2].every((rank) => podium.factOf(rank).lines.length), 'and there is something to be said about them');
});

test('a medal comes from above the head to the chest once, and stays there', () => {
    assert.equal(medalHeight(HANDS.reach - 0.01), null);
    assert.ok(medalHeight(HANDS.reach + 0.05) > 20);
    let before = Infinity;
    for (let since = HANDS.reach; since < HANDS.down + 2; since += 0.02) {
        assert.ok(medalHeight(since) <= before, `at ${since}`);
        before = medalHeight(since);
    }
    for (const later of [0, 1, 60]) assert.equal(medalHeight(HANDS.down + later), 0);
});

test('the medals glint one after the other, and only now and then', () => {
    const shine = [0, 1, 2].map((rank) => {
        let lit = 0;
        for (let t = 0; t < 26; t += 0.01) if (glintAt(rank, t)) lit++;
        return lit / 2600;
    });
    for (const share of shine) assert.ok(share > 0.15 && share < 0.3, `${share} of the time`);
    assert.ok(glintAt(0, 0.01) && !glintAt(1, 0.01) && !glintAt(2, 0.01));
});

test('winner and runners-up hop on the beat, never all by themselves', () => {
    const beat = { value: 0 };
    const podium = Object.assign(Object.create(VictoryPodium.prototype), {
        timer: 50, plan: PLAN, phase: 'CELEBRATE', anthemStarted: true, winner: null,
        musicPlayer: { isPlaying: true, getCurrentBeat: () => beat.value }
    });
    const hops = (value) => { beat.value = value; return [0, 1, 2].map((rank) => podium.hop(rank)); };
    assert.deepEqual(hops(4), [0, 0, 0]);
    assert.deepEqual(hops(4.25), [2, 1, 0]);
    assert.deepEqual(hops(5.25), [2, 0, 1]);
    assert.deepEqual(hops(5.8), [0, 0, 0]);
});

test('the beer is gold from rim to rim, brightest on the left', () => {
    const light = (i, j) => goldAt(i, j).match(/\d+/g).map(Number);
    for (let j = 0; j < SIZE.h; j++) {
        for (let i = 0; i < SIZE.w; i++) {
            const [r, g, b] = light(i, j);
            assert.ok(r > 200 && g > 90 && b < 160 && r >= g && g > b, `${r} ${g} ${b} at ${i}, ${j}`);
        }
    }
    const sum = (i) => light(i, 8).reduce((a, b) => a + b);
    assert.ok(sum(3) > sum(8) && sum(8) > sum(15));
});
