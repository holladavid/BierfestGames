/**
 * Unified Input Controller (Desktop Keyboard + Mobile Touch Pad + Gamepad)
 * - Supports dedicated tactile buttons (#btn-touch-a / #btn-touch-start / #btn-touch-b)
 * - Supports canvas tap fallback (mode: 'start' for menus, 'split' for A/B gameplay)
 * - Latches ultra-fast taps so no input is ever dropped between animation frames
 * - Fires onUserGesture() directly inside real pointer/touch events to unlock WebAudio
 */
export default class UnifiedInput {
    constructor() {
        this.state = {
            BUTTON_A: false,
            BUTTON_B: false,
            START: false
        };

        this.prevState = {
            BUTTON_A: false,
            BUTTON_B: false,
            START: false
        };

        this.onCanvasTap = null; // Optional (vx, vy) => boolean in 320x200 virtual coords

        // Raw sources
        this.keysDown = {};
        this.uiTouch = { a: false, b: false, start: false };
        this.canvasTouch = { left: false, right: false, start: false };
        this.pendingPulse = { a: false, b: false, start: false };

        this.textEntryMode = false;
        this.canvasMode = 'split'; // 'split' | 'start'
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
        this.canvasMode = mode === 'start' ? 'start' : 'split';
    }

    /**
     * Updates the 3 mobile button captions only when changed (zero layout thrash).
     */
    setTouchLabels({ a = 'A', start = 'START', b = 'B', aDim = false, startDim = false, bDim = false } = {}) {
        const apply = (el, text, dim, key) => {
            if (!el) return;
            if (this.lastLabels[key] !== text) {
                el.textContent = text;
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
        this.prevState.BUTTON_A = this.state.BUTTON_A;
        this.prevState.BUTTON_B = this.state.BUTTON_B;
        this.prevState.START = this.state.START;
        this.pendingPulse.a = false;
        this.pendingPulse.b = false;
        this.pendingPulse.start = false;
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
            this.keysDown[e.code] = true;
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

            const press = (e) => {
                e.preventDefault();
                this.markTouchActive();
                this.triggerGesture();
                this.hapticTap();

                try { btn.setPointerCapture(e.pointerId); } catch (_) {}
                activePointers.add(e.pointerId);
                this.uiTouch[key] = true;
                this.pendingPulse[key] = true;
                btn.classList.add('is-pressed');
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
            }
            this.triggerGesture();

            const rect = this.canvas.getBoundingClientRect();
            const vx = ((e.clientX - rect.left) / rect.width) * this.canvas.width;
            const vy = ((e.clientY - rect.top) / rect.height) * this.canvas.height;
            if (typeof this.onCanvasTap === 'function' && this.onCanvasTap(vx, vy)) {
                return;
            }

            try { this.canvas.setPointerCapture(e.pointerId); } catch (_) {}
            activePointers.set(e.pointerId, e.clientX);

            const midX = rect.left + rect.width / 2;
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
        const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
        const gp = gamepads[0];

        if (!gp) return { a: false, b: false, start: false };

        return {
            a: gp.buttons[14]?.pressed || gp.buttons[0]?.pressed || gp.axes[0] < -0.5,
            b: gp.buttons[15]?.pressed || gp.buttons[1]?.pressed || gp.axes[0] > 0.5,
            start: gp.buttons[9]?.pressed || gp.buttons[8]?.pressed || gp.buttons[2]?.pressed
        };
    }

    update() {
        this.prevState.BUTTON_A = this.state.BUTTON_A;
        this.prevState.BUTTON_B = this.state.BUTTON_B;
        this.prevState.START = this.state.START;

        const gp = this.pollGamepad();
        const allowKeyActions = !this.textEntryMode;

        const pulseA = this.pendingPulse.a;
        const pulseB = this.pendingPulse.b;
        const pulseStart = this.pendingPulse.start;
        this.pendingPulse.a = false;
        this.pendingPulse.b = false;
        this.pendingPulse.start = false;

        this.state.BUTTON_A = Boolean(
            (allowKeyActions && (this.keysDown['KeyA'] || this.keysDown['ArrowLeft'])) ||
            this.uiTouch.a ||
            this.canvasTouch.left ||
            pulseA ||
            gp.a
        );

        this.state.BUTTON_B = Boolean(
            (allowKeyActions && (this.keysDown['KeyD'] || this.keysDown['KeyB'] || this.keysDown['ArrowRight'])) ||
            this.uiTouch.b ||
            this.canvasTouch.right ||
            pulseB ||
            gp.b
        );

        this.state.START = Boolean(
            (allowKeyActions && (this.keysDown['Enter'] || this.keysDown['Space'])) ||
            this.uiTouch.start ||
            this.canvasTouch.start ||
            (this.canvasTouch.left && this.canvasTouch.right) ||
            pulseStart ||
            gp.start
        );
    }

    isPressed(action) {
        return Boolean(this.state[action]);
    }

    isJustPressed(action) {
        return Boolean(this.state[action] && !this.prevState[action]);
    }
}