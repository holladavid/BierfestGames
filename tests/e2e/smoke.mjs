/**
 * Plays the delivered files in a real browser, served as a static host would.
 *
 *   npm run test:e2e
 *
 * 1. Phone in landscape, touch only: eight players, a full event and ceremony,
 *    then rematch, pause, skip and abort.
 * 2. Phone in portrait: the "turn your phone" notice can be dismissed.
 * 3. Desktop keyboard: pause, abort and back to the title screen.
 * 4. Two events (the second one only exists for the tests): tables, totals,
 *    ceremony and rematch of the whole tournament.
 * 5. Every shape of screen: how much of the tent it shows, and whether the barrels work.
 * 6. Full screen: the button on Android, the card on an iPhone, the key on a computer.
 * 7. Training, by touch and by keyboard: choose, play, again, start over, enough; no record is broken.
 * 8. The front door: no network when the beer is ordered, and every way to open a sign of the title screen.
 * 9. The site as GitHub Pages serves it, one folder below the root, and in it the whole form of the testing office.
 *
 * 10. The festival booklet: opened and put away on the title screen, readable at every width, and it fits its 24 pages of paper.
 * 11. Without a network: the cellar is filled, the server goes home, everything still works; and then new editions arrive.
 *
 * 12. The children's day: chosen on the slate, four events, the prize-giving, and every word that is said meanwhile.
 *
 * --only=screens for parts 5, 6 and 8 to 11 alone, --only=kids for part 12, --only=training for part 7, --only=evening for the rest; more than one with commas.
 * --offline: every page is opened once from the site as it is published, and then plays without a network: an evening in flight mode.
 * Env: PLAYERS=2 for a shorter evening, ONLY=... the same as --only, SHOTS=<dir> to keep screenshots,
 *      ALLOW_MISSING_IMAGES=1 if the binary art is not checked out.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import { ROOT, collect } from '../../tools/collect_site.mjs';
import { typeset } from '../../tools/print_guide.mjs';
import { NOT_FOR_CHILDREN } from '../fixtures/not-for-children.mjs';
import { serve } from './serve.mjs';

const PLAYERS = Number(process.env.PLAYERS || 8);
const SHOTS = process.env.SHOTS;
const ONLY = (process.argv.find((arg) => arg.startsWith('--only='))?.slice(7) ?? process.env.ONLY ?? '').split(',').filter(Boolean);
const OFFLINE = process.argv.includes('--offline');
const wanted = (part) => !ONLY.length || ONLY.includes(part);
// Art with a drawn fallback in the code: nice to have, not needed to play
const OPTIONAL_ART = [
    '/assets/gfx/background/stadium_intro.png'
];

const problems = [];
const warnings = new Set();
const log = (text) => console.log(`  ${text}`);

async function openPage(browser, base, options) {
    const context = await browser.newContext(options);
    const page = await context.newPage();
    page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
    page.on('console', (m) => {
        if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) {
            problems.push(`console: ${m.text()}`);
        }
    });
    page.on('response', (r) => {
        if (r.status() < 400) return;
        const name = r.url().replace(base, '');
        const tolerated = OPTIONAL_ART.includes(name) ||
            (name.endsWith('.png') && process.env.ALLOW_MISSING_IMAGES);
        if (tolerated) warnings.add(`missing ${name}`);
        else problems.push(`HTTP ${r.status()} ${name}`);
    });
    await page.goto(`${base}/index.html`);
    await page.waitForFunction(() => window.app?.isLoaded, null, { timeout: 15000 });
    if (!OFFLINE) return page;
    await page.waitForFunction(() => window.app.cellar.state === 'full', null, { timeout: 60000 });
    await context.setOffline(true);
    await context.route('**/tests/**', (route) => { // the one who plays for us is not published, and neither is the event that only exists here
        route.fulfill({ contentType: 'text/javascript', path: path.join(ROOT, new URL(route.request().url()).pathname) });
    });
    await page.reload();
    await page.waitForFunction(() => window.app?.isLoaded, null, { timeout: 15000 });
    return page;
}

// --- helpers --------------------------------------------------------------
const state = (page) => page.evaluate(() => window.app.stateMachine.currentState);
const inState = (page, name, timeout = 8000) =>
    page.waitForFunction((n) => window.app.stateMachine.currentState === n, name, { timeout });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const shot = async (page, name) => {
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
};

async function tapButton(page, id) {
    await page.locator(`#${id}`).tap();
    await sleep(120);
}

/**
 * What START does, the way a player would do it: with the button below the picture, or, on a phone
 * held sideways, in the picture itself.
 */
async function tapStart(page) {
    if (await page.locator('#btn-touch-start').isVisible()) return tapButton(page, 'btn-touch-start');
    const [vx, vy] = await page.evaluate(() => {
        const { menu, stateMachine, lobby: room } = window.app;
        const middle = (r) => [r.x + r.w / 2, r.y + r.h / 2];
        if (menu.isOpen) return middle(menu.buttonRect(menu.index));
        if (stateMachine.currentState === 'PROGRAMME') return [160, 189];
        if (stateMachine.currentState !== 'LOBBY') return [160, 100];
        if (room.mode === 'NEXT') return [60 + 100 * room.nextChoice, 136];
        return [290, 189]; // PICK
    });
    await tapCanvas(page, vx, vy);
}

/** Puts `window.finger(which, type)` on the page: a finger on barrel A or B, as they are drawn. */
const giveFingers = (page) => page.evaluate(async () => {
    const { view } = await import('/js/render/view.js');
    window.finger = (which, type, id = 41) => {
        const canvas = document.getElementById('atari-canvas');
        const box = canvas.getBoundingClientRect();
        const at = (vx, vy) => [box.x + ((vx - view.left) / view.width) * box.width, box.y + (vy / 200) * box.height];
        const [clientX, clientY] = at(view.buttons[which], 133);
        canvas.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: id, pointerType: 'touch', clientX, clientY }));
    };
});

/** A lobby value, e.g. the name the new player would get. */
const lobby = (page, field) => page.evaluate((f) => window.app.lobby[f], field);
/** The id of the song that plays, or null. */
const song = (page) => page.evaluate(() => (window.app.musicPlayer.isPlaying ? window.app.musicPlayer.currentTrackId : null));

/** Taps keys of the on-screen keyboard one after the other. */
async function tapKeys(page, keys) {
    for (const key of keys) {
        const [vx, vy] = await page.evaluate(async (wanted) => {
            const { KEYS } = await import('/js/ui/nameKeyboard.js');
            const cell = KEYS.find((c) => c.key === wanted);
            return [cell.x + cell.w / 2, cell.y + cell.h / 2];
        }, key);
        await tapCanvas(page, vx, vy);
    }
}

/** Where the picture is on the screen, and how much of the scene it shows (js/render/view.js). */
async function pictureOf(page) {
    const view = await page.evaluate(async () => {
        const { view: v } = await import(new URL('js/render/view.js', document.baseURI).href);
        return { left: v.left, width: v.width, wing: v.wing, title: v.title, thumbs: v.thumbs, buttons: v.buttons };
    });
    const box = await page.locator('#atari-canvas').boundingBox();
    return { ...view, box, px: box.width / view.width };
}

/** Tap a point given in the game's coordinates: the stage is 320x200, wings lie outside. */
async function tapCanvas(page, vx, vy) {
    const { box, left, width } = await pictureOf(page);
    await page.touchscreen.tap(box.x + ((vx - left) / width) * box.width, box.y + (vy / 200) * box.height);
    await sleep(150);
}

/** Visible controls must never cover the stage. In the wings and in the black header they may. */
async function assertPictureFree(page, where) {
    const { box, px, wing } = await pictureOf(page);
    const stage = { left: box.x + wing * px, right: box.x + box.width - wing * px, top: box.y + (wing ? 24 * px : 0), bottom: box.y + box.height };
    const covering = await page.evaluate((picture) => {
        return ['btn-touch-a', 'btn-touch-start', 'btn-touch-b', 'btn-mute', 'btn-full', 'btn-pause'].filter((id) => {
            const el = document.getElementById(id);
            const style = getComputedStyle(el);
            if (el.hidden || style.visibility === 'hidden' || style.display === 'none' || style.opacity === '0') return false;
            const r = el.getBoundingClientRect();
            return r.left < picture.right - 1 && r.right > picture.left + 1 &&
                r.top < picture.bottom - 1 && r.bottom > picture.top + 1;
        });
    }, stage);
    assert.deepEqual(covering, [], `controls cover the picture (${where})`);
}

/** Presses the barrels A / B shortly after the bar turns green. */
async function startBot(page) {
    await giveFingers(page);
    await page.evaluate(() => {
        let readySince = null;
        const press = (which) => {
            window.finger(which, 'pointerdown');
            setTimeout(() => window.finger(which, 'pointerup'), 30);
        };
        const tick = () => {
            const { run, phase } = window.app.runner;
            if (window.app.stateMachine.currentState !== 'PLAYING' || phase === 'FINISHED') return;
            const green = phase === 'PLAYING' && !window.app.menu.isOpen && window.app.resumeTimer <= 0 &&
                run.chokeTimer <= 0 && !(run.napTimer > 0) && // never wake a sleep drinker
                (run.swallowTimer <= 0 || run.getSwallowProgress() >= run.holdRatio);
            if (!green) readySince = null;
            else if (readySince === null) readySince = performance.now();
            else if (performance.now() - readySince > 60) {
                press(run.expectedButton === 'BUTTON_A' ? 'a' : 'b');
                readySince = null;
            }
            requestAnimationFrame(tick);
        };
        tick();
    });
}

const turnPhase = (page, phase, timeout = 40000) =>
    page.waitForFunction((p) => window.app.runner.phase === p, phase, { timeout });

/** After a run: the toast if it was a world record, then the result card, ready to be left. */
async function toResultCard(page, { shots = false } = {}) {
    const cardReady = () => page.waitForFunction(
        () => window.app.runner.card && window.app.runner.actionLock <= 0, null, { timeout: 15000 });
    await cardReady();
    if (await page.evaluate(() => window.app.runner.card === 'record')) {
        const kids = await page.evaluate(() => window.app.tournament.kids && !window.app.training.active);
        assert.equal(await song(page), kids ? 'hoch' : 'ein_prosit', 'no song for the record');
        await assertPictureFree(page, 'world record');
        if (shots) await shot(page, '10_record');
        await tapStart(page);
        await cardReady();
    }
    assert.equal(await page.evaluate(() => window.app.runner.card), 'result');
    if (shots) await shot(page, '10_slate');
    await page.waitForFunction(() => window.app.runner.cardTimer > 1.6, null, { timeout: 15000 }); // wiped and written on
}

/** The best time of the event, and what the browser has kept as the record. */
const recordKept = (page) => page.evaluate(() => ({
    best: Math.min(...window.app.tournament.results.map((r) => r.raw_value)),
    stored: JSON.parse(localStorage.getItem('bierfest-games.records') ?? '{}').trichter_exen_2 ?? null
}));

/** What the figure does before the countdown: photographed and seen to the end, or skipped with a tap. */
async function warmUp(page, name = null) {
    await turnPhase(page, 'WARMUP');
    if (!name) {
        await sleep(500);
        await tapStart(page);
        assert.notEqual(await page.evaluate(() => window.app.runner.phase), 'WARMUP', 'a tap does not skip the warm-up');
        return;
    }
    await sleep(1500);
    await assertPictureFree(page, 'ritual');
    await shot(page, `${name}_ritual`);
    await page.waitForFunction(() => window.app.runner.warmUp.age > window.app.runner.warmUp.opens + 1);
    await assertPictureFree(page, 'close-up of the hand');
    await shot(page, `${name}_grip`);
    await turnPhase(page, 'COUNTDOWN');
}

async function playTurn(page, { pauseOnce = false, shots = false } = {}) {
    await inState(page, 'PLAYING');
    await turnPhase(page, 'INTRO');
    await sleep(400);
    if (shots) await shot(page, '05_turn_intro');
    await tapStart(page);
    await warmUp(page, shots ? '05' : null);
    await startBot(page);
    await turnPhase(page, 'PLAYING');
    await sleep(900);
    await assertPictureFree(page, 'while chugging');
    if (shots) await shot(page, '06_chugging');

    if (pauseOnce) {
        await tapButton(page, 'btn-pause');
        const before = await page.evaluate(() => window.app.runner.run.elapsed);
        await sleep(700);
        await shot(page, '07_pause_menu');
        assert.equal(await page.evaluate(() => window.app.runner.run.elapsed), before, 'clock runs while paused');
        await tapStart(page); // RESUME is preselected
        await shot(page, '08_get_ready');
        assert.ok(await page.evaluate(() => window.app.resumeTimer > 0), 'no count-in after resume');
    }

    await turnPhase(page, 'FINISHED');
    if (shots) {
        await sleep(700);
        await shot(page, '09_burp');
    }
    await toResultCard(page, { shots });
    if (shots) await shot(page, '10_finished');
    await tapStart(page);
    await throughJury(page, { shots });
}

/** The whole table pulls while the jury thinks, then somebody taps for the next one. */
/**
 * A whole table, one cap each in turn: a thumb on A for direction and strength, and one on B that blows.
 * Everybody aims at a mat, and the jury looks at two of them at a time.
 */
async function capsTurn(page, { shots = false } = {}) {
    await inState(page, 'PLAYING');
    await turnPhase(page, 'INTRO');
    await sleep(450);
    if (shots) await shot(page, '60_caps_rules');
    const seats = await page.evaluate(() => window.app.tournament.activePlayers.length);
    await tapCanvas(page, 160, 120);
    await turnPhase(page, 'PLAYING');
    if (shots) {
        await page.waitForFunction(() => window.app.runner.run.phase === 'RITUAL');
        await sleep(700);
        await assertPictureFree(page, 'during a ritual at the table');
        await shot(page, '60_caps_ritual');
    }
    await giveFingers(page);
    await page.evaluate(async () => {
        const { MATS, START, speedFor } = await import('/js/disciplines/bottle-caps/Table.js');
        window.puffs = 0;
        let down = false;
        let turn = -1;
        let mat = null;
        const press = (wanted) => {
            if (down === wanted) return;
            down = wanted;
            window.finger('a', wanted ? 'pointerdown' : 'pointerup', 61);
        };
        let blown = 0;
        const tick = () => {
            const { run, phase } = window.app.runner;
            if (window.app.stateMachine.currentState !== 'PLAYING' || phase === 'FINISHED') { press(false); return; }
            const { finger } = run;
            if (window.app.menu.isOpen || window.app.resumeTimer > 0) press(false);
            else if (run.phase === 'RITUAL') press(Math.floor(performance.now() / 120) % 2 === 0); // seen it
            else if (run.phase === 'AIM') {
                if (turn !== run.turn) { turn = run.turn; mat = MATS[(run.turn * 5) % MATS.length]; }
                const angle = Math.atan2(mat.x, mat.z - START);
                if (finger.locked === null) press(run.age > 0.25 && (Math.abs(finger.angle - angle) < 0.03 || run.age > 4));
                else press(finger.metres + 2 * (finger.metres - (window.wasBent ?? 0)) < Math.hypot(mat.x, mat.z - START)); // a slow machine sees it late
                window.wasBent = finger.metres;
            } else {
                press(false);
                const { cap } = run;
                const short = run.phase === 'SLIDE' && !cap.gone && cap.z < mat.z && Math.hypot(cap.vx, cap.vz) < speedFor(mat.z - cap.z - 0.05);
                if ((short || (run.phase === 'SLIDE' && !window.puffs)) && performance.now() - blown > 260) {
                    blown = performance.now();
                    window.finger('b', 'pointerdown', 62);
                    setTimeout(() => window.finger('b', 'pointerup', 62), 40);
                }
                if (run.phase === 'COUNT' && finger.breath < 0.95) window.puffs++;
            }
            requestAnimationFrame(tick);
        };
        tick();
    });
    if (shots) {
        await page.waitForFunction(() => window.app.runner.run.finger.bent > 0.35);
        await shot(page, '61_caps_bent');
        assert.equal(await song(page), 'augustin');
        await page.waitForFunction(() => window.app.runner.run.phase === 'SLIDE');
        await shot(page, '61_caps_slide');
        await tapButton(page, 'btn-pause');
        await sleep(400);
        await shot(page, '62_caps_pause');
        await tapStart(page);
        await page.waitForFunction(() => window.app.resumeTimer <= 0 && !window.app.menu.isOpen);
        await page.waitForFunction(() => window.app.runner.run.round === 4 && window.app.runner.run.phase === 'AIM', null, { timeout: 240000 });
        await assertPictureFree(page, 'with everything on the table');
        await shot(page, '63_caps_last_round');
    }
    await turnPhase(page, 'FINISHED', 260000);
    await toResultCard(page);
    if (shots) await shot(page, '64_caps_result');
    const { sums, caps, puffs, best } = await page.evaluate(() => {
        const { runner } = window.app;
        return { sums: runner.outcomes.map(({ value }) => value), caps: runner.outcomes.map((outcome) => outcome.caps.length), puffs: window.puffs, best: Math.max(...runner.results.map((r) => r.calculated_score)) };
    });
    assert.deepEqual(caps, Array(seats).fill(5), 'five caps for everybody');
    assert.ok(sums.reduce((a, b) => a + b) >= seats * 3, `hardly anybody has hit anything: ${sums}`);
    assert.ok(best > 1 && puffs > 0, 'nobody could blow');
    await tapStart(page);
    for (let left = seats; left > 0; left -= left % 2 || 2) {
        await page.waitForFunction((n) => { const { tournament, scoringScreen, stateMachine } = window.app; return stateMachine.currentState === 'JUDGES_SCORING' && tournament.pending?.length - tournament.judged === n && scoringScreen.timer < 1; }, left);
        await throughJury(page);
    }
    return sums;
}

