/**
 * A picture the way an ST keeps one: a number for every pixel, and beside it the palette. Painted once, and when
 * the light changes only the palette is mixed again. So a whole village can go from midnight to sunrise in small
 * steps without anybody painting it twice.
 *
 *   const barn = plate(120, 80, (ctx) => { box(ctx, [6, 1, 0], ...); ctx.lamp(() => box(ctx, [7, 6, 2], ...)); });
 *   ctx.drawImage(barn('fair3'), x, y);     // a light of render/light.js, or null: as it was painted
 *
 * `ctx` only knows boxes (fillStyle, fillRect, translate): enough for woodwork.js and drawText(). What is painted
 * inside lamp() shines by itself, so no light of the world changes it.
 */
import { litStyle } from './light.js';
import { occasion } from './occasion.js';

const RGB = /^rgb\((\d+)[ ,]+(\d+)[ ,]+(\d+)\)$/;
const HEX = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;

/** 0xAABBGGRR, as the bytes of a picture want it. */
function wordOf(style) {
    const hex = HEX.exec(style);
    const [r, g, b] = hex ? hex.slice(1).map((v) => parseInt(v, 16)) : (RGB.exec(style)?.slice(1).map(Number) ?? [255, 0, 255]);
    return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

/** Notes down what is painted. */
export class Tracing {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.pixels = new Uint8Array(width * height); // 0: nothing there
        this.colours = [null];   // { style, shines }
        this.known = new Map();
        this.shines = false;
        this.x = 0;
        this.y = 0;
        this.stack = [];
        this.font = '';
        this.textAlign = 'left';
        this.fillStyle = '#000000';
    }

    /** Whatever `paint` paints is a lamp, or what a lamp shines on. */
    lamp(paint) {
        const before = this.shines;
        this.shines = true;
        paint();
        this.shines = before;
    }

    save() { this.stack.push([this.x, this.y]); }
    restore() { [this.x, this.y] = this.stack.pop(); }
    translate(x, y) {
        this.x += x;
        this.y += y;
    }

    get slot() {
        const key = `${this.fillStyle}${this.shines ? '*' : ''}`;
        let slot = this.known.get(key);
        if (slot === undefined) {
            slot = this.colours.length;
            if (slot > 255) throw new Error('more than 255 colours: the ST has 16');
            this.colours.push({ style: this.fillStyle, shines: this.shines });
            this.known.set(key, slot);
        }
        return slot;
    }

    fillRect(x, y, w, h) { this.put(x, y, w, h, this.slot); }

    /** Takes away again what is there: a hole to look through. */
    clearRect(x, y, w, h) { this.put(x, y, w, h, 0); }

    put(x, y, w, h, slot) {
        const [x0, y0] = [Math.max(0, x + this.x), Math.max(0, y + this.y)];
        const [x1, y1] = [Math.min(this.width, x + this.x + w), Math.min(this.height, y + this.y + h)];
        if (x1 <= x0) return;
        for (let row = y0; row < y1; row++) this.pixels.fill(slot, row * this.width + x0, row * this.width + x1);
    }
}

/**
 * @param {(ctx: Tracing) => void} paint
 * @param {(style: string, light: string) => string} [mix] another way to look up a colour: for names instead of colours
 * @returns {(light?: string|null) => HTMLCanvasElement}
 */
export function plate(width, height, paint, mix = litStyle) {
    let sheet = null;
    let last;
    let kids = false;
    return (light = null) => {
        if (kids !== occasion.kids) sheet = null; // other things are written on it, and other things are in the glasses
        kids = occasion.kids;
        if (sheet && last === light) return sheet.canvas;
        if (!sheet) {
            const tracing = new Tracing(width, height);
            paint(tracing);
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            const data = ctx.createImageData(width, height);
            sheet = { canvas, ctx, data, words: new Uint32Array(data.data.buffer), tracing };
        }
        last = light;
        const { tracing: { pixels, colours }, words } = sheet;
        const palette = colours.map((colour) => (colour ? wordOf(colour.shines ? colour.style : mix(colour.style, light)) : 0));
        for (let i = 0; i < pixels.length; i++) words[i] = palette[pixels[i]];
        sheet.ctx.putImageData(sheet.data, 0, 0);
        return sheet.canvas;
    };
}
