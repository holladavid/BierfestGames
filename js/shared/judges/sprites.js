// The judges' pictures as canvases, drawn once per pose and then kept.

import { occasion, poured } from '../../render/occasion.js';
import { colorOf, H, nameOf, W } from './pixels.js';
import { drawClara } from './clara.js';
import { drawDieter } from './dieter.js';
import { drawSvetlana } from './svetlana.js';

export const DRAW = { clara: drawClara, dieter: drawDieter, svetlana: drawSvetlana };

// far more than one judging needs; a full cache is simply started again
const LIMIT = 800;
const cache = new Map();

// the palette as ready made RGBA words, in the byte order of this machine: one for every day, and one for that of the children
const inksOf = {};

function palette() {
    const day = occasion.kids ? 'kids' : 'beer';
    if (inksOf[day]) return inksOf[day];
    const inks = new Uint32Array(64);
    inksOf[day] = inks;
    const bytes = new Uint8Array(inks.buffer);
    for (let slot = 1; colorOf(slot); slot++) {
        const [r, g, b] = nameOf(slot).startsWith('beer') ? poured(colorOf(slot)) : colorOf(slot);
        bytes.set([Math.round((r / 7) * 255), Math.round((g / 7) * 255), Math.round((b / 7) * 255), 255], slot * 4);
    }
    return inks;
}

function toCanvas(picture) {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(W, H);
    const words = new Uint32Array(image.data.buffer);
    const colors = palette();
    for (let i = 0; i < picture.length; i++) words[i] = colors[picture[i]];
    ctx.putImageData(image, 0, 0);
    return canvas;
}

/** @returns {{back: HTMLCanvasElement, front: HTMLCanvasElement, card: {x: number, y: number}|null}} */
export function judgeSprite(id, pose) {
    const key = `${id}${JSON.stringify(pose)}${occasion.kids && id === 'dieter' ? ' kids' : ''}`; // he is the one with the Mass
    let sprite = cache.get(key);
    if (!sprite) {
        const { back, front, card } = DRAW[id](pose);
        sprite = { back: toCanvas(back), front: toCanvas(front), card };
        if (cache.size >= LIMIT) cache.clear();
        cache.set(key, sprite);
    }
    return sprite;
}
