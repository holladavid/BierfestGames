/**
 * The picture without the browser around it: who gets the button, who gets the card about the
 * home screen, and what happens when a browser refuses.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import FullScreen, { wayToFullScreen } from '../js/core/FullScreen.js';
import { homeScreenCard, homeScreenSteps } from '../js/ui/fullScreenHelp.js';
import { textWidth } from '../js/render/PixelFont.js';
import OverlayMenu from '../js/ui/OverlayMenu.js';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15'; // iPads, too

/** A browser as far as this is concerned. `api`: '' for the standard names, 'webkit' for old iPads. */
function browser({ api = null, agent = 'Chrome', media = [], standalone, refuses = false } = {}) {
    const calls = [];
    const listeners = {};
    const page = {};
    const document = {
        documentElement: page,
        addEventListener: (name, run) => { listeners[name] = run; }
    };
    const answer = (call, then) => {
        calls.push(call);
        if (refuses) return Promise.reject(new TypeError('no'));
        then?.();
        return Promise.resolve();
    };
    const screenIs = (on) => () => {
        document[api ? 'webkitFullscreenElement' : 'fullscreenElement'] = on ? page : null;
        listeners[api ? 'webkitfullscreenchange' : 'fullscreenchange']?.();
    };
    if (api === '') {
        document.fullscreenEnabled = true;
        page.requestFullscreen = () => answer('enter', screenIs(true));
        document.exitFullscreen = () => answer('leave', screenIs(false));
    } else if (api === 'webkit') {
        document.webkitFullscreenEnabled = true;
        page.webkitRequestFullscreen = () => answer('enter', screenIs(true));
        document.webkitExitFullscreen = () => answer('leave', screenIs(false));
    }
    return {
        calls, document,
        navigator: { userAgent: agent, standalone },
        matchMedia: (query) => ({ matches: media.includes(query) }),
        screen: { orientation: { lock: (way) => answer(way) } }
    };
}

test('whoever can fill the screen gets the button, iPhones the way to the home screen', () => {
    const coarse = '(pointer: coarse)';
    for (const [name, options, way] of [
        ['Android', { api: '', media: [coarse] }, 'button'],
        ['computer', { api: '' }, 'button'],
        ['computer, full screen with F11', { api: '', media: ['(display-mode: fullscreen)'] }, 'button'],
        ['iPad', { api: '', agent: MAC }, 'button'],
        ['old iPad', { api: 'webkit', agent: MAC }, 'button'],
        ['Android, installed', { api: '', media: [coarse, '(display-mode: fullscreen)'] }, 'none'],
        ['iPhone', { agent: IPHONE, media: [coarse] }, 'home'],
        ['iPhone, from the home screen', { agent: IPHONE, standalone: true }, 'none'],
        ['iPhone, from the home screen, newer', { agent: IPHONE, media: ['(display-mode: standalone)'] }, 'none'],
        ['iPhone of the future', { api: '', agent: IPHONE, media: [coarse] }, 'button'],
        ['something else', { agent: 'Toaster' }, 'none']
    ]) assert.equal(wayToFullScreen(browser(options)), way, name);
});

test('in and out again, and the game hears about both', async () => {
    for (const api of ['', 'webkit']) {
        const win = browser({ api });
        const screen = new FullScreen(win);
        const heard = [];
        screen.onChange = (isOn) => heard.push(isOn);
        await screen.enter({ sideways: true });
        assert.equal(screen.isOn, true);
        await screen.leave();
        assert.equal(screen.isOn, false);
        assert.deepEqual(win.calls, ['enter', 'landscape', 'leave'], 'a phone can only be turned once the screen is full');
        assert.deepEqual(heard, [true, false]);
    }
    const win = browser({ api: '' });
    await new FullScreen(win).enter();
    assert.deepEqual(win.calls, ['enter'], 'nobody asked for landscape');
});

test('a browser that refuses is no error', async () => {
    const screen = new FullScreen(browser({ api: '', refuses: true }));
    await screen.enter({ sideways: true });
    await screen.leave();
    assert.equal(screen.isOn, false);
});

test('the card names the entries as the phone does, and every line fits', () => {
    const text = (language) => homeScreenSteps(language).map((step) => step.text).join(' ');
    assert.match(text('en-GB'), /"SHARE".*"ADD TO HOME SCREEN"/);
    assert.match(text('de-AT'), /"TEILEN".*"ZUM HOME-BILDSCHIRM"/);
    assert.equal(text('bar'), text('en'), 'no Bavarian iPhones yet');
    assert.equal(text(undefined), text('en'));
    for (const language of ['en', 'de']) {
        for (const step of homeScreenSteps(language)) {
            assert.ok(textWidth(step.text, 'bold 8px monospace') <= 224, step.text);
            assert.ok(textWidth(step.aside, '7px monospace') <= 224, step.aside);
        }
    }
});

test('a menu with a body grows around the middle and stays in the picture; one answer needs no aiming', () => {
    const menu = new OverlayMenu(null, null, null);
    menu.open({ title: 'PAUSED', note: 'X', options: [{ label: 'A' }, { label: 'B' }] });
    assert.deepEqual([menu.box.y, menu.box.h, menu.buttonRect(0).y], [58, 84, 97], 'as before');
    menu.open(homeScreenCard('de'));
    const { y, h } = menu.box;
    assert.ok(y >= 24 && y + h <= 190, `${y} to ${y + h}`);
    assert.ok(menu.buttonRect(0).y + 22 < y + h);
    menu.handleCanvasTap(2, 2);
    assert.ok(menu.isOpen, 'the tap that opened it must not close it');
    menu.lock = 0;
    menu.handleCanvasTap(2, 2);
    assert.ok(!menu.isOpen);
});

test('the manifest: no bars, landscape, and its icons are there in the size it says', () => {
    const manifest = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8'));
    assert.equal(manifest.display, 'standalone', 'iPhones know only this one');
    assert.equal(manifest.display_override[0], 'fullscreen');
    assert.equal(manifest.orientation, 'landscape');
    assert.ok(manifest.icons.some((icon) => icon.purpose === 'maskable'));
    for (const { src, sizes } of manifest.icons) {
        const png = fs.readFileSync(src);
        assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, sizes, src);
        assert.equal(png[25], 2, `${src}: no alpha, iOS would turn it black`);
    }
});