/** Table four: the thumbs stay off until somebody means it, answer, and then do what the barrels say until the glass is empty. */
async function toastTurn(page, { shots = false } = {}) {
    await inState(page, 'PLAYING');
    await turnPhase(page, 'INTRO');
    await sleep(450);
    if (shots) await shot(page, '55_toast_rules');
    const seats = await page.evaluate(() => window.app.tournament.activePlayers.length);
    await tapCanvas(page, 160, 120);
    await turnPhase(page, 'PLAYING');
    await giveFingers(page);
    await page.evaluate(() => {
        const down = [false, false];
        const press = (i, wanted) => {
            if (down[i] === wanted) return;
            down[i] = wanted;
            window.finger('ab'[i], wanted ? 'pointerdown' : 'pointerup', 71 + i);
        };
        const seen = new Set();
        const golden = new Set();
        window.toasts = seen;
        window.golden = golden;
        const tick = () => {
            const { run, phase } = window.app.runner;
            if (window.app.stateMachine.currentState !== 'PLAYING' || phase === 'FINISHED') { press(0, false); press(1, false); return; }
            const { toast } = run;
            const busy = window.app.menu.isOpen || window.app.resumeTimer > 0;
            let wants = [false, false];
            if (!busy && run.phase === 'RITUAL') wants = [Math.floor(performance.now() / 120) % 2 === 0, false]; // seen it
            else if (!busy && run.phase === 'TOAST' && toast) {
                seen.add(toast.does);
                const early = run.turn === 1 && !toast.mistakes && toast.quiet > 0.5; // somebody always is
                const wrong = run.turn === 2;
                if (toast.does === 'LURK') wants = [early, false];
                else if (toast.does === 'CALL' && toast.age > 0.4 + toast.hops) wants = [toast.plan.side === (wrong ? 1 : 0), toast.plan.side === (wrong ? 0 : 1)];
                else if (toast.does !== 'WRONG') { // whatever is gold, and for this guest always both thumbs
                    const { moment, custom } = toast;
                    const acts = moment && moment.age > 0.15;
                    if (moment) golden.add(moment.word);
                    wants = [toast.does === 'DRINK', toast.does === 'DRINK' && custom.hands === 2];
                    if (acts) wants = moment.up ? [false, false] : [wants[0], true];
                }
            }
            wants.forEach((want, i) => press(i, want));
            requestAnimationFrame(tick);
        };
        tick();
    });
    const does = (what, timeout = 60000) => page.waitForFunction((want) => window.app.runner.run.phase === 'TOAST' && window.app.runner.run.toast?.does === want, what, { timeout, polling: 30 });
    if (shots) {
        await page.waitForFunction(() => window.app.runner.run.phase === 'SWAY');
        assert.equal(await song(page), 'title_waltz', 'arm in arm, and no band?');
        await shot(page, '55_toast_schunkeln');
        await does('LURK');
        assert.equal(await song(page), null, 'the band has not noticed');
        await assertPictureFree(page, 'while nobody moves');
        await shot(page, '55_toast_lurk');
        await does('CALL');
        await shot(page, '55_toast_call');
        await does('DRINK');
        await shot(page, '55_toast_drink');
        await tapButton(page, 'btn-pause');
        await sleep(400);
        const clock = () => page.evaluate(() => window.app.runner.run.secondsOf(window.app.runner.run.current));
        const before = await clock();
        await sleep(500);
        assert.equal(await clock(), before, 'the clock runs while paused');
        await tapStart(page);
        await page.waitForFunction(() => window.app.resumeTimer <= 0 && !window.app.menu.isOpen);
        await page.waitForFunction(() => window.app.runner.run.shamed, null, { timeout: 60000, polling: 30 });
        await shot(page, '55_toast_excuse_me');
        await does('WRONG');
        await shot(page, '55_toast_wrong');
        await page.waitForFunction(() => window.app.runner.run.toast?.moment?.word === 'STOP!', null, { timeout: 200000, polling: 20 }); // everybody has two of them
        await shot(page, '55_toast_gold');
        await page.waitForFunction(() => window.app.runner.run.round === 4 && window.app.runner.run.toast?.does === 'CALL', null, { timeout: 240000, polling: 30 });
        await shot(page, '55_toast_last_round');
    }
    await turnPhase(page, 'FINISHED', 300000);
    await toResultCard(page);
    if (shots) await shot(page, '55_toast_result');
    const { times, drunk, seen, golden, kept } = await page.evaluate(() => {
        const { runner } = window.app;
        return { golden: [...window.golden], kept: runner.outcomes.map(({ toasts }) => toasts.filter(({ custom }) => !custom).length), times: runner.outcomes.map(({ value }) => value), drunk: runner.outcomes.map(({ toasts }) => new Set(toasts.map(({ guest }) => guest)).size), seen: [...window.toasts] };
    });
    assert.deepEqual(drunk, Array(seats).fill(5), 'everybody has had all five guests');
    assert.ok(times.every((seconds) => seconds > 6 && seconds < 40), `${times}`);
    assert.ok(seen.includes('WRONG'), 'nobody can speak Dutch by mistake');
    assert.deepEqual(golden.sort(), ['BLUBB!', 'DÔ!', 'KORN!', 'LOOK!', 'STOP!'], 'every custom has had its moment');
    assert.ok(Math.min(...kept) >= 3, `the thumbs do not get through to the customs: ${kept}`);
    await tapStart(page);
    for (let left = seats; left > 0; left -= left % 2 || 2) {
        await page.waitForFunction((n) => { const { tournament, scoringScreen, stateMachine } = window.app; return stateMachine.currentState === 'JUDGES_SCORING' && tournament.pending?.length - tournament.judged === n && scoringScreen.timer < 1; }, left);
        await throughJury(page);
    }
    return times;
}

async function throughJury(page, { shots = false } = {}) {
    await inState(page, 'JUDGES_SCORING');
    if (await page.evaluate(() => Boolean(window.app.scoringScreen.tug))) {
        await page.waitForFunction(() => window.app.scoringScreen.tug.running, null, { timeout: 8000 });
        for (let i = 0; i < 6; i++) await tapCanvas(page, i % 6 ? 60 : 260, 120); // five for, one against
        if (shots) await shot(page, '11_tug');
        const { left, right } = await page.evaluate(() => window.app.scoringScreen.tug.total);
        assert.deepEqual([left, right], [5, 1], 'not every finger counts');
        while (!await page.evaluate(() => window.app.scoringScreen.tug.over)) await tapCanvas(page, 60, 120); // the last second decides
        await page.waitForFunction(() => window.app.scoringScreen.landed, null, { timeout: 12000 });
        const { jury, total, tent } = await page.evaluate(() => {
            const { juryScore, finalScore, tug } = window.app.scoringScreen;
            return { jury: juryScore, total: finalScore, tent: tug.points };
        });
        assert.ok(tent > 0 && Math.abs(total - Math.min(10, jury + tent)) < 0.01, `${jury} and ${tent} make ${total}`);
        await sleep(1100);
    } else {
        await sleep(500);
        await tapStart(page); // reveal all cards
        await sleep(450);
    }
    if (shots) await shot(page, '11_judges');
    await tapStart(page); // next
}

/** Holds the Mass with thumbs on the barrels, and lets go after `seconds`. */
async function startHoldBot(page, seconds) {
    await giveFingers(page);
    await page.evaluate((until) => {
        const send = (which, type) => window.finger(which, type, which === 'a' ? 43 : 44);
        let down = false;
        const tick = () => {
            const { run, phase } = window.app.runner;
            if (window.app.stateMachine.currentState !== 'PLAYING' || phase === 'FINISHED') {
                if (down) send('a', 'pointerup');
                return;
            }
            const busy = phase === 'PLAYING' && !window.app.menu.isOpen && window.app.resumeTimer <= 0;
            const lift = busy && run.elapsed < until && run.arm.height + run.arm.speed * 0.15 < 0;
            if (lift !== down) {
                send('a', lift ? 'pointerdown' : 'pointerup');
                down = lift;
            }
            if (busy && run.cooldown <= 0 && run.arm.steady && run.elapsed > 3) {
                send('b', 'pointerdown');
                setTimeout(() => send('b', 'pointerup'), 40);
            }
            requestAnimationFrame(tick);
        };
        tick();
    }, seconds);
}

/** Between two events: behind the tent, for so many drinks, and then on to the event, or to the other one of a duel. */
async function takeBreak(page, drinks = 0, shots = false) {
    await inState(page, 'BREAK');
    await sleep(700);
    const blood = () => page.evaluate(() => { const { promille, drinks: left } = window.app.breakScreen.player; return [promille, left]; });
    const [sober, full] = await blood();
    if (shots) {
        await assertPictureFree(page, 'behind the tent');
        assert.equal(await song(page), 'title_waltz', 'no band to be heard from inside');
        await tapCanvas(page, 250, 90); // the slate is no button
        assert.equal(await state(page), 'BREAK');
        await shot(page, '49_behind_the_tent');
    }
    for (let i = 0; i < drinks; i++) {
        await tapCanvas(page, 80, 189); // DRINK
        await page.waitForFunction(() => window.app.breakScreen.scene);
        if (shots && i === 0) {
            await sleep(2000);
            await shot(page, '49_cheers');
            await page.waitForFunction(() => !window.app.breakScreen.scene);
        } else {
            await sleep(700);
            await tapStart(page); // seen it
        }
        await sleep(450);
    }
    const [drunk, left] = await blood();
    assert.equal(left, full - drinks);
    assert.ok(drinks ? drunk > sober : drunk === sober, `${sober} -> ${drunk} after ${drinks}`);
    const who = await page.evaluate(() => window.app.breakScreen.player.id);
    await tapCanvas(page, left > 0 ? 240 : 160, 189); // TO THE EVENT
    await page.waitForFunction((id) => window.app.stateMachine.currentState === 'PLAYING' || window.app.breakScreen.player.id !== id, who);
    return drunk;
}

/**
 * Two at one phone: a finger each, held down at the same time. The left one watches the other and
 * wins, the right one just pulls. Against the Smith there is only the left one.
 */
async function duelTurn(page, { shots = false } = {}) {
    await inState(page, 'PLAYING');
    await turnPhase(page, 'INTRO');
    await sleep(400);
    if (shots) await shot(page, '55_duel_rules');
    const house = await page.evaluate(() => Boolean(window.app.tournament.activePlayers[1].house));
    await tapCanvas(page, 60, 120);
    if (!house) {
        assert.deepEqual(await page.evaluate(() => [window.app.runner.phase, window.app.runner.ready]), ['INTRO', [true, false]]);
        await tapCanvas(page, 260, 120);
    }
    await turnPhase(page, 'WARMUP');
    if (shots) {
        await sleep(900);
        await assertPictureFree(page, 'during two rituals');
        await shot(page, '55_two_rituals');
    }
    await turnPhase(page, 'PLAYING');
    if (shots) {
        await page.waitForFunction(() => window.app.runner.run.closeUpAge > 0.9);
        await shot(page, '55_hook_up');
    }
    await giveFingers(page);
    await page.evaluate((alone) => {
        window.bothDown = 0;
        window.starts = 0;
        const down = { a: false, b: false };
        const press = (which, wanted) => {
            if (down[which] === wanted) return;
            down[which] = wanted;
            window.finger(which, wanted ? 'pointerdown' : 'pointerup', which === 'a' ? 51 : 52);
        };
        const tick = () => {
            const { run, phase } = window.app.runner;
            if (window.app.stateMachine.currentState !== 'PLAYING' || phase === 'FINISHED') {
                press('a', false);
                press('b', false);
                return;
            }
            const busy = run.phase === 'PULL' && !window.app.menu.isOpen && window.app.resumeTimer <= 0;
            const [me, other] = run.bout.pullers;
            press('a', busy && (me.holding ? me.breath > 0.35 || (!other.holding && me.breath > 0.1) : (!other.holding && me.breath > 0.35) || me.breath > 0.97));
            press('b', busy && !alone && (other.holding || other.breath > 0.2));
            if (me.holding && other.holding) window.bothDown++;
            if (window.app.input.isPressed('START')) window.starts++;
            requestAnimationFrame(tick);
        };
        tick();
    }, house);
    await page.waitForFunction(() => window.app.runner.run.phase === 'PULL' && window.app.runner.run.bout.time > 1);
    await assertPictureFree(page, 'while two are pulling');
    assert.equal(await song(page), 'holzhackerbuam', 'no march while they pull');
    if (shots) {
        await shot(page, '56_pulling');
        await tapButton(page, 'btn-pause');
        await sleep(400);
        await shot(page, '57_duel_pause');
        assert.equal(await song(page), null, 'the march goes on while paused');
        await tapStart(page); // RESUME is preselected
        await page.waitForFunction(() => window.app.resumeTimer <= 0 && !window.app.menu.isOpen);
    }
    await turnPhase(page, 'FINISHED', 120000);
    if (shots) {
        await sleep(900);
        await shot(page, '58_duel_won');
    }
    await toResultCard(page);
    if (shots) await shot(page, '59_duel_result');
    const { wins, both, starts } = await page.evaluate(() => ({ wins: window.app.runner.run.wins, both: window.bothDown, starts: window.starts }));
    assert.equal(Math.max(...wins), 2);
    if (!house) assert.equal(wins[0], 2, 'watching the other one does not help'); // a trick may win the other one a round, but not the duel
    assert.ok(both > 5, 'two fingers at once are not two who pull');
    assert.equal(starts, 0, 'two fingers at once are not START');
    await tapStart(page);
    await throughJury(page, { shots: false });
    return wins;
}

