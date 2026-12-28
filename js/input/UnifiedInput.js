import { view } from '../render/view.js';

// By position, not by letter: the same halves on a German and on an English keyboard. P pauses.
const LEFT_HALF = /^(Digit[1-5]|Key[QWERTASDFGZXCV]|ArrowLeft|ShiftLeft|Tab|Backquote|CapsLock|IntlBackslash)$/;
const RIGHT_HALF = /^(Digit[67890]|Key[YUIOHJKLBNM]|Arrow(Right|Up|Down)|ShiftRight|Comma|Period|Slash|Semicolon|Quote|Bracket(Left|Right)|Backslash|Minus|Equal|Numpad\d)$/;

const AFTERMATH = 1500; // ms: so long do some go on hammering
const TABLE = ['many', 'two']; // the modes in which more than one of them is at the keys

const IDLE = { a: false, b: false, start: false, pause: false, up: false, down: false };

/** What is held on one gamepad. */
function readPad({ buttons = [], axes = [] }) {
    const down = (...which) => which.some((i) => Boolean(buttons[i]?.pressed));
    return {
        a: down(14, 0) || axes[0] < -0.5,
        b: down(15, 1) || axes[0] > 0.5,
        start: down(9, 2),
        pause: down(8), // Select / Back
        up: down(12) || axes[1] < -0.5,
        down: down(13) || axes[1] > 0.5
    };
}

/**
 * All of the gamepads as one, in whichever slot they are: after it has been unplugged, a pad often comes back in another one.
 * `two`: a duel, and there are at least two pads: the first belongs to whoever sits on the left, whatever is pressed on it.
 */
export function readPads(pads, two = false) {
    const each = [...(pads ?? [])].filter((pad) => pad && pad.connected !== false).map(readPad);
    const all = each.reduce((sum, pad) => Object.fromEntries(Object.keys(IDLE).map((key) => [key, sum[key] || pad[key]])), IDLE);
    if (!two || each.length < 2) return { ...all, each };
    const [left, right] = each;
    return { ...all, a: left.a || left.b, b: right.a || right.b, each };
}

/** Which half of the keyboard a key is on: 'left', 'right', or null for keys with another job. */
export const halfOfKeyboard = (code) => (LEFT_HALF.test(code) ? 'left' : RIGHT_HALF.test(code) ? 'right' : null);

/**
 * Unified Input Controller (Desktop Keyboard + Mobile Touch Pad + Gamepad)
 * - Supports dedicated tactile buttons (#btn-touch-a / #btn-touch-start / #btn-touch-b)
 * - Supports canvas tap fallback (mode: 'start' for menus, 'split' for A/B gameplay)
 * - Latches ultra-fast taps so no input is ever dropped between animation frames
 * - Counts every finger and every key on its own where the whole table plays (mode: 'many')
 * - Gives each of two players a half of the screen or keyboard to hold down (mode: 'two')
 * - Fires onUserGesture() directly inside real pointer/touch events to unlock WebAudio
 */
export default class UnifiedInput {
    constructor() {
        this.state = {
            BUTTON_A: false,
            BUTTON_B: false,
            START: false,
            PAUSE: false,
            UP: false, // gamepad only: the keyboard's arrows are handled where they matter
            DOWN: false
        };

        this.prevState = { ...this.state };

        this.onCanvasTap = null; // Optional (vx, vy) => boolean, in game pixels of the stage (view.js)

        // Raw sources
        this.keysDown = {};
        this.keyPulse = {}; // keys pressed since the last frame, even if already released
        this.uiTouch = { a: false, b: false, start: false };
        this.canvasTouch = { left: false, right: false, start: false };
        this.pendingPulse = { a: false, b: false, start: false, pause: false };
        this.pointerSets = []; // active pointers per button / canvas, cleared on focus loss

        this.textEntryMode = false;
        this.canvasMode = 'split'; // 'split' | 'start' | 'many' | 'two'
        this.manyUntil = 0;
        this.taps = { left: 0, right: 0 }; // 'many': every single finger and key since takeTaps()
        this.padsWere = [];      // one frame ago
        this.onUserGesture = null;

        this.isTouchDevice = this.detectTouchDevice();
        this.hasTouchInput = this.isTouchDevice;
        this.lastLabels = { a: '', start: '', b: '', aDim: null, startDim: null, bDim: null };

        this.canvas = document.getElementById('atari-canvas');
        this.btnA = document.getElementById('btn-touch-a');
        this.btnStart = document.getElementById('btn-touch-start');
        this.btnB = document.getElementById('btn-touch-b');

        this.initKeyboardListeners();
        this.initTouchButtons();
        this.initCanvasTouchListeners();
        this.initFocusListeners();
    }

    detectTouchDevice() {
        const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        return Boolean(coarse || ('ontouchstart' in window && navigator.maxTouchPoints > 0));
    }

    isMobileMode() {
        return Boolean(this.hasTouchInput);
    }

