/**
 * The innkeeper's slate: what a short feast consists of, what the browser remembers of it, and that a screen
 * full of beer mats can be used with two keys, with a thumb and with nothing at all.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import Programme, { KINDS, STORAGE_KEY, minutesFor } from '../js/core/Programme.js';
import { KIDS_EVENTS } from '../js/disciplines/kids.js';
import { DISCIPLINES } from '../js/disciplines/registry.js';
import DisciplineRunner from '../js/disciplines/DisciplineRunner.js';
import Tournament from '../js/core/Tournament.js';
import ProgrammeScreen, { NAMES, SAYS, SIGNS } from '../js/ui/ProgrammeScreen.js';
import { textWidth } from '../js/render/PixelFont.js';
import { isKidsDay } from '../js/shared/kids/day.js';
import tapSprint from './fixtures/tap-sprint.js';

const FINALE = DISCIPLINES.at(-1);
const idsOf = (events) => events.map(({ id }) => id);

function seeded(seed) {
    let s = seed;
    return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}
function drawer(content = {}) {
    const data = { ...content };
    return { data, getItem: (key) => data[key] ?? null, setItem: (key, value) => { data[key] = value; } };
}
const fresh = ({ storage = drawer(), seed = 7, disciplines = DISCIPLINES } = {}) => new Programme(disciplines, storage, seeded(seed), KIDS_EVENTS);

// --- What is played ---------------------------------------------------------------------------------

test('the slate opens with a short feast: two that are drawn, and the finale', () => {
    for (let seed = 1; seed < 60; seed++) {
        const programme = fresh({ seed });
        programme.open();
        assert.equal(programme.kind, 'short');
        const { events } = programme;
        assert.equal(events.length, 3);
        assert.equal(new Set(events).size, 3);
        assert.equal(events.at(-1), FINALE);
        assert.deepEqual(events, DISCIPLINES.filter((discipline) => events.includes(discipline)), 'in playing order');
    }
});

test('everything gets its turn, and nothing twice in a row', () => {
    const storage = drawer();
    const programme = fresh({ storage });
    const played = {};
    let before = [];
    for (let feast = 0; feast < 90; feast++) {
        programme.open();
        const drawn = idsOf(programme.settle()).slice(0, -1);
        assert.deepEqual(drawn.filter((id) => before.includes(id)), [], 'played only just now');
        drawn.forEach((id) => { played[id] = (played[id] ?? 0) + 1; });
        before = drawn;
    }
    assert.equal(Object.keys(played).length, DISCIPLINES.length - 1);
    assert.ok(Math.min(...Object.values(played)) > 15, JSON.stringify(played));

    const tomorrow = fresh({ storage, seed: 99 }); // and the browser still knows it tomorrow
    tomorrow.open();
    assert.deepEqual(tomorrow.drawn.filter((id) => before.includes(id)), []);
});

test('asked again, she decides on two others', () => {
    const programme = fresh();
    programme.open();
    for (let i = 0; i < 30; i++) {
        const before = programme.drawn;
        programme.draw();
        assert.deepEqual(programme.drawn.filter((id) => before.includes(id)), []);
    }
});

test('the whole feast is everything there is, in playing order', () => {
    const programme = fresh();
    programme.open();
    programme.choose('whole');
    assert.deepEqual(programme.events, DISCIPLINES);
});

test('their own choice begins with the short feast, and is remembered', () => {
    const storage = drawer();
    const programme = fresh({ storage });
    programme.open();
    const short = programme.events;
    programme.choose('whole'); // the arrow keys lead past it
    programme.choose('own');
    assert.deepEqual(programme.events, short);

    programme.toggle(FINALE);
    const extra = DISCIPLINES.find((discipline) => !short.includes(discipline));
    programme.toggle(extra);
    const chosen = programme.settle();
    assert.deepEqual(chosen, DISCIPLINES.filter((discipline) => discipline === extra || (short.includes(discipline) && discipline !== FINALE)));

    const later = fresh({ storage, seed: 3 });
    later.open();
    assert.equal(later.kind, 'short', 'whoever comes in between two beers gets the short one');
    later.choose('own');
    assert.deepEqual(later.events, chosen);
});

test('a mat that is touched makes any feast their own', () => {
    const programme = fresh();
    programme.open();
    programme.choose('whole');
    programme.toggle(DISCIPLINES[0]);
    assert.equal(programme.kind, 'own');
    assert.deepEqual(programme.events, DISCIPLINES.slice(1));
    programme.toggle(DISCIPLINES[0]);
    assert.deepEqual(programme.events, DISCIPLINES);
});

test('nothing at all is no feast', () => {
    const storage = drawer();
    const programme = fresh({ storage });
    programme.open();
    programme.events.forEach((discipline) => programme.toggle(discipline));
    assert.equal(programme.settle(), null);
    assert.equal(storage.data[STORAGE_KEY], undefined);
    programme.choose('short');
    programme.choose('own');
    assert.equal(programme.events.length, 3, 'and the next time there is something to begin with');
});

test('a damaged note, a blocked drawer and events nobody knows any more do no harm', () => {
    const strange = ['{', 'null', '7', '[]', '{"own":3,"last":"x"}', '{"own":["bowling"],"last":["bowling",null]}', '{"own":[]}'];
    for (const note of strange) {
        const programme = fresh({ storage: drawer({ [STORAGE_KEY]: note }) });
        programme.open();
        assert.equal(programme.events.length, 3, note);
        programme.choose('own');
        assert.equal(programme.events.length, 3, note);
    }
    const locked = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } };
    for (const storage of [locked, null]) {
        const programme = new Programme(DISCIPLINES, storage);
        programme.open();
        assert.equal(programme.settle().length, 3);
    }
});

test('with hardly any events there is nothing to draw', () => {
    for (const disciplines of [[DISCIPLINES[0]], [DISCIPLINES[0], tapSprint], [FINALE]]) {
        const programme = fresh({ disciplines });
        for (let feast = 0; feast < 3; feast++) {
            programme.open();
            assert.deepEqual(programme.settle(), disciplines);
        }
    }
});

// --- How long it takes ------------------------------------------------------------------------------

test('more people and more events take longer, and every event says how long', () => {
    for (const { id, takes } of DISCIPLINES) assert.ok(takes >= 20 && takes <= 400, `${id}: ${takes}`);
    let before = 0;
    for (let players = 1; players <= 8; players++) {
        const minutes = minutesFor(DISCIPLINES, players);
        assert.ok(minutes >= before && minutes % 5 === 0);
        assert.ok(minutesFor(DISCIPLINES.slice(-3), players) < minutes);
        before = minutes;
    }
    assert.equal(minutesFor([tapSprint], 1), 5, 'never no time at all');
    assert.ok(minutesFor(DISCIPLINES, 8) <= 65, 'even the whole feast is over before the last bus');
    assert.ok(minutesFor([DISCIPLINES[2], DISCIPLINES[4], FINALE], 4) <= 20, 'and the short one is short');
});

// --- The screen ---------------------------------------------------------------------------------------

/** A slate that hangs, with four people in front of it; `press(...)` is one moment with these keys. */
function hung({ storage = drawer(), players = 4 } = {}) {
    const sounds = [];
    const synth = new Proxy({}, { get: (_, key) => (key === 'ctx' ? { currentTime: 0 } : (...args) => { sounds.push([key, args]); }) });
    const programme = fresh({ storage });
    const screen = new ProgrammeScreen({ renderer: null, synth, musicPlayer: null, programme, isMobile: () => true });
    screen.enter(Array.from({ length: players }, (_, i) => ({ id: `p${i}`, look: 'vroni' })));
    const press = (...keys) => screen.update(1 / 60, { isJustPressed: (key) => keys.includes(key) });
    const wait = (seconds) => { for (let t = 0; t < seconds; t += 1 / 60) press(); };
    return { screen, programme, press, wait, sounds };
}

