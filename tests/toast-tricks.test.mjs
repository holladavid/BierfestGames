/** The eight tricks at table four: when they come, what they do, what they cost, and whether all of it can be seen. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROUNDS, toastFor } from '../js/disciplines/table-four/evening.js';
import { GUESTS, guestBy } from '../js/disciplines/table-four/guests.js';
import tableFour from '../js/disciplines/table-four/index.js';
import Toast, { DOES, EARLY } from '../js/disciplines/table-four/Toast.js';
import { showOf } from '../js/disciplines/table-four/trickPoses.js';
import { trickTalk } from '../js/disciplines/table-four/trickViews.js';
import { CHARMED, LINES, TRICKS, TRICK_TEXTS, dueFor } from '../js/disciplines/table-four/tricks.js';
import { textWidth } from '../js/render/PixelFont.js';
import { LOOKS } from '../js/shared/athlete/looks.js';
import { PERKS } from '../js/shared/athlete/perks.js';
import { seeded } from './bots.mjs';
import { SLOW } from './slow.mjs';
import { evening } from './toast-bots.mjs';

const DT = 1 / 60;
const near = (a, b, by = 0.04) => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`);

/** One toast; `side` is where the right mat lies, before anybody has the hiccups. */
function toast(guest, options = {}, { round = 1, side = 0 } = {}) {
    const it = new Toast({ ...toastFor({ guest, round, side }, seeded(5)), feints: [], callsAt: 1 }, options);
    const heard = [];
    const frame = (a = false, b = false) => { const news = it.update(DT, [a, b]); heard.push(...news); return news; };
    const until = (done, a = false, b = false) => { for (let i = 0; i < 60 * 30 && !done(); i++) frame(...(typeof a === 'function' ? a() : [a, b])); assert.ok(done(), `never: ${done}`); };
    return { it, heard, frame, until, call: () => until(() => it.does === DOES.CALL) };
}
/** Holds A and does whatever a golden barrel wants. */
const polite = ({ it }) => () => { const { moment, custom } = it; const acts = moment && moment.age > 0.1; return [!(acts && moment.up), custom.hands === 2 ? !(acts && moment.up) : Boolean(acts && moment.thumb === 1)]; };
/** Holds A and has never heard of customs. */
const rude = () => [true, false];
/** Somebody who answers at once and drinks. */
function drinks(guest, options, how = polite, where) {
    const table = toast(guest, options, where);
    table.call();
    table.frame();
    table.until(() => table.it.does !== DOES.CALL, true);
    table.until(() => table.it.done, typeof how === 'function' && how === polite ? polite(table) : how);
    return table;
}

test('everybody has a line, every trick a text, and all of them fit', () => {
    const fits = (text, width, size) => assert.ok(textWidth(text, `${size}px monospace`) <= width, `"${text}" is ${textWidth(text, `${size}px monospace`)} px wide`);
    assert.deepEqual(Object.keys(TRICKS).sort(), Object.keys(PERKS).sort());
    assert.deepEqual(Object.keys(TRICK_TEXTS).sort(), Object.keys(PERKS).sort());
    for (const { pro, con } of Object.values(TRICK_TEXTS)) for (const line of [pro, con].filter(Boolean)) { fits(`+ ${line}`, 236, 7); fits(`GIRGL: ${line}`, 244, 7); }
    for (const { id } of LOOKS) fits(LINES[id], 114, 6);
    assert.equal(new Set(Object.values(LINES)).size, 16);
    for (const { id } of GUESTS) fits(CHARMED[id], 142, 8);
    assert.deepEqual([tableFour.tricks, tableFour.trickTexts], [TRICKS, TRICK_TEXTS]);
});

test('everybody gets a chance to have theirs in five toasts, whoever sits where', () => {
    for (const perk of Object.keys(PERKS)) {
        const due = Array.from({ length: ROUNDS }, (_, round) => GUESTS.filter(({ vessel }) => dueFor(perk, { round, vessel })).length);
        if (TRICKS[perk].vessel) assert.deepEqual(due, [1, 1, 1, 1, 1], perk);
        else if (TRICKS[perk].round !== undefined) assert.deepEqual(due, due.map((_, round) => (round === TRICKS[perk].round ? 5 : 0)), perk);
        else assert.deepEqual(due, [5, 5, 5, 5, 5], perk);
    }
    assert.equal(dueFor(null, { round: 0, vessel: 'shot' }), false);
});

test('Dieter has a straw: half of the horn is gone before anybody has said no, and most of the air as well', () => {
    const [alone, helped] = [drinks('giorgi', {}), drinks('giorgi', { trick: 'regular' })];
    assert.ok(alone.it.clock - helped.it.clock > 0.25, `${alone.it.clock} ${helped.it.clock}`);
    assert.deepEqual([alone.it.kept, helped.it.kept], [3, 1]);
    assert.equal(helped.it.used.how, 'straw');
});

