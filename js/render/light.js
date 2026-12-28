/**
 * Other light on things that are drawn, the way an ST does it: with another palette. Everything drawn inside
 * inLight() gets the colours of that light, whether it is painted box by box or copied from a stamp.
 */
import { painted, paintedWide } from './painted.js';
import { rgb } from './palette.js';

const clamp = (v) => Math.max(0, Math.min(7, Math.round(v)));
/** [r, g, b], 0 to 7 each, as it looks in that light. */
export const LIGHTS = {
    dusk: ([r, g, b]) => [r * 0.8, g * (g < 3 ? 0.7 : 0.77), b * 0.78],   // the lamps are for the stage; brown stays brown
    night: ([r, g, b]) => [r * 0.62, g * (g < 6 ? 0.48 : 0.52), b * 0.52 + (r + g + b > 3 ? 0.3 : 0)], // bluish, but nobody turns into a ghost
    lantern: ([r, g, b]) => [r * 0.86, g * 0.82, b * 0.72], // outside, a few coloured bulbs and one lamp
    shadow: ([r, g, b]) => (r + g + b ? [1, 1, 4] : [0, 0, 2]),              // somebody who is not there any more
    gold: ([r, g, b]) => [r + (r > 1 ? 0.6 : 0), g, b * 0.86],           // all lamps on
    // the lamps of the tent go down: one step, and another one. Dark brown must not turn into olive when it is rounded (and a 3 comes back from CSS as 2.99)
    low: ([r, g, b]) => [r * 0.86, g * (g < 2.9 ? 0.7 : 0.84), b * 0.88],
    lower: ([r, g, b]) => [r * 0.72, g * (g < 2.9 ? 0.45 : 0.68), b * 0.74 + (r + g + b > 3 ? 0.3 : 0)],
    hush: ([r, g, b]) => [r * 0.52, g * (g < 2.9 ? 0.4 : 0.5), b * 0.58 + (r + g + b ? 0.7 : 0)],
    beam: ([r, g, b]) => (r + g + b ? [r + 1, g + (r < 2.9 ? 0.4 : 0.7), b + 0.2] : [0, 0, 0]), // where a lamp points
    blue: ([r, g, b]) => (r + g + b ? [r * 0.5, g * 0.66, b * 0.75 + 2] : [0, 0, 0]),   // what the fire brigade has on its roof
    red: ([r, g, b]) => (r + g + b ? [r * 0.85 + 1.4, g * 0.6, b * 0.55] : [0, 0, 0]),
photo: ([r, g, b]) => { const v = (r * 0.3 + g * 0.5 + b * 0.2) / 7; return [1.1 + v * 3.6 + r * 0.16, 0.3 + v * 3.7 + g * 0.16, v * 2.2 + b * 0.16]; } // from the wall of the clubhouse, brown by now
};

/**
 * The fairground from midnight to sunrise in STEPS + 1 steps: `fair0` to `fair8` for what stands near the lamps,
 * `far0` to `far8` for what is further away. Between the stops below everything is mixed.
 */
export const STEPS = 8;
const DAWN = { // when (0 to 1), how much is left of r, g and b, and what the sky adds
    fair: [[0, [0.84, 0.76, 0.74], [0, 0, 0.2]], [0.45, [0.82, 0.76, 0.8], [0, 0, 0.35]], [0.75, [0.95, 0.78, 0.86], [0.2, 0, 0.2]], [1, [1, 0.94, 0.84], [0.3, 0.1, 0]]],
    far: [[0, [0.36, 0.34, 0.5], [0, 0.1, 1.1]], [0.45, [0.42, 0.4, 0.58], [0.3, 0.2, 1.4]], [0.75, [0.72, 0.5, 0.62], [0.8, 0.4, 1.1]], [1, [0.92, 0.76, 0.7], [0.7, 0.5, 0.6]]]
};
for (const [name, stops] of Object.entries(DAWN)) {
    for (let step = 0; step <= STEPS; step++) {
        const at = step / STEPS;
        const next = Math.max(1, stops.findIndex(([when]) => when >= at));
        const [[from, much, more], [to, much1, more1]] = [stops[next - 1], stops[next]];
        const p = (at - from) / (to - from);
        const mix = (a, b, i) => a[i] + (b[i] - a[i]) * p;
        LIGHTS[`${name}${step}`] = (colour) => (colour[0] + colour[1] + colour[2] ? colour.map((c, i) => c * mix(much, much1, i) + mix(more, more1, i)) : colour);
    }
}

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

/** paintedWide() in whatever light it is just now: one picture for each. */
export function litWide(height, paint) {
    const pictures = new Map();
    return (target, y = 0) => {
        const name = light;
        if (!pictures.has(name)) pictures.set(name, paintedWide(height, (ctx, from, to) => inLight(ctx, name, () => paint(ctx, from, to))));
        pictures.get(name)(target, y);
    };
}

/**
 * A lamp: draws once more, in the light `name`, but only inside a cone from (x, top), `narrow` to each side, down to
 * (to, bottom), `wide` to each side. There is no veil over anything: it is the same picture in other colours.
 */
export function inCone(ctx, { x, top, narrow = 6, to = x, bottom, wide }, name, draw) {
    ctx.save();
    ctx.beginPath();
    for (let y = top; y < bottom; y++) {
        const [from, half] = coneAt({ x, top, narrow, to, bottom, wide }, y);
        ctx.rect(from - half + (y % 2), y, (half - (y % 2)) * 2, 1); // a rough edge, as with everything that is made of dots
    }
    ctx.clip();
    inLight(ctx, name, draw);
    ctx.restore();
}
/** [middle, half width] of the cone in row y. */
export function coneAt({ x, top, narrow = 6, to = x, bottom, wide }, y) {
    const p = (y - top) / (bottom - top);
    return [Math.round(x + (to - x) * p), Math.round(narrow + (wide - narrow) * p)];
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
