/**
 * The village through other eyes: does it look and work the same where the browser is not Chromium?
 *
 *   npx playwright install firefox webkit
 *   node tests/e2e/browsers.mjs firefox webkit      # without a name: chromium
 *
 * Not the whole evening, but whatever could be different elsewhere: every screen, a few seconds of every event with
 * thumbs or keys, the booklet, the measuring by the testing office, and a start without a network. WebKit is what Safari is
 * made of, and on a Mac it is as close to an iPhone as one gets without holding one. SHOTS=<folder> keeps pictures.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as playwright from 'playwright';
import { collect } from '../../tools/collect_site.mjs';
import { serve } from './serve.mjs';

const { devices } = playwright;
const SHOTS = process.env.SHOTS;
const names = process.argv.slice(2).filter((arg) => !arg.startsWith('-'));
const DESK = { viewport: { width: 1280, height: 720 } };
/** Firefox does not pretend to be a phone, but it has nothing against fingers. */
const PLACES = {
    chromium: { phone: devices['Pixel 9 landscape'], desk: DESK },
    firefox: { phone: { viewport: { width: 852, height: 393 }, hasTouch: true, deviceScaleFactor: 2 }, desk: DESK },
    webkit: { phone: devices['iPhone 15 Pro landscape'], desk: DESK }
};
const sleep = (ms) => new Promise((done) => { setTimeout(done, ms); });