test('a turbo gullet needs no thumb for beer on ice, and the ice goes the same way', () => {
    const table = toast('lan', { trick: 'turbo' });
    table.call();
    table.frame();
    table.frame(true);
    table.until(() => table.it.moment);
    table.frame(false, true);
    const from = table.it.clock;
    table.until(() => table.it.done);
    near(table.it.clock - from, TRICKS.turbo.takes);
    assert.equal(table.it.mistakes, 0);
});

test('...and with the next call the mats change places: nobody has to answer while they are in the air', () => {
    const table = toast('astrid', { hiccups: true }, { side: 0 });
    table.call();
    assert.ok(table.heard.includes('hic') && table.it.hopping);
    assert.deepEqual([table.it.plan.side, table.it.plan.mats[1].right], [1, true]);
    table.frame();
    table.frame(true);
    assert.equal(table.it.does, DOES.CALL, 'a thumb in the air counts for nothing');
    table.until(() => !table.it.hopping);
    table.frame(false, true);
    assert.equal(table.it.does, DOES.CLINK);
    near(table.it.clock, TRICKS.turbo.hops);
});

test('whoever has been kissed does not look at the thumbs: no custom, with any of the five', () => {
    for (const { id } of GUESTS) {
        const table = toast(id, { trick: 'charmer' }, { round: 2 });
        table.call();
        table.frame();
        table.frame(true);
        if (id === 'lan') { table.until(() => table.it.moment); table.frame(false, true); } // the count is before that
        table.until(() => table.it.done, true);
        assert.equal(table.it.mistakes, 0, id);
        assert.equal(table.it.used.how, 'kiss');
        assert.ok(!table.heard.includes('missed') && !table.heard.includes('look'));
    }
});

test('what goes wrong is blown back into the glass, but only once', () => {
    const [plain, blown] = [drinks('giorgi', {}, rude), drinks('giorgi', { trick: 'fart' }, rude)];
    near(plain.it.clock - blown.it.clock, 0.45, 0.02);
    assert.equal(blown.heard.filter((what) => what === 'missed').length, 2);
    assert.equal(blown.it.used.how, 'custom');
});

test('...and whoever has made no mistake until the last toast gets a push', () => {
    for (const { id } of GUESTS) {
        if (id === 'lan') continue;
        const [plain, pushed] = [drinks(id, { last: true }), drinks(id, { trick: 'fart', last: true })];
        assert.equal(pushed.it.used.how, 'push', id);
        assert.ok(pushed.it.clock < plain.it.clock && pushed.it.kept === plain.it.kept, `${id}: ${plain.it.clock} ${pushed.it.clock}`);
    }
});

test('somebody who sleeps cannot be fooled, says the right word, and wakes up with a start', () => {
    const table = toast('tanaka', { trick: 'sleeper' }, { round: 4, side: 1 });
    table.until(() => table.it.asleep);
    for (let i = 0; i < 20; i++) table.frame(i % 2 === 0, i % 2 === 1);
    assert.equal(table.it.faults.early, 0);
    table.until(() => table.it.does === DOES.CLINK);
    near(table.it.clock, TRICKS.sleeper.murmurs);
    assert.deepEqual([table.it.asleep, table.it.answer, table.it.faults.wrong], [false, 1, 0]);
    table.until(() => table.it.does === DOES.DRINK);
    near(table.it.clock, TRICKS.sleeper.murmurs + 0.3 + TRICKS.sleeper.wakes);
});

test('one yodel fits every call, on whichever side', () => {
    for (const a of [true, false]) {
        const table = toast('hinnerk', { trick: 'yodel' }, { round: 3 });
        table.call();
        assert.ok(table.it.anything);
        table.frame();
        table.frame(a, !a);
        assert.deepEqual([table.it.does, table.it.faults.wrong], [DOES.CLINK, 0]);
    }
});

test('an angel forgives the first mistake, whichever it is, and wants a sip for it', () => {
    const { sips } = TRICKS.lucky;
    const early = toast('astrid', { trick: 'lucky' });
    early.frame();
    early.frame(true);
    near(early.it.clock, sips);
    assert.deepEqual([early.it.used.how, early.it.mistakes], ['early', 0]);
    early.until(() => !early.it.sorry);
    early.frame(true);
    near(early.it.clock, sips + EARLY);
    assert.equal(early.it.faults.early, 1, 'the second one counts');

    const wrong = toast('astrid', { trick: 'lucky' });
    wrong.call();
    wrong.frame();
    wrong.frame(false, true);
    assert.deepEqual([wrong.it.does, wrong.it.used.how, wrong.it.answer, wrong.it.mistakes], [DOES.CLINK, 'word', 0, 0]);

    const missed = drinks('hinnerk', { trick: 'lucky' }, rude);
    assert.deepEqual([missed.it.used.how, missed.it.mistakes], ['custom', 0]);
});

