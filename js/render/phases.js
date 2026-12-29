/**
 * Nothing in the game moves more smoothly than somebody could have drawn it: twelve pictures a second.
 * This is the moment as the sprites of the time saw it, in seconds.
 */
export const drawn = (seconds, pictures = 12) => Math.floor(seconds * pictures + 1e-6) / pictures;