/** Across the whole fair with two thumbs; whoever is not the first one has a shadow beside them. */
async function fairTurn(page, { shots = false, first = false } = {}) {
    await inState(page, 'PLAYING');
    await turnPhase(page, 'INTRO');
    await sleep(500);
    if (shots) await shot(page, '79a_run_rules');
    assert.equal(await page.evaluate(() => Boolean(window.app.runner.run.ghost)), !first, 'the shadow of the fastest');
    await tapCanvas(page, 160, 120);
    await turnPhase(page, 'WARMUP');
    if (shots) {
        await sleep(700);
        await shot(page, '79a_run_ritual');
    }
    await sleep(450);
    await tapStart(page);
    await turnPhase(page, 'PLAYING');
    assert.equal(await song(page), 'cancan', 'nobody runs without it');
    await giveFingers(page);
    await page.evaluate(async () => {
        const { legs } = await import('/tests/run-bots.mjs');
        const bot = legs('regular', Math.random, { loo: [2] });
        const down = [false, false];
        const press = (side, wanted) => {
            if (down[side] === wanted) return;
            down[side] = wanted;
            window.finger(side ? 'b' : 'a', wanted ? 'pointerdown' : 'pointerup', 81 + side);
        };
        const tick = () => {
            const { run, phase } = window.app.runner;
            if (window.app.stateMachine.currentState !== 'PLAYING' || phase === 'FINISHED') return [0, 1].forEach((side) => press(side, false));
            const { runs, jumps } = window.app.menu.isOpen || window.app.resumeTimer > 0 ? {} : bot(run.runner);
            press(0, Boolean(runs));
            press(1, Boolean(jumps));
            requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    });
    const past = (n) => page.waitForFunction((k) => window.app.runner.run.runner.splits.length >= k, n, { timeout: 60000 });
    await page.waitForFunction(() => window.app.runner.run.runner.x > 500);
    await assertPictureFree(page, 'while somebody is running');
    if (shots) {
        await shot(page, '79b_run_tent');
        await past(1);
        await shot(page, '79c_run_station');
        await tapButton(page, 'btn-pause');
        await sleep(400);
        assert.equal(await song(page), null, 'the band goes on while paused');
        await tapStart(page); // RESUME is preselected
        await page.waitForFunction(() => window.app.resumeTimer <= 0 && !window.app.menu.isOpen);
        const wanted = [...(await page.evaluate(() => window.app.tournament.kids) ? [['candy', 'DRUM'], ['candy', 'EATS']] : [['wheat', 'GLASS']]), ['loo', 'DOOR'], ['loo', 'SPOT'], ['cans', null], ['sausages', null], ['lukas', null]];
        while (wanted.length) { // in whatever order: it depends on the evening which of the four signs one turns off at
            const seen = await page.waitForFunction((list) => { const { station } = window.app.runner.run.runner; return 1 + list.findIndex(([id, phase]) => station?.id === id && (!phase || station.rules.phase === phase)); }, wanted, { timeout: 90000 });
            const [[id, phase]] = wanted.splice(await seen.jsonValue() - 1, 1);
            await sleep(700);
            await shot(page, `79d_run_${id}${phase && phase !== 'DOOR' ? `_${phase.toLowerCase()}` : ''}`);
        }
        await page.waitForFunction(() => window.app.runner.run.runner.splits.length === 4 && !window.app.runner.run.runner.station, null, { timeout: 60000 });
        await shot(page, '79e_run_dawn');
        for (const [bar, tune] of [[4, 'wellen'], [12, 'wellen_retour']]) {
            await page.waitForFunction((from) => { const { station } = window.app.runner.run.runner; return station?.id === 'carousel' && station.rules.bar > from; }, bar, { timeout: 120000 });
            assert.equal(await song(page), tune, 'the organ goes round the way everything else does');
            await shot(page, `79e_run_${tune}`);
        }
    }
    await turnPhase(page, 'FINISHED', 400000);
    await sleep(shots ? 5000 : 900);
    if (shots) await shot(page, '79f_run_finish');
    await toResultCard(page);
    if (shots) await shot(page, '79g_run_result');
    const { splits, time, hits, cans, snack, stops, spat, perk, tricks } = await page.evaluate(() => { const { splits, time, hits, cans, snack, stops, spat, perk, tricks } = window.app.runner.run.runner; return { splits: splits.length, time, hits, cans, snack, stops, spat, perk, tricks }; });
    assert.equal(splits, 5, 'five stations');
    assert.ok(cans !== null && snack, 'nobody gets past the alley and the sausages');
    assert.ok(stops >= 1, 'what is drunk wants out');
    assert.ok(perk && tricks[perk] >= 1, `everybody has a trick, and it happens on every run: ${perk}, ${JSON.stringify(tricks)}`);
    const quick = await page.evaluate(() => window.app.runner.run.course.short);
    assert.ok(time > (quick ? 55 : 75) && time < 170, `${time} s`); // from five on it is the short course
    await tapStart(page);
    await throughJury(page, { shots: false });
    return `${time.toFixed(1)} s, ${hits} bumps, ${cans} cans left, a ${snack} sausage, ${stops} times to the loo, the trick: ${perk}${spat ? ', umbrellas' : ''}`;
}

/** Three cans each behind the tent. The left one knows how it is done, the right one has never done it before. */
async function cansTurn(page, { shots = false } = {}) {
    await inState(page, 'PLAYING');
    await turnPhase(page, 'INTRO');
    await sleep(400);
    if (shots) await shot(page, '70_cans_rules');
    assert.equal(await song(page), 'landmann', 'nothing to be heard from inside');
    const house = await page.evaluate(() => Boolean(window.app.tournament.activePlayers[1].house));
    await tapCanvas(page, 60, 120);
    if (!house) await tapCanvas(page, 260, 120);
    await turnPhase(page, 'WARMUP');
    if (shots) {
        await sleep(900);
        await shot(page, '70_cans_rituals');
    }
    await tapCanvas(page, 160, 100);
    await turnPhase(page, 'PLAYING');
    await giveFingers(page);
    await page.evaluate(async (alone) => {
        const { default: Head } = await import('/js/disciplines/can-stab/burgl.js');
        const heads = [
            new Head(Math.random, { delay: 0.1, off: 0.02, wants: 0.8, unsure: 0.04, dreams: 0, fooled: 0 }),
            new Head(Math.random, { delay: 0.6, off: 0.16, wants: 0.55, unsure: 0.25, dreams: 0.8, fooled: 1 }) // so slow that a stuttering machine does not make him the better one
        ];
        window.bothDown = 0;
        window.starts = 0;
        window.visitors = [];
        const down = [false, false];
        const press = (side, wanted) => {
            if (down[side] === wanted) return;
            down[side] = wanted;
            window.finger(side ? 'b' : 'a', wanted ? 'pointerdown' : 'pointerup', 71 + side);
        };
        let last = performance.now();
        const tick = (now) => {
            const { run, phase } = window.app.runner;
            const dt = Math.max(0.001, Math.min(0.1, (now - last) / 1000));
            last = now;
            if (window.app.stateMachine.currentState !== 'PLAYING' || phase === 'FINISHED') return [0, 1].forEach((side) => press(side, false));
            const busy = run.phase === 'CAN' && !window.app.menu.isOpen && window.app.resumeTimer <= 0;
            [0, 1].forEach((side) => { if (!side || !alone) press(side, busy && heads[side].decide(dt, run.round, side)); });
            const { who } = run.round.patrol;
            if (who && window.visitors.at(-1) !== who) window.visitors.push(who);
            if (run.round.drinkers.every(({ visible }) => visible)) window.bothDown++;
            if (window.app.input.isPressed('START')) window.starts++;
            requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    }, house);
    await page.waitForFunction(() => window.app.runner.run.round.drinkers[0].left < 0.9);
    await assertPictureFree(page, 'while two are drinking');
    if (shots) {
        await shot(page, '71_cans_drinking');
        await page.waitForFunction(() => ['looks', 'scolds'].includes(window.app.runner.run.round.patrol.does));
        await shot(page, '72_cans_host');
        await tapButton(page, 'btn-pause');
        await sleep(400);
        assert.equal(await song(page), null, 'the band goes on while paused');
        await tapStart(page); // RESUME is preselected
        await page.waitForFunction(() => window.app.resumeTimer <= 0 && !window.app.menu.isOpen);
    }
    await turnPhase(page, 'FINISHED', 200000);
    if (shots) {
        await sleep(1900);
        await shot(page, '73_cans_burp');
        await sleep(2100);
        await shot(page, '74_cans_battery');
    }
    await toResultCard(page);
    if (shots) await shot(page, '75_cans_result');
    const { done, totals, both, starts, visitors } = await page.evaluate(() => {
        const { run } = window.app.runner;
        return { done: run.done.map((cans) => cans.length), totals: run.totals, both: window.bothDown, starts: window.starts, visitors: window.visitors };
    });
    assert.deepEqual(done, [3, 3], 'three cans each');
    assert.ok(totals[0] < totals[1], `looking at the canvas does not help: ${totals}`);
    assert.ok(both > 5, 'two fingers at once are not two who drink');
    assert.equal(starts, 0, 'two fingers at once are not START');
    assert.ok(visitors.includes('host'), 'nobody has come round');
    await tapStart(page);
    await throughJury(page, { shots: false });
    return totals.map((total) => total.toFixed(1));
}

/** One turn of Mass Lift, from the rules card to the judges. */
async function holdTurn(page, seconds, { shots = false } = {}) {
    await inState(page, 'PLAYING');
    await turnPhase(page, 'INTRO');
    await sleep(400);
    if (shots) await shot(page, '50_lift_rules');
    await tapStart(page);
    await warmUp(page, shots ? '50' : null);
    await startHoldBot(page, seconds);
    await turnPhase(page, 'PLAYING');
    await sleep(2500);
    await assertPictureFree(page, 'while lifting');
    assert.equal(await song(page), 'mass_lift', 'no song while the Mass is up');
    if (shots) {
        await shot(page, '51_lifting');
        await tapButton(page, 'btn-pause');
        await sleep(500);
        assert.equal(await song(page), null, 'the song goes on while paused');
        await tapStart(page); // RESUME is preselected
        await page.waitForFunction(() => window.app.resumeTimer <= 0 && !window.app.menu.isOpen);
        await sleep(400);
        assert.equal(await song(page), 'mass_lift', 'the song does not come back');
    }
    await turnPhase(page, 'FINISHED', 60000);
    if (shots) {
        await sleep(2200);
        await shot(page, '52_um');
    }
    await toResultCard(page);
    const { value, breaths } = await page.evaluate(() => ({ value: window.app.runner.result.raw_value, breaths: window.app.runner.run.breaths }));
    assert.ok(value >= seconds && value < seconds + 6, `held ${value} s instead of ${seconds}`);
    assert.ok(breaths > 0, 'the B button does not breathe');
    await tapStart(page);
    await throughJury(page);
    return value;
}

// --- 1. phone, landscape, touch only ---------------------------------------
async function landscapeTournament(browser, base) {
    console.log(`Phone landscape, touch only, ${PLAYERS} players`);
    const page = await openPage(browser, base, {
        viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2
    });
    assert.equal(await page.evaluate(() => window.app.sponsors.length), 8, 'sponsors not loaded');
    await shot(page, '01_boot');

    await tapStart(page);
    await inState(page, 'INTRO');
    await sleep(600);
    assert.equal(await page.evaluate(() => window.app.musicPlayer.currentTrackId), 'einzug', 'wrong entrance music');
    for (let i = 0; i < 20 && (await state(page)) === 'INTRO'; i++) {
        if ((await page.evaluate(() => window.app.intro.subState)) === 'FINALE') {
            assert.ok(await page.evaluate(() => window.app.intro.crowd.party), 'no Schunkeln after the tap');
            await shot(page, '02_intro_finale');
        }
        await tapStart(page);
        await sleep(700);
    }
    await inState(page, 'START_SCREEN');
    await sleep(300);
    await shot(page, '03_title');
    // the title waltz is long: all of it at once would choke a weak phone's audio
    const waiting = await page.evaluate(() => window.app.musicPlayer.activeNodes.length);
    assert.ok(await page.evaluate(() => window.app.musicPlayer.isPlaying), 'no title music');
    assert.ok(waiting > 0 && waiting < 200, `${waiting} audio nodes for the title music`);
    await tapStart(page);
    await inState(page, 'LOBBY');

    for (let i = 1; i <= PLAYERS; i++) {
        // the figure comes first, and its name with it
        await page.waitForFunction(() => window.app.lobby.mode === 'FIGURE');
        await sleep(300);
        assert.equal(await song(page), 'funiculi', 'no lobby music');
        if (i === 1) {
            await assertPictureFree(page, 'figure picker');
            await shot(page, '02_figure_picker');
            assert.ok(await page.locator('#mobile-controls').isHidden(), 'buttons beside the picture');
            // a tap picks from the grid (second man, third woman), a second tap takes it
            await tapCanvas(page, 96 + 27 + 13, 45);
            assert.equal(await lobby(page, 'lookIndex'), 1);
            await tapCanvas(page, 96 + 2 * 27 + 13, 85);
            assert.equal(await lobby(page, 'lookIndex'), 10);
            await tapCanvas(page, 200, 140); // the story below the grid picks nothing
            assert.equal(await lobby(page, 'lookIndex'), 10);
            await tapCanvas(page, 96 + 2 * 27 + 13, 85);
        } else {
            await tapStart(page); // PICK the suggested figure
        }
        await page.waitForFunction(() => window.app.lobby.mode === 'SPONSOR');
        await sleep(300);
        assert.notEqual(await song(page), 'funiculi', 'the sponsor has a song too');
        if (i === 1) {
            assert.equal(await lobby(page, 'playerName'), 'ZENZI');
            await shot(page, '02b_sponsor');
            await tapCanvas(page, 80, 97); // RENAME
            await page.waitForFunction(() => window.app.lobby.mode === 'NAME');
            await sleep(300);
            await shot(page, '02c_keyboard');
            // A space typed into the phone's name field must not press a key on screen
            await page.locator('#mobile-name-input').tap();
            await page.keyboard.type('AN NA', { delay: 30 });
            assert.deepEqual(await page.evaluate(() => [window.app.lobby.mode, window.app.lobby.inputName]),
                ['NAME', 'AN NA']);
            await shot(page, '02d_phone_keyboard');
            // keys on screen and the phone's field stay in step while it is open
            await tapKeys(page, ['DEL', 'A']);
            await page.keyboard.type('X', { delay: 30 });
            assert.equal(await lobby(page, 'inputName'), 'AN NAX');
            await page.keyboard.press('Backspace');
            await page.locator('#btn-name-ok').tap();
            await page.waitForFunction(() => window.app.lobby.mode === 'SPONSOR');
            await sleep(300);
        }
        if (i === 2) {
            // the QWERTZ keys on screen; the first one replaces the figure's name
            await tapCanvas(page, 80, 97);
            await page.waitForFunction(() => window.app.lobby.mode === 'NAME');
            await sleep(300);
            await tapKeys(page, ['J', 'Ü', 'R', 'G', 'X', 'DEL']);
            await shot(page, '02e_qwertz');
            await tapKeys(page, ['OK']);
            await page.waitForFunction(() => window.app.lobby.mode === 'SPONSOR');
            await sleep(300);
            assert.equal(await lobby(page, 'playerName'), 'JÜRG');
        }
        await tapStart(page); // PICK
        await page.waitForFunction(() => window.app.lobby.mode === 'NEXT');
        await sleep(300);
        if (i < PLAYERS) await tapStart(page); // ADD is preselected
    }
    const players = await page.evaluate(async () => {
        const { getLook } = await import('/js/shared/athlete/looks.js');
        return window.app.lobby.players.map((p) => ({ name: p.name, figure: getLook(p.look).name }));
    });
    assert.deepEqual(players.map((p) => p.name),
        players.map((p, i) => ['AN NA', 'JÜRG'][i] ?? p.figure), 'everybody else keeps the figure\'s name');
    assert.equal(await page.evaluate(() => window.app.lobby.players.length), PLAYERS);
    const looks = await page.evaluate(() => window.app.lobby.players.map((p) => p.look));
    // DEL PLAYER: a tap on somebody beside the stage marks them, a tap on the card keeps them
    await tapCanvas(page, 160, 136);
    await sleep(300);
    const [seatX, seatY] = await page.evaluate(async (last) => {
        const { teamSeats } = await import('/js/ui/wings.js');
        const seat = teamSeats()[last];
        return [seat.x + 14, seat.y + 18];
    }, PLAYERS - 1);
    await tapCanvas(page, seatX, seatY);
    assert.deepEqual([await lobby(page, 'mode'), await lobby(page, 'deleteIndex')], ['DELETE', PLAYERS - 1]);
    await shot(page, '03_delete');
    await tapCanvas(page, 160, 130);
    assert.deepEqual([await lobby(page, 'mode'), await page.evaluate(() => window.app.lobby.players.length)], ['NEXT', PLAYERS]);
    await sleep(200);
    assert.equal(looks[0], 'zenzi');
    assert.equal(new Set(looks).size, PLAYERS, `two players share a figure: ${looks}`);
    await assertPictureFree(page, 'lobby');
    await shot(page, '04_lobby_full');
    await tapCanvas(page, 260, 136); // START!

    // the slate: a short feast unless somebody wants more; the fly takes about three seconds to choose
    await inState(page, 'PROGRAMME');
    assert.equal(await song(page), 'funiculi', 'the tune of the desk goes on');
    await page.waitForFunction(() => window.app.programmeScreen.sat === 2);
    await sleep(400);
    await assertPictureFree(page, 'slate');
    await shot(page, '04b_slate_short');
    const feast = () => page.evaluate(() => [window.app.programme.kind, window.app.programme.events.length]);
    assert.deepEqual(await feast(), ['short', 3]);
    await tapCanvas(page, 270, 189); // ASK HER AGAIN
    assert.equal(await page.evaluate(() => window.app.programmeScreen.sat), 0);
    await tapCanvas(page, 202, 70); // YOUR CHOICE
    await tapCanvas(page, 293, 110); // no finale, and then it is back
    assert.deepEqual(await feast(), ['own', 2]);
    await sleep(300);
    await shot(page, '04c_slate_own');
    await tapCanvas(page, 293, 110);
    assert.deepEqual(await feast(), ['own', 3]);
    await tapCanvas(page, 50, 189); // SIGN-UP: somebody has come late
    await inState(page, 'LOBBY');
    await sleep(400);
    await tapCanvas(page, 260, 136);
    await inState(page, 'PROGRAMME');
    assert.deepEqual(await feast(), ['short', 3]);
    await sleep(600);
    await tapCanvas(page, 127, 70); // WHOLE FEAST
    await sleep(700);
    await shot(page, '04d_slate_whole');
    assert.deepEqual(await feast(), ['whole', 7]);
    await tapStart(page);
    log('the slate: short, whole, or what you like');

    for (let turn = 0; turn < PLAYERS; turn++) {
        await playTurn(page, { pauseOnce: turn === 0, shots: turn === 0 });
        log(`turn ${turn + 1}/${PLAYERS} done`);
    }

    await inState(page, 'SUMMARY');
    await sleep(900);
    await assertPictureFree(page, 'standings');
    await shot(page, '12_standings');
    assert.equal(await page.evaluate(() => window.app.tournament.results.length), PLAYERS);
    const { best, stored } = await recordKept(page);
    if (best < 9) assert.deepEqual([stored?.value, typeof stored?.player_name], [best, 'string']);
    else assert.equal(stored, null);
    log(stored ? `world record ${stored.value} s by ${stored.player_name}` : 'world record not beaten');

    // A tap on the left half used to start a rematch and wipe the table
    await tapCanvas(page, 40, 100);
    await inState(page, 'BREAK');
    assert.deepEqual(await page.evaluate(() => [window.app.tournament.eventNumber, window.app.tournament.history[0].length]), [2, PLAYERS]);
    log('tap on the table goes on to the next event, results kept');

    const held = [];
    for (let turn = 0; turn < PLAYERS; turn++) {
        // everybody a little longer than the one before, so there is always somebody to beat
        const rival = await page.evaluate(() => window.app.tournament.leader?.value ?? null);
        assert.equal(rival, held.length ? Math.max(...held) : null);
        // the first has one, the second none, the third all three of them
        const before = await takeBreak(page, [1, 0, 3][turn % 3], turn === 0);
        held.push(await holdTurn(page, 4.5 + turn * 0.5, { shots: turn === 0 }));
        const after = await page.evaluate((n) => window.app.tournament.players[n].promille, turn);
        assert.ok(Math.abs(before - 0.1 - after) < 0.001, `holding a Mass is no drinking: ${before} -> ${after}`);
        log(`Mass Lift ${turn + 1}/${PLAYERS}: ${held.at(-1)} s`);
    }
    await inState(page, 'SUMMARY');
    await sleep(900);
    await shot(page, '53_lift_table');
    await emptyBattery(page, '53');
    await sleep(900);
    await tapCanvas(page, 40, 100); // the overall table
    await page.waitForFunction(() => window.app.standingsPage === 'overall');
    await sleep(1000);
    await shot(page, '54_overall');
    await tapCanvas(page, 40, 100);

    // Table Four: up to four at a table, and five guests who have come with the bus
    const groups = Math.ceil(PLAYERS / 4);
    for (let turn = 0; turn < groups; turn++) {
        await page.waitForFunction(() => ['BREAK', 'PLAYING'].includes(window.app.stateMachine.currentState));
        const thirsty = await page.evaluate(() => window.app.tournament.activePlayers.filter(({ drinks }) => drinks > 0).length);
        for (let n = 0; n < thirsty; n++) await takeBreak(page, 0);
        const group = await page.evaluate(() => window.app.tournament.turnName);
        const times = await toastTurn(page, { shots: turn === 0 });
        log(`Table Four ${turn + 1}/${groups}: ${group} ${times.join(' ')}`);
    }
    await inState(page, 'SUMMARY');
    await sleep(900);
    await shot(page, '55_toast_table');
    assert.equal(await page.evaluate(() => window.app.tournament.results.length), PLAYERS);
    await tapCanvas(page, 40, 100);
    await page.waitForFunction(() => window.app.standingsPage === 'overall');
    await sleep(1000);
    await shot(page, '55_toast_overall');
    await tapCanvas(page, 40, 100);

    // Finger Pull: two at a time, and both have been behind the tent before
    const duels = Math.ceil(PLAYERS / 2);
    for (let turn = 0; turn < duels; turn++) {
        // whoever has emptied the bottle, and the Smith, do not go there any more
        await page.waitForFunction(() => ['BREAK', 'PLAYING'].includes(window.app.stateMachine.currentState));
        const thirsty = await page.evaluate(() => window.app.tournament.activePlayers.filter(({ drinks }) => drinks > 0).length);
        for (let n = 0; n < thirsty; n++) await takeBreak(page, 0);
        if (turn === 1) await emptyBattery(page, '58');
        const pair = await page.evaluate(() => window.app.tournament.turnName);
        const wins = await duelTurn(page, { shots: turn === 0 });
        log(`Finger Pull ${turn + 1}/${duels}: ${pair} ${wins.join(':')}`);
    }
    await inState(page, 'SUMMARY');
    await sleep(900);
    await shot(page, '59b_duel_table');
    assert.equal(await page.evaluate(() => window.app.tournament.results.length), PLAYERS, 'everybody has a result, the Smith has none');
    await tapCanvas(page, 40, 100);
    await page.waitForFunction(() => window.app.standingsPage === 'overall');
    await sleep(1000);
    await shot(page, '59c_overall');
    await tapCanvas(page, 40, 100);

    // Bottle Caps: up to four at a table, one cap each in turn
    for (let turn = 0; turn < groups; turn++) {
        await page.waitForFunction(() => ['BREAK', 'PLAYING'].includes(window.app.stateMachine.currentState));
        const thirsty = await page.evaluate(() => window.app.tournament.activePlayers.filter(({ drinks }) => drinks > 0).length);
        for (let n = 0; n < thirsty; n++) await takeBreak(page, 0);
        const group = await page.evaluate(() => window.app.tournament.turnName);
        const sums = await capsTurn(page, { shots: turn === 0 });
        log(`Bottle Caps ${turn + 1}/${groups}: ${group} ${sums.join(' ')}`);
    }
    await inState(page, 'SUMMARY');
    await sleep(900);
    await shot(page, '65_caps_table');
    assert.equal(await page.evaluate(() => window.app.tournament.results.length), PLAYERS);
    await tapCanvas(page, 40, 100);
    await page.waitForFunction(() => window.app.standingsPage === 'overall');
    await sleep(1000);
    await shot(page, '66_overall');
    await tapCanvas(page, 40, 100);

    // Can Stab: two at a time again, outside
    for (let turn = 0; turn < duels; turn++) {
        await page.waitForFunction(() => ['BREAK', 'PLAYING'].includes(window.app.stateMachine.currentState));
        const thirsty = await page.evaluate(() => window.app.tournament.activePlayers.filter(({ drinks }) => drinks > 0).length);
        for (let n = 0; n < thirsty; n++) await takeBreak(page, 0);
        const pair = await page.evaluate(() => window.app.tournament.turnName);
        const totals = await cansTurn(page, { shots: turn === 0 });
        log(`Can Stab ${turn + 1}/${duels}: ${pair} ${totals.join(' ')}`);
    }
    await inState(page, 'SUMMARY');
    await sleep(900);
    await shot(page, '76_cans_table');
    assert.equal(await page.evaluate(() => window.app.tournament.results.length), PLAYERS, 'everybody has a result, Burgl has none');
    await tapCanvas(page, 40, 100);
    await page.waitForFunction(() => window.app.standingsPage === 'overall');
    await sleep(1000);
    await shot(page, '77_overall');
    await tapCanvas(page, 40, 100);

    // The Fair Run: one after the other, the leader last
    for (let turn = 0; turn < PLAYERS; turn++) {
        await page.waitForFunction(() => ['BREAK', 'PLAYING'].includes(window.app.stateMachine.currentState));
        const { thirsty, name, last } = await page.evaluate(() => {
            const { tournament } = window.app;
            return { thirsty: tournament.activePlayers.filter(({ drinks }) => drinks > 0).length, name: tournament.turnName, last: tournament.standings()[0].player.name };
        });
        if (turn === PLAYERS - 1) assert.equal(name, last, 'the leader runs last');
        for (let n = 0; n < thirsty; n++) await takeBreak(page, 0);
        if (turn === 1) await emptyBattery(page, '79'); // the course, and the shadow of the first one
        log(`Fair Run ${turn + 1}/${PLAYERS}: ${name} ${await fairTurn(page, { shots: turn === 1, first: turn === 0 })}`);
    }
    await inState(page, 'SUMMARY');
    await sleep(900);
    await shot(page, '79h_run_table');
    await tapCanvas(page, 40, 100);
    await page.waitForFunction(() => window.app.standingsPage === 'overall');
    await sleep(1000);
    await shot(page, '79i_overall');
    assert.equal(await page.evaluate(() => window.app.isSlateCovered), true, 'who has won is said on the podium');
    await tapCanvas(page, 40, 100);
    await inState(page, 'PODIUM');
    assert.equal(await page.evaluate(() => window.app.tournament.finishedEvents), 7);
    log('seven events and the overall table');
    await watchPrizeGiving(page, { shots: true, battery: true });

    // Rematch only through its button, and only after a yes
    await tapCanvas(page, 50, 189);
    await page.waitForFunction(() => window.app.menu.isOpen);
    await sleep(400);
    await shot(page, '15_rematch_question');
    await tapStart(page); // CANCEL is preselected
    assert.equal(await state(page), 'PODIUM');
    await tapCanvas(page, 40, 100); // somebody is still clapping
    assert.equal(await state(page), 'PODIUM');
    await tapCanvas(page, 160, 189);
    await inState(page, 'LOBBY');
    log('rematch asks first; only SIGN-UP leaves the ceremony for the lobby');

    // New tournament: a short feast this time, sober again, and nobody has to read everything; skip one player, then abort
    await sleep(500);
    await tapCanvas(page, 260, 136);
    await inState(page, 'PROGRAMME');
    await sleep(600);
    await tapStart(page);
    await inState(page, 'PLAYING');
    assert.deepEqual(await page.evaluate(() => [window.app.tournament.events.length, window.app.runner.heading, window.app.runner.rules.rules.length]), [3, 'EVENT 1/3', 2]);
    await sleep(300);
    await shot(page, '16_short_card');
    assert.ok(await page.evaluate(() => window.app.lobby.players.every((p) => p.promille === 0)),
        'promille not reset for a new tournament');
    if (PLAYERS > 1) {
        await sleep(500);
        await tapButton(page, 'btn-pause');
        await sleep(400);
        await tapCanvas(page, 160, 108); // SKIP PLAYER
        await sleep(400);
        await tapCanvas(page, 225, 108); // SKIP
        // if the fly has chosen Table Four and nobody else is left for a second table, that was the whole event
        await page.waitForFunction(() => ['BREAK', 'PLAYING'].includes(window.app.stateMachine.currentState));
        assert.ok(await page.evaluate(() => { const { index, eventIndex } = window.app.tournament; return index + eventIndex === 1; }));
        log('skip moves on to the next player');
    }
    await sleep(500);
    await tapButton(page, 'btn-pause');
    await sleep(400);
    await tapCanvas(page, 250, 108); // ABORT EVENT
    await sleep(400);
    await tapCanvas(page, 225, 108); // ABORT
    await inState(page, 'LOBBY');
    log('abort returns to the lobby');

    await sleep(500);
    await tapCanvas(page, 30, 189); // < TITLE
    await inState(page, 'START_SCREEN');
    assert.equal(await song(page), 'title_waltz');
    log('lobby has a way back to the title');
    assert.equal(await page.locator('#error-banner').count(), 0, 'error banner is showing');

    const kept = await page.evaluate(() => window.app.records.entries);
    await page.reload();
    await page.waitForFunction(() => window.app?.isLoaded, null, { timeout: 15000 });
    assert.deepEqual(await page.evaluate(() => window.app.records.entries), kept);
    log('world records are still there after a reload');
    await page.context().close();
}

/** What is on the tab, without the time it was written. */
const tabOf = (page) => page.evaluate(() => {
    const note = JSON.parse(localStorage.getItem('bierfest-games.tab'));
    if (note) delete note.at;
    return JSON.stringify(note);
});

/** SHORTER, PLEASE: with the thumb, wherever the sign is on this screen. */
async function tapShorter(page) {
    const { left, width, wing } = await pictureOf(page);
    const edge = await page.evaluate(async () => (await import(new URL('js/render/view.js', document.baseURI).href)).view.edge);
    assert.equal(left + width, 320 + wing);
    await tapCanvas(page, 320 + wing - Math.max(6, edge) - 38, 191);
}

/**
 * The whole prize-giving, until there are signs to leave it: the morning, the entrance, certificates if there are more than
 * three, the podium. Taps in the picture are applause, but for the silence before gold. `hurry`: from point to point; `battery`: in the middle of it the phone goes off.
 */
async function watchPrizeGiving(page, { shots = false, hurry = false, battery = false } = {}) {
    const look = async (name) => { if (shots) await shot(page, name); };
    const show = (what, timeout = 30000) => page.waitForFunction(new Function(`const c = window.app.prizeGiving; return ${what};`), null, { timeout });
    const field = (name) => page.evaluate((f) => new Function('c', `return c.${f};`)(window.app.prizeGiving), name);
    await show("c.picture === 'morning' && c.time > 1");
    for (let i = 0; i < 3; i++) await tapCanvas(page, 60 + i * 90, 100);
    assert.deepEqual([await field('applause.taps'), await field('picture'), await state(page)], [3, 'morning', 'PODIUM'], 'a tap is applause');
    if (hurry) {
        for (const picture of ['morning', 'entrance', 'desk']) {
            await show(`c.picture !== 'morning' || '${picture}' === 'morning'`);
            for (let i = 0; i < 2; i++) {
                await show(`c.picture !== '${picture}' || c.lock <= 0`);
                if (await field('picture') === picture) await tapShorter(page);
            }
        }
        await show("c.picture === 'podium' && c.lock <= 0");
        await tapShorter(page);
        await show('c.podium.awarded === 3 || (c.podium.awarded === 2 && c.lock <= 0)', 3000);
        assert.equal(await field('isOver'), false, 'nobody shall miss who has won');
        await tapShorter(page);
        await show('c.podium.wish.isOn && c.lock <= 0', 3000);
        await tapShorter(page);
        if (!await field('short')) { // it has only just begun
            for (const picture of ['flag', 'photo', 'dance']) {
                await show(`c.picture === '${picture}'`, 3000);
                for (let i = 0; i < 2; i++) {
                    await show(`c.picture !== '${picture}' || c.isOver || c.lock <= 0`);
                    if (await field('picture') === picture && !await field('isOver')) await tapShorter(page);
                }
            }
        }
        await show('c.isOver && c.signs.lock <= 0', 3000);
        log('the prize-giving, for people in a hurry');
        return;
    }
    await show('c.time > 3.3');
    await look('13_morning_hen');
    await show('c.time > 5.5');
    await look('13a_morning_hat');
    await show("c.time > 7.8 || c.picture !== 'morning'");
    await look('13b_morning_keg');
    await show("c.picture === 'entrance' && c.time > 5");
    await look('13c_entrance');
    if (battery) {
        await emptyBattery(page, '13d');
        await show("c.picture === 'morning' && c.lock <= 0"); // from the beginning: nobody shall miss it
        await tapShorter(page);
        await show("c.picture === 'entrance' && c.time > 5");
    }
    for (let i = 0; i < 30 && !await field('applause.hats'); i++) await tapCanvas(page, 100 + (i % 2) * 120, 90);
    assert.ok(await field('applause.hats') > 0, 'the hats have not flown');
    await look('13e_hats');
    await show("c.picture === 'entrance' && c.time > c.plan.arrives.at(-1) + 1");
    await look('13f_all_there');
    if (PLAYERS > 3) {
        await show("c.picture === 'desk' && c.time > 3");
        await look('13g_certificate');
        assert.equal(await page.evaluate(() => new Set([...window.app.prizeGiving.facts.values()].map(({ lines }) => lines.join())).size), PLAYERS, 'everybody has a line of their own');
    }
    await show("c.picture === 'podium' && c.podium.timer > 0.9", 40000);
    await look('13h_who_is_it');
    assert.equal(await field('podium.announcement()'), 'WHO IS IT?');
    await show('c.podium.since(2) > 2');
    await look('13i_bronze');
    await show('c.podium.hushed');
    const claps = await field('applause.taps');
    await tapCanvas(page, 100, 90);
    await look('13j_silence');
    assert.equal(await field('applause.taps'), claps, 'somebody has clapped in the silence');
    await show('c.podium.since(0) > 0.9');
    await look('13k_gold');
    await show("c.podium.announcement().startsWith('HOCH')");
    await look('13l_hoch');
    assert.equal(await song(page), 'hoch');
    assert.notEqual(await tabOf(page), 'null', 'the tab is torn up before everybody has seen it');
    for (const [name, t] of [['13m_wish', 1.3], ['13n_wish', 3.6], ['13o_granted', 'c.podium.wish.scene.seconds - 0.4']]) {
        await show(`c.podium.wish.isActing && c.podium.wish.t > ${t}`);
        await look(name);
    }
    assert.ok((await field('podium.announcement()')).endsWith("'S WISH"));
    await show("c.picture === 'flag' && c.farewell.heave.isRuck");
    await look('13p_flag');
    for (let i = 0; i < 40 && await field('farewell.isPulling'); i++) await tapCanvas(page, 100 + (i % 2) * 120, 90);
    assert.ok(await field('farewell.heave.time') < 9, 'thumbs do not help');
    await show("c.picture === 'flag' && c.farewell.time > c.farewell.heave.up + 1");
    await look('13q_flag_up');
    await show("c.picture === 'photo' && c.farewell.time > 3.9");
    await look('13r_cheese');
    await show("c.picture === 'photo' && c.farewell.time > 6");
    await look('13s_photograph');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('bierfest-games.photograph')).length), PLAYERS, 'somebody is missing in the picture');
    await show("c.picture === 'dance' && c.farewell.time > 1.5");
    await look('13t_he_puts_it_down');
    assert.notEqual(await tabOf(page), 'null', 'the tab is torn up before the last dance');
    await show('c.isOver && c.signs.lock <= 0');
    await sleep(700);
    await look('14_last_dance');
    assert.equal(await song(page), 'gute_nacht');
    assert.equal(await tabOf(page), 'null');
    assert.equal(await page.evaluate(() => window.app.musicPlayer.isPlaying), true);
    await tapCanvas(page, 216, 189); // SLATE: what was below the cloth
    await show('c.slate > 1');
    await look('14a_final_slate');
    await tapCanvas(page, 160, 90);
    await show('c.slate === null && c.signs.lock <= 0');
    await tapCanvas(page, 285, 189); // PHOTO, and TAKE IT HOME
    await show('c.farewell.hangs > 0.5');
    await look('14b_photograph');
    const [home] = await Promise.all([page.waitForEvent('download'), tapCanvas(page, 160, 189)]);
    assert.equal(home.suggestedFilename(), 'bierfest-games.png');
    await show("c.farewell.taken === 'saved' && c.signs.lock <= 0");
    await tapCanvas(page, 270, 189); // BACK
    await show('c.farewell.hangs === null && c.signs.lock <= 0');
    log('the prize-giving: the morning after, everybody marches in, certificates, tablecloths, the podium, a wish, the flag, the photograph, the last dance, the slate');
}

