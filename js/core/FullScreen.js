/**
 * A picture without the browser around it. What a page can do about that differs:
 *
 *   'button'  it may fill the screen by itself (Android, iPad, computers)
 *   'home'    it may not, but opened from the home screen there are no bars (iPhone)
 *   'none'    there is nothing to gain, or no way to do it
 *
 * What counts is what the browser offers, not its name. Should iPhones learn to do it one day,
 * they get the button without a change here.
 */
const ask = (element) => element.requestFullscreen ?? element.webkitRequestFullscreen;

/** Opened from the home screen, as if it were an app. */
export function isInstalled(win) {
    const matches = (query) => win.matchMedia?.(query).matches ?? false;
    return win.navigator.standalone === true || matches('(display-mode: standalone)') || matches('(display-mode: fullscreen)');
}

export function wayToFullScreen(win) {
    const { document: doc, navigator: nav } = win;
    const matches = (query) => win.matchMedia?.(query).matches ?? false;
    const isFull = Boolean(doc.fullscreenElement ?? doc.webkitFullscreenElement);
    if ((doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled) && ask(doc.documentElement)) {
        // installed on a phone it has the whole screen from the start (manifest.webmanifest)
        const app = matches('(display-mode: fullscreen)') && matches('(pointer: coarse)') && !isFull;
        return app ? 'none' : 'button';
    }
    return /iPhone|iPod/.test(nav.userAgent) && !isInstalled(win) ? 'home' : 'none';
}

export default class FullScreen {
    constructor(win = window) {
        this.win = win;
        this.way = wayToFullScreen(win);
        this.onChange = null; // (isOn) => void, also when the browser ends it: Esc, the back gesture
        for (const event of ['fullscreenchange', 'webkitfullscreenchange']) {
            win.document.addEventListener(event, () => this.onChange?.(this.isOn));
        }
    }

    get isOn() {
        const { document: doc } = this.win;
        return Boolean(doc.fullscreenElement ?? doc.webkitFullscreenElement);
    }

    /**
     * Only inside a click or a key press: browsers insist. `sideways` turns a phone to landscape,
     * even if its rotation is locked. A browser that refuses either leaves things as they are.
     */
    async enter({ sideways = false } = {}) {
        const { documentElement: page } = this.win.document;
        try {
            await ask(page).call(page, { navigationUI: 'hide' });
            if (sideways) await this.win.screen.orientation.lock('landscape');
        } catch (_) {}
    }

    async leave() {
        const { document: doc } = this.win;
        try {
            await (doc.exitFullscreen ?? doc.webkitExitFullscreen).call(doc);
        } catch (_) {}
    }
}