test('nobody has to choose: START twice, and the feast begins', () => {
    const { screen, programme, press, wait } = hung();
    press('START');
    assert.equal(screen.choice, null, 'the press that has opened it starts nothing');
    wait(0.5);
    press('START');
    assert.equal(screen.choice, 'go');
    assert.equal(screen.events.length, 3);
    assert.equal(screen.events.at(-1), FINALE);
    assert.deepEqual([...programme.last].sort(), idsOf(screen.events.slice(0, -1)).sort());
});

test('the fly sits down on two mats, one after the other, and not before the slate hangs', () => {
    const { screen, programme, press } = hung();
    const down = [];
    for (let t = 0; t < 5; t += 1 / 60) {
        press();
        const lying = programme.drawn.filter((id) => screen.lies(programme.find(id))).length;
        if (lying > down.length) down.push(t);
    }
    assert.equal(down.length, 2);
    assert.ok(down[0] > 1 && down[1] < 4, String(down));
    assert.ok(DISCIPLINES.every((discipline) => screen.lies(discipline) === programme.has(discipline)));
});

test('whoever is quicker than the fly finds both mats down', () => {
    const { screen, programme, press, wait } = hung();
    wait(0.5);
    press('BUTTON_B');
    press('BUTTON_A');
    assert.equal(programme.kind, 'short');
    assert.ok(programme.events.every((discipline) => screen.lies(discipline)));
});