/** In the middle of the tournament the battery is empty: the page is gone. It comes back, and everything is where it was. */
async function emptyBattery(page, name) {
    const [before, screen] = [await tabOf(page), await state(page)];
    assert.notEqual(before, 'null', 'nothing has been written');
    await page.reload();
    await page.waitForFunction(() => window.app?.isLoaded, null, { timeout: 15000 });
    await tapCanvas(page, 160, 100);
    await inState(page, 'START_SCREEN'); // not the show again
    await sleep(500);
    await shot(page, `${name}_tab`);
    assert.equal(await page.evaluate(() => window.app.title.choice), 'carry');
    await tapCanvas(page, 160, 60); // anywhere
    await inState(page, screen);
    assert.equal(await tabOf(page), before, 'something is different');
    assert.ok(await page.evaluate(() => window.app.lobby.players === window.app.tournament.players), 'and they are in the book again');
    await sleep(500);
    log(`the battery was empty: ${await page.evaluate(() => window.app.tab.players.length)} players carry on in ${screen}`);
}

// --- 12. the children's day ------------------------------------------------
/** Keeps what is said on the screen, all of it: read(page) brings it. */
const listen = (page) => page.evaluate(async () => {
    const { occasion } = await import('/js/render/occasion.js');
    window.said = new Set();
    let say = occasion.say;
    Object.defineProperty(occasion, 'say', { configurable: true, get: () => (text) => { const line = say ? say(text) : text; if (occasion.kids) window.said.add(line); return line; }, set: (value) => { say = value; } });
});
const read = (page) => page.evaluate(() => [...window.said]);

