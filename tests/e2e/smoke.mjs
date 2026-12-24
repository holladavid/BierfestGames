/**
 * Plays the delivered files in a real browser, served as a static host would.
 *
 *   npm run test:e2e
 *
 * 1. Phone in landscape, touch only: eight players, a full event and ceremony,
 *    then rematch, pause, skip and abort.
 * 2. Phone in portrait: the "turn your phone" notice can be dismissed.
 * 3. Desktop keyboard: pause, abort and back to the title screen.
 *
 * Env: PLAYERS=2 for a quick run, SHOTS=<dir> to keep screenshots,
 *      ALLOW_MISSING_IMAGES=1 if the binary art is not checked out.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PLAYERS = Number(process.env.PLAYERS || 8);
const SHOTS = process.env.SHOTS;
// Art with a drawn fallback in the code: nice to have, not needed to play
const OPTIONAL_ART = ['/assets/gfx/background/stadium_intro.png'];
const TYPES = {
    '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
    '.css': 'text/css', '.json': 'application/json', '.png': 'image/png',
    '.webmanifest': 'application/manifest+json'
};

const server = http.createServer((req, res) => {
    const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = path.join(ROOT, url === '/' ? 'index.html' : url);
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
        res.writeHead(404).end();
        return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
});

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
const tapStart = (page) => tapButton(page, 'btn-touch-start');

/** Tap a point given in the game's 320x200 coordinates. */
async function tapCanvas(page, vx, vy) {
    const box = await page.locator('#atari-canvas').boundingBox();
    await page.touchscreen.tap(box.x + (vx / 320) * box.width, box.y + (vy / 200) * box.height);
    await sleep(150);
}

/** Visible controls must never cover the picture. */
async function assertPictureFree(page, where) {
    const covering = await page.evaluate(() => {
        const picture = document.getElementById('atari-canvas').getBoundingClientRect();
        return ['btn-touch-a', 'btn-touch-start', 'btn-touch-b', 'btn-mute', 'btn-pause'].filter((id) => {
            const el = document.getElementById(id);
            const style = getComputedStyle(el);
            if (el.hidden || style.visibility === 'hidden' || style.display === 'none') return false;
            const r = el.getBoundingClientRect();
            return r.left < picture.right - 1 && r.right > picture.left + 1 &&
                r.top < picture.bottom - 1 && r.bottom > picture.top + 1;
        });
    });
    assert.deepEqual(covering, [], `controls cover the picture (${where})`);
}

/** Presses A / B on the real touch buttons shortly after the bar turns green. */
async function startBot(page) {
    await page.evaluate(() => {
        let readySince = null;
        const press = (id) => {
            const el = document.getElementById(id);
            const event = { bubbles: true, pointerId: 41, pointerType: 'touch' };
            el.dispatchEvent(new PointerEvent('pointerdown', event));
            setTimeout(() => el.dispatchEvent(new PointerEvent('pointerup', event)), 30);
        };
        const tick = () => {
            const chug = window.app.chugSiphon;
            if (window.app.stateMachine.currentState !== 'PLAYING' || chug.phase === 'FINISHED') return;
            const green = chug.phase === 'PLAYING' && !window.app.menu.isOpen && window.app.resumeTimer <= 0 &&
                chug.chokeTimer <= 0 && (chug.swallowTimer <= 0 || chug.getSwallowProgress() >= chug.holdRatio);
            if (!green) readySince = null;
            else if (readySince === null) readySince = performance.now();
            else if (performance.now() - readySince > 60) {
                press(chug.expectedButton === 'BUTTON_A' ? 'btn-touch-a' : 'btn-touch-b');
                readySince = null;
            }
            requestAnimationFrame(tick);
        };
        tick();
    });
}

const chugPhase = (page, phase, timeout = 40000) =>
    page.waitForFunction((p) => window.app.chugSiphon.phase === p, phase, { timeout });