test('left and right go round the four signs, down leads to the mats', () => {
    const { screen, programme, press, wait } = hung();
    wait(0.5);
    for (const kind of [...KINDS.slice(1), ...KINDS.slice(0, 3)]) {
        press('BUTTON_B');
        assert.equal(programme.kind, kind);
    }
    press('ROW_DOWN');
    const first = programme.has(DISCIPLINES[0]);
    press('START');
    assert.equal(programme.has(DISCIPLINES[0]), !first);
    assert.equal(screen.choice, null);
    press('BUTTON_A');
    press('START'); // the last one, once round
    assert.equal(programme.has(FINALE), false);
    press('ROW_DOWN');
    press('START');
    assert.equal(screen.choice, 'go');
    assert.deepEqual(screen.events, programme.events);
});

test('on the children\'s day there are four mats, and none of them leads back to the grown-ups', () => {
    const { screen, programme, press, wait } = hung();
    wait(0.5);
    screen.handleCanvasTap(SIGNS[3].x + 20, SIGNS[3].y + 8);
    assert.equal(programme.kind, 'kids');
    assert.equal(isKidsDay(), true, 'everybody minds their language at once');
    assert.ok(SAYS.kids.includes(screen.said));
    const { x, y, w, h } = screen.matAt(1);
    screen.handleCanvasTap(x + w / 2, y + h / 2);
    assert.equal(programme.kind, 'kids');
    assert.deepEqual(programme.events, KIDS_EVENTS.filter((_, i) => i !== 1));
    press('ROW_DOWN');
    press('BUTTON_A');
    press('START'); // and the first one goes as well
    assert.deepEqual(programme.events, KIDS_EVENTS.slice(2));
    press('ROW_UP');
    press('START');
    assert.equal(screen.choice, 'go');
    const other = hung();
    assert.equal(isKidsDay(), false, 'another browser, another day');
    other.wait(0.5);
    other.screen.choose('kids');
    other.screen.choose('whole');
    assert.equal(isKidsDay(), false);
});

test('with the arrows she can be asked again', () => {
    const { screen, programme, press, wait } = hung();
    wait(4);
    const before = programme.drawn;
    press('ROW_DOWN');
    press('START');
    assert.equal(screen.choice, null);
    assert.notDeepEqual(programme.drawn, before);
    assert.equal(screen.sat, 0);
    wait(4);
    assert.equal(screen.sat, 2);
});

test('a thumb reaches everything, and a tap beside it does nothing', () => {
    const { screen, programme, wait } = hung();
    screen.handleCanvasTap(160, 189);
    assert.equal(screen.choice, null, 'too early');
    wait(4);
    const drawn = programme.drawn;
    screen.handleCanvasTap(270, 189);
    assert.notDeepEqual(programme.drawn, drawn, 'asked again');
    screen.handleCanvasTap(160, 70);
    assert.equal(programme.kind, 'whole');
    screen.handleCanvasTap(270, 189);
    assert.deepEqual([programme.kind, screen.choice], ['whole', null], 'nobody to ask');
    const { x, y, w, h } = screen.matAt(2);
    screen.handleCanvasTap(x + w / 2, y + h / 2);
    assert.equal(programme.kind, 'own');
    assert.equal(programme.has(DISCIPLINES[2]), false);
    screen.handleCanvasTap(160, 160);
    assert.deepEqual([programme.kind, screen.choice], ['own', null]);
    screen.handleCanvasTap(160, 189);
    assert.equal(screen.choice, 'go');
    assert.equal(screen.events.length, DISCIPLINES.length - 1);
});

test('an empty slate does not start, and he has something to say about it', () => {
    const { screen, programme, press, wait } = hung();
    wait(0.5);
    DISCIPLINES.forEach((discipline, i) => { if (programme.has(discipline)) screen.toggle(i); });
    press('START');
    assert.equal(screen.choice, null);
    assert.ok(SAYS.nothing.includes(screen.said));
    press('PAUSE');
    assert.equal(screen.choice, 'back');
});

test('no sound has a wrong number in it', () => {
    const { sounds, press, wait } = hung();
    wait(4);
    press('BUTTON_B');
    press('BUTTON_B');
    press('ROW_DOWN');
    press('START');
    assert.ok(sounds.length > 30);
    for (const [name, args] of sounds) for (const value of args.flatMap((arg) => (arg && typeof arg === 'object' ? Object.values(arg) : [arg]))) assert.ok(!Number.isNaN(value), name);
});