async function visit(name, place, options, folder) {
    const problems = [];
    const notes = [];
    let site = await serve({ root: folder, prefix: '/bierfest-games' });
    const browser = await playwright[name].launch();
    const context = await browser.newContext(options);
    const page = await context.newPage();
    page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) problems.push(`console: ${m.text()}`); });
    page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) problems.push(`HTTP ${r.status()} ${r.url()}`); });

    const shot = async (what) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}-${place}-${what}.png`) }); };
    const state = () => page.evaluate(() => window.app.stateMachine.currentState);
    const go = async (screen, seconds = 1.2) => { await page.evaluate((s) => window.app.stateMachine.transitionTo(s), screen); await sleep(seconds * 1000); };
    const loaded = () => page.waitForFunction(() => window.app?.isLoaded, null, { timeout: 30000 });
    /** One thumb or one key; `side`: 'left', 'right' or 'start'. */
    const press = async (side) => {
        if (place === 'desk') return page.keyboard.press({ left: 'a', right: 'd', start: 'Space' }[side], { delay: 40 });
        const { width, height } = page.viewportSize();
        return page.touchscreen.tap(width * { left: 0.12, right: 0.88, start: 0.5 }[side], height * 0.6);
    };
    /** Something has been painted, and not only one wall. */
    const painted = async (what) => {
        const colours = await page.evaluate(() => {
            const { data } = window.app.renderer.ctx.getImageData(0, 0, 320, 200);
            const seen = new Set();
            for (let i = 0; i < data.length; i += 4) seen.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
            return seen.size;
        });
        if (colours < 8) problems.push(`${what}: only ${colours} colours in the picture`);
    };
    const check = async (what, run) => {
        try {
            await run();
        } catch (e) {
            problems.push(`${what}: ${e.message.split('\n')[0]}`);
            await shot(`failed-${what.replaceAll(/\W+/g, '-')}`).catch(() => {});
        }
    };

    await check('boot', async () => {
        await page.goto(`${site.base}/`);
        await loaded();
        await sleep(400);
        await shot('boot');
        for (let i = 0; i < 10 && await state() === 'BOOT'; i++) { await press('start'); await sleep(300); }
        assert.equal(await state(), 'INTRO', 'a tap or a key begins the evening');
        await sleep(2500);
        await painted('intro');
        await shot('intro');
        const sound = () => page.evaluate(() => [window.app.synth.ctx?.state ?? 'none', window.app.musicPlayer.getCurrentBeat()]);
        const [before, , after] = [await sound(), await sleep(700), await sound()];
        notes.push(`sound ${after[0]}, ${after[1] > before[1] ? 'the music moves' : 'THE MUSIC STANDS STILL'}`);
    });
    for (const screen of ['START_SCREEN', 'LOBBY', 'TRAINING', 'JUKEBOX']) await check(screen, async () => { await go(screen); await painted(screen); await shot(screen.toLowerCase()); });

    await check('booklet', async () => {
        await go('START_SCREEN', 0.3);
        await page.evaluate(() => window.app.openFromTitle('guide'));
        await page.waitForFunction(() => document.getElementById('booklet')?.className === 'is-here', null, { timeout: 15000 });
        await sleep(700);
        const [missing, over] = await page.evaluate(async () => {
            const { contentDocument: book, clientWidth } = document.querySelector('#booklet iframe');
            await Promise.all([...book.images].map((image) => image.decode().catch(() => {})));
            return [[...book.images].filter((image) => !image.naturalWidth).length, book.documentElement.scrollWidth - clientWidth];
        });
        assert.deepEqual([missing, Math.max(0, over)], [0, 0], 'pictures missing, pixels over the edge');
        await shot('booklet');
        await page.evaluate(() => window.app.booklet.close());
    });

    const events = await page.evaluate(() => window.app.training.disciplines.map(({ name: title }) => title));
    for (const [n, event] of events.entries()) {
        await check(event, async () => {
            await page.evaluate((i) => {
                const { app } = window;
                app.stateMachine.transitionTo('TRAINING');
                app.training.event = i;
                app.training.start(app.sponsors);
                app.stateMachine.transitionTo('PLAYING');
            }, n);
            const phase = () => page.evaluate(() => window.app.runner.phase);
            for (let i = 0; i < 80 && await phase() !== 'PLAYING'; i++) { await press('start'); await sleep(350); }
            assert.equal(await phase(), 'PLAYING', 'the event does not begin');
            for (let i = 0; i < 16; i++) { await press(i % 2 ? 'right' : 'left'); await sleep(200); }
            await painted(event);
            await shot(`event-${n + 1}`);
        });
    }

    await check('testing office', async () => {
        await go('CHECK', 0.8);
        await page.evaluate(() => window.app.checkScreen.openScene(0));
        await page.waitForFunction(() => window.app.checkScreen.step === 'form', null, { timeout: 90000 });
        await sleep(2500);
        await shot('office');
        notes.push(await page.evaluate(() => window.app.checkScreen.report));
    });

    await check('without a network', async () => {
        const cellar = () => page.evaluate(() => window.app.cellar.state);
        for (let i = 0; i < 120 && await cellar() !== 'full'; i++) await sleep(500);
        assert.equal(await cellar(), 'full', 'the cellar');
        site.close(); // whatever a browser calls offline: there is nobody there any more
        await page.goto(`${site.base}/`);
        await loaded();
        assert.equal(await page.evaluate(() => window.app.sponsors.length), 8);
        await shot('offline');
        notes.push('starts without a network');
        site = null;
    });

    await browser.close();
    site?.close();
    return { problems, notes };
}

const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'bierfest-browsers-'));
collect(folder);
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const lines = [];
let failed = 0;
for (const name of names.length ? names : ['chromium']) {
    for (const [place, options] of Object.entries(PLACES[name])) {
        const { problems, notes } = await visit(name, place, options, folder).catch((e) => ({ problems: [e.message.split('\n')[0]], notes: [] }));
        failed += problems.length;
        const text = [`${name}, ${place}: ${problems.length ? 'NOT OK' : 'ok'}`, ...problems.map((one) => `  ! ${one}`), ...notes.map((one) => `  ${one.replaceAll('\n', '\n  ')}`), ''];
        console.log(text.join('\n'));
        lines.push(...text);
    }
}
fs.rmSync(folder, { recursive: true, force: true });
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\`\`\`text\n${lines.join('\n')}\n\`\`\`\n`);
process.exit(failed ? 1 : 0);
