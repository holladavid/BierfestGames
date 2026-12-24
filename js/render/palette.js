/** Atari ST 9-bit colour [r, g, b], 0-7 per channel, as a CSS colour. */
export const rgb = ([r, g, b]) =>
    `rgb(${Math.round((r / 7) * 255)}, ${Math.round((g / 7) * 255)}, ${Math.round((b / 7) * 255)})`;
