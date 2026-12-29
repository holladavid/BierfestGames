/** The eight tricks behind the tent: when they come, what they do, what they cost, and whether all of it can be seen. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Drinker, { DOES } from '../js/disciplines/can-stab/Drinker.js';
import Head, { BURGL } from '../js/disciplines/can-stab/burgl.js';
import { wordFor } from '../js/disciplines/can-stab/hud.js';
import canStab from '../js/disciplines/can-stab/index.js';
import Round, { CANS } from '../js/disciplines/can-stab/Round.js';
import { cowAt } from '../js/disciplines/can-stab/trickViews.js';
import { LINES, NEEDS_HOST, TRICKS, TRICK_TEXTS, dueFor } from '../js/disciplines/can-stab/tricks.js';
import DisciplineRunner from '../js/disciplines/DisciplineRunner.js';
import { textWidth } from '../js/render/PixelFont.js';
import { LOOKS } from '../js/shared/athlete/looks.js';
import { PERKS } from '../js/shared/athlete/perks.js';
import { seeded } from './bots.mjs';
import { SLOW } from './slow.mjs';

const DT = 1 / 60;
Math.random = seeded(1961); // the same evening every time
const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });
const near = (a, b, by = 0.03) => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`);

/** A can each, stabbed well and opened, the horn has gone, and nobody is about yet. The one with the trick is on the left. */
function behind(trick, number = 1) {
    const round = new Round([{}, {}], number, () => 0.5, [trick, null]);
    round.drinkers.forEach((drinker) => { Object.assign(drinker, { hole: 1, does: DOES.WAIT, was: false }); drinker.open(); });
    round.clock = 0;
    const [me, other] = round.drinkers;
    const { patrol } = round;
    const shows = [];
    const frame = (mine = false, his = false) => { const { sides, news, tricks } = round.update(DT, [mine, his]); shows.push(...tricks); return [...sides[0], ...news]; };
    const until = (test_, mine = false, his = false) => {
        const news = [];
        for (let i = 0; i < 60 * 20 && !test_(); i++) news.push(...frame(mine, his));
        assert.ok(test_(), `never happened: ${test_}`);
        return news;
    };
    const wait = (seconds, mine = false, his = false) => { const news = []; for (let t = 0; t < seconds; t += DT) news.push(...frame(mine, his)); return news; };
    return { round, me, other, patrol, shows, frame, until, wait };
}

test('everybody has a line, every trick a text, and all of them fit', () => {
    const fits = (text, width, size) => assert.ok(textWidth(text, `${size}px monospace`) <= width, `"${text}" is ${textWidth(text, `${size}px monospace`)} px wide`);
    assert.deepEqual(Object.keys(TRICKS).sort(), Object.keys(PERKS).sort());
    for (const { pro, con } of Object.values(TRICK_TEXTS)) for (const line of [pro, con].filter(Boolean)) { fits(`+ ${line}`, 236, 7); fits(`GIRGL: ${line}`, 244, 7); }
    for (const { id } of LOOKS) fits(LINES[id], 114, 6);
    assert.equal(new Set(Object.values(LINES)).size, 16);
    assert.equal(canStab.trickTexts, TRICK_TEXTS);
});

test('nobody has theirs in the first can, and two patient ones never have it in the same one', () => {
    for (let i = 0; i < 40; i++) {
        const due = dueFor(['regular', 'fart'], seeded(i + 1));
        assert.deepEqual([...due].sort(), [1, 2]);
    }
    assert.deepEqual(dueFor(['charmer', null]), [1, null]);
    assert.deepEqual(dueFor(['lucky', 'yodel']), [null, 1]);
    assert.deepEqual(dueFor(['liver', 'lucky']), [null, null], 'an angel does not wait');
});

test('whoever needs the innkeeper gets him first', () => {
    for (const id of NEEDS_HOST) for (let seed = 1; seed < 12; seed++) {
        const round = new Round([{}, {}], 1, seeded(seed), [null, id]);
        while (round.patrol.does !== 'walks') round.patrol.update(DT);
        assert.equal(round.patrol.who, 'host');
    }
});

test('Dieter takes the can while he looks, has a sip, and gives it back', () => {
    const { me, patrol, shows, until, frame } = behind('regular');
    until(() => patrol.does === 'walks');
    until(() => me.left < 0.7, true);
    me.mouth = 0;
    until(() => patrol.does === 'opens');
    const before = me.left;
    until(() => me.lent);
    assert.ok(!me.visible && patrol.does === 'looks');
    near(before - me.left, TRICKS.regular.sip, 0.001);
    const news = until(() => patrol.does === 'closes', true); // the thumb stays where it is...
    assert.ok(!news.includes('caught'));
    frame(true);
    assert.ok(!me.lent);
    frame(true);
    assert.ok(me.held, '...and it goes on as soon as he has it back');
    assert.deepEqual(shows, [{ side: 0, id: 'regular', how: '' }]);
});

