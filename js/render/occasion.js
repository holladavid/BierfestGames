/**
 * What kind of day it is in the village. On most of them there is beer in the mugs; on the children's day it is red
 * raspberry pop, and people mind their language. Everything that is painted once and kept (painted.js, plate.js) is painted
 * again when the day changes, and every text goes past here on its way to the screen (PixelFont.js).
 *
 * Who decides about it is shared/kids/day.js.
 */
export const occasion = {
    kids: false,
    say: null       // (text) => what is said instead, or null: as it is
};

/** What is said of it on such a day. drawText() does this by itself; whoever wraps a line or says it letter by letter has to ask first. */
export const spoken = (text) => (occasion.say ? occasion.say(String(text)) : String(text));

/** From the light on the glass to the shade at its rim: the gold of the beer by how much green there is in it, and the red instead. */
const RASPBERRY = [[4, 0, 1], [4, 0, 1], [4, 0, 1], [4, 0, 1], [5, 0, 2], [6, 1, 2], [7, 2, 3], [7, 5, 5]];
const raspberry = (g) => RASPBERRY[Math.max(0, Math.min(7, Math.round(g)))];
const CSS = /^rgb\((\d+)[ ,]+(\d+)[ ,]+(\d+)\)$/;

/**
 * The colour of something to drink: [r, g, b] of 0 to 7, or a CSS colour. Beer is as it was drawn, and on the children's day
 * it is raspberry. Only for what is in a mug: gold stays gold.
 */
export function poured(colour) {
    if (!occasion.kids) return colour;
    if (Array.isArray(colour)) return raspberry(colour[1]);
    const parts = CSS.exec(colour);
    if (!parts) return colour;
    const [r, g, b] = raspberry((Number(parts[2]) / 255) * 7).map((v) => Math.round((v / 7) * 255));
    return `rgb(${r}, ${g}, ${b})`;
}

const red = new WeakMap();
/** The same for the colours of a stamp: `keys` are those of the drink. Always the same object, as stamps want it. */
export function pouredSet(colours, keys) {
    if (!occasion.kids) return colours;
    if (!red.has(colours)) red.set(colours, { ...colours, ...Object.fromEntries([...keys].map((key) => [key, poured(colours[key])])) });
    return red.get(colours);
}
