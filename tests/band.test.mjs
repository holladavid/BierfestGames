/**
 * The opening ceremony's brass band: it plays the notes that sound, the conductor beats the
 * right time, and the waltz stays silent until the keg is tapped.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import YmReplayer from '../js/audio/YmReplayer.js';
import BrassBand, { noteFor, strokeAt } from '../js/shared/tent/BrassBand.js';
import { waitressAt } from '../js/shared/tent/BeerTent.js';
import { GLANCES, glanceAt } from '../js/ui/IntroAnimation.js';
import SchunkelCrowd from '../js/shared/tent/SchunkelCrowd.js';

const read = (name) => JSON.parse(fs.readFileSync(new URL(`../data/music/${name}.json`, import.meta.url), 'utf8'));
const RATE = 8000;
const at = (player, beat) => player.notesAt(((beat * 60) / player.bpm + 0.02) * RATE);

test('the waltz: tuba on one, trombone on two and three, trumpets and drums', () => {
    const waltz = new YmReplayer(read('title_waltz'), { sampleRate: RATE });
    const one = at(waltz, 0);
    assert.ok(noteFor('tuba', one) && noteFor('trumpet', one) && noteFor('drums', one));
    assert.equal(one.melody.midi, 69); // "Trink"
    assert.equal(noteFor('trombone', one), null);
    for (const beat of [1, 2]) {
        assert.ok(noteFor('trombone', at(waltz, beat)), `no chord on beat ${beat + 1}`);
        assert.equal(noteFor('tuba', at(waltz, beat)), null);
    }
    const verse = at(waltz, 96);
    assert.ok(noteFor('accordion', verse));
    assert.equal(noteFor('trumpet', verse), null, 'the accordion has the verse');
});

test('the entrance music lasts exactly as long as the walk to the keg', () => {
    const track = read('einzug');
    const seconds = (track.total_beats * 60) / track.tempo_bpm;
    const source = fs.readFileSync(new URL('../js/ui/IntroAnimation.js', import.meta.url), 'utf8');
    const walk = [...source.match(/const ENTRANCE = \{(.+?)\}/)[1].matchAll(/[\d.]+/g)].reduce((sum, [n]) => sum + Number(n), 0);
    assert.equal(track.loop, false);
    assert.ok(Math.abs(seconds - walk) < 0.01, `music ${seconds} s, walk ${walk} s`);
});

test('the conductor is down on one and up on the last beat', () => {
    for (const perBar of [2, 3, 4]) {
        assert.ok(strokeAt(0.9, perBar)[1] > 0, `${perBar}: down on one`);
        assert.ok(strokeAt(perBar - 0.1, perBar)[1] < -6, `${perBar}: up at the end`);
        assert.deepEqual(strokeAt(0.9, perBar), strokeAt(perBar + 0.9, perBar));
    }
});

test('drum roll and Tusch are played although no song runs', () => {
    const band = new BrassBand();
    band.update(0.02);
    assert.equal(band.notes, null);
    band.roll();
    band.update(0.02);
    assert.ok(noteFor('drums', band.notes));
    assert.equal(noteFor('tuba', band.notes), null);
    band.tusch();
    band.update(0.02);
    for (const part of ['tuba', 'horn', 'trumpet', 'clarinet', 'drums']) assert.ok(noteFor(part, band.notes), part);
    band.update(2);
    assert.equal(band.notes, null);
});

test('every player has a colour for every pixel, playing or not', () => {
    const ctx = {
        set fillStyle(value) { assert.equal(typeof value, 'string'); },
        fillRect: (...box) => assert.ok(box.every(Number.isFinite)),
        drawImage() {}
    };
    const waltz = new YmReplayer(read('title_waltz'), { sampleRate: RATE });
    const band = new BrassBand();
    for (let beat = 0; beat < 192; beat += 0.7) {
        band.update(0.25, { notes: at(waltz, beat), beat });
        band.draw(ctx, { beat, swaying: true });
        assert.ok(band.floating.length <= 6);
    }
    band.draw(ctx, { ready: true });
});

test('the waitress brings full mugs and leaves without them', () => {
    assert.equal(waitressAt(3).mugs, true);
    assert.equal(waitressAt(10).mugs, false);
    assert.equal(waitressAt(10).left, true);
    assert.equal(waitressAt(17), null);
});

test('the waitress walks in front of the painted tables and behind the front one', () => {
    const order = [];
    const ctx = {
        fillStyle: '', save() {}, restore() {}, beginPath() {}, clip() {},
        rect: (x, y, w, h) => order.push(`cut ${h}`),
        fillRect() { if (order.at(-1) !== 'pixels') order.push('pixels'); },
        drawImage() { assert.fail('a copied table would cover her head'); }
    };
    new SchunkelCrowd().draw(ctx, { betweenRows: () => order.push('waitress') });
    const at = order.indexOf('waitress');
    assert.ok(order.slice(0, at).some((step) => step.startsWith('cut')), 'mid row first');
    assert.ok(!order.slice(at).some((step) => step.startsWith('cut')) && order.length > at + 1, 'front row last');
});

test('in the finale he looks at her for longer than at anything else', () => {
    const total = (atHer) => GLANCES.filter((g) => g[1] === atHer).reduce((sum, [s]) => sum + s, 0);
    assert.ok(total(true) > total(false));
    assert.deepEqual(glanceAt(0), { atHer: false, emote: null });
    assert.deepEqual(glanceAt(3), { atHer: true, emote: 'heart_red' });
    assert.deepEqual(glanceAt(3 + total(true) + total(false)), { atHer: true, emote: 'heart_red' });
});