/** Two children and a phone: chosen with a thumb, four events, no bottle, and not one word that is not for them. */
async function childrensDay(browser, base) {
    console.log('The children\'s day, two of them');
    const page = await openPage(browser, base, { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await listen(page);
    const isTheirs = () => page.evaluate(async () => (await import('/js/shared/kids/day.js')).isKidsDay());
    await page.evaluate(() => window.app.stateMachine.transitionTo('LOBBY'));
    for (let i = 0; i < 2; i++) {
        for (const mode of ['FIGURE', 'SPONSOR']) {
            await page.waitForFunction((m) => window.app.lobby.mode === m, mode);
            await sleep(300);
            await tapStart(page);
        }
        await page.waitForFunction(() => window.app.lobby.mode === 'NEXT');
        await sleep(300);
        if (!i) await tapStart(page);
    }
    assert.equal(await isTheirs(), false, 'nobody has said so yet');
    await tapCanvas(page, 260, 136); // START!
    await inState(page, 'PROGRAMME');
    await sleep(900);
    await tapCanvas(page, 272, 70); // KIDS' DAY
    await sleep(700);
    await shot(page, '98a_kids_slate');
    await assertPictureFree(page, 'slate of the children');
    assert.deepEqual(await page.evaluate(() => [window.app.programme.kind, window.app.programme.events.length]), ['kids', 4]);
    assert.equal(await isTheirs(), true);
    await tapStart(page);

    const next = async (name) => {
        await inState(page, 'SUMMARY');
        await sleep(1200);
        await shot(page, name);
        assert.equal(await page.evaluate(() => window.app.tournament.results.length), 2);
        await tapCanvas(page, 40, 100);
        if (await page.evaluate(() => window.app.standingsPage === 'overall')) {
            await sleep(1000);
            await tapCanvas(page, 40, 100);
        }
        await page.waitForFunction(() => window.app.stateMachine.currentState !== 'SUMMARY');
        assert.notEqual(await state(page), 'BREAK', 'there is nothing behind the tent today');
    };
    for (let turn = 0; turn < 2; turn++) await holdTurn(page, 5 + turn);
    await next('98b_kids_lift');
    const wins = await duelTurn(page);
    await next('98c_kids_pull');
    const sums = await capsTurn(page);
    await emptyBattery(page, '98d_kids'); // in the middle of it the phone goes off
    assert.equal(await isTheirs(), true, 'and the grown-ups are back');
    await listen(page);
    await next('98d_kids_caps');
    log(`Mug Lift, Finger Pull ${wins.join(':')}, Bottle Caps ${sums.join(' ')}, and a battery`);
    for (let turn = 0; turn < 2; turn++) log(`their Fair Run ${turn + 1}/2: ${await fairTurn(page, { shots: turn === 1, first: !turn })}`);
    await next('98e_kids_run');
    await inState(page, 'PODIUM');
    await watchPrizeGiving(page, { hurry: true });
    assert.ok(await page.evaluate(() => window.app.tournament.players.every(({ promille, drinks }) => promille === 0 && drinks === 0)), 'somebody has had a drop');
    await tapCanvas(page, 160, 189); // SIGN-UP
    await inState(page, 'LOBBY');
    await sleep(500);
    assert.equal(await isTheirs(), true, 'they will want to do it again');
    await tapCanvas(page, 260, 136);
    await inState(page, 'PROGRAMME');
    assert.equal(await page.evaluate(() => window.app.programme.kind), 'kids');
    const said = await read(page);
    assert.ok(said.length > 300, `${said.length} lines`);
    assert.deepEqual(said.filter((line) => NOT_FOR_CHILDREN.test(line)), [], 'not in front of the children');
    await sleep(600);
    await tapCanvas(page, 50, 70); // SHORT FEAST: they are in bed
    assert.equal(await isTheirs(), false);
    log(`the children's day: ${said.length} lines, and all of them fit for eight-year-olds`);
    await page.context().close();
}

// --- 2. phone, portrait ----------------------------------------------------
async function portraitNotice(browser, base) {
    console.log('Phone portrait');
    const page = await openPage(browser, base, {
        viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2
    });
    assert.ok(await page.locator('#rotate-hint').isVisible(), 'no rotate hint');
    await shot(page, '20_rotate_hint');
    await page.locator('#btn-rotate-skip').tap();
    assert.ok(await page.locator('#rotate-hint').isHidden(), 'hint cannot be dismissed');
    await tapStart(page);
    await inState(page, 'INTRO');
    await page.context().close();
    log('notice shown and dismissible');
}

// --- 3. desktop keyboard ---------------------------------------------------
async function desktopKeyboard(browser, base) {
    console.log('Desktop keyboard');
    const page = await openPage(browser, base, { viewport: { width: 1280, height: 720 } });
    const key = async (name, wait = 350) => {
        await page.keyboard.press(name, { delay: 0 }); // shorter than a frame on purpose
        await sleep(wait);
    };
    await key('Space');
    await inState(page, 'INTRO');
    for (let i = 0; i < 20 && (await state(page)) === 'INTRO'; i++) await key('Space', 800);
    await inState(page, 'START_SCREEN');
    for (const again of [['KeyI'], ['ArrowLeft', 'Space']]) { // the show once more: with its key, and as the sign to the left of SIGN UP
        for (const name of again) await key(name);
        await inState(page, 'INTRO');
        assert.deepEqual(await page.evaluate(() => [window.app.intro.subState, window.app.intro.tapOpen, window.app.musicPlayer.currentTrackId]), ['OPENING', false, 'einzug']);
        for (let i = 0; i < 20 && (await state(page)) === 'INTRO'; i++) await key('Space', 800);
        await inState(page, 'START_SCREEN');
        assert.deepEqual([await song(page), await page.evaluate(() => window.app.title.choice)], ['title_waltz', 'signup']);
    }
    await key('Space');
    await page.waitForFunction(() => window.app.lobby.mode === 'FIGURE');
    await key('ArrowDown'); // to the women
    await key('ArrowRight');
    await key('Space'); // figure
    await page.waitForFunction(() => window.app.lobby.mode === 'SPONSOR');
    await key('ArrowUp'); // rename, and think better of it
    await key('x', 80);
    await key('Escape');
    assert.deepEqual([await lobby(page, 'mode'), await lobby(page, 'playerName')], ['SPONSOR', 'RESI']);
    await key('ArrowUp');
    for (const c of ['A', 'n', 'n', 'a', 'Space', 'B']) await key(c, 80); // a name with a space
    // an umlaut key of a German keyboard (Playwright's US layout has none)
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ö' })));
    await shot(page, '29_desktop_rename');
    await key('Enter');
    await page.waitForFunction(() => window.app.lobby.mode === 'SPONSOR');
    await key('Space'); // sponsor
    await page.waitForFunction(() => window.app.lobby.mode === 'NEXT');
    assert.deepEqual(await page.evaluate(() => [window.app.lobby.players[0].name, window.app.lobby.players[0].look]),
        ['ANNA BÖ', 'resi']);
    await shot(page, '30_desktop_lobby');
    await key('ArrowRight');
    await key('ArrowRight'); // ADD -> DEL -> START!
    await key('Space', 700);
    await inState(page, 'PROGRAMME');
    await key('ArrowRight');
    await key('ArrowRight'); // SHORT -> WHOLE -> YOUR CHOICE
    await key('ArrowDown');
    await key('ArrowLeft'); // once round to the finale
    await key('Space'); // no
    assert.deepEqual(await page.evaluate(() => [window.app.programme.kind, window.app.programme.events.map(({ counts = 1 }) => counts)]), ['own', [1, 1]]);
    await shot(page, '30b_desktop_slate');
    await key('Escape'); // back to the book, and again: it is remembered
    await inState(page, 'LOBBY');
    await key('Space', 700);
    await inState(page, 'PROGRAMME');
    await key('ArrowLeft');
    await key('ArrowLeft'); // the other way round: past the KIDS' DAY
    assert.deepEqual(await page.evaluate(() => [window.app.programme.kind, window.app.programme.events.length]), ['own', 2]);
    await key('Space', 700);
    await inState(page, 'PLAYING');
    assert.equal(await page.evaluate(() => window.app.runner.heading), 'EVENT 1/2');
    await key('Space');
    await key('Escape');
    assert.ok(await page.evaluate(() => window.app.menu.isOpen), 'Escape does not pause');
    await shot(page, '31_desktop_pause');
    await key('Escape');
    assert.ok(await page.evaluate(() => !window.app.menu.isOpen), 'Escape does not resume');
    await sleep(2500);
    await key('p');
    await key('ArrowRight');
    await key('ArrowRight');
    await key('Space'); // ABORT EVENT
    await key('ArrowRight');
    await key('Space', 700); // ABORT
    await inState(page, 'LOBBY');
    await key('Escape');
    await inState(page, 'START_SCREEN');
    log('pause, resume, abort and back work from the keyboard');
    await page.context().close();
}

// --- 4. a tournament with more than one event --------------------------------
async function tapTurn(page, taps) {
    await inState(page, 'PLAYING');
    await turnPhase(page, 'INTRO');
    await sleep(400);
    await tapStart(page);
    await turnPhase(page, 'PLAYING');
    for (let i = 0; i < taps; i++) await tapCanvas(page, 60, 133);
    await turnPhase(page, 'FINISHED');
    await toResultCard(page);
    await tapStart(page);
    await throughJury(page);
}

/** Waits out the lock on a table, then taps the given spot. */
async function tapTable(page, vx, vy) {
    await inState(page, 'SUMMARY');
    await sleep(1000);
    await tapCanvas(page, vx, vy);
}

/** The rope with the other two ways to pull it: a keyboard for four hands, and the buttons below the picture. */
async function allHands(browser, base) {
    console.log('Tug of war');
    const toTheRope = (page) => page.evaluate(() => {
        const { app } = window;
        app.lobby.players = ['xaver', 'zenzi'].map((look, i) => ({ id: look, name: look.toUpperCase(), sponsor: app.sponsors[i], look, promille: 0 }));
        app.startTournament();
        app.runner.startCountdown();
        app.runner.finish();
        app.runner.done = true;
    });
    const total = (page) => page.evaluate(() => window.app.scoringScreen.tug.total);
    const running = (page) => page.waitForFunction(() => window.app.scoringScreen.tug?.running, null, { timeout: 15000 });

    let page = await openPage(browser, base, { viewport: { width: 1280, height: 720 } });
    await toTheRope(page);
    await running(page);
    for (const key of ['f', 'd', 'a', 'j', 'm', 'ArrowRight', 'g']) await page.keyboard.down(key); // all held at once
    await sleep(100);
    assert.deepEqual(await total(page), { left: 4, right: 3 }, 'the keyboard has two halves');
    assert.deepEqual(await page.evaluate(() => [Boolean(document.fullscreenElement), window.app.synth.isMuted ?? window.app.synth.muted ?? false]),
        [false, false], 'F and M are for pulling now');
    await page.keyboard.press('Space', { delay: 50 });
    await page.waitForFunction(() => window.app.scoringScreen.finalRevealed);
    await page.context().close();

    // a duel has the two halves as well, but for holding down
    page = await openPage(browser, base, { viewport: { width: 1280, height: 720 } });
    await page.evaluate(async () => {
        const { default: duel } = await import('/js/disciplines/finger-pull/index.js');
        const { app } = window;
        app.lobby.players = ['xaver', 'zenzi'].map((look, i) => ({ id: look, name: look.toUpperCase(), sponsor: app.sponsors[i], look, promille: 0 }));
        app.tournament.begin(app.lobby.players, [duel]);
        app.stateMachine.transitionTo('PLAYING');
    });
    await sleep(900);
    await page.keyboard.press('f', { delay: 60 });
    await page.keyboard.press('m', { delay: 60 });
    await turnPhase(page, 'PLAYING');
    await page.waitForFunction(() => window.app.runner.run.phase === 'PULL', null, { timeout: 15000 });
    await page.keyboard.down('d'); // the B button everywhere else
    await page.keyboard.down('k');
    await sleep(150);
    assert.deepEqual(await page.evaluate(() => window.app.runner.run.bout.pullers.map(({ holding }) => holding)), [true, true]);
    await page.keyboard.up('d');
    await sleep(100);
    assert.deepEqual(await page.evaluate(() => window.app.runner.run.bout.pullers.map(({ holding }) => holding)), [false, true]);
    assert.deepEqual(await page.evaluate(() => [Boolean(document.fullscreenElement), window.app.synth.isMuted ?? window.app.synth.muted ?? false]), [false, false]);
    await page.context().close();
    log('and two of them hold down a key each');

    page = await openPage(browser, base, { viewport: { width: 768, height: 1024 }, hasTouch: true, isMobile: true });
    await toTheRope(page);
    await running(page);
    assert.deepEqual(await page.evaluate(() => ['a', 'b'].map((id) => document.getElementById(`btn-touch-${id}`).textContent)), ['CHEER', 'BOO']);
    await tapButton(page, 'btn-touch-b');
    await tapButton(page, 'btn-touch-b');
    await tapButton(page, 'btn-touch-a');
    assert.deepEqual(await total(page), { left: 1, right: 2 });
    assert.ok(await page.locator('#btn-touch-start').isHidden(), 'a button to hit by mistake');
    await page.context().close();
    log('keys and buttons pull the rope, SPACE ends it');
}

async function twoEvents(browser, base) {
    console.log('Two events');
    const page = await openPage(browser, base, {
        viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2
    });
    const info = () => page.evaluate(() => {
        const { tournament, runner, standingsPage } = window.app;
        return {
            event: tournament.eventNumber,
            playing: runner.discipline?.id,
            finished: tournament.finishedEvents,
            page: standingsPage,
            promille: tournament.players.map((p) => p.promille),
            totals: tournament.standings().map((r) => [r.player.name, r.total])
        };
    });

    await page.evaluate(async () => {
        const { DISCIPLINES } = await import('/js/disciplines/registry.js');
        // Mass Lift had its turn above; this one is about any second event
        DISCIPLINES.splice(1, DISCIPLINES.length, (await import('/tests/fixtures/tap-sprint.js')).default);
        const app = window.app;
        app.stateMachine.transitionTo('LOBBY');
        app.lobby.players = ['ANNA', 'BEN'].map((name, i) =>
            ({ id: `p${i}`, name, sponsor: app.sponsors[i], look: ['vroni', 'xaver'][i], promille: 0 }));
        app.lobby.enter(); // shows the list instead of the name field
        app.startTournament();
    });
    await playTurn(page);
    await playTurn(page);

    await inState(page, 'SUMMARY');
    await sleep(900);
    await shot(page, '40_event1_table');
    await tapCanvas(page, 270, 189); // LOBBY would end the tournament, so it asks
    await page.waitForFunction(() => window.app.menu.isOpen);
    await sleep(400);
    await shot(page, '41_end_question');
    await tapStart(page); // CANCEL is preselected
    assert.equal(await state(page), 'SUMMARY');

    await tapTable(page, 160, 189); // NEXT EVENT
    await takeBreak(page);
    assert.deepEqual([(await info()).event, (await info()).playing], [2, 'tap_sprint']);
    await sleep(400);
    await shot(page, '42_event2_rules');
    await tapTurn(page, 4);
    await takeBreak(page, 1);
    await tapTurn(page, 8);

    await inState(page, 'SUMMARY');
    await sleep(900);
    await shot(page, '43_event2_table');
    assert.deepEqual(await page.evaluate(() => window.app.tournament.results.map((r) => r.player_name)), ['BEN', 'ANNA']);
    await tapTable(page, 160, 189); // TOTALS
    assert.equal((await info()).page, 'overall');
    await sleep(900);
    await assertPictureFree(page, 'overall table');
    await shot(page, '44_overall');
    const { totals, finished } = await info();
    assert.equal(finished, 2);
    assert.equal(totals.length, 2);
    assert.ok(totals[0][1] >= totals[1][1], `${totals}`);
    log(`totals ${totals.map(([name, total]) => `${name} ${total}`).join(', ')}`);

    await tapTable(page, 160, 189); // PODIUM
    await inState(page, 'PODIUM');
    // the figures chosen in the lobby reach the ceremony of the overall ranking
    assert.deepEqual(await page.evaluate(() => window.app.ceremonyResults().map((r) => r.look)), ['xaver', 'vroni']);
    await watchPrizeGiving(page, { hurry: true });
    await shot(page, '45_overall_ceremony');
    await tapCanvas(page, 50, 189); // rematch
    await page.waitForFunction(() => window.app.menu.isOpen);
    await sleep(400);
    await tapCanvas(page, 225, 108); // REMATCH
    await inState(page, 'PLAYING');
    const again = await info();
    assert.deepEqual([again.event, again.playing, again.finished], [1, 'trichter_exen', 0]);
    assert.ok(again.promille.every((p) => p > 0), 'a rematch must not sober anyone up');
    log('next event, overall table, ceremony and a rematch of the whole tournament work');
    assert.equal(await page.locator('#error-banner').count(), 0, 'error banner is showing');
    await page.context().close();
}

// --- 5. every shape of screen --------------------------------------------------
const SCREENS = {
    'phone 19.5:9': { size: [844, 390], touch: true, wing: [50, 60] },
    'phone 20:9, browser bar': { size: [915, 350], touch: true, wing: [95, 105] },
    'phone 16:9': { size: [667, 375], touch: true, wing: [14, 20] },
    'small phone': { size: [568, 320], touch: true, wing: [14, 20] },
    'tablet': { size: [1024, 768], touch: true, wing: [0, 0] },
    'monitor 16:9': { size: [1920, 1080], wing: [14, 20] },
    'monitor 21:9': { size: [2560, 1080], wing: [70, 80] },
    'laptop 16:10': { size: [1280, 800], wing: [0, 0] }
};

async function everyScreen(browser, base) {
    console.log('Every shape of screen');
    for (const [name, { size: [width, height], touch = false, wing: [least, most] }] of Object.entries(SCREENS)) {
        const page = await openPage(browser, base, { viewport: { width, height }, hasTouch: touch, isMobile: touch });
        await page.evaluate(async () => {
            const { DISCIPLINES } = await import('/js/disciplines/registry.js');
            const app = window.app;
            app.lobby.players = [{ id: 'p0', name: 'MAXIMILIAN', sponsor: app.sponsors[0], look: 'gretl', promille: 0 }];
            app.tournament.begin(app.lobby.players, DISCIPLINES.slice(1));
            app.stateMachine.transitionTo('PLAYING');
        });
        await sleep(700);
        const wide = await pictureOf(page);
        assert.ok(wide.wing >= least && wide.wing <= most, `${name}: ${wide.wing} px beside the stage`);
        if (wide.wing) {
            const unused = Math.max(width - wide.box.width, 0) * height;
            assert.ok(unused / (width * height) < 0.02, `${name}: the picture is only ${wide.box.width} wide`);
        }
        assert.ok(Math.abs(wide.box.width / wide.box.height - wide.width / 200) < 0.02, `${name}: the picture is stretched`);
        // headline and name are between the two buttons in the corners
        const [pause, corner] = await page.evaluate(() => ['btn-pause', 'corner'].map((id) => {
            const r = document.getElementById(id).getBoundingClientRect();
            return { left: r.left, right: r.right, bottom: r.bottom };
        }));
        const x = (vx) => wide.box.x + (vx - wide.left) * wide.px;
        const headline = wide.box.y + 7 * wide.px; // its top
        assert.ok(pause.right <= x(wide.title) + 1 || pause.bottom <= headline, `${name}: PAUSE covers the headline`);
        assert.ok(corner.left >= x(256) || corner.bottom <= headline, `${name}: SOUND and full screen cover the name`);

        if (touch) { // the barrels are where they are drawn, and they work
            await tapCanvas(page, 160, 60);
            await turnPhase(page, 'PLAYING');
            const { buttons } = await pictureOf(page);
            const finger = async (vx, action) => {
                const at = await pictureOf(page);
                await page.evaluate(([cx, cy, type]) => document.elementFromPoint(cx, cy)
                    .dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: cx, clientY: cy })),
                [at.box.x + (vx - at.left) * at.px, at.box.y + 133 * at.px, action]);
            };
            await finger(buttons.a, 'pointerdown');
            await sleep(120);
            assert.equal(await page.evaluate(() => window.app.runner.run.lifting), true, `${name}: barrel A does nothing`);
            await finger(buttons.a, 'pointerup');
            await page.waitForFunction(() => window.app.runner.run.cooldown <= 0);
            await finger(buttons.b, 'pointerdown');
            await sleep(120);
            await finger(buttons.b, 'pointerup');
            assert.equal(await page.evaluate(() => window.app.runner.run.breaths), 1, `${name}: barrel B does nothing`);
            await shot(page, `60_${name.replace(/[^a-z0-9]+/gi, '_')}`);
        }
        // every other screen is as wide, and its longest headline stays clear of the buttons
        await page.evaluate(() => {
            const { app } = window;
            app.ceremonyResults = () => [{ player_id: 'p0', player_name: 'MAXIMILIAN', sponsor: app.sponsors[0], look: 'gretl', calculated_score: 9 }];
            app.stateMachine.transitionTo('PODIUM');
        });
        await page.waitForFunction(() => !window.app.transition.isRunning);
        await sleep(100);
        const podium = await pictureOf(page);
        assert.equal(podium.wing, wide.wing, `${name}: the ceremony has other wings`);
        const info = await page.evaluate(async () => {
            const { view: v } = await import('/js/render/view.js');
            const { textWidth } = await import('/js/render/PixelFont.js');
            const text = textWidth('SECOND: MAXIMILIAN', '8px monospace');
            return { from: Math.min(190, v.info - text), to: Math.min(190, v.info - text) + text, title: v.title + textWidth('THE PRIZE-GIVING', '8px monospace') };
        });
        assert.ok(info.from > info.title, `${name}: the two halves of the header meet`);
        const edge = await page.evaluate(() => { const r = document.getElementById('corner').getBoundingClientRect(); return { left: r.left, bottom: r.bottom }; });
        assert.ok(edge.left >= podium.box.x + (info.to - podium.left) * podium.px || edge.bottom <= podium.box.y + 7 * podium.px, `${name}: SOUND covers the header`);
        if (wide.thumbs) await assertPictureFree(page, `${name}, ceremony`);
        assert.equal(await page.locator('#mobile-controls').isVisible(), touch && !wide.thumbs, `${name}: buttons below the picture`);
        await shot(page, `61_${name.replace(/[^a-z0-9]+/gi, '_')}`);
        await page.context().close();
        log(`${name}: ${wide.wing} px beside the stage`);
    }
}

