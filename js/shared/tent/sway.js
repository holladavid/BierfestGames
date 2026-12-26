const BEATS_PER_BAR = 3; // waltz

/** How far somebody leans: reaches one side on every downbeat, the other side on the next. */
export function swayOffset(beat, amplitude, phase = 0) {
    return Math.round(amplitude * Math.cos((Math.PI * beat) / BEATS_PER_BAR + phase)) || 0;
}
