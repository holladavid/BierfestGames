// Sounds of a body at work that more than one event needs.

/** `volume` 0.05 to 0.15. Phone speakers drop the kick, so each beat also gets a mid-range knock. */
export function playHeartbeat(synth, volume = 0.12) {
    if (!synth) return;
    synth.resume();
    if (!synth.ctx) return;
    const now = synth.ctx.currentTime;
    [[0, 95, 0.09, volume], [0.14, 85, 0.07, volume * 0.65]].forEach(([delay, freq, length, level]) => {
        synth.playDrum(freq, now + delay, length, level * 1.8, null, 'kick');
        synth.playNoise(now + delay, 0.04, level * 2.2, null, 750, 'bandpass', 2);
    });
}
