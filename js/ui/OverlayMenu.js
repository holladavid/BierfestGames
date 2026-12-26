import { rgb } from '../render/palette.js';
import { drawText } from '../render/PixelFont.js';
import { view } from '../render/view.js';
import { board } from '../shared/Hud.js';
import { callerHeight, drawCaller } from '../shared/inn/callers.js';
import { HEADER, box as fill, chalkDust, drawNight, drawSign } from '../render/woodwork.js';

/**
 * Modal dialog on top of the current screen: pause menu and confirmations. A slate on two ropes,
 * and somebody who looks over its edge and has an opinion.
 * A / B move, START picks, Esc cancels, or tap an option directly.
 */
const BOX = { x: 20, w: 280, h: 84 };
const BUTTON = { y: 39, h: 22, gap: 6, pad: 8 }; // y from the top of the box
const NOTE = 10; // what a line below the title takes; a body without one moves up into it

export default class OverlayMenu {
    constructor(renderer, synth, input) {
        this.renderer = renderer;
        this.synth = synth;
        this.input = input;
        this.menu = null;
        this.index = 0;
        this.lock = 0;
        this.time = 0;
    }

    get isOpen() { return this.menu !== null; }

    /**
     * @param {object} menu
     * @param {string} menu.title
     * @param {string} [menu.note] one line below the title
     * @param {{label: string, run: Function, bad?: boolean}[]} menu.options first one is preselected;
     *     `bad` ones cost somebody something
     * @param {{who: 'host'|'house', says: string}} [menu.caller]
     * @param {{h: number, draw: Function}} [menu.body] more than one line: `draw(ctx, x, y)` has the
     *     width of the box and `h` pixels, and the box grows by them
     * @param {Function} [menu.onCancel]
     */
    open({ title, note = '', options, body = null, caller = null, onCancel = null }) {
        this.menu = { title, note, options, body, caller, onCancel };
        this.time = 0;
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
        this.time += dt;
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

    /** What the body adds to the height. */
    get more() {
        const { body, note } = this.menu;
        return body ? body.h - (note ? 0 : NOTE) : 0;
    }

    /** In the middle of the picture, whatever its height. */
    get box() {
        const h = BOX.h + this.more;
        return { ...BOX, y: Math.round((200 - h) / 2), h };
    }

    buttonRect(index) {
        const { x, y } = this.box;
        const count = this.menu.options.length;
        const w = Math.floor((BOX.w - 2 * BUTTON.pad - (count - 1) * BUTTON.gap) / count);
        const top = y + BUTTON.y + this.more;
        return { x: x + BUTTON.pad + index * (w + BUTTON.gap), y: top, w, h: BUTTON.h };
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
            else if (this.menu.options.length === 1) this.select(0); // nothing to choose: any tap will do
        }
        return true;
    }

    render() {
        if (!this.menu) return;
        const { ctx } = this.renderer;
        const { box } = this;
        const { title, note, body, options, caller } = this.menu;

        drawNight(ctx);
        for (const x of [box.x + 34, box.x + box.w - 36]) { // it hangs from the beam
            for (let y = HEADER - 2; y < box.y; y++) fill(ctx, y % 3 ? [6, 5, 3] : [4, 3, 1], x + (Math.floor(y / 3) % 2), y, 2, 1);
        }
        if (caller && box.y - HEADER >= callerHeight(caller.who)) drawCaller(ctx, caller, box.x + 46, box.y, this.time);
        board(ctx, box.x + 4, box.y + 4, box.w - 8, box.h - 8);
        chalkDust(ctx, box.x + 4, box.y + 4, box.w - 8, box.h - 8);

        ctx.save();
        ctx.textAlign = 'center';
        ctx.fillStyle = rgb([7, 6, 1]);
        ctx.font = 'bold 10px monospace';
        drawText(ctx, title, 160, box.y + 17);
        ctx.fillStyle = rgb([6, 6, 6]);
        ctx.font = '7px monospace';
        if (note) drawText(ctx, note, 160, box.y + 30, box.w - 16);
        if (body) {
            ctx.save();
            body.draw(ctx, box.x, box.y + 34 - (note ? 0 : NOTE));
            ctx.restore();
        }

        options.forEach((option, i) => {
            const kind = option.bad ? 'bad' : i === 0 ? 'go' : 'plain';
            drawSign(ctx, this.buttonRect(i), option.label, { kind, hot: i === this.index, font: 'bold 8px monospace', base: 15 });
        });

        ctx.fillStyle = rgb([4, 4, 4]);
        ctx.font = '7px monospace';
        drawText(ctx,
            this.input?.isMobileMode()
                ? (options.length === 1 ? 'TAP ANYWHERE' : view.thumbs ? 'TAP A CHOICE' : 'TAP A CHOICE OR USE < OK >')
                : 'LEFT/RIGHT + SPACE  |  ESC: BACK',
            160,
            box.y + box.h - 8
        );
        ctx.restore();
    }
}
