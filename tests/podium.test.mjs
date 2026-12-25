/**
 * The medal ceremony: medals move with the athletes, are handed over from bronze to gold, and
 * the beer on the table is gold.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import AthleteAnimator from '../js/render/AthleteAnimator.js';
import { LOOKS } from '../js/shared/athlete/looks.js';
import { composeSheet, SHEET_DATA } from '../js/shared/athlete/sideSheet.js';
import GoldenBeer from '../js/ui/GoldenBeer.js';
import VictoryPodium from '../js/ui/VictoryPodium.js';
import { AWARD_AT, FALL, glintAt, medalHeight } from '../js/ui/medals.js';

test('the medal follows the chest: every frame says where the upper body is', () => {
    const sheet = composeSheet(LOOKS.find((look) => look.id === 'sepp'));
    const BUCKLE = 4; // the brass button on the braces, in the middle of the chest
    const anim = new AthleteAnimator(null, null, SHEET_DATA);
    for (const name of ['idle', 'triumph']) {
        anim.setAnimation(name);
        anim.animations[name].frames.forEach(({ x, y }, i) => {
            anim.currentFrame = i;
            const { x: bodyX, y: bodyY } = anim.bodyOffset;
            const at = (y + 26 + bodyY) * sheet.width + x + 24 + bodyX;
            assert.equal(sheet.pixels[at], BUCKLE, `${name} ${i}`);
        });
    }
    anim.setAnimation('triumph');
    const lifts = anim.animations.triumph.frames.map((f) => f.body.y);
    assert.deepEqual(lifts, [0, -1], 'the winner breathes, and the medal with him');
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

test('brown beer turns to gold, glass and table stay what they are', () => {
    const rgba = new Uint8ClampedArray(320 * 200 * 4);
    const at = (x, y) => (y * 320 + x) * 4;
    for (let i = 0; i < rgba.length; i += 4) rgba.set([129, 62, 14, 255], i);
    rgba.set([145, 144, 142, 255], at(222, 108)); // glass
    const beer = new GoldenBeer();
    beer.gild(rgba, 320);
    const [r, g, b] = rgba.subarray(at(223, 108), at(223, 108) + 3);
    assert.ok(r === 255 && g > 150 && b < 150, `${r} ${g} ${b}`);
    assert.deepEqual([...rgba.subarray(at(222, 108), at(222, 108) + 3)], [145, 144, 142]);
    assert.deepEqual([...rgba.subarray(at(233, 112), at(233, 112) + 3)], [129, 62, 14], 'the table');
    assert.ok(beer.pixels.length > 300 && beer.columns.length > 20);
});
