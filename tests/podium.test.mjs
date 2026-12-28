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
import { BLOCK_W, MAST, SPOTS } from '../js/ui/ceremonyStage.js';
import { AWARD_AT, FALL, glintAt, medalHeight } from '../js/ui/medals.js';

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

/** A ceremony at one moment: beat, seconds since the anthem, promille of all three. */
function ceremony(looks, { beat = 0, since = 60, phase = 'CELEBRATE', promille = 0, timer = 20 } = {}) {
    return Object.assign(Object.create(VictoryPodium.prototype), {
        timer, phase, winner: null, sinceAnthem: () => since,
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
                for (const [timer, phase] of [[20, 'CELEBRATE'], [20.7, 'CELEBRATE'], [23, 'CELEBRATE'], [4, 'HOIST']]) {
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

test('the beam says who gets the next medal, from bronze to gold; what stands in for somebody is announced as well', () => {
    const says = (looks, since) => ceremony(looks, { since }).announcement();
    const three = LOOKS.slice(0, 3);
    assert.deepEqual([-1, ...[2, 1, 0].map((rank) => AWARD_AT[rank] + 0.01), 60].map((since) => says(three, since)),
        ['GOOD MORNING!', `THIRD: ${three[2].name}`, `SECOND: ${three[1].name}`, `FIRST: ${three[0].name}`, `FIRST: ${three[0].name}`]);
    assert.equal(says(LOOKS.slice(0, 1), AWARD_AT[2] + 0.01), 'THIRD: A PRETZEL');
    assert.ok(textWidth('THE PRIZE-GIVING', '8px monospace') + textWidth('SECOND: MAXIMILIAN', '8px monospace') < 220, 'both fit on the beam');
});

test('the medal stays where it is on the chest, whatever the chest does', () => {
    const middle = ({ x, y, w, h }) => [x + w / 2, y + h / 2];
    for (const look of LOOKS) {
        for (const rank of [0, 1, 2]) {
            const places = new Set();
            for (const [beat, timer] of [[0, 20], [0.25, 20.3], [0.6, 20.7], [1.25, 21], [5.25, 22], [5.75, 23.1]]) {
                const at = { beat, timer, promille: 2.5 };
                const without = drawn(ceremony([look, look, look], { ...at, since: -1 }), rank, beat);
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
    const podium = Object.assign(ceremony([LOOKS[0]]), { awarded: 0, particles: [] });
    assert.deepEqual([0, 1, 2].map((rank) => podium.placeOf(rank).name), ['SEPP', 'FULL MASS', 'A PRETZEL']);
    for (const rank of [1, 2]) {
        const ctx = recorder();
        podium.drawStandIn(ctx, rank);
        assert.ok(ctx.boxes.length > 20, 'the prize and its medal');
    }
    const rings = [];
    for (let i = 0; i < 4; i++) { podium.awardMedals(); rings.push(podium.particles.length); }
    assert.deepEqual(rings, [10, 20, 30, 30]);
});

test('bronze, silver, gold: each medal comes down once and stays', () => {
    assert.ok(AWARD_AT[2] + FALL < AWARD_AT[1] && AWARD_AT[1] + FALL < AWARD_AT[0]);
    for (const rank of [0, 1, 2]) {
        assert.equal(medalHeight(rank, AWARD_AT[rank] - 0.01), null);
        assert.ok(medalHeight(rank, AWARD_AT[rank] + 0.05) > 20);
        for (const later of [0, 1, 60]) assert.equal(medalHeight(rank, AWARD_AT[rank] + FALL + later), 0);
    }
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
        timer: 20, phase: 'CELEBRATE', anthemStarted: true, winner: null,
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
