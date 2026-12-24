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
        this.snapshot.width = renderer.width;
        this.snapshot.height = renderer.height;
    }

    get isRunning() {
        return this.left > 0;
    }

    /** Call before the new screen draws: keeps what is on the game canvas right now. */
    start() {
        const ctx = this.snapshot.getContext('2d');
        ctx.clearRect(0, 0, this.snapshot.width, this.snapshot.height);
        ctx.drawImage(this.renderer.offscreen, 0, 0);
        this.left = this.duration;
    }

    update(dt) {
        const left = this.left - dt;
        this.left = left > 1e-6 ? left : 0; // a rounding rest must not leave hairlines behind
    }

    /** Draws the slats, and the old picture behind them while they are closing. */
    render() {
        if (!this.isRunning) return;
        const { ctx, width, height } = this.renderer;
        const elapsed = 1 - this.left / this.duration;
        const isClosing = elapsed < this.closing;
        if (isClosing) ctx.drawImage(this.snapshot, 0, 0);

        const shut = isClosing ? elapsed / this.closing : (1 - elapsed) / (1 - this.closing);
        const cover = Math.ceil(this.band * shut);
        ctx.fillStyle = '#000000';
        for (let y = 0; y < height; y += this.band) {
            ctx.fillRect(0, y, width, cover);
        }
    }
}
