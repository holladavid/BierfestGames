import { shout } from '../tent/tentSounds.js';

/** "Hau!" from the left, "Ruck!" from the right: `power` 0..1 is how hard that side pulls. */
export function playHeave(synth, side, power = 1) {
    const volume = 0.08 + power * 0.09;
    if (side === 0) shout(synth, 0, { pitch: 233, to: 262, length: 0.17, volume, vowel: 'a', pan: -0.55 });
    else shout(synth, 0, { pitch: 175, to: 147, length: 0.17, volume, vowel: 'u', pan: 0.55 });
    if (!synth?.ctx) return;
    synth.playNoise(synth.ctx.currentTime, 0.09, 0.05 + power * 0.05, null, 520, 'bandpass', 5, side ? 0.4 : -0.4); // the rope
}

/** One team sits, the other lies. */
export function playTumble(synth, points) {
    if (points > 0) shout(synth, 0.05, { pitch: 294, to: 330, length: 0.4, volume: 0.16, vowel: 'e', pan: -0.4 });
    else shout(synth, 0.05, { pitch: 165, to: 110, length: 0.6, volume: 0.18, vowel: 'u', pan: 0.4 });
    if (!synth?.ctx) return;
    synth.resume();
    const now = synth.ctx.currentTime;
    for (let i = 0; i < 5; i++) synth.playDrum(150 - i * 12, now + i * 0.05, 0.12, 0.26, null, 'drum');
}

/** The tent leans on the puck. */
export function playShove(synth, points) {
    shout(synth, 0, points > 0
        ? { pitch: 262, to: 392, length: 0.2, volume: 0.17, vowel: 'e' }
        : { pitch: 220, to: 123, length: 0.24, volume: 0.2, vowel: 'u' });
}
