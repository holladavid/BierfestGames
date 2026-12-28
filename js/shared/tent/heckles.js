/**
 * What is called out from the tables while nothing happens on the stage. Up to 22 letters: that
 * is what the bubble holds (tests/inn.test.mjs).
 */
import { shout } from './tentSounds.js';

export const HECKLES = [
    'GRANDMA IS FASTER!', 'IS THAT SEAT TAKEN?', 'WHO ORDERED THE FISH?', 'TWO MORE, PLEASE!', 'WHERE IS MY SHOE?', 'THAT IS MY BEER!',
    'IS IT MONDAY YET?', 'MORE RADISH!', 'WAKE ME AT EIGHT.', 'SIT DOWN IN FRONT!', 'WHOSE GOAT IS THIS?', 'I KNOW HIS MOTHER!',
    'PASS THE MUSTARD!', 'MOVE UP A BIT!', 'WHO IS PAYING?', 'LOUDER, TUBA!', 'THAT WAS THE DOG.', 'I CAN DO THAT, TOO!',
    'MIND THE HEN!', 'IN MY DAY: 2 LITRES', 'WHAT DID HE SAY?', 'HE CANNOT HEAR YOU.',
    'WHERE IS THAT BUS?', 'SIT DOWN WITH US!',
    'USE THE OTHER ONE!', 'WASH THAT FINGER!'
];

/** Somebody with a full mouth. */
export function playHeckle(synth, text) {
    const syllables = Math.min(6, Math.max(2, Math.round(text.length / 4)));
    for (let i = 0; i < syllables; i++) {
        shout(synth, i * 0.12, { pitch: 150 + ((text.charCodeAt(i) * 7) % 60), length: 0.08, volume: 0.055, vowel: 'aoeu'[(text.charCodeAt(i * 2) || 0) % 4], pan: -0.5 });
    }
}