test('everything that is said and written fits', () => {
    for (const line of Object.values(SAYS).flat()) assert.ok(textWidth(line, '6px monospace') + 5 <= 312 - 177, `${line}: ${textWidth(line, '6px monospace')}`);
    KINDS.forEach((kind, i) => assert.ok(textWidth(NAMES[kind], 'bold 8px monospace') <= SIGNS[i].w - 4, NAMES[kind])); // or it is set smaller
    SIGNS.slice(1).forEach(({ x }, i) => assert.ok(x - SIGNS[i].x - SIGNS[i].w >= 4, 'room for a thumb to miss'));
    for (const { name } of DISCIPLINES) for (const word of name.replace(/^THE /, '').split(' ')) assert.ok(textWidth(word, '6px monospace') <= 32, word);
    for (const { name } of DISCIPLINES) assert.ok(name.replace(/^THE /, '').split(' ').length <= 2, name);
    for (const mobile of [true, false]) {
        const { screen, wait } = hung({ players: 8 });
        screen.isMobile = () => mobile;
        for (const kind of [null, ...KINDS]) {
            if (kind) { wait(5); screen.choose(kind); }
            for (const row of screen.rows) {
                screen.row = row;
                const [line, hint] = screen.words();
                assert.ok(textWidth(line, 'bold 8px monospace') <= 284 && textWidth(hint, '7px monospace') <= 284, `${line} / ${hint}`);
            }
        }
    }
});

// --- The short card ---------------------------------------------------------------------------------

const quiet = new Proxy({}, { get: (_, key) => (key === 'ctx' ? null : () => {}) });
const named = (id, look) => ({ id, name: id.toUpperCase(), sponsor: null, look, promille: 0 });

test('whoever has played an event gets the short card, until somebody new sits down', () => {
    const [a, b, c] = [named('a', 'vroni'), named('b', 'xaver'), named('c', 'sepp')];
    const runner = new DisciplineRunner({ synth: quiet });
    const [chug, , toast, pull] = DISCIPLINES;
    const cardOf = (event, players, practice = null) => {
        runner.start(event, players, 1, null, practice);
        return runner.rules;
    };
    assert.deepEqual(cardOf(chug, a), { rules: chug.rules });
    a.knows = { [chug.id]: 11.234, [pull.id]: 80 };
    assert.deepEqual(cardOf(chug, a), { rules: chug.brief, bests: ['11.23 s'] });
    assert.deepEqual(cardOf(pull, [a, b]), { rules: pull.rules }, 'the other one is new to it');
    b.knows = { [pull.id]: 92.5 };
    assert.deepEqual(cardOf(pull, [a, b]), { rules: pull.brief, bests: ['80.0 kg', '92.5 kg'] });
    assert.deepEqual(cardOf(pull, [a, pull.opponent]), { rules: pull.brief, bests: ['80.0 kg', null] }, 'the Smith knows it anyway');
    assert.deepEqual(cardOf(toast, [a, b, c]), { rules: toast.rules });
});

test('what they know is their best, and it outlives the feast, but not the training', () => {
    const player = named('p', 'vroni');
    const runner = new DisciplineRunner({ synth: quiet });
    const go = (value, practice = null) => {
        runner.start(tapSprint, player, 1, null, practice);
        runner.startCountdown();
        runner.run.outcome = () => ({ value, score: 5, rating: 'X', details: 'Y' });
        runner.finish();
    };
    go(5);
    assert.equal(player.knows[tapSprint.id], 5);
    const better = tapSprint.metric.better === 'higher' ? 6 : 4;
    go(better);
    go(5);
    assert.equal(player.knows[tapSprint.id], better);
    new Tournament().begin([player], [tapSprint]);
    assert.equal(player.knows[tapSprint.id], better, 'next feast, same people');
});

test('every event has a short version, and it fits on its card', () => {
    for (const { id, brief, rules, duel, table } of DISCIPLINES) {
        assert.equal(brief.length, 2, id);
        assert.ok(brief.length < rules.length);
        const room = duel ? 104 : table ? 126 : 178;
        for (const { text } of brief) assert.ok(textWidth(text, 'bold 8px monospace') <= room, `${id}: ${text} ${textWidth(text, 'bold 8px monospace')}`);
    }
});

test('the card says how far the evening is', () => {
    const runner = new DisciplineRunner({ synth: quiet });
    const heading = (event, number, events) => {
        runner.start(event, named('p', 'vroni'), number, null, null, { events });
        return runner.heading;
    };
    assert.equal(heading(DISCIPLINES[1], 1, 3), 'EVENT 1/3');
    assert.equal(heading(FINALE, 3, 3), 'FINALE (x2)');
    assert.equal(heading(FINALE, 1, 1), 'EVENT 1 (x2)');
    assert.equal(heading(DISCIPLINES[1], 1, 1), 'EVENT 1');
});
