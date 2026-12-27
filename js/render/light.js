/**
 * Other light on things that are drawn, the way an ST does it: with another palette. Everything drawn inside
 * inLight() gets the colours of that light, whether it is painted box by box or copied from a stamp.
 */
import { painted } from './painted.js';
import { rgb } from './palette.js';

const clamp = (v) => Math.max(0, Math.min(7, Math.round(v)));
/** [r, g, b], 0 to 7 each, as it looks in that light. */
export const LIGHTS = {
    dusk: ([r, g, b]) => [r * 0.8, g * (g < 3 ? 0.7 : 0.77), b * 0.78],   // the lamps are for the stage; brown stays brown
    night: ([r, g, b]) => [r * 0.62, g * (g < 6 ? 0.48 : 0.52), b * 0.52 + (r + g + b > 3 ? 0.3 : 0)], // bluish, but nobody turns into a ghost
    lantern: ([r, g, b]) => [r * 0.86, g * 0.82, b * 0.72], // outside, a few coloured bulbs and one lamp
    gold: ([r, g, b]) => [r + (r > 1 ? 0.6 : 0), g, b * 0.86]            // all lamps on
};

let light = null;
const known = new Map();

/** Which light it is just now: a key of LIGHTS, or null. */
export const lightNow = () => light;

/** An array of 0 to 7 in this light. */
export const lit = (colour, name = light) => (name ? LIGHTS[name](colour).map(clamp) : colour);

/** A CSS colour in this light; anything that is not one (a pattern) stays what it is. */
export function litStyle(style, name = light) {
    if (!name || typeof style !== 'string') return style;
    const key = `${name}${style}`;
    if (!known.has(key)) known.set(key, dye(style, name));
    return known.get(key);
}
function dye(style, name) {
    const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(style);
    const parts = hex ? hex.slice(1).map((v) => parseInt(v, 16)) : /^rgb\((\d+)[ ,]+(\d+)[ ,]+(\d+)\)$/.exec(style)?.slice(1).map(Number);
    return parts ? rgb(lit(parts.map((v) => (v / 255) * 7), name)) : style;
}

const dyed = new WeakMap(); // the colours of a stamp -> by light
/** The same for a whole set of colours, always the same object for the same light. */
export function litSet(colours, name = light) {
    if (!name) return colours;
    if (!dyed.has(colours)) dyed.set(colours, {});
    return (dyed.get(colours)[name] ??= Object.fromEntries(Object.entries(colours).map(([key, colour]) => [key, litStyle(colour, name)])));
}

const caught = new WeakSet(); // contexts whose fillStyle goes through here just now
/** Draws in the light `name`; null: as it is. */
export function inLight(ctx, name, draw) {
    if (!name) return draw();
    const before = light;
    light = name;
    if (caught.has(ctx)) {
        try { return draw(); } finally { light = before; }
    }
    const own = Object.getOwnPropertyDescriptor(ctx, 'fillStyle'); // only the contexts of the tests have one
    const real = own ? null : Object.getOwnPropertyDescriptor(Object.getPrototypeOf(ctx), 'fillStyle');
    let value = ctx.fillStyle;
    caught.add(ctx);
    Object.defineProperty(ctx, 'fillStyle', {
        configurable: true, enumerable: true,
        get: () => (real ? value : litStyle(value)),
        set: (style) => {
            value = style;
            real?.set.call(ctx, litStyle(style));
        }
    });
    try {
        return draw();
    } finally {
        light = before;
        caught.delete(ctx);
        delete ctx.fillStyle;
        if (own) Object.defineProperty(ctx, 'fillStyle', own);
    }
}

/** painted() for something that is seen in more than one light: one picture for each, made when it is needed. */
export function litPainted(width, height, paint) {
    const pictures = new Map();
    return () => {
        const name = light;
        if (!pictures.has(name)) pictures.set(name, painted(width, height, (ctx) => inLight(ctx, name, () => paint(ctx))));
        return pictures.get(name)();
    };
}
