import { rgb } from './palette.js';
import { textWidth } from './PixelFont.js';
import { drawBeam } from './woodwork.js';
import { STAGE, view, wingFor } from './view.js';

const TOUCH_BAR = 118; // px that the buttons below the picture take (css/retro.css)
const PHONE = '(orientation: landscape) and (max-height: 520px)';

/**
 * Atari ST Shifter Video Chip Emulator
 * Handles 320x200 low-resolution double-buffering (wider on a wide screen, see view.js), 9-bit hardware palette conversions,
 * the beam with the headline, and CRT scanline post-processing.
 */
export default class AtariRenderer {
    constructor(canvasId) {
        this.targetCanvas = document.getElementById(canvasId);
        this.targetCtx = this.targetCanvas.getContext('2d');

        // Target Canvas Resolution bounds
        this.width = STAGE.width;
        this.height = STAGE.height;

        // Offscreen Canvas Buffer for flicker-free double buffering
        this.offscreen = document.createElement('canvas');
        this.offscreen.width = this.width;
        this.offscreen.height = this.height;
        this.ctx = this.offscreen.getContext('2d');

        // Scanline intensity for CRT filter (0.0 to 1.0)
        this.scanlineIntensity = 0.3;

        // Disable browser image smoothing for razor-sharp pixel art
        this.ctx.imageSmoothingEnabled = false;

        this.watchDisplaySize();
        this.watchRoom();
    }

    // --- The wings ----------------------------------------------------------

    /** With PAUSE in its corner the headline may have to start further right. */
    setPausable(pausable) {
        if (pausable === this.pausable) return;
        this.pausable = pausable;
        this.fit();
    }

    /** Whenever the window changes, so does the room for the wings. */
    watchRoom() {
        this.room = document.getElementById('game-container');
        this.probe = document.createElement('div'); // the browser tells the safe area only to CSS
        this.probe.id = 'safe-area-probe';
        document.body.appendChild(this.probe);
        this.buttons = document.getElementById('corner'); // SOUND: OFF is wider than SOUND: ON
        if (typeof ResizeObserver !== 'function') return;
        const observer = new ResizeObserver(() => this.fit());
        [this.room, this.buttons].forEach((element) => element && observer.observe(element));
    }

    fit() {
        const { width, height } = this.room?.getBoundingClientRect() ?? { width: 0, height: 0 };
        const phone = window.matchMedia?.(PHONE).matches ?? false;
        const touch = document.body.classList.contains('mobile-active') || (window.matchMedia?.('(pointer: coarse)').matches ?? false);
        const free = touch && !phone ? height - TOUCH_BAR : height;
        const wing = wingFor(width, free);

        const px = Math.max(1, Math.min(free / STAGE.height, width / STAGE.width)); // screen pixels per game pixel
        const safe = getComputedStyle(this.probe);
        const inset = Math.max(parseFloat(safe.paddingLeft) || 0, parseFloat(safe.paddingRight) || 0);
        view.edge = Math.min(wing, Math.ceil(inset / px));
        view.thumbs = phone && touch;

        // PAUSE and SOUND lie in the corners of the picture: the header makes way
        const pause = document.getElementById('btn-pause')?.getBoundingClientRect();
        if (pause?.width) this.pause = pause; // it has no size while a menu is open
        const corner = { x: (width - (STAGE.width + 2 * wing) * px) / 2, y: (free - STAGE.height * px) / 2 };
        const inTheWay = this.pausable && this.pause && this.pause.bottom > corner.y + 6 * px;
        view.title = inTheWay ? Math.max(8, Math.ceil((this.pause.right - corner.x) / px) - wing + 4) : 8;

        const buttons = this.buttons?.getBoundingClientRect();
        view.info = buttons?.width && buttons.bottom > corner.y + 6 * px ? Math.floor((buttons.left - corner.x) / px) - wing - 3 : STAGE.width;

        if (wing === view.wing) return;
        view.wing = wing;
        document.documentElement.style.setProperty('--aspect', String(view.width / STAGE.height));
        this.resetState();
    }

    /**
     * The visible canvas gets as many pixels as it covers on screen, so the browser
     * does not resample the picture a second time and scanlines can sit between rows.
     */
    watchDisplaySize() {
        if (typeof ResizeObserver !== 'function') return;
        /** The exact figure where the browser gives a believable one (device emulation does not). */
        const pixels = (css, exact) => {
            const estimate = Math.round(css * (window.devicePixelRatio || 1));
            return Math.abs(exact - estimate) <= 2 ? exact : estimate;
        };
        const observer = new ResizeObserver(([entry]) => {
            const exact = entry.devicePixelContentBoxSize?.[0];
            const width = pixels(entry.contentRect.width, exact?.inlineSize);
            const height = pixels(entry.contentRect.height, exact?.blockSize);
            if (width < this.width || height < this.height) return;
            if (width === this.targetCanvas.width && height === this.targetCanvas.height) return;
            this.targetCanvas.width = width;
            this.targetCanvas.height = height;
            this.present(); // setting the size wipes the canvas
        });
        try {
            observer.observe(this.targetCanvas, { box: 'device-pixel-content-box' });
        } catch {
            observer.observe(this.targetCanvas);
        }
    }

    /** Drops any canvas state left behind by a frame that threw half-way. */
    resetState() {
        this.offscreen.width = view.width; // resets transform, clip and save stack
        this.ctx.translate(view.wing, 0);  // x = 0 is where the stage begins, whatever is beside it
        this.ctx.imageSmoothingEnabled = false;
    }

    /**
     * Converts an Atari ST 9-Bit RGB triplet [R,G,B] (0-7 per channel)
     * into a standard CSS rgb() string.
     * @param {number[]} triplet - e.g. [7, 0, 0] for bright red
     * @returns {string} - e.g. "rgb(255, 0, 0)"
     */
    atari9BitToRgb(triplet) {
        return rgb(triplet);
    }

    /**
     * Clears the offscreen buffer with a background color
     * @param {string} colorCss - Background color
     */
    clear(colorCss = '#000000') {
        this.ctx.fillStyle = colorCss;
        this.ctx.fillRect(view.left, 0, view.width, this.height);
    }

    /** The headline: painted on the first beam of the tent. */
    renderStatusHeader(titleText, systemText) {
        const right = Math.min(190, view.info - textWidth(systemText, '8px monospace'));
        drawBeam(this.ctx, titleText, systemText, { left: view.title, right });
    }

    /**
     * Darkens the lower edge of every game row, as the beam of a tube monitor does.
     */
    applyScanlineFilter() {
        const { width, height } = this.targetCanvas;
        const rowHeight = height / this.height;
        if (rowHeight < 2) return; // too small: lines would only dim and blur the picture
        const alpha = rowHeight < 3 ? this.scanlineIntensity / 2 : this.scanlineIntensity;
        this.targetCtx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
        for (let row = 0; row < this.height; row++) {
            const top = Math.floor(row * rowHeight);
            const bottom = Math.floor((row + 1) * rowHeight);
            const line = Math.max(1, Math.round((bottom - top) / 3));
            this.targetCtx.fillRect(0, bottom - line, width, line);
        }
    }

    /**
     * Blits offscreen buffer to visible Canvas and applies CRT filter
     */
    present() {
        // 1. Scale the picture up to the canvas, pixel for pixel
        this.targetCtx.imageSmoothingEnabled = false;
        this.targetCtx.drawImage(this.offscreen, 0, 0, this.targetCanvas.width, this.targetCanvas.height);

        // 2. Post-process CRT scanlines overlay
        this.applyScanlineFilter();
    }
}
