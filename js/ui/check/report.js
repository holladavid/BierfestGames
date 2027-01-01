import { isInstalled } from '../../core/FullScreen.js';
import { gradeOf, lateShare, rateOf, savesBattery } from '../../core/Meter.js';

/**
 * What the testing office writes down: a text to copy, for whoever has to find out why the beer does not flow on
 * somebody else's telephone. It says what the browser says of the device, and nothing about who holds it. It is
 * sent nowhere.
 */
const n = (value, digits = 0) => (Number.isFinite(value) ? value.toFixed(digits) : '?');
const pad = (text, width) => String(text).padEnd(width);
const lpad = (text, width) => String(text).padStart(width);
const some = (many, what) => (many ? `${many} ${what}${many === 1 ? '' : 's'}` : `no ${what}s`);

/** What there is to know without asking anybody. */
export function deviceOf(win, { renderer, synth, loadedAt, storage, cellar }) {
    const { navigator: nav, screen, performance: clock } = win;
    const files = clock.getEntriesByType?.('resource') ?? [];
    const { ctx } = synth;
    return {
        browser: nav.userAgent,
        window: [win.innerWidth, win.innerHeight],
        screen: [screen?.width, screen?.height],
        pixels: win.devicePixelRatio || 1,
        picture: [renderer.targetCanvas.width, renderer.targetCanvas.height],
        shown: isInstalled(win) ? 'without the browser' : 'in the browser',
        cores: nav.hardwareConcurrency,
        memory: nav.deviceMemory,
        fingers: nav.maxTouchPoints ?? 0,
        pads: [...(nav.getGamepads?.() ?? [])].filter(Boolean).length,
        loaded: loadedAt,
        files: files.length,
        cellar: cellar && { state: cellar.state, share: cellar.share, edition: cellar.edition, files: cellar.files },
        bytes: files.reduce((sum, { transferSize = 0 }) => sum + transferSize, 0),
        storage,
        sound: ctx ? { state: ctx.state, rate: ctx.sampleRate, latency: ((ctx.baseLatency || 0) + (ctx.outputLatency || 0)) * 1000, muted: synth.getMuted() } : null
    };
}

/** Can the tab be kept open here? In a private window some browsers say no. */
export function canWrite(storage) {
    try {
        storage.setItem('bierfest-games.check', '1');
        storage.removeItem('bierfest-games.check');
        return true;
    } catch (_) {
        return false;
    }
}

/** Can they go on playing in flight mode? */
function cellarLine({ state, share = 0, edition, files } = { state: 'none' }) {
    if (state === 'full') return `full, needs no network: ${files} files, edition ${edition}`;
    if (state === 'filling') return `being filled, ${n(share * 100)}% are down there`;
    return state === 'open' ? 'COULD NOT BE FILLED' : 'none, this address needs a network';
}

/**
 * @param {object} data version, now: Date, device: deviceOf(), thumbs and ear: what they have answered,
 *        scenes: [{ name, opened: ms, result: of a Meter, music: { ms, seconds, gaps, missing } }], away: how often they have left
 */
export function reportOf({ version, now, device, thumbs, ear, scenes, away = 0 }) {
    const { sound } = device;
    const seen = scenes.filter(({ result }) => result);
    const lines = [
        `BIERFEST GAMES ${version} - TESTING OFFICE, FORM 7B`,
        `${now.toISOString().slice(0, 16).replace('T', ' ')} UTC`,
        '',
        `Browser   ${device.browser}`,
        `Screen    ${device.screen.join('x')} x${n(device.pixels, 2)}, window ${device.window.join('x')}, ${device.shown}`,
        `Picture   ${device.picture.join('x')} pixels`,
        `Device    ${device.cores ?? '?'} cores, ${device.memory ? `${device.memory} GB or more, ` : ''}${some(device.fingers, 'finger')} at once, ${some(device.pads, 'gamepad')}`,
        `Loaded    ${n(device.loaded / 1000, 1)} s, ${device.files} files, ${n(device.bytes / 1e6, 1)} MB over the network`,
        `Cellar    ${cellarLine(device.cellar)}`,
        `Memory    ${device.storage ? 'the tab can stay open' : 'NOTHING CAN BE KEPT HERE'}`,
        `Sound     ${sound ? `${sound.state}, ${sound.rate} Hz, ${n(sound.latency)} ms on its way${sound.muted ? ', SWITCHED OFF' : ''}` : 'NONE'}`,
        `Thumbs    ${{ both: 'both at once', one: 'ONLY ONE AT A TIME', none: 'nobody has pressed' }[thumbs] ?? 'not asked'}`,
        `Ear       ${{ yes: 'has heard the bell', no: 'HAS HEARD NOTHING' }[ear] ?? 'not asked'}`
    ];
    if (seen.length) {
        const results = seen.map(({ result }) => result);
        const rate = rateOf(results);
        lines.push('', `${pad(`Scene (screen: ${rate}/s)`, 23)}  /s  work  busy  longest  late  opens  music`);
        for (const { name, opened, result, music } of seen) {
            const load = music.seconds ? `${n((music.ms / 10) / music.seconds)}%` : '-';
            lines.push([
                pad(name, 21), lpad(n(result.fps), 4), lpad(n(result.work, 1), 5), lpad(n(result.busiest, 1), 5), lpad(n(result.longest), 8),
                lpad(`${n(lateShare(result, rate) * 100)}%`, 5), lpad(n(opened), 6), `${lpad(load, 6)}${music.gaps ? `, ${music.gaps} GAPS, ${n(music.missing, 1)} s` : ''}  ${gradeOf(result, rate)}`
            ].join(' '));
        }
        lines.push('(times in ms; music: share of the time it takes to make it)');
        if (savesBattery(results, rate)) lines.push('Half the pictures, and yet idle: this device is saving its battery.');
    }
    if (away) lines.push(`Somebody has left ${away === 1 ? 'once' : `${away} times`} while this was going on.`);
    return lines.join('\n');
}