test('one pull is a third of a can, and four hiccups', () => {
    const { me, shows, frame, wait, until } = behind('turbo');
    until(() => me.left < TRICKS.turbo.from, true);
    frame(false);
    const before = me.left;
    wait(TRICKS.turbo.lasts, true);
    near(before - me.left, TRICKS.turbo.takes);
    assert.equal(shows[0].id, 'turbo');
    let hics = 0;
    for (let i = 0, was = 0; i < 60 * 5; i++) { frame(false); if (me.hic > was) hics++; was = me.hic; }
    assert.equal(hics, TRICKS.turbo.hiccups.length);
});

test('a hiccup holds up whoever is at it, but the thumb may stay down', () => {
    const { me, until, wait } = behind('turbo');
    until(() => me.left < TRICKS.turbo.from, true);
    until(() => me.mouth === 0);
    until(() => me.drains > 0, true);
    until(() => me.hic > 0);
    const before = me.left;
    wait(TRICKS.turbo.hic * 0.8, true);
    assert.equal(me.left, before);
    wait(0.5, true);
    assert.ok(me.left < before);
});

test('he sees a cow and nothing else, and when he is gone she wants something for it', () => {
    const { me, other, patrol, until, wait, shows } = behind('charmer');
    until(() => patrol.does === 'walks');
    assert.ok(me.cow && !other.cow);
    until(() => patrol.does === 'looks');
    wait(0.2, true, false);
    const before = me.left;
    assert.ok(!wait(0.4, true, false).includes('caught') && me.left < before && me.drinks && !me.visible, 'he drinks under his eyes');
    until(() => patrol.does === 'gap');
    near(me.kiss, TRICKS.charmer.kiss);
    assert.equal(wait(TRICKS.charmer.kiss * 0.8, true).length, 0, 'and there is no drinking with a tongue in the face');
    assert.equal(shows.length, 1);
});

test('up like a rocket: a part of the can is gone before the boards are back', () => {
    const { me, shows, wait, until } = behind('fart');
    const news = wait(TRICKS.fart.lasts, true);
    assert.ok(news.includes('lift'));
    near(1 - me.left, TRICKS.fart.takes);
    until(() => me.lands === 0 && !me.rises, true);
    assert.equal(me.mouth, 0, 'it has not touched the cheeks');
    assert.equal(shows[0].id, 'fart');
});

test('nobody takes off, and nobody pulls, with a hand on the canvas already', () => {
    for (const id of ['fart', 'turbo']) {
        const { me, patrol, shows, until, wait } = behind(id);
        until(() => patrol.does === 'walks' && patrol.seconds - patrol.age < 0.5);
        me.left = 0.6;
        wait(0.2, true);
        assert.ok(!shows.length && me.drinks, `${id}: that would be too late`);
    }
});

test('asleep he drinks on by himself, and wakes up with a cough', () => {
    const { me, patrol, until, wait, shows } = behind('sleeper');
    until(() => patrol.does === 'opens');
    assert.ok(me.asleep && !me.visible);
    const before = me.left;
    wait(0.5);
    near(before - me.left, TRICKS.sleeper.flow * 0.5, 0.01);
    until(() => patrol.does === 'gap');
    assert.ok(!me.asleep && !me.faults.caught);
    near(me.cough, TRICKS.sleeper.wakes);
    assert.equal(me.faults.coughs, 0, 'that is no mistake, that is a morning');
    assert.equal(shows[0].id, 'sleeper');
});

test('the yodel: he only looks at the other one, who had better have nothing in the hand', () => {
    const { me, other, patrol, until, wait } = behind('yodel');
    until(() => patrol.does === 'opens');
    assert.equal(patrol.blames, 1);
    assert.ok(me.sings > 0);
    until(() => me.sings === 0);
    const news = wait(0.3, true, false);
    assert.ok(patrol.does === 'looks' && me.drinks && !news.includes('caught'));
    until(() => patrol.does === 'scolds', true, true);
    assert.deepEqual(patrol.scolds, [false, true]);
    assert.equal(other.faults.caught, 1);
    until(() => patrol.does === 'gap');
    assert.equal(patrol.blames, null);
});

