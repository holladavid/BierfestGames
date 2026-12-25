/**
 * How much of the scene can be seen. The stage is always 320 pixels wide, x 0 to 319, and
 * everything that matters happens there. A screen that is wider than 16:10 shows `wing`
 * pixels more on either side: x from `left` (below 0) to `right`.
 *
 * AtariRenderer sets it; whoever paints a background reads it.
 */
export const STAGE = { width: 320, height: 200 };
export const MAX_WING = 110;   // enough for a 20:9 phone with the browser's bar in the way
const BUTTON_ROOM = 28;        // from the edge to the middle of a barrel, caption and all

export const view = {
    wing: 0,
    edge: 0,        // pixels at either side that a camera or a round corner may hide
    thumbs: false,  // a phone held sideways: everything is pressed in the picture itself
    title: 8,       // where the headline starts: right of the PAUSE button, if that is in the way
    info: 320,      // where the right part of the header has to end: left of SOUND, the same way
    get left() { return 0 - this.wing; },
    get right() { return STAGE.width + this.wing; },
    get width() { return STAGE.width + 2 * this.wing; },
    /**
     * The middle of the barrels A and B. On a phone they go as far out as they fit, but never
     * under the camera; on a wide monitor they stay close enough to be seen while playing.
     */
    get buttons() {
        const out = this.left + this.edge + BUTTON_ROOM;
        const a = this.wing ? Math.min(50, this.thumbs ? out : Math.max(11, out)) : 50;
        return { a, b: STAGE.width - a };
    }
};

/** Pixels to spare on each side when the stage fills the height of a box of that size. */
export function wingFor(width, height) {
    if (!(width > 0 && height > 0)) return 0;
    const spare = Math.floor((width / height) * STAGE.height - STAGE.width);
    return Math.max(0, Math.min(MAX_WING, spare >> 1));
}