test('iron does not wait for glass, and Lan can count as long as she likes', () => {
    for (const { id } of GUESTS) {
        const [glass, iron] = [toast(id), toast(id, { trick: 'liver' })].map((table) => {
            table.call();
            table.frame();
            table.frame(true);
            table.until(() => table.it.moment || table.it.does === DOES.DRINK);
            table.frame(false, id === 'lan');
            table.until(() => table.it.does === DOES.DRINK);
            return table;
        });
        near(glass.it.clock - iron.it.clock, id === 'lan' ? 0 : 0.3 - TRICKS.liver.clinks);
        assert.equal(iron.it.used.how, 'clang');
    }
});

test('every trick comes by itself, once an evening, and the judges hear of it', () => {
    for (const { id, perk } of LOOKS) {
        const came = [];
        const { outcomes } = evening([id], { levels: ['first'], seed: 11, watch: (_, run) => { if (run.show && !came.includes(run.show)) came.push(run.show); } });
        assert.deepEqual(Object.keys(outcomes[0].tricks), [perk], id);
        if (perk === 'liver') assert.ok(came.length >= 4, `${id}: ${came.length}`);
        else assert.equal(came.length, 1, id);
        assert.deepEqual(came.filter(({ first }) => first).length, 1);
    }
    assert.deepEqual(evening([null], { seed: 2 }).outcomes[0].tricks, {});
});

test('all of it can be heard: no sound is asked for at a time that does not exist', () => {
    const played = { tones: 0, noises: 0 };
    const finite = (...all) => all.forEach((value) => assert.ok(typeof value !== 'number' || Number.isFinite(value), 'the browser would refuse that'));
    const param = new Proxy({}, { get: (_, key) => (key === 'value' ? 0 : (...all) => finite(...all)), set: () => true });
    const node = () => new Proxy({}, { get: (_, key) => (['gain', 'pan', 'frequency', 'Q', 'detune', 'playbackRate'].includes(String(key)) ? param : (...all) => { finite(...all); return node(); }), set: () => true });
    const ctx = new Proxy({ currentTime: 1, sampleRate: 8000 }, { get: (target, key) => target[key] ?? (() => node()) });
    const listens = new Proxy({ ctx }, {
        get: (target, key) => target[key] ?? {
            playTone: (freq, when, length, volume) => { played.tones++; [freq, when, length, volume].forEach((value) => assert.ok(Number.isFinite(value), `a tone: ${[freq, when, length, volume]}`)); },
            playNoise: (when, length, volume) => { played.noises++; [when, length, volume].forEach((value) => assert.ok(Number.isFinite(value), `a noise: ${[when, length, volume]}`)); }
        }[key] ?? (() => node())
    });
    for (let i = 0; i < LOOKS.length; i += 4) for (const level of ['first', 'champion']) evening(LOOKS.slice(i, i + 4).map(({ id }) => id), { levels: Array(4).fill(level), seed: 4 + i, synth: listens });
    assert.ok(played.tones > 1000 && played.noises > 1000, `${played.tones} ${played.noises}`);
});

test('all of it can be painted, in whole pixels, and everybody has something to say about it', SLOW, () => {
    const paint = {
        font: '', textAlign: '', globalAlpha: 1, save() {}, restore() {}, translate(x, y) { assert.ok(Number.isInteger(x) && Number.isInteger(y)); },
        scale() {}, rotate() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, fill() {}, rect() {}, clip() {}, clearRect() {}, fillText() {},
        drawImage(_, ...at) { assert.ok(at.every(Number.isInteger), `${at}`); },
        set fillStyle(value) { assert.equal(typeof value, 'string'); assert.ok(!value.startsWith('rgba'), 'nothing is see-through'); },
        fillRect(...at) { assert.ok(at.every(Number.isInteger), `${at}`); }
    };
    globalThis.document ??= { createElement: () => ({ getContext: () => paint }) };
    const seen = new Set();
    for (let i = 0; i < LOOKS.length; i += 4) for (const level of ['first', 'champion']) {
        evening(LOOKS.slice(i, i + 4).map(({ id }) => id), {
            levels: Array(4).fill(level), seed: 4 + i, promille: 0.3,
            watch: (_, run) => {
                if (!run.drawn) { run.drawn = 1; run.tent = { doing: 'watch', act: null, light: null, drawBack() {}, drawFront() {}, update() {}, react() {}, pulse() {}, hum: { stop() {}, setHeat() {} } }; }
                const show = showOf(run);
                const hops = run.toast?.hopping;
                if (!show && !hops) return;
                if (hops) seen.add('hop');
                if (show) seen.add(`${show.id} ${show.how}`);
                trickTalk(run).forEach(([who, text]) => { seen.add(text); if (who !== 'dieter') assert.ok(['me', 'opa'].includes(who) || guestBy(who), who); });
                run.render(paint);
            }
        });
    }
    for (const what of ['regular straw', 'turbo gulp', 'charmer kiss', 'fart custom', 'fart push', 'sleeper nods', 'yodel call', 'liver clang', 'hop', 'ME TOO!', 'BRRR!', 'THAT IS MY JOB!', 'HOL-', '-O!', 'CLOSE ENOUGH!', 'CLANG!', 'WHO WAS THAT?']) assert.ok(seen.has(what), what);
    assert.ok([...seen].some((what) => what.startsWith('lucky')));
});
