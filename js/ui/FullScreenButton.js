/**
 * The button beside SOUND, the key [F], and "TURN IT FOR ME" on the notice for phones held
 * upright. On an iPhone the same button explains the home screen instead (fullScreenHelp.js).
 */
const TOUCH = '(pointer: coarse)';

export default class FullScreenButton {
    /**
     * @param {import('../core/FullScreen.js').default} fullScreen
     * @param {object} app
     * @param {() => boolean} app.isTyping a player is writing a name: F is a letter
     * @param {() => void} app.explain shows how it is done on an iPhone
     * @param {(isOn: boolean) => void} app.onChange
     */
    constructor(fullScreen, { isTyping, explain, onChange }) {
        this.fullScreen = fullScreen;
        this.explain = explain;
        this.button = document.getElementById('btn-full');
        this.turn = document.getElementById('btn-rotate-full');
        if (this.turn) this.turn.hidden = fullScreen.way !== 'button';

        // A click, not a pointerdown: that is what browsers accept from a finger. It must not take
        // the focus either, or the next SPACE of the game would press the button again.
        for (const button of [this.button, this.turn]) {
            button?.addEventListener('pointerdown', (e) => e.stopPropagation());
            button?.addEventListener('mousedown', (e) => e.preventDefault());
        }
        this.button?.addEventListener('click', () => this.press());
        this.turn?.addEventListener('click', () => fullScreen.enter({ sideways: true }));
        window.addEventListener('keydown', (e) => {
            const plain = !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && e.target?.tagName !== 'INPUT';
            if (e.code === 'KeyF' && plain && !isTyping() && fullScreen.way === 'button') this.press();
        });

        fullScreen.onChange = (isOn) => {
            this.label();
            onChange(isOn);
        };
        this.label();
    }

    press() {
        this.button?.blur();
        const { fullScreen } = this;
        if (fullScreen.way === 'home') this.explain();
        else if (fullScreen.isOn) fullScreen.leave();
        else fullScreen.enter({ sideways: this.wantsLandscape() });
    }

    /** Phones and tablets, unless somebody has said that they want to play upright. */
    wantsLandscape() {
        return window.matchMedia(TOUCH).matches && !document.body.classList.contains('rotate-dismissed');
    }

    label() {
        if (!this.button) return;
        const { isOn, way } = this.fullScreen;
        const text = way === 'home' ? 'How to hide the browser bars' : isOn ? 'Leave full screen' : 'Full screen';
        this.button.classList.toggle('is-on', isOn);
        this.button.setAttribute('aria-label', text);
        this.button.title = way === 'button' ? `${text} [F]` : text;
    }

    /** `early`: nothing would be lost yet if somebody left for the home screen now. */
    update(early) {
        const { way } = this.fullScreen;
        const hidden = way === 'none' || (way === 'home' && !early);
        if (this.button && this.button.hidden !== hidden) this.button.hidden = hidden;
    }
}