test('an angel has three ways to help, and one evening', () => {
    // too early: an umbrella
    const early = new Drinker({}, 0, () => 0.5);
    Object.assign(early, { hole: 1, does: DOES.WAIT, was: false, lucky: true });
    assert.deepEqual(early.update(DT, true), ['umbrella']);
    assert.deepEqual([early.shower, early.mistakes, early.lucky], [0, 0, false]);
    early.update(DT, false);
    assert.deepEqual(early.update(DT, true), ['early'], 'the second time it is wet');

    // too much: a pat on the back
    const greedy = behind('lucky');
    const news = greedy.until(() => greedy.me.patted > 0, true);
    assert.ok(news.includes('pats') && !news.includes('cough'));
    assert.equal(greedy.me.mistakes, 0);
    greedy.until(() => greedy.me.patted === 0, true);
    const left = greedy.me.left;
    greedy.wait(0.3, true);
    assert.ok(greedy.me.left < left, 'helped is helped: the thumb was down all the time');
    assert.deepEqual(greedy.shows, [{ side: 0, id: 'lucky', how: 'pats' }]);

    // seen: a flower pot, and nobody can be angry with that
    const seen = behind('lucky');
    seen.until(() => seen.patrol.does === 'looks');
    seen.me.left = 0.9;
    const later = seen.until(() => seen.me.potted, true);
    assert.ok(!later.includes('caught'));
    assert.equal(seen.patrol.does, 'admires');
    assert.equal(seen.me.mistakes, 0);
    seen.until(() => seen.patrol.does === 'gap', true);
    assert.ok(!seen.me.potted);
    for (let i = 0; i < 60 * 20 && seen.patrol.does !== 'scolds'; i++) { // somebody with very big cheeks
        seen.me.left = 0.9;
        seen.me.mouth = 0;
        seen.frame(true);
    }
    assert.equal(seen.me.faults.caught, 1, 'once is once');
});

test('an angel does not help the other one', () => {
    const { me, other, patrol, until } = behind('lucky');
    until(() => patrol.does === 'looks');
    until(() => patrol.does === 'scolds', true, true);
    assert.ok(me.potted && other.scolded > 0);
    assert.deepEqual(patrol.scolds, [false, true]);
});

test('an iron forehead does not wait for a thumb, but it does not do it under his eyes', () => {
    const quick = behind('liver');
    quick.me.left = 0.01;
    quick.until(() => quick.me.does === DOES.EMPTY, true);
    quick.until(() => quick.me.does === DOES.DONE, true);
    near(quick.me.time - quick.round.clock, 0, 0.05);
    assert.equal(quick.shows[0].id, 'liver');
    assert.equal(quick.round.tricks[0], 'liver', 'and again with the next can');

    const watched = behind('liver');
    watched.until(() => watched.patrol.does === 'opens' && watched.patrol.age > 0.1);
    watched.me.left = 0;
    watched.me.enter(DOES.EMPTY);
    watched.until(() => watched.patrol.does === 'closes');
    assert.equal(watched.me.does, DOES.EMPTY);
    watched.until(() => watched.me.does === DOES.DONE);
    assert.equal(watched.me.faults.caught, 0);
});

test('every trick is told by the barrel as well, and every word fits', () => {
    const words = new Set();
    for (const id of Object.keys(TRICKS)) {
        const { round, frame } = behind(id);
        const run = { phase: 'CAN', round };
        const head = new Head(seeded(3));
        for (let i = 0; i < 60 * 14 && !round.over; i++) {
            frame(head.decide(DT, round, 0), false);
            const [word] = wordFor(run, 0);
            assert.ok(textWidth(word, '7px monospace') <= 52, `${word}: ${textWidth(word, '7px monospace')} px`);
            words.add(word);
        }
    }
    for (const word of ['DIETER!', 'HIC!', 'SMOOCH!', 'WHEEE!', 'ZZZ...', 'HOLLADIO!', 'DRINK ON!']) assert.ok(words.has(word), `${word} is not in ${[...words]}`);
});

// --- With everything around it ---------------------------------------------------------------------------------------

