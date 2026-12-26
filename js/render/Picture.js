/**
 * A small picture painted pixel by pixel in 9-bit colours, without a canvas: the same code
 * runs under `node --test`. Colours are [r, g, b] with 0 to 7 each; null is see-through.
 */
import { rgb } from './palette.js';

export default class Picture {
    constructor(width, height, colour = null) {
        this.width = width;
        this.height = height;
        this.pixels = Array(width * height).fill(colour);
    }

    get(x, y) {
        return x < 0 || y < 0 || x >= this.width || y >= this.height ? null : this.pixels[y * this.width + x];
    }

    set(x, y, colour) {
        const [px, py] = [Math.round(x), Math.round(y)];
        if (px >= 0 && py >= 0 && px < this.width && py < this.height) this.pixels[py * this.width + px] = colour;
        return this;
    }

    rect(x, y, w, h, colour) {
        for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) this.set(x + dx, y + dy, colour);
        return this;
    }

    ellipse(cx, cy, rx, ry, colour) {
        for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
            for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
                if (((x - cx) / (rx + 0.3)) ** 2 + ((y - cy) / (ry + 0.3)) ** 2 <= 1) this.set(x, y, colour);
            }
        }
        return this;
    }

    line(x0, y0, x1, y1, colour, thick = 1) {
        const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
        for (let i = 0; i <= steps; i++) {
            this.rect(Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), thick, thick, colour);
        }
        return this;
    }

    /** One string per row, one letter per pixel; `colours` names them, '.' stays as it is. */
    stamp(rows, x, y, colours, flip = false) {
        rows.forEach((row, dy) => [...row].forEach((letter, dx) => {
            if (letter !== '.') this.set(x + (flip ? row.length - 1 - dx : dx), y + dy, colours[letter]);
        }));
        return this;
    }

    /** Puts another picture on top, with a rim round it unless `rim` is null. */
    paste(picture, x = 0, y = 0, rim = [0, 0, 0]) {
        const each = (visit) => picture.pixels.forEach((colour, i) => {
            if (colour) visit(x + (i % picture.width), y + Math.floor(i / picture.width), colour);
        });
        if (rim) each((px, py) => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => this.set(px + dx, py + dy, rim)));
        each((px, py, colour) => this.set(px, py, colour));
        return this;
    }

    toCanvas() {
        const canvas = document.createElement('canvas');
        canvas.width = this.width;
        canvas.height = this.height;
        const ctx = canvas.getContext('2d');
        for (let y = 0; y < this.height; y++) {
            for (let x = 0, end; x < this.width; x = end) { // pixels of one colour in one go
                const colour = this.get(x, y);
                for (end = x + 1; end < this.width && this.get(end, y) === colour;) end++;
                if (!colour) continue;
                ctx.fillStyle = rgb(colour);
                ctx.fillRect(x, y, end - x, 1);
            }
        }
        return canvas;
    }
}
