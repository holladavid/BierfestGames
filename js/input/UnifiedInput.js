/**
 * Unified Input Controller
 * Maps Keyboard, Touchscreen, and HTML5 Gamepad inputs into standard virtual actions:
 * - BUTTON_A (Left / Action 1)
 * - BUTTON_B (Right / Action 2)
 * - START (Confirm / Menu)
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

        this.keysDown = {};
        this.touchState = { left: false, right: false };
        this.textEntryMode = false;

        this.initKeyboardListeners();
        this.initTouchListeners();
    }

    setTextEntryMode(enabled) {
        this.textEntryMode = Boolean(enabled);
        this.resetEdges();
    }

    resetEdges() {
        this.prevState.BUTTON_A = this.state.BUTTON_A;
        this.prevState.BUTTON_B = this.state.BUTTON_B;
        this.prevState.START = this.state.START;
    }

    initKeyboardListeners() {
        window.addEventListener('keydown', (e) => {
            this.keysDown[e.code] = true;

            if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
                e.preventDefault();
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keysDown[e.code] = false;
        });
    }

    initTouchListeners() {
        const handleTouches = (e) => {
            this.touchState.left = false;
            this.touchState.right = false;

            const screenWidth = window.innerWidth;
            for (let i = 0; i < e.touches.length; i++) {
                const touchX = e.touches[i].clientX;
                if (touchX < screenWidth / 2) {
                    this.touchState.left = true;
                } else {
                    this.touchState.right = true;
                }
            }
        };

        window.addEventListener('touchstart', handleTouches, { passive: true });
        window.addEventListener('touchmove', handleTouches, { passive: true });
        window.addEventListener('touchend', handleTouches, { passive: true });
        window.addEventListener('touchcancel', handleTouches, { passive: true });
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

        this.state.BUTTON_A = Boolean(
            (allowKeyActions && (this.keysDown['KeyA'] || this.keysDown['ArrowLeft'])) ||
            this.touchState.left ||
            gp.a
        );

        this.state.BUTTON_B = Boolean(
            (allowKeyActions && (this.keysDown['KeyD'] || this.keysDown['KeyB'] || this.keysDown['ArrowRight'])) ||
            this.touchState.right ||
            gp.b
        );

        this.state.START = Boolean(
            (allowKeyActions && (this.keysDown['Enter'] || this.keysDown['Space'])) ||
            (this.touchState.left && this.touchState.right) ||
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