// --- 7. training ---------------------------------------------------------------
async function training(browser, base) {
    console.log('Training');
    const page = await openPage(browser, base, { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const info = () => page.evaluate(() => {
        const { training: t, runner, records } = window.app;
        return {
            event: t.discipline.id, look: t.lookId, promille: t.promille, friend: t.withFriend, tries: t.triesOf().length,
            phase: runner.phase, players: t.activePlayers.map(({ name }) => name), record: records.get(t.discipline).player_name
        };
    });
    const tapSign = async (name) => {
        const at = await page.evaluate((id) => {
            const { trainingScreen: s, training: t } = window.app;
            const middle = ({ x, y, w, h }) => [x + w / 2, y + h / 2];
            if (id.startsWith('mat')) return middle(s.mats[Number(id.slice(3))]);
            if (id === 'go') return [160, 189];
            if (id === 'title') return [39, 189];
            return t.rows.includes(id) ? middle(s.arrowsOf(id)[1]) : null;
        }, name);
        await tapCanvas(page, ...at);
        await sleep(120);
    };
    await page.evaluate(() => window.app.stateMachine.transitionTo('START_SCREEN'));
    await page.waitForFunction(() => !window.app.transition.isRunning);
    await shot(page, '80_title_signs');
    await tapCanvas(page, 128, 171);
    await inState(page, 'TRAINING');
    await sleep(700);
    await assertPictureFree(page, 'on the training screen');
    await tapSign('mat4');
    await tapSign('friend');
    await tapSign('look');
    await tapSign('head');
    assert.deepEqual([(await info()).event, (await info()).friend, (await info()).look, (await info()).promille], ['kronkorken', true, 'xaver', 0.8]);
    await sleep(900);
    await shot(page, '81_training');
    await tapSign('mat1');
    await tapSign('go');
    await inState(page, 'PLAYING');
    assert.deepEqual((await info()).players, ['XAVER']);
    await sleep(500);
    await shot(page, '82_training_rules');
    await tapCanvas(page, 160, 120);
    await turnPhase(page, 'WARMUP');
    await sleep(600);
    await tapCanvas(page, 160, 120);
    await turnPhase(page, 'PLAYING');
    await sleep(900);
    await shot(page, '83_training_play');
    await turnPhase(page, 'FINISHED'); // a Mass that nobody lifts goes down
    await page.waitForFunction(() => window.app.runner.card === 'result', null, { timeout: 15000 });
    await sleep(2300);
    assert.equal(await page.evaluate(() => window.app.stateMachine.currentState), 'PLAYING', 'the jury is asleep, only the cow is there');
    await shot(page, '84_training_card');
    await tapCanvas(page, 160, 189); // AGAIN!
    await page.waitForFunction(() => window.app.runner.phase === 'COUNTDOWN' && window.app.training.again);
    await turnPhase(page, 'PLAYING');
    await tapButton(page, 'btn-pause');
    await sleep(400);
    await shot(page, '85_training_pause');
    await page.evaluate(() => { const { menu } = window.app; menu.menu.options[1].run(); menu.close(); }); // START OVER
    await page.waitForFunction(() => window.app.runner.phase === 'COUNTDOWN');
    await turnPhase(page, 'FINISHED');
    await sleep(1300);
    await tapCanvas(page, 160, 100); // enough seen
    await page.waitForFunction(() => window.app.runner.card === 'result');
    await sleep(900);
    await tapCanvas(page, 270, 189); // ENOUGH
    await inState(page, 'TRAINING');
    assert.deepEqual([(await info()).tries, (await info()).record, (await info()).players], [2, null, []]);
    await sleep(600);
    await tapSign('title');
    await inState(page, 'START_SCREEN');
    log('chosen, played, again, started over, enough, all by touch');

    await page.reload();
    await page.waitForFunction(() => window.app?.isLoaded);
    const kept = await page.evaluate(() => { const t = window.app.training; return [t.discipline.id, t.lookId, t.promille, Boolean(t.bestOf()), t.triesOf().length]; });
    assert.deepEqual(kept, ['masskrug_stemmen', 'xaver', 0.8, true, 0]);
    await page.context().close();
    log('the choice and the best are still there after a reload');

    const desk = await openPage(browser, base, { viewport: { width: 1280, height: 800 } });
    const key = async (name, wait = 350) => { await desk.keyboard.press(name, { delay: 0 }); await sleep(wait); };
    await desk.evaluate(() => window.app.stateMachine.transitionTo('START_SCREEN'));
    await key('t', 900);
    await inState(desk, 'TRAINING');
    for (let i = 0; i < 3; i++) await key('ArrowRight'); // Finger Pull
    await key('ArrowDown');
    await key('ArrowLeft'); // the last figure
    await key('ArrowUp');
    await key('ArrowUp'); // round to the friend
    await key('ArrowRight');
    const chosen = await desk.evaluate(() => { const t = window.app.training; return [t.discipline.id, t.look, t.withFriend, t.head]; });
    assert.deepEqual(chosen, ['fingerhakeln', 15, true, 0]);
    await shot(desk, '86_training_keyboard');
    await key('ArrowLeft'); // no, the Smith
    await key('Space', 600);
    await inState(desk, 'PLAYING');
    assert.equal(await desk.evaluate(() => window.app.training.turnName.endsWith('THE SMITH')), true);
    await key('Escape');
    assert.ok(await desk.evaluate(() => window.app.menu.isOpen), 'Escape does not pause');
    await key('ArrowRight');
    await key('ArrowRight');
    await key('Space', 700); // ENOUGH
    await inState(desk, 'TRAINING');
    await sleep(500);
    await key('Escape', 500);
    await inState(desk, 'START_SCREEN');
    await key('Space', 500); // and the evening knows nothing of it
    await inState(desk, 'LOBBY');
    assert.equal(await desk.evaluate(() => window.app.training.active), false);
    await desk.context().close();
    log('the same with the keyboard');
}

// --- 6. full screen ------------------------------------------------------------
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';

async function fullScreen(browser, base) {
    console.log('Full screen');
    const phone = { hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
    const isOn = (page) => page.evaluate(() => Boolean(document.fullscreenElement));
    const becomes = (page, on) => page.waitForFunction((want) => Boolean(document.fullscreenElement) === want, on, { timeout: 3000 });
    const menuOpen = (page) => page.evaluate(() => window.app.menu.isOpen);
    const play = async (page) => {
        await page.evaluate(async () => {
            const { DISCIPLINES } = await import('/js/disciplines/registry.js');
            const { app } = window;
            app.lobby.players = [{ id: 'p0', name: 'ANNA', sponsor: app.sponsors[0], look: 'gretl', promille: 0 }];
            app.tournament.begin(app.lobby.players, DISCIPLINES.slice(1));
            app.stateMachine.transitionTo('PLAYING');
        });
        await sleep(600);
    };

    // Android: the button, and a pause when the picture changes under a running clock
    let page = await openPage(browser, base, { ...phone, viewport: { width: 844, height: 390 } });
    await page.locator('#btn-full').tap();
    await becomes(page, true);
    assert.equal(await state(page), 'BOOT', 'the tap also started the game');
    await play(page);
    await page.locator('#btn-full').tap();
    await becomes(page, false);
    await sleep(100);
    assert.equal(await menuOpen(page), false, 'a pause menu over the rules card');
    await tapCanvas(page, 160, 60);
    await turnPhase(page, 'PLAYING');
    await page.locator('#btn-full').tap();
    await becomes(page, true);
    await page.waitForFunction(() => window.app.menu.isOpen);
    await assertPictureFree(page, 'full screen, paused');
    await page.context().close();
    log('Android: in, out, and the clock stops when it happens during a run');

    // upright: the notice offers to turn the picture
    page = await openPage(browser, base, { ...phone, viewport: { width: 390, height: 844 } });
    await page.evaluate(() => {
        window.turned = [];
        screen.orientation.lock = async (way) => { window.turned.push(way); };
    });
    await page.locator('#btn-rotate-full').tap();
    await becomes(page, true);
    await sleep(100);
    assert.deepEqual(await page.evaluate(() => window.turned), ['landscape']);
    await page.context().close();
    log('upright: TURN IT FOR ME');

    // iPhone: no way to fill the screen, so the button explains the home screen, before the game only
    const context = await browser.newContext({ ...phone, viewport: { width: 844, height: 390 }, userAgent: IPHONE, locale: 'de-DE' });
    page = await context.newPage();
    page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
    await page.addInitScript(() => {
        Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => undefined });
        Object.defineProperty(Document.prototype, 'webkitFullscreenEnabled', { get: () => undefined });
        delete Element.prototype.requestFullscreen;
        delete Element.prototype.webkitRequestFullscreen;
    });
    await page.goto(`${base}/index.html`);
    await page.waitForFunction(() => window.app?.isLoaded);
    await sleep(100);
    await page.locator('#btn-full').tap();
    await sleep(400);
    assert.equal(await menuOpen(page), true, 'no card about the home screen');
    await shot(page, '70_iphone_card');
    await tapCanvas(page, 160, 6); // anywhere
    await sleep(100);
    assert.deepEqual([await menuOpen(page), await state(page)], [false, 'BOOT'], 'the card does not close, or takes the game with it');
    await play(page);
    assert.ok(await page.locator('#btn-full').isHidden(), 'sent to the home screen in the middle of a game');
    await context.close();
    log('iPhone: the card about the home screen');

    // a computer: [F], and SPACE stays with the game after a click on the button
    page = await openPage(browser, base, { viewport: { width: 1280, height: 720 } });
    await page.keyboard.press('f');
    await becomes(page, true);
    await page.locator('#btn-full').click();
    await becomes(page, false);
    await page.keyboard.press('Space', { delay: 50 });
    await inState(page, 'INTRO');
    assert.equal(await isOn(page), false, 'SPACE pressed the button again');
    await page.evaluate(() => {
        window.app.stateMachine.transitionTo('LOBBY');
        window.app.lobby.mode = 'NAME';
        window.app.input.setTextEntryMode(true);
    });
    await page.keyboard.press('f');
    await sleep(200);
    assert.equal(await isOn(page), false, 'a name with an F fills the screen');
    await page.context().close();
    log('computer: [F] and the button');
}

// --- 8. the front door ------------------------------------------------------------
async function frontDoor(browser, base) {
    console.log('The front door');
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
    let calls = 0;
    await page.route('**/data/sponsors.json', (route) => (++calls <= 3 ? route.abort() : route.continue())); // in a dead spot
    await page.goto(`${base}/index.html`);
    await page.waitForFunction(() => window.app?.sendAgain, null, { timeout: 15000 });
    await shot(page, '80_no_beer');
    assert.deepEqual([calls, await page.evaluate(() => window.app.isLoaded)], [3, false], 'a feast that nobody pays for');
    await page.keyboard.press('Space', { delay: 50 });
    await page.waitForFunction(() => window.app.isLoaded, null, { timeout: 15000 });
    assert.deepEqual([await state(page), await page.evaluate(() => window.app.sponsors.length)], ['BOOT', 8]);
    log('no network: it says so, and asks again');

    const title = async () => {
        await page.evaluate(() => { window.app.stateMachine.transitionTo('START_SCREEN'); });
        await sleep(200);
    };
    const click = async (vx, vy) => {
        const { box, left, width } = await pictureOf(page);
        await page.mouse.click(box.x + ((vx - left) / width) * box.width, box.y + (vy / 200) * box.height);
        await sleep(200);
    };
    for (const [vx, vy, goal] of [[160, 152, 'LOBBY'], [160, 90, 'LOBBY'], [128, 171, 'TRAINING'], [241, 171, 'INTRO']]) {
        await title();
        for (let i = 0; i < 3; i++) {
            await page.keyboard.press('ArrowRight', { delay: 50 });
            await sleep(100);
        }
        assert.equal(await page.evaluate(() => window.app.title.choice), 'jukebox');
        await click(vx, vy);
        assert.equal(await state(page), goal, `a click at ${vx}, ${vy} while the arrow keys point at the music box`);
    }
    await title();
    await page.keyboard.press('Control+KeyJ');
    await sleep(150);
    assert.equal(await state(page), 'START_SCREEN', 'Ctrl+J belongs to the browser');
    await page.evaluate(() => window.app.menu.open({ title: 'A CARD', options: [{ label: 'OK', run() {} }] }));
    await page.keyboard.press('KeyJ');
    await sleep(150);
    assert.equal(await state(page), 'START_SCREEN', 'behind a card nothing happens');
    await page.evaluate(() => window.app.menu.close());
    await page.keyboard.press('KeyJ');
    await inState(page, 'JUKEBOX');
    log('title screen: a click is a click, whatever the arrow keys say');

    // a whole table is skipped before anybody has a score: there are other events
    const begin = (first, second) => page.evaluate(async ([a, b]) => {
        const { app } = window;
        const { DISCIPLINES } = await import('/js/disciplines/registry.js');
        app.lobby.players = ['vroni', 'xaver'].map((look, i) => ({ id: `p${i}`, name: ['ANNA', 'BEN'][i], look, sponsor: app.sponsors[i], promille: 0 }));
        app.startTournament([DISCIPLINES[a], DISCIPLINES[b]]);
        app.tournament.skipPlayer();
        app.showNextTurn();
    }, [first, second]);
    await begin(2, 3);
    assert.deepEqual([await state(page), await page.evaluate(() => window.app.tournament.eventNumber)], ['BREAK', 2]);
    await page.evaluate(() => { window.app.tournament.skipPlayer(); window.app.showNextTurn(); });
    assert.deepEqual([await state(page), await tabOf(page)], ['LOBBY', 'null'], 'nobody wants anything: then not');
    log('nobody wants the first event: on to the next one');

    // a tournament, and then somebody closes the window
    await title();
    assert.equal(await tabOf(page), 'null');
    await begin(0, 1);
    const written = await tabOf(page);
    const closed = async () => {
        await page.reload();
        await page.waitForFunction(() => window.app?.isLoaded, null, { timeout: 15000 });
        await sleep(200);
    };
    await closed();
    await shot(page, '81_boot_with_tab');
    await page.keyboard.press('Space', { delay: 50 });
    await inState(page, 'START_SCREEN');
    await sleep(400);
    await shot(page, '82_title_with_tab');
    await page.keyboard.press('KeyN'); // somebody else wants to play; that alone tears up nothing
    await inState(page, 'LOBBY');
    assert.deepEqual([await tabOf(page), await page.evaluate(() => window.app.lobby.players.length)], [written, 0]);
    await title();
    await click(110, 152);
    await inState(page, 'PLAYING');
    assert.deepEqual([await tabOf(page), await page.evaluate(() => window.app.runner.player.name)], [written, 'BEN']);
    await sleep(300);
    await page.keyboard.press('Escape'); // and now it is really over
    await sleep(400);
    await click(250, 108);
    await sleep(400);
    await shot(page, '83_closing_time');
    await click(225, 108);
    await inState(page, 'LOBBY');
    assert.equal(await tabOf(page), 'null');
    await closed();
    await page.keyboard.press('Space', { delay: 50 });
    await inState(page, 'INTRO');
    log('the tab: closed in the middle, taken up again, paid');
    await context.close();
}

// --- 9. the site, and the testing office ---------------------------------------------
/** Only what is published, where it is published. The man from the testing office looks at everything there is. */
async function testingOffice(browser) {
    console.log('The site in its folder, and the testing office');
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'bierfest-site-'));
    const files = collect(folder);
    const site = await serve({ root: folder, prefix: '/bierfest-games' });
    const context = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, permissions: ['clipboard-read', 'clipboard-write'] });
    const page = await context.newPage();
    const asked = [];
    page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
    page.on('request', (request) => asked.push(request.url()));
    page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) problems.push(`HTTP ${r.status()} ${r.url()}`); });
    await page.goto(`${site.base}/`); // no index.html: that is how people type it
    await page.waitForFunction(() => window.app?.isLoaded, null, { timeout: 15000 });
    assert.deepEqual([await page.evaluate(() => window.app.sponsors.length), asked.filter((url) => !url.startsWith(`${site.base}/`))], [8, []]);
    log(`${files.length} files are enough, and all of them are found below ${new URL(site.base).pathname}/`);

    const office = (field) => page.evaluate((f) => window.app.checkScreen[f], field);
    const until = (what, timeout) => page.waitForFunction(new Function(`const c = window.app.checkScreen; return ${what};`), null, { timeout });
    const before = await page.evaluate(() => JSON.stringify(localStorage));
    await shot(page, '90_boot_office');
    await tapCanvas(page, 270, 185);
    await inState(page, 'CHECK');
    await sleep(700);
    await assertPictureFree(page, 'in the testing office');
    await shot(page, '90a_form');
    await tapCanvas(page, 160, 189);
    await until("c.step === 'thumbs' && c.time > 0.5");
    await page.evaluate(async () => {
        const { view } = await import(new URL('js/render/view.js', document.baseURI).href);
        const canvas = document.getElementById('atari-canvas');
        const box = canvas.getBoundingClientRect();
        window.thumb = (which, type, id) => canvas.dispatchEvent(new PointerEvent(type, {
            bubbles: true, pointerId: id, pointerType: 'touch', clientX: box.x + ((view.buttons[which] - view.left) / view.width) * box.width, clientY: box.y + 0.66 * box.height
        }));
        window.thumb('a', 'pointerdown', 51);
        window.thumb('b', 'pointerdown', 52);
    });
    await until("c.thumbs === 'both'");
    await shot(page, '90b_two_thumbs');
    await page.evaluate(() => { window.thumb('a', 'pointerup', 51); window.thumb('b', 'pointerup', 52); });
    await until("c.step === 'ear' && c.time > 1.2");
    await shot(page, '90c_one_ear');
    await page.evaluate(() => { window.thumb('b', 'pointerdown', 53); window.thumb('b', 'pointerup', 53); });
    for (const scene of ['tent', 'title', 'table', 'run', 'podium']) {
        await until(`c.step === 'scene' && c.scene.id === '${scene}' && c.time > 1.5`, 30000);
        await shot(page, `90d_${scene}`);
        await tapCanvas(page, 160, 100); // hands off, he has said
        await sleep(100);
        assert.deepEqual([await office('step'), await state(page)], ['scene', 'CHECK'], `a tap while he looks at ${scene}`);
    }
    await until("c.step === 'form' && c.time > c.writtenAt + 0.5", 30000);
    await shot(page, '90e_stamped');
    await tapCanvas(page, 160, 189);
    await page.locator('#report textarea').waitFor();
    await page.locator('#report button').first().tap();
    await sleep(200);
    const text = await page.evaluate(() => navigator.clipboard.readText());
    assert.match(text, /TESTING OFFICE, FORM 7B[^]*both at once[^]*has heard the bell[^]*THE PRIZE-GIVING/);
    assert.doesNotMatch(text, /undefined|NaN/);
    await shot(page, '90f_report');
    await page.locator('#report button').last().tap();
    await sleep(200);
    assert.equal(await page.locator('#report').count(), 0);
    await tapCanvas(page, 48, 189);
    await inState(page, 'START_SCREEN');
    assert.equal(await page.evaluate(() => JSON.stringify(localStorage)), before, 'he leaves nothing behind');
    assert.equal(await page.evaluate(() => window.app.loop.onFrame), null);
    log(`the form is filled in:\n${text.replace(/^/gm, '      ')}`);

    await page.goto(`${site.base}/?check`);
    await page.waitForFunction(() => window.app?.isLoaded, null, { timeout: 15000 });
    await page.setViewportSize({ width: 390, height: 844 }); // upright, with the buttons below the picture
    await page.evaluate(() => document.body.classList.add('rotate-dismissed'));
    await sleep(300);
    await tapButton(page, 'btn-touch-start');
    await inState(page, 'CHECK');
    await sleep(700);
    await shot(page, '90g_upright');
    await tapButton(page, 'btn-touch-start');
    await until("c.step === 'thumbs'");
    await shot(page, '90h_upright_thumbs');
    log('?check leads straight to him, upright as well');
    await context.close();
    site.close();
    fs.rmSync(folder, { recursive: true, force: true });
}