    markTouchActive() {
        if (!this.hasTouchInput) {
            this.hasTouchInput = true;
            document.body.classList.add('mobile-active');
        }
    }

    setTextEntryMode(enabled) {
        this.textEntryMode = Boolean(enabled);
        this.resetEdges();
    }

    setCanvasMode(mode) {
        if (TABLE.includes(this.canvasMode) && !TABLE.includes(mode)) this.manyUntil = performance.now() + AFTERMATH;
        this.canvasMode = ['start', ...TABLE].includes(mode) ? mode : 'split';
    }

    /** Letters are typed or hammered on right now: no shortcut may listen to them. */
    get lettersTaken() {
        return this.textEntryMode || TABLE.includes(this.canvasMode) || performance.now() < this.manyUntil;
    }

    /**
     * Mode 'many': how often each half of the screen, of the keyboard or of the button bar was hit
     * since the last call. A and B are not pressed meanwhile; START still is.
     */
    takeTaps() {
        const taps = this.taps;
        this.taps = { left: 0, right: 0 };
        return taps;
    }

    /**
     * Updates the 3 mobile button captions only when changed (zero layout thrash).
     */
    setTouchLabels({ a = 'A', start = 'START', b = 'B', aDim = false, startDim = false, bDim = false } = {}) {
        const apply = (el, text, dim, key) => {
            if (!el) return;
            if (this.lastLabels[key] !== text) {
                el.textContent = text;
                el.classList.toggle('is-off', text === '—'); // unused here: hide it
                this.lastLabels[key] = text;
            }
            const dimKey = `${key}Dim`;
            if (this.lastLabels[dimKey] !== dim) {
                el.classList.toggle('is-dim', Boolean(dim));
                this.lastLabels[dimKey] = dim;
            }
        };
        apply(this.btnA, a, aDim, 'a');
        apply(this.btnStart, start, startDim, 'start');
        apply(this.btnB, b, bDim, 'b');
    }

    resetEdges() {
        this.prevState = { ...this.state };
        this.keyPulse = {};
        this.clearPulses();
    }

    clearPulses() {
        this.pendingPulse = { a: false, b: false, start: false, pause: false };
    }

    /** One-frame press from a DOM control, e.g. the pause button. */
    pulse(key) {
        this.pendingPulse[key] = true;
    }

    /** Forget everything that is held: the matching "up" event may never arrive. */
    releaseAll() {
        this.keysDown = {};
        this.keyPulse = {};
        this.uiTouch = { a: false, b: false, start: false };
        this.canvasTouch = { left: false, right: false, start: false };
        this.taps = { left: 0, right: 0 };
        this.clearPulses();
        this.pointerSets.forEach((pointers) => pointers.clear());
        [this.btnA, this.btnStart, this.btnB].forEach((btn) => btn?.classList.remove('is-pressed'));
    }

