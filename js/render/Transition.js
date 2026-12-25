import { view } from './view.js';

/**
 * Venetian blinds between two screens: black slats close over the old picture and open
 * on the new one. The new screen is already running underneath, so no key press or tap
 * is ever held back.
 */
export default class Transition {
    constructor(renderer, { duration = 0.25, closing = 0.4, band = 10 } = {}) {
        this.renderer = renderer;
        this.duration = duration;
        this.closing = closing; // share of the time spent closing
        this.band = band;
        this.left = 0;
        this.snapshot = document.createElement('canvas');
        this.wing = 0;       // of the old picture
    }

    get isRunning() {
        return this.left > 0;
    }

    /** Is the old picture still to be seen? Until then nothing about the canvas may change. */
    get isClosing() {
        return this.isRunning && 1 - this.left / this.duration < this.closing;
    }

    /** Call before the new screen draws: keeps what is on the game canvas right now. */
    start() {
        const { offscreen } = this.renderer;
        this.snapshot.width = offscreen.width; // wipes it, too
        this.snapshot.height = offscreen.height;
        this.snapshot.getContext('2d').drawImage(offscreen, 0, 0);
        this.wing = view.wing;
        this.left = this.duration;
    }

    update(dt) {
        const left = this.left - dt;
        this.left = left > 1e-6 ? left : 0; // a rounding rest must not leave hairlines behind
    }

    /** Draws the slats, and the old picture behind them while they are closing. */
    render() {
        if (!this.isRunning) return;
        const { ctx, height } = this.renderer;
        const elapsed = 1 - this.left / this.duration;
        const { isClosing } = this;
        if (isClosing) ctx.drawImage(this.snapshot, -this.wing, 0);

        const shut = isClosing ? elapsed / this.closing : (1 - elapsed) / (1 - this.closing);
        const cover = Math.ceil(this.band * shut);
        ctx.fillStyle = '#000000';
        for (let y = 0; y < height; y += this.band) {
            ctx.fillRect(view.left, y, view.width, cover);
        }
    }
}