// --- 10. the booklet ------------------------------------------------------------------
/** Read on top of the title screen, where the band plays on; and as a page of its own, in the site as it is published. */
async function festivalBooklet(browser) {
    console.log('The festival booklet');
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'bierfest-booklet-'));
    collect(folder);
    const site = await serve({ root: folder, prefix: '/bierfest-games' });
    const begin = async (options) => {
        const context = await browser.newContext({ ...options, serviceWorkers: 'block' }); // a browser that knows no cellar
        const page = await context.newPage();
        page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
        await page.goto(`${site.base}/`);
        await page.waitForFunction(() => window.app?.isLoaded, null, { timeout: 15000 });
        await page.evaluate(() => window.app.stateMachine.transitionTo('START_SCREEN'));
        await sleep(300);
        return page;
    };
    const lies = (page) => page.waitForFunction(() => document.getElementById('booklet')?.className === 'is-here', null, { timeout: 10000 });
    const put = async (page) => assert.deepEqual([await page.locator('#booklet').count(), await state(page), await song(page)], [0, 'START_SCREEN', 'title_waltz'], 'back at the same table');
    const readAt = (page) => page.evaluate(() => { const { contentDocument: book } = document.querySelector('#booklet iframe'); return book.scrollingElement.scrollTop; });

    const phone = await begin({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await shot(phone, '95_title_guide');
    await tapCanvas(phone, 77, 171);
    await lies(phone);
    await sleep(700);
    await shot(phone, '95a_booklet_phone');
    const book = phone.frameLocator('#booklet iframe');
    await book.locator('.bar summary').tap();
    await book.locator('.bar li a', { hasText: 'Table Four' }).tap();
    await sleep(300);
    assert.ok(await readAt(phone) > 3000, 'the list of what is where leads there');
    await book.locator('.bar > a').tap();
    await put(phone);
    await phone.route('**/guide/index.html', (route) => route.abort()); // and now without a network
    await tapCanvas(phone, 77, 171);
    await phone.waitForFunction(() => /PRINTER/.test(document.querySelector('#booklet p')?.textContent), null, { timeout: 10000 });
    await sleep(600);
    await shot(phone, '95b_no_booklet');
    await phone.locator('#booklet button').tap();
    await put(phone);
    await phone.context().close();

    const desk = await begin({ viewport: { width: 1440, height: 900 } });
    await desk.keyboard.press('KeyG');
    await lies(desk);
    const turned = [await readAt(desk)];
    for (let i = 0; i < 3; i++) {
        await desk.keyboard.press('ArrowRight');
        await sleep(100);
        turned.push(await readAt(desk));
    }
    assert.ok(turned.every((at, i) => !i || at > turned[i - 1] + 100), `the arrows turn the pages: ${turned}`);
    await shot(desk, '95c_booklet_open');
    for (const muted of [true, false]) {
        await desk.keyboard.press('KeyM');
        assert.equal(await desk.evaluate(() => window.app.synth.getMuted()), muted, 'whoever wants to read in peace');
    }
    await desk.keyboard.press('Escape');
    await put(desk);
    await desk.keyboard.press('ArrowRight', { delay: 50 });
    await sleep(150);
    assert.equal(await desk.evaluate(() => window.app.title.choice), 'guide', 'the first sign after SIGN UP');
    await desk.keyboard.press('Space', { delay: 50 });
    await lies(desk);
    await desk.evaluate(() => { // a gamepad: its arrow, and START
        const pad = { connected: true, axes: [0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false })) };
        navigator.getGamepads = () => [pad];
        window.pad = pad;
    });
    const press = async (button) => {
        for (const pressed of [true, false]) { await desk.evaluate(([n, on]) => { window.pad.buttons[n].pressed = on; }, [button, pressed]); await sleep(120); }
    };
    await press(15);
    assert.ok(await readAt(desk) > 300, 'a gamepad turns the pages as well');
    await press(9);
    await put(desk);
    await desk.context().close();

    for (const [width, height] of [[393, 852], [320, 568], [852, 393], [1024, 768], [1440, 900]]) { // a page of its own
        const page = await browser.newPage({ viewport: { width, height } });
        const missing = [];
        page.on('response', (r) => { if (r.status() >= 400) missing.push(r.url()); });
        await page.goto(`${site.base}/guide/index.html`, { waitUntil: 'networkidle' });
        const [wide, broken] = await page.evaluate(() => [document.documentElement.scrollWidth, [...document.images].filter((image) => !image.naturalWidth).map((image) => image.src)]);
        assert.deepEqual([wide, missing, broken], [width, [], []], `at ${width} x ${height} nothing hangs over the edge`);
        await page.close();
    }
    const { page, sheets, tight } = await typeset(browser, site.base);
    assert.deepEqual([sheets, tight], [24, []], 'every page fits on its sheet of A5');
    await page.close();
    log('opened by thumb, key and gamepad, put away again; nothing hangs over an edge, on a phone, a desk and on paper');
    site.close();
    fs.rmSync(folder, { recursive: true, force: true });
}

