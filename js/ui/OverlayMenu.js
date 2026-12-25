import { drawText } from '../render/PixelFont.js';
import { view } from '../render/view.js';

/**
 * Modal dialog on top of the current screen: pause menu and confirmations.
 * A / B move, START picks, Esc cancels, or tap an option directly.
 */
const BOX = { x: 20, y: 58, w: 280, h: 84 };
const BUTTON = { y: 97, h: 22, gap: 6, pad: 8 };

export default class OverlayMenu {
    constructor(renderer, synth, input) {
        this.renderer = renderer;
        this.synth = synth;
        this.input = input;
        this.menu = null;
        this.index = 0;
        this.lock = 0;
    }

    get isOpen() { return this.menu !== null; }

    /**
     * @param {object} menu
     * @param {string} menu.title
     * @param {string} [menu.note] one line below the title
     * @param {{label: string, run: Function}[]} menu.options first one is preselected
     * @param {Function} [menu.onCancel]
     */
    open({ title, note = '', options, onCancel = null }) {
        this.menu = { title, note, options, onCancel };
        this.index = 0;
        this.lock = 0.25; // the press that opened the menu must not pick an option
    }

    close() {
        this.menu = null;
    }

    select(index) {
        const option = this.menu?.options[index];
        if (!option) return;
        this.close();
        this.synth?.playConfirmSFX();
        option.run();
    }

    cancel() {
        if (!this.menu) return;
        const { onCancel } = this.menu;
        this.close();
        this.synth?.playSelectSFX();
        onCancel?.();
    }

    update(dt, input) {
        if (!this.menu) return;
        if (this.lock > 0) {
            this.lock -= dt;
            return;
        }

        const count = this.menu.options.length;
        if (input.isJustPressed('PAUSE')) {
            this.cancel();
        } else if (input.isJustPressed('BUTTON_A')) {
            this.index = (this.index - 1 + count) % count;
            this.synth?.playSelectSFX();
        } else if (input.isJustPressed('BUTTON_B')) {
            this.index = (this.index + 1) % count;
            this.synth?.playSelectSFX();
        } else if (input.isJustPressed('START')) {
            this.select(this.index);
        }
    }

    buttonRect(index) {
        const count = this.menu.options.length;
        const w = Math.floor((BOX.w - 2 * BUTTON.pad - (count - 1) * BUTTON.gap) / count);
        return { x: BOX.x + BUTTON.pad + index * (w + BUTTON.gap), y: BUTTON.y, w, h: BUTTON.h };
    }

    /** Swallows every tap while open. */
    handleCanvasTap(vx, vy) {
        if (!this.menu) return false;
        if (this.lock <= 0) {
            const hit = this.menu.options.findIndex((_, i) => {
                const r = this.buttonRect(i);
                return vx >= r.x && vx <= r.x + r.w && vy >= r.y - 4 && vy <= r.y + r.h + 4;
            });
            if (hit >= 0) this.select(hit);
        }
        return true;
    }

    render() {
        if (!this.menu) return;
        const ctx = this.renderer.ctx;
        const gold = this.renderer.atari9BitToRgb([7, 6, 1]);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
        ctx.fillRect(view.left, 0, view.width, 200);
        ctx.fillStyle = '#000000';
        ctx.fillRect(BOX.x, BOX.y, BOX.w, BOX.h);
        ctx.strokeStyle = gold;
        ctx.strokeRect(BOX.x, BOX.y, BOX.w, BOX.h);

        ctx.save();
        ctx.textAlign = 'center';
        ctx.fillStyle = gold;
        ctx.font = 'bold 10px monospace';
        drawText(ctx, this.menu.title, 160, BOX.y + 15);
        ctx.fillStyle = '#CCCCCC';
        ctx.font = '7px monospace';
        drawText(ctx, this.menu.note, 160, BOX.y + 29);

        this.menu.options.forEach((option, i) => {
            const r = this.buttonRect(i);
            const selected = i === this.index;
            ctx.fillStyle = selected ? '#00DB24' : '#222222';
            ctx.fillRect(r.x, r.y, r.w, r.h);
            ctx.strokeStyle = selected ? '#FFFFFF' : '#555555';
            ctx.strokeRect(r.x, r.y, r.w, r.h);
            ctx.fillStyle = selected ? '#000000' : '#CCCCCC';
            ctx.font = 'bold 8px monospace';
            drawText(ctx, option.label, r.x + Math.floor(r.w / 2), r.y + 14);
        });

        ctx.fillStyle = '#888888';
        ctx.font = '7px monospace';
        drawText(ctx,
            this.input?.isMobileMode()
                ? (view.thumbs ? 'TAP A CHOICE' : 'TAP A CHOICE OR USE < OK >')
                : 'LEFT/RIGHT + SPACE  |  ESC: BACK',
            160,
            BOX.y + BOX.h - 8
        );
        ctx.restore();
    }
}
