/** Sounds every event shares. */
export function playCountdownBeep(synth, isGo) {
    if (!synth) return;
    synth.resume();
    if (!synth.ctx) return;
    const now = synth.ctx.currentTime;
    if (isGo) {
        synth.playTone(880, now, 0.25, 0.26, 0, 'trumpet');
        synth.playTone(1174, now + 0.03, 0.22, 0.16, 0, 'lead');
    } else {
        synth.playTone(440, now, 0.10, 0.70, 0, 'lead');
    }
}