// --- 11. without a network --------------------------------------------------------------
/** The cellar (sw.js): filled once, then the server goes home. Later new editions come, one of them on a bad line. */
async function withoutNetwork(browser) {
    console.log('Without a network');
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'bierfest-cellar-'));
    const published = collect(folder).length - 1; // the worker itself stays upstairs
    const prefix = '/bierfest-games';
    let site = await serve({ root: folder, prefix });
    const again = async (how = {}) => { // the server is back, at the same address
        site.close();
        site = await serve({ root: folder, prefix, port: site.port, ...how });
    };
    const change = (file, edit) => fs.writeFileSync(path.join(folder, file), edit(fs.readFileSync(path.join(folder, file), 'utf8')));
    const relist = () => { // the same folder, listed anew, as if somebody had published it
        const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'bierfest-list-'));
        fs.copyFileSync(path.join(ROOT, 'sw.js'), path.join(folder, 'sw.js'));
        collect(temp, folder);
        fs.copyFileSync(path.join(temp, 'sw.js'), path.join(folder, 'sw.js'));
        fs.rmSync(temp, { recursive: true, force: true });
    };
    const context = await browser.newContext({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const page = await context.newPage();
    page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
    const cellar = (field) => page.evaluate((f) => window.app.cellar[f], field);
    const revision = () => page.evaluate(() => window.app.version);
    const loaded = () => page.waitForFunction(() => window.app?.isLoaded, null, { timeout: 15000 });
    const full = () => page.waitForFunction(() => window.app?.cellar?.state === 'full', null, { timeout: 60000 });
    const start = async () => { await page.goto(`${site.base}/`); await loaded(); };

    // the first visit, on a line that breaks off, and with a neighbour at the same address
    const BAD = /^(guide|data)\//;
    await again({ instead: (file) => (BAD.test(file) && !/sponsors|music\/[a-z_]+\.json/.test(file) ? '<h1>Welcome to the Hotel Post. Please log in.</h1>' : null) });
    await page.goto(`${site.base}/index.html`);
    await loaded();
    await page.evaluate(async () => { const other = await caches.open('another game'); await other.put('/theirs', new Response('beer')); });
    await page.waitForFunction(() => window.app.cellar.state === 'open', null, { timeout: 60000 });
    await sleep(200);
    await shot(page, '96_not_full');
    assert.equal(await page.evaluate(async () => { // not one login page has gone down
        const name = (await caches.keys()).find((one) => one.startsWith('bierfest-games'));
        const all = await (await caches.open(name)).matchAll();
        return (await Promise.all(all.filter((one) => /html/.test(one.headers.get('Content-Type'))).map((one) => one.text()))).filter((text) => text.includes('Hotel')).length;
    }), 0);
    await again();
    await start();
    await full();
    const resumed = new Set(site.asked.filter((file) => /^(guide|data)\//.test(file)));
    const once = site.asked.filter((file) => file === 'assets/icons/icon-512.png').length;
    assert.ok(resumed.size > 60 && once === 0, 'it goes on where it has stopped');
    assert.deepEqual([await cellar('files')], [published]);
    await shot(page, '96a_full');
    log(`${published} files in the cellar, after a login page of some hotel was sent back`);

    // the server goes home
    site.close();
    await context.setOffline(true);
    for (const address of ['/', '/index.html?event=3', '/']) {
        await page.goto(`${site.base}${address}`);
        await loaded();
        assert.equal(await page.evaluate(() => window.app.sponsors.length), 8);
    }
    await full();
    await tapStart(page);
    await inState(page, 'INTRO');
    await page.evaluate(() => window.app.stateMachine.transitionTo('START_SCREEN'));
    await sleep(300);
    assert.equal(await song(page), 'title_waltz');
    await tapCanvas(page, 77, 171);
    await page.waitForFunction(() => document.getElementById('booklet')?.className === 'is-here', null, { timeout: 10000 });
    assert.deepEqual(await page.evaluate(async () => {
        const { contentDocument: book } = document.querySelector('#booklet iframe');
        await book.fonts.ready;
        return [[...book.images].filter((image) => !image.naturalWidth).length, [...book.fonts].filter(({ status }) => status === 'error').length];
    }), [0, 0], 'the booklet has all its pictures and letters');
    await shot(page, '96b_booklet_offline');
    const alone = await context.newPage();
    await alone.goto(`${site.base}/guide/`);
    assert.match(await alone.title(), /Booklet/);
    await alone.close();
    log('no server, no network: boot, song, booklet, and every address');

    // a new edition, while nobody has begun yet
    change('js/core/App.js', (text) => text.replace(/this\.version = "[^"]+"/, 'this.version = "v9.9.8"'));
    relist();
    await context.setOffline(false);
    await again();
    await page.goto(`${site.base}/`);
    await page.waitForFunction(() => window.app?.version === 'v9.9.8' && window.app.isLoaded, null, { timeout: 30000 });
    const fetched = [...new Set(site.asked)].sort();
    assert.deepEqual(fetched, ['js/core/App.js', 'sw.js'], 'only what has changed is carried down');
    await full();
    assert.equal(await state(page), 'BOOT');
    log('a new edition: only the one changed file, and it is on the table before anybody has begun');

    // and another one, in the middle of the evening
    change('js/core/App.js', (text) => text.replace('v9.9.8', 'v9.9.9'));
    relist();
    await page.goto(`${site.base}/`);
    await loaded();
    await page.evaluate(() => window.app.stateMachine.transitionTo('START_SCREEN'));
    await page.waitForFunction(() => window.app.cellar.fresh, null, { timeout: 30000 });
    await sleep(500);
    assert.deepEqual([await revision(), await state(page)], ['v9.9.8', 'START_SCREEN'], 'nobody is thrown out');
    assert.match(await page.evaluate(() => window.app.title.news.words.map(({ word }) => word).join(' ')), /FRESH BARREL/);
    await sleep(2500);
    await shot(page, '96c_fresh_barrel');
    await start();
    assert.equal(await revision(), 'v9.9.9', 'the next start is the new one');
    const shelves = () => page.evaluate(async () => {
        const names = (await caches.keys()).sort();
        return [names.length, await Promise.all(names.map(async (name) => (await (await caches.open(name)).keys()).length))];
    });
    await sleep(500);
    assert.deepEqual(await shelves(), [2, [1, published]], 'the old barrels are gone, and what belongs to somebody else is still there');
    log('another one in the middle of the evening: announced, and there at the next start');

    // the repository itself at this address: no list, no cellar
    fs.copyFileSync(path.join(ROOT, 'sw.js'), path.join(folder, 'sw.js'));
    await start();
    await page.waitForFunction(() => window.app?.cellar?.state === 'none', null, { timeout: 15000 });
    await sleep(300);
    assert.deepEqual([await shelves(), await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)], [[1, [1]], 0]);
    await shot(page, '96d_no_cellar');
    log('without a list the cellar is cleared: whoever works on the game sees what they have written');
    await context.close();
    site.close();
    fs.rmSync(folder, { recursive: true, force: true });
}

const published = OFFLINE ? fs.mkdtempSync(path.join(os.tmpdir(), 'bierfest-offline-')) : null;
if (published) collect(published);
const server = await serve(published ? { root: published } : {});
const { base } = server;
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
try {
    if (wanted('evening')) {
        await landscapeTournament(browser, base);
        await portraitNotice(browser, base);
        await desktopKeyboard(browser, base);
        await twoEvents(browser, base);
        await allHands(browser, base);
    }
    if (wanted('screens')) {
        await everyScreen(browser, base);
        await fullScreen(browser, base);
        await frontDoor(browser, base);
        await testingOffice(browser);
        await festivalBooklet(browser);
        await withoutNetwork(browser);
    }
    if (wanted('kids')) await childrensDay(browser, base);
    if (wanted('training')) await training(browser, base);
} catch (error) {
    problems.push(error.stack || String(error));
} finally {
    await browser.close();
    server.close();
    if (published) fs.rmSync(published, { recursive: true, force: true });
}

warnings.forEach((w) => console.log(`warning: ${w}`));
if (problems.length) {
    console.error(`\nFAILED\n${problems.join('\n')}`);
    process.exit(1);
}
console.log('\nOK');