    initFocusListeners() {
        window.addEventListener('blur', () => this.releaseAll());
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) this.releaseAll();
        });
    }

    triggerGesture() {
        if (typeof this.onUserGesture === 'function') {
            this.onUserGesture();
        }
    }

    hapticTap() {
        try {
            if (navigator.vibrate) navigator.vibrate(8);
        } catch (_) {}
    }

    initKeyboardListeners() {
        window.addEventListener('keydown', (e) => {
            if (e.target && e.target.tagName === 'INPUT') return;
            if (e.metaKey) return; // Cmd+R and the like: on a Mac nobody would ever hear of the key coming up again
            this.keysDown[e.code] = true;
            if (!e.repeat) {
                this.keyPulse[e.code] = true;
                const side = halfOfKeyboard(e.code);
                if (this.canvasMode === 'many' && side) this.taps[side]++;
            }
            this.triggerGesture();

            if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
                e.preventDefault();
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keysDown[e.code] = false;
        });
    }

    initTouchButtons() {
        const bind = (btn, key) => {
            if (!btn) return;
            const activePointers = new Set();
            this.pointerSets.push(activePointers);

            const press = (e) => {
                e.preventDefault();
                this.markTouchActive();
                this.triggerGesture();
                this.hapticTap();

                try { btn.setPointerCapture(e.pointerId); } catch (_) {}
                activePointers.add(e.pointerId);
                btn.classList.add('is-pressed');
                if (this.canvasMode === 'many' && key !== 'start') {
                    this.taps[key === 'a' ? 'left' : 'right']++;
                    return;
                }
                this.uiTouch[key] = true;
                this.pendingPulse[key] = true;
            };

            const release = (e) => {
                activePointers.delete(e.pointerId);
                if (activePointers.size === 0) {
                    this.uiTouch[key] = false;
                    btn.classList.remove('is-pressed');
                }
            };

            btn.addEventListener('pointerdown', press);
            btn.addEventListener('pointerup', release);
            btn.addEventListener('pointercancel', release);
            btn.addEventListener('lostpointercapture', release);
            btn.addEventListener('contextmenu', (e) => e.preventDefault());
        };

        bind(this.btnA, 'a');
        bind(this.btnStart, 'start');
        bind(this.btnB, 'b');
    }

    initCanvasTouchListeners() {
        if (!this.canvas) return;
        const activePointers = new Map();
        this.pointerSets.push(activePointers);

        const syncCanvasState = () => {
            this.canvasTouch.left = false;
            this.canvasTouch.right = false;
            this.canvasTouch.start = false;

            const rect = this.canvas.getBoundingClientRect();
            const midX = rect.left + rect.width / 2;

            for (const x of activePointers.values()) {
                if (this.canvasMode === 'start') {
                    this.canvasTouch.start = true;
                } else if (x < midX) {
                    this.canvasTouch.left = true;
                } else {
                    this.canvasTouch.right = true;
                }
            }
        };

    this.canvas.addEventListener('pointerdown', (e) => {
            const isMouse = e.pointerType === 'mouse';
            if (isMouse && e.button !== 0) return; // Left mouse button only

            e.preventDefault();
            if (!isMouse) {
                this.markTouchActive(); // Never show mobile bar for desktop mouse!
                if (view.thumbs) this.hapticTap(); // the picture is what is pressed: no other buttons there
            }
            this.triggerGesture();

            const rect = this.canvas.getBoundingClientRect();
            // in game coordinates, whatever size the canvas is drawn at
            const vx = ((e.clientX - rect.left) / rect.width) * view.width + view.left;
            const vy = ((e.clientY - rect.top) / rect.height) * 200;
            if (typeof this.onCanvasTap === 'function' && this.onCanvasTap(vx, vy)) {
                return;
            }

            const midX = rect.left + rect.width / 2;
            if (this.canvasMode === 'many') {
                this.taps[e.clientX < midX ? 'left' : 'right']++;
                return;
            }

            try { this.canvas.setPointerCapture(e.pointerId); } catch (_) {}
            activePointers.set(e.pointerId, e.clientX);

            if (this.canvasMode === 'start') {
                this.pendingPulse.start = true;
            } else if (e.clientX < midX) {
                this.pendingPulse.a = true;
            } else {
                this.pendingPulse.b = true;
            }
            syncCanvasState();
        });

        const release = (e) => {
            activePointers.delete(e.pointerId);
            syncCanvasState();
        };

        this.canvas.addEventListener('pointerup', release);
        this.canvas.addEventListener('pointercancel', release);
        this.canvas.addEventListener('lostpointercapture', release);
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    pollGamepad() {
        return readPads(navigator.getGamepads?.(), this.canvasMode === 'two');
    }

    update() {
        this.prevState = { ...this.state };

        const gp = this.pollGamepad();
        const many = this.canvasMode === 'many';
        if (many) {
            gp.each.forEach((pad, i) => { // every one of them counts
                if (pad.a && !this.padsWere[i]?.a) this.taps.left++;
                if (pad.b && !this.padsWere[i]?.b) this.taps.right++;
            });
        }
        this.padsWere = gp.each;
        const allowKeyActions = !this.textEntryMode;
        const key = (code) => allowKeyActions && Boolean(this.keysDown[code] || this.keyPulse[code]);
        const pulse = this.pendingPulse;
        const two = this.canvasMode === 'two';
        const half = (side) => two && Object.keys({ ...this.keysDown, ...this.keyPulse }).some((code) => key(code) && halfOfKeyboard(code) === side);

        this.state.BUTTON_A = !many && Boolean(
            key('KeyA') || key('ArrowLeft') || half('left') ||
            this.uiTouch.a ||
            this.canvasTouch.left ||
            pulse.a ||
            gp.a
        );

        this.state.BUTTON_B = !many && Boolean(
            (!two && (key('KeyD') || key('KeyB'))) || key('ArrowRight') || half('right') ||
            this.uiTouch.b ||
            this.canvasTouch.right ||
            pulse.b ||
            gp.b
        );

        this.state.START = Boolean(
            key('Enter') || key('Space') ||
            this.uiTouch.start ||
            this.canvasTouch.start ||
            (!two && this.canvasTouch.left && this.canvasTouch.right) || // in the hands of two that means nothing
            pulse.start ||
            gp.start
        );

        this.state.PAUSE = Boolean(key('Escape') || key('KeyP') || pulse.pause || gp.pause);
        this.state.UP = Boolean(gp.up);
        this.state.DOWN = Boolean(gp.down);
        // from one line to another; the lobby, where the arrows also move over a keyboard, listens to the keys itself
        this.state.ROW_UP = Boolean(gp.up || key('ArrowUp'));
        this.state.ROW_DOWN = Boolean(gp.down || key('ArrowDown'));

        this.keyPulse = {};
        this.clearPulses();
    }

    isPressed(action) {
        return Boolean(this.state[action]);
    }

    isJustPressed(action) {
        return Boolean(this.state[action] && !this.prevState[action]);
    }
}
