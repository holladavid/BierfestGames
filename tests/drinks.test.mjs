/**
 * What happens behind the tent: sixteen favourite drinks, enough for three times a tournament,
 * and what they do to the body and to the next event. Nobody has to.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Tournament from '../js/core/Tournament.js';
import DisciplineRunner from '../js/disciplines/DisciplineRunner.js';
import { DISCIPLINES } from '../js/disciplines/registry.js';
import MassLiftRun from '../js/disciplines/mass-lift/MassLiftRun.js';
import { textWidth } from '../js/render/PixelFont.js';
import { CX, FEET } from '../js/shared/athlete/frontPixels.js';
import { DRINKS, PORTIONS, drawDrinking, drawPortion, strengthOf } from '../js/shared/athlete/drinks/index.js';
import { VESSELS, drawVessel } from '../js/shared/athlete/drinks/vessels.js';
import { LOOKS, MEN, WOMEN } from '../js/shared/athlete/looks.js';
import { TRAITS, afterwards, bodyAt, stanceAt } from '../js/shared/promille.js';
import BreakScreen, { SLATE } from '../js/ui/BreakScreen.js';
import { STAND } from '../js/ui/behindTheTent.js';
import ScoringScreen from '../js/ui/ScoringScreen.js';
import { hands, seeded } from './bots.mjs';
import { SLOW } from './slow.mjs';

/** Notes where everything lands on the screen, also for whoever stands on their head. */
function recorder() {
    const boxes = [];
    const stack = [];
    let [dx, dy, flip, fill] = [0, 0, 1, '#000000'];
    return {
        boxes, font: '', textAlign: '',
        save() { stack.push([dx, dy, flip]); }, restore() { [dx, dy, flip] = stack.pop(); },
        translate(x, y) { dx += x; dy += y * flip; }, scale(x, y) { assert.deepEqual([x, y], [1, -1]); flip = -flip; },
        set fillStyle(value) { assert.match(String(value), /^(#[0-9a-f]{3,6}|rgb\(\d+, ?\d+, ?\d+\))$/i, 'no colour of the time'); fill = value; },
        get fillStyle() { return fill; },
        fillRect(x, y, w, h) {
            assert.ok([x, y, w, h].every(Number.isInteger), `half a pixel: ${[x, y, w, h]}`);
            boxes.push({ x: x + dx, y: flip > 0 ? y + dy : dy - y - h, w, h, fill });
        }
    };
}
const FRAME = 1 / 12;
const moments = (seconds) => Array.from({ length: Math.floor(seconds / FRAME) + 1 }, (_, i) => i * FRAME + 0.001);
const silent = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });

// --- The drinks -----------------------------------------------------------------------

test('everybody has a drink of their own, and it fits on the slate', () => {
    assert.deepEqual(Object.keys(DRINKS).sort(), LOOKS.map((look) => look.id).sort());
    for (const key of ['name', 'line']) assert.equal(new Set(Object.values(DRINKS).map((drink) => drink[key])).size, 16, key);
    for (const [id, { name, about, line, vessel, seconds, cues }] of Object.entries(DRINKS)) {
        assert.ok(textWidth(name, 'bold 9px monospace') <= SLATE.w - 8, `${id}: ${name}`);
        assert.equal(about.length, 2);
        for (const text of about) assert.ok(textWidth(text, '7px monospace') <= SLATE.w - 8, `${id}: ${text}`);
        assert.ok(textWidth(`MMMMMMMMMM: ${line}`, '7px monospace') <= 220, `${id}: ${line}`);
        assert.ok(VESSELS[vessel], `${id} drinks from ${vessel}`);
        assert.ok(seconds >= 4 && seconds <= 5.5, `${id}: ${seconds} s`);
        assert.ok(cues.length >= 5, `${id} is too quiet`);
        assert.ok(cues.every(([at, play]) => at >= 0 && at < seconds && typeof play === 'function'), `${id}: a sound that nobody hears`);
    }
});

test('whoever shares a trick has a drink of the same strength', () => {
    MEN.forEach((man, i) => assert.equal(DRINKS[man.id].strength, DRINKS[WOMEN[i].id].strength, `${man.id} and ${WOMEN[i].id}`));
    assert.equal(strengthOf({ look: 'sepp' }), DRINKS.sepp.strength);
    assert.equal(strengthOf({ look: 'traudl' }), DRINKS.traudl.strength / 2, 'an iron liver keeps half of it');
});

test('nothing of it is cut off, and no bubble hides the slate', SLOW, () => {
    for (const look of LOOKS) {
        const pictures = new Set();
        for (const t of moments(DRINKS[look.id].seconds)) {
            const ctx = recorder();
            drawDrinking(ctx, look, STAND.x, STAND.y, t);
            pictures.add(JSON.stringify(ctx.boxes));
            const at = `${look.id} at ${t.toFixed(2)}`;
            for (const b of ctx.boxes) assert.ok(b.x >= 0 && b.y + b.h <= 180, `${at}: ${JSON.stringify(b)}`);
            const right = Math.max(...ctx.boxes.map((b) => b.x + b.w));
            assert.ok(right <= SLATE.x - 3, `${at}: to ${right}`);
        }
        assert.ok(pictures.size > 25, `${look.id}: only ${pictures.size} different pictures`);
    }
});

test('twelve phases a second, and afterwards everything is back in its place', () => {
    const picture = (look, t) => { const ctx = recorder(); drawDrinking(ctx, look, CX, FEET, t); return JSON.stringify(ctx.boxes); };
    for (const look of LOOKS) {
        assert.equal(picture(look, 1.01), picture(look, 1.07), `${look.id} moves between two phases`);
        const { seconds, pose } = DRINKS[look.id];
        const last = { crouch: 0, air: 0, feet: [0, 0], act: {}, hat: true, free: null, right: null, headstand: false, ...pose(seconds) };
        assert.deepEqual([last.crouch, last.air, last.hat, last.free, last.right, Boolean(last.headstand)], [0, 0, true, null, null, false], look.id);
        assert.ok(!Object.values(last.act).some(Boolean), `${look.id} leaves something behind`);
    }
});

test('a drink stays level however the glass is held, and three portions fit on the crate', () => {
    for (const [name, { drink }] of Object.entries(VESSELS)) {
        if (!drink) continue;
        const wet = (level, turn) => {
            const ctx = recorder();
            drawVessel(ctx, name, 50, 50, { level, turn });
            return ctx.boxes.filter((b) => b.h === 1 && drink.slice(0, 2).includes(b.fill)).flatMap((b) => Array.from({ length: b.w }, () => b));
        };
        for (const turn of [0, 2, 4, 6]) {
            const [full, half] = [wet(1, turn), wet(0.4, turn)];
            assert.ok(full.length > half.length && wet(0, turn).length < half.length, `${name} at ${turn}`);
            const top = (boxes) => Math.min(...boxes.map((b) => b.y));
            assert.ok(top(full) <= top(half), `${name} at ${turn}: the drink hangs in the air`);
        }
    }
    for (const look of LOOKS) {
        for (const empty of [false, true]) {
            const ctx = recorder();
            drawPortion(ctx, look, 100, 150, empty);
            const [left, right] = [Math.min(...ctx.boxes.map((b) => b.x)), Math.max(...ctx.boxes.map((b) => b.x + b.w))];
            const bottom = Math.max(...ctx.boxes.map((b) => b.y + b.h));
            assert.ok(right - left <= 22 && Math.abs((left + right) / 2 - 100) <= 1.5, `${look.id}: ${left} to ${right}`);
            assert.ok(bottom >= 150 && bottom <= 151, `${look.id} floats at ${bottom}`);
        }
    }
});

// --- The blood -------------------------------------------------------------------------------

test('strength and stamina grow and level off; balance and technique only go', () => {
    assert.deepEqual(bodyAt(0), { strength: 1, stamina: 1, balance: 1, technique: 1 });
    assert.deepEqual(Object.keys(bodyAt(1)), TRAITS);
    for (let p = 0; p < 3; p += 0.1) {
        const [now, more] = [bodyAt(p), bodyAt(p + 0.1)];
        for (const good of ['strength', 'stamina']) assert.ok(more[good] >= now[good], good);
        for (const bad of ['balance', 'technique']) assert.ok(more[bad] < now[bad], bad);
    }
    const gain = (from) => bodyAt(from + 0.4).stamina - bodyAt(from).stamina;
    assert.ok(gain(1.4) < gain(0.4) / 3, 'the third one hardly helps any more');
    assert.deepEqual([afterwards(0.4, 0.3), afterwards(0.05, -0.1), afterwards(0, -0.1)], [0.7, 0, 0]);
    assert.equal(stanceAt(0, 1).sway, undefined);
    assert.ok(Array.from({ length: 40 }, (_, i) => Math.abs(stanceAt(1.4, i / 8).sway)).some((sway) => sway >= 2));
});

test('Mass Lift: a little helps the arm, a lot ruins it, and it can be done without', () => {
    const average = (promille) => {
        let sum = 0;
        for (let seed = 1; seed <= 120; seed++) {
            const run = new MassLiftRun({ player: { name: 'BOT', promille }, synth: silent, say() {}, isMobile: () => false, random: seeded(seed) });
            run.begin();
            const bot = hands('regular', seeded(seed * 7919));
            while (!run.play(1 / 60, bot(run)));
            const { score, mistakes, tricks } = run.outcome();
            sum += ScoringScreen.evaluate({ calculated_score: score, mistakes, player_bac: 0, tricks }).finalScore;
        }
        return sum / 120;
    };
    const [none, good, much] = [0.4, 0.9, 1.7].map(average); // 0.4 is what the first event leaves behind
    assert.ok(good - none > 0.2 && good - none < 0.9, `one or two of them: ${none.toFixed(2)} -> ${good.toFixed(2)}`);
    assert.ok(none - much > 0.5, `too many: ${none.toFixed(2)} -> ${much.toFixed(2)}`);
});

test('only drinking adds anything: whoever holds the Mass sweats some of it out', () => {
    const [chug, lift] = DISCIPLINES;
    const added = (discipline, look, promille) => {
        const runner = new DisciplineRunner({ synth: silent });
        runner.start(discipline, { id: 'p', name: 'BOT', look, promille });
        runner.finish();
        return runner.result.promille_added;
    };
    assert.equal(added(chug, 'sepp', 0), 0.4);
    assert.equal(added(chug, 'alois', 0), 0.2);
    assert.equal(added(lift, 'sepp', 0.7), -0.1);
    assert.equal(added(lift, 'alois', 0.7), -0.1, 'sweat does not ask the liver');
    assert.equal(added(lift, 'sepp', 0.05), -0.05);
    assert.equal(added(lift, 'sepp', 0), 0);
});

// --- The tournament and the break ------------------------------------------------------------------

const events = [{ id: 'a', name: 'A', metric: { better: 'lower' }, needs: ['strength'] }, { id: 'b', name: 'B', metric: { better: 'lower' }, needs: ['balance'] }];
function tournament(looks = ['sepp', 'traudl']) {
    const t = new Tournament();
    t.begin(looks.map((look, id) => ({ id, name: look.toUpperCase(), look })), events);
    return t;
}
const everybody = (t) => t.players.forEach((player) => {
    t.recordRun({ player_id: player.id, player_name: player.name, raw_value: 5, calculated_score: 8, promille_added: 0.4 });
    t.confirmScore(8, []);
});

test('there is a break between two events, for as long as something is left', () => {
    const t = tournament();
    assert.equal(t.hasBreak, false, 'nobody drinks before the first event');
    t.players.forEach((player) => assert.equal(player.drinks, PORTIONS));
    everybody(t);
    assert.equal(t.hasBreak, false, 'nobody is next');
    t.nextEvent();
    for (let i = 0; i < PORTIONS; i++) {
        assert.ok(t.hasBreak);
        t.drink();
    }
    assert.equal(t.hasBreak, false);
    assert.equal(t.players[0].promille, 1.3);
    t.drink(); // the bottle is empty
    assert.deepEqual([t.players[0].promille, t.players[0].drinks], [1.3, 0]);
    t.skipPlayer();
    assert.ok(t.hasBreak, 'everybody has their own');
    t.drink();
    assert.equal(t.players[1].promille, 0.6);
    t.startEvent();
    assert.equal(t.hasBreak, false, 'a rematch does not fill it up again');
    t.restart();
    assert.deepEqual(t.players.map((player) => [player.promille, player.drinks]), [[1.3, PORTIONS], [0.6, PORTIONS]], 'a new tournament does');
});

const press = (...pressed) => ({ isJustPressed: (action) => pressed.includes(action) });
function openBreak() {
    const t = tournament();
    everybody(t);
    t.nextEvent();
    const screen = new BreakScreen({}, silent, null);
    screen.start({ player: t.activePlayer, next: t.event, drink: () => t.drink() });
    const step = (seconds, ...pressed) => {
        screen.update(1 / 60, press(...pressed));
        for (let time = 1 / 60; time < seconds; time += 1 / 60) screen.update(1 / 60, press());
    };
    return { t, screen, step, player: t.activePlayer };
}

test('nobody has to: straight on to the event', () => {
    const { screen, step, player } = openBreak();
    step(0.1, 'START');
    assert.equal(screen.done, false, 'the tap that closed the table');
    step(0.6);
    step(0.1, 'START');
    assert.equal(screen.done, true);
    assert.deepEqual([player.promille, player.drinks], [0.4, PORTIONS]);
});

test('A drinks, a tap skips the scene, and only TO THE EVENT leaves', () => {
    const { screen, step, player } = openBreak();
    step(0.6);
    step(0.1, 'BUTTON_A');
    assert.ok(screen.scene);
    assert.deepEqual([player.promille, player.drinks], [0.7, 2]);
    step(0.1, 'BUTTON_A');
    assert.ok(screen.scene, 'a double tap is one drink');
    assert.equal(player.drinks, 2);
    step(0.6);
    step(0.1, 'START');
    assert.equal(screen.scene, null, 'skipped');
    assert.equal(screen.done, false, 'but not gone');
    step(0.5);
    step(DRINKS.sepp.seconds + 0.5, 'BUTTON_A');
    assert.equal(screen.scene, null, 'seen to the end');
    assert.equal(screen.handleCanvasTap(250, 90), true, 'the slate is no button');
    assert.equal(screen.handleCanvasTap(80, 189), true);
    assert.equal(player.drinks, 0);
    step(DRINKS.sepp.seconds + 0.5);
    step(0.2, 'BUTTON_A');
    assert.equal(screen.scene, null, 'there is nothing left');
    assert.deepEqual(screen.buttons.map((button) => button.id), ['go']);
    screen.handleCanvasTap(160, 189);
    assert.equal(screen.done, true);
    assert.equal(player.promille, 1.3);
});

test('outside only the band is heard, and it comes back after a silence', () => {
    const played = [];
    const band = {
        isPlaying: true, // the song for a world record of the last event
        stop() { this.isPlaying = false; }, getCurrentBeat: () => 0,
        playTrack(track, _bac, options) { this.isPlaying = true; played.push([track.id, options.muffled > 0]); }
    };
    const t = tournament();
    everybody(t);
    t.nextEvent();
    const screen = new BreakScreen({}, silent, band);
    screen.start({ player: t.activePlayer, next: t.event, drink: () => t.drink(), track: { id: 'title_waltz' } });
    assert.deepEqual(played, [['title_waltz', true]]);
    band.stop(); // the phone was in a pocket
    screen.update(1 / 60, press());
    screen.update(1 / 60, press());
    assert.equal(played.length, 2);
    screen.leave();
    assert.equal(band.isPlaying, false);
});