const boxes = []; // the speech bubbles of one picture
const paint = {
    font: '', textAlign: '', globalAlpha: 1, save() {}, restore() {}, translate(x, y) { assert.ok(Number.isInteger(x) && Number.isInteger(y), `${x} ${y}`); },
    scale() {}, rotate() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, fill() {}, rect() {}, clip() {}, clearRect() {}, fillText() {}, setTransform() {},
    drawImage(_, x, y) { assert.ok(Number.isInteger(x) && Number.isInteger(y), `a picture at ${x} ${y}`); },
    set fillStyle(value) { assert.equal(typeof value, 'string'); },
    get fillStyle() { return '#000000'; },
    fillRect(x, y, w, h) {
        assert.ok([x, y, w, h].every(Number.isInteger), `half a pixel: ${[x, y, w, h]}`);
        if (w === 5 && h === 3 && this.last?.[3] === 14 && this.last[1] + 14 === y) boxes.push(this.last); // the little tail of one
        this.last = [x, y, w, h];
    }
};
globalThis.document ??= { createElement: () => ({ getContext: () => paint }) };

function trailer(looks, { seed = 5, clumsy = false } = {}) {
    const runner = new DisciplineRunner({ synth, records: null, musicPlayer: null });
    runner.start(canStab, looks.map((look, i) => (look === 'burgl' ? BURGL : { id: `p${i}`, name: `P${i}`, sponsor: null, look, promille: 0 })));
    const { run } = runner;
    const played = [[], []];
    const show = run.showTrick;
    run.showTrick = (side, id, how) => { played[side].push([run.number, id, how]); show.call(run, side, id, how); };
    const heads = [0, 1].map((side) => new Head(seeded(seed + side), clumsy ? { delay: 0.3, off: 0.1, wants: 1.02, unsure: 0.1, dreams: 0.6, fooled: 0.9 } : undefined));
    let was = {};
    const step = (held = []) => {
        const now = Object.fromEntries(['BUTTON_A', 'BUTTON_B', 'START'].map((key) => [key, held.includes(key)]));
        const before = was;
        runner.update(DT, { isPressed: (key) => now[key], isJustPressed: (key) => now[key] && !before[key] });
        was = now;
    };
    const go = () => step(run.phase === 'CAN' ? ['BUTTON_A', 'BUTTON_B'].filter((_, side) => heads[side].decide(DT, run.round, side)) : []);
    for (let i = 0; i < 40; i++) step();
    step(['START']);
    for (let i = 0; i < 40; i++) step();
    step(['START']);
    return { runner, run, played, go };
}

test('everybody has theirs once, the judges hear of it, and it can be painted from the first to the last picture', SLOW, () => {
    const talks = [];
    LOOKS.forEach(({ id, perk }, i) => {
        const partner = LOOKS[(i + 7) % LOOKS.length];
        for (const [looks, side] of [[[id, partner.id], 0], [[partner.id, id], 1]]) {
            const { runner, run, played, go } = trailer(looks, { seed: 11 + i, clumsy: perk === 'lucky' });
            for (let frame = 0; frame < 60 * 150 && runner.phase !== 'FINISHED'; frame++) {
                go();
                if (frame % 11 && !run.shows.some((show) => show && run.time - show.at < DT * 2)) continue;
                boxes.length = 0;
                run.render(paint);
                for (const [a, b] of boxes.flatMap((box, n) => boxes.slice(n + 1).map((other) => [box, other]))) {
                    if (a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]) talks.push(`${looks} at ${run.time.toFixed(2)}: ${a} and ${b}`);
                }
            }
            const mine = played[side];
            assert.ok(mine.every(([, trick]) => trick === perk), `${id}: ${JSON.stringify(mine)}`);
            assert.ok(mine.length >= 1 && mine.length <= (perk === 'liver' ? CANS : 1), `${id} on side ${side}: ${mine.length} times`);
            if (!['lucky', 'liver'].includes(perk)) assert.ok(mine[0][0] > 0, `${id}: not in the first can`);
            assert.deepEqual(run.outcome()[side].tricks, { [perk]: 1 });
        }
    });
    assert.deepEqual(talks, [], 'two people talk at the same time in the same place');
});

test('Burgl has no trick, and needs none', () => {
    const { runner, run, played, go } = trailer(['sepp', 'burgl']);
    for (let frame = 0; frame < 60 * 150 && runner.phase !== 'FINISHED'; frame++) go();
    assert.equal(played[1].length, 0);
    assert.equal(run.perks[1], null);
});

test('there is only one cow: while she is with her friend, she is not at the fence', () => {
    const { runner, run, go } = trailer(['zenzi', 'toni']);
    let out = 0;
    for (let frame = 0; frame < 60 * 150 && runner.phase !== 'FINISHED'; frame++) {
        go();
        const at = [0, 1].map((side) => cowAt(run, side)).find(Boolean);
        if (at) out++;
    }
    assert.ok(out > 60, `${out}`);
});