async function playTurn(page, { pauseOnce = false, shots = false } = {}) {
    await inState(page, 'PLAYING');
    await chugPhase(page, 'INTRO');
    await sleep(400);
    if (shots) await shot(page, '05_turn_intro');
    await tapStart(page);
    await startBot(page);
    await chugPhase(page, 'PLAYING');
    await sleep(900);
    await assertPictureFree(page, 'while chugging');
    if (shots) await shot(page, '06_chugging');

    if (pauseOnce) {
        await tapButton(page, 'btn-pause');
        const before = await page.evaluate(() => window.app.chugSiphon.elapsed);
        await sleep(700);
        await shot(page, '07_pause_menu');
        assert.equal(await page.evaluate(() => window.app.chugSiphon.elapsed), before, 'clock runs while paused');
        await tapStart(page); // RESUME is preselected
        await shot(page, '08_get_ready');
        assert.ok(await page.evaluate(() => window.app.resumeTimer > 0), 'no count-in after resume');
    }

    await chugPhase(page, 'FINISHED');
    if (shots) {
        await sleep(700);
        await shot(page, '09_burp');
    }
    await sleep(shots ? 2200 : 2900);
    if (shots) await shot(page, '10_finished');
    await tapStart(page);
    await inState(page, 'JUDGES_SCORING');
    await sleep(500);
    await tapStart(page); // reveal all cards
    await sleep(450);
    if (shots) await shot(page, '11_judges');
    await tapStart(page); // next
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
    for (let i = 0; i < 20 && (await state(page)) === 'INTRO'; i++) {
        if ((await page.evaluate(() => window.app.intro.subState)) === 'FINALE') await shot(page, '02_intro_finale');
        await tapStart(page);
        await sleep(700);
    }
    await inState(page, 'START_SCREEN');
    await sleep(300);
    await shot(page, '03_title');
    await tapStart(page);
    await inState(page, 'LOBBY');

    for (let i = 1; i <= PLAYERS; i++) {
        await page.waitForFunction(() => window.app.lobby.mode === 'NAME');
        await sleep(250);
        if (i === 1) {
            // A space typed into the phone's name field must not press a grid key
            await page.locator('#mobile-name-input').tap();
            await page.keyboard.type('AN NA', { delay: 30 });
            assert.deepEqual(await page.evaluate(() => [window.app.lobby.mode, window.app.lobby.inputName]),
                ['NAME', 'AN NA']);
        }
        await page.locator('#btn-name-ok').tap();
        await page.waitForFunction(() => window.app.lobby.mode === 'SPONSOR');
        await sleep(300);
        await tapStart(page); // PICK
        await page.waitForFunction(() => window.app.lobby.mode === 'NEXT');
        await sleep(300);
        if (i < PLAYERS) await tapStart(page); // ADD is preselected
    }
    assert.equal(await page.evaluate(() => window.app.lobby.players.length), PLAYERS);
    await assertPictureFree(page, 'lobby');
    await shot(page, '04_lobby_full');
    await tapCanvas(page, 260, 136); // START!

    for (let turn = 0; turn < PLAYERS; turn++) {
        await playTurn(page, { pauseOnce: turn === 0, shots: turn === 0 });
        log(`turn ${turn + 1}/${PLAYERS} done`);
    }

    await inState(page, 'SUMMARY');
    await sleep(900);
    await assertPictureFree(page, 'standings');
    await shot(page, '12_standings');
    assert.equal(await page.evaluate(() => window.app.tournament.results.length), PLAYERS);

    // A tap on the left half used to start a rematch and wipe the table
    await tapCanvas(page, 40, 100);
    await inState(page, 'PODIUM');
    assert.equal(await page.evaluate(() => window.app.tournament.results.length), PLAYERS);
    log('tap on the table goes on to the ceremony, results kept');
    await sleep(1500);
    await shot(page, '13_podium_hoist');
    await sleep(4500);
    await shot(page, '14_podium_party');

    // Rematch only through its button, and only after a yes
    await tapButton(page, 'btn-touch-a');
    await page.waitForFunction(() => window.app.menu.isOpen);
    await sleep(400);
    await shot(page, '15_rematch_question');
    await tapStart(page); // CANCEL is preselected
    assert.equal(await state(page), 'PODIUM');
    await tapCanvas(page, 40, 100);
    await inState(page, 'LOBBY');
    log('rematch asks first; a tap leaves the ceremony for the lobby');

    // New tournament: sober again; skip one player, then abort
    await sleep(500);
    await tapCanvas(page, 260, 136);
    await inState(page, 'PLAYING');
    assert.ok(await page.evaluate(() => window.app.lobby.players.every((p) => p.promille === 0)),
        'promille not reset for a new tournament');
    if (PLAYERS > 1) {
        await sleep(500);
        await tapButton(page, 'btn-pause');
        await sleep(400);
        await tapCanvas(page, 160, 108); // SKIP PLAYER
        await sleep(400);
        await tapCanvas(page, 225, 108); // SKIP
        await inState(page, 'PLAYING');
        assert.equal(await page.evaluate(() => window.app.tournament.index), 1);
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
    log('lobby has a way back to the title');
    assert.equal(await page.locator('#error-banner').count(), 0, 'error banner is showing');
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
    await key('Space');
    await key('Enter');
    await key('Space');
    await page.waitForFunction(() => window.app.lobby.mode === 'NEXT');
    await shot(page, '30_desktop_lobby');
    await key('ArrowRight');
    await key('ArrowRight'); // ADD -> DEL -> START!
    await key('Space', 700);
    await inState(page, 'PLAYING');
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

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
try {
    await landscapeTournament(browser, base);
    await portraitNotice(browser, base);
    await desktopKeyboard(browser, base);
} catch (error) {
    problems.push(error.stack || String(error));
} finally {
    await browser.close();
    server.close();
}

warnings.forEach((w) => console.log(`warning: ${w}`));
if (problems.length) {
    console.error(`\nFAILED\n${problems.join('\n')}`);
    process.exit(1);
}
console.log('\nOK');
