// Everything Chug Siphon makes you hear, synthesised on the spot.

const GULP_SCALE = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25];

export function playGulp(synth, combo, isPerfect) {
    if (!synth) return;
    synth.resume();
    if (!synth.ctx) return;
    const now = synth.ctx.currentTime;
    const note = GULP_SCALE[Math.min(GULP_SCALE.length - 1, Math.floor(combo / 2))];
    // The bass is the "glug"; the pluck an octave up is what a phone speaker can play.
    synth.playTone(note * 0.7, now, 0.06, isPerfect ? 0.20 : 0.24, 0, 'bass');
    synth.playTone(note * 2, now + 0.015, 0.07, isPerfect ? 0.30 : 0.24, 0, 'pluck', null, 0, { echo: 0, pan: 0 });
    if (isPerfect) {
        synth.playTone(note, now + 0.02, 0.09, 0.30, 0, 'marimba');
        synth.playTone(note * 1.5, now + 0.04, 0.07, 0.20, 0, 'whistle');
    }
}

export function playReadyTick(synth) {
    if (!synth) return;
    synth.resume();
    if (!synth.ctx) return;
    const now = synth.ctx.currentTime;
    // "You may tap again": the most important sound of the run, so short, high and loud.
    synth.playTone(1568, now, 0.045, 0.70, 0, 'lead', null, 0, { echo: 0 });
}

export function playBubble(synth) {
    if (!synth) return;
    synth.resume();
    if (!synth.ctx) return;
    const now = synth.ctx.currentTime;
    synth.playTone(250, now, 0.06, 0.20, 0, 'marimba');
    synth.playTone(360, now + 0.07, 0.06, 0.22, 0, 'marimba');
    synth.playTone(490, now + 0.14, 0.08, 0.24, 0, 'marimba');
}

export function playHeartbeat(synth, vol = 0.12) {
    if (!synth) return;
    synth.resume();
    if (!synth.ctx) return;
    const now = synth.ctx.currentTime;
    // Phone speakers drop the kick, so each beat also gets a mid-range knock.
    [[0, 95, 0.09, vol], [0.14, 85, 0.07, vol * 0.65]].forEach(([delay, freq, length, level]) => {
        synth.playDrum(freq, now + delay, length, level * 1.8, null, 'kick');
        synth.playNoise(now + delay, 0.04, level * 2.2, null, 750, 'bandpass', 2);
    });
}

export function playChoke(synth) {
    if (!synth) return;
    synth.resume();
    if (!synth.ctx) return;
    const now = synth.ctx.currentTime;
    synth.playTone(160, now, 0.14, 0.26, 0, 'lead');
    synth.playTone(110, now + 0.10, 0.20, 0.26, 0, 'lead');
    synth.playNoise(now, 0.28, 0.20, null, 1400, 'bandpass');
}

// The tricks. A phone speaker plays little below 400 Hz, so even the fart needs its
// rasp higher up.

export function playFart(synth) {
    if (!synth) return;
    synth.resume();
    if (!synth.ctx) return;
    const now = synth.ctx.currentTime;
    for (let i = 0; i < 13; i++) {
        const freq = 112 - i * 3 + (i % 2) * 34;
        synth.playTone(freq, now + i * 0.034, 0.03, 0.30, 0, 'lead', null, 0, { echo: 0 });
    }
    synth.playNoise(now, 0.46, 0.24, null, 720, 'bandpass', 1.6);
}

export function playYodel(synth) {
    if (!synth) return;
    synth.resume();
    if (!synth.ctx) return;
    const now = synth.ctx.currentTime;
    // chest voice, head voice, chest voice...
    [[392, 0], [659.25, 0.1], [523.25, 0.2], [783.99, 0.3], [659.25, 0.42], [1046.5, 0.54]]
        .forEach(([freq, delay], i) => {
            synth.playTone(freq, now + delay, i === 5 ? 0.34 : 0.09, 0.21, 0, 'whistle');
            synth.playTone(freq / 2, now + delay, 0.08, 0.12, 0, 'brass');
        });
}

export function playSnore(synth) {
    if (!synth) return;
    synth.resume();
    if (!synth.ctx) return;
    const now = synth.ctx.currentTime;
    for (let i = 0; i < 8; i++) { // the snore rattles...
        synth.playNoise(now + i * 0.06, 0.055, 0.26, null, 560, 'bandpass', 3);
        synth.playTone(74 + i * 3, now + i * 0.06, 0.04, 0.22, 0, 'lead', null, 0, { echo: 0 });
    }
    synth.playTone(880, now + 0.66, 0.1, 0.18, 0, 'whistle'); // ...and whistles
    synth.playTone(660, now + 0.76, 0.18, 0.18, 0, 'whistle');
}

export function playAngel(synth) {
    if (!synth) return;
    synth.resume();
    if (!synth.ctx) return;
    const now = synth.ctx.currentTime;
    [1046.5, 1318.5, 1568, 2093].forEach((freq, i) => {
        synth.playTone(freq, now + i * 0.07, 0.28, 0.13, 0, 'marimba');
    });
}

export function playBellyRumble(synth) {
    if (!synth) return;
    synth.resume();
    if (!synth.ctx) return;
    const now = synth.ctx.currentTime;
    synth.playTone(88, now, 0.28, 0.22, 0, 'bass', null, 0.8);
}

export function playMegaBurp(synth) {
    if (!synth) return;
    synth.resume();
    if (!synth.ctx) return;

    const ctx = synth.ctx;
    const now = ctx.currentTime;
    const dest = synth.masterInput || synth.masterGain || ctx.destination;

    // 1. Authentic guttural "Elk-Roar" Burp (0.00 -> 0.56s)
    const voice = ctx.createOscillator();
    voice.type = 'sawtooth';
    voice.frequency.setValueAtTime(142, now);
    voice.frequency.exponentialRampToValueAtTime(82, now + 0.22);
    voice.frequency.exponentialRampToValueAtTime(56, now + 0.54);

    const rattle = ctx.createOscillator();
    rattle.type = 'triangle';
    rattle.frequency.setValueAtTime(34, now);
    rattle.frequency.linearRampToValueAtTime(24, now + 0.52);
    const rattleGain = ctx.createGain();
    rattleGain.gain.setValueAtTime(26, now);
    rattleGain.gain.linearRampToValueAtTime(16, now + 0.50);
    rattle.connect(rattleGain);
    rattleGain.connect(voice.frequency);

    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.Q.setValueAtTime(5.2, now);
    formant.frequency.setValueAtTime(340, now);
    formant.frequency.linearRampToValueAtTime(640, now + 0.16);
    formant.frequency.exponentialRampToValueAtTime(250, now + 0.54);

    const burpEnv = ctx.createGain();
    burpEnv.gain.setValueAtTime(0.001, now);
    burpEnv.gain.linearRampToValueAtTime(0.55, now + 0.045);
    burpEnv.gain.setValueAtTime(0.46, now + 0.30);
    burpEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.56);

    const sub = ctx.createOscillator();
    sub.type = 'square';
    sub.frequency.setValueAtTime(71, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.50);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.18, now);
    sub.connect(subGain);
    subGain.connect(formant);

    voice.connect(formant);
    formant.connect(burpEnv);
    burpEnv.connect(dest);

    voice.onended = () => {
        [voice, sub, rattle, rattleGain, subGain, formant, burpEnv].forEach(n => {
            try { n.disconnect(); } catch (_) {}
        });
    };

    voice.start(now);
    sub.start(now);
    rattle.start(now);
    voice.stop(now + 0.58);
    sub.stop(now + 0.56);
    rattle.stop(now + 0.58);

    synth.playNoise(now + 0.02, 0.50, 0.18, dest, 520, 'bandpass', 2.2);

    // 2. Relieved joyful C-major victory jingle (0.68 -> 2.31s)
    const t = now + 0.68;
    synth.playTone(392.00, t + 0.00, 0.10, 0.18, 0, 'trumpet');
    synth.playTone(523.25, t + 0.11, 0.10, 0.20, 0, 'trumpet');
    synth.playTone(659.25, t + 0.22, 0.10, 0.20, 0, 'trumpet');

    synth.playTone(783.99, t + 0.33, 0.22, 0.24, 0, 'trumpet');
    synth.playTone(261.63, t + 0.33, 0.22, 0.18, 0, 'bass');
    synth.playDrum(110,    t + 0.33, 0.12, 0.20, null, 'kick');
    synth.playDrum(260,    t + 0.33, 0.08, 0.14, null, 'clap');

    synth.playTone(659.25, t + 0.57, 0.10, 0.18, 0, 'whistle');
    synth.playTone(783.99, t + 0.69, 0.10, 0.20, 0, 'whistle');

    synth.playTone(1046.50, t + 0.81, 0.82, 0.18, 0, 'whistle');
    synth.playTone(783.99,  t + 0.81, 0.82, 0.14, 0, 'brass');
    synth.playTone(659.25,  t + 0.81, 0.82, 0.16, 0, 'brass');
    synth.playTone(130.81,  t + 0.81, 0.82, 0.22, 0, 'bass');
    synth.playDrum(110,     t + 0.81, 0.14, 0.22, null, 'kick');
    synth.playDrum(260,     t + 0.81, 0.10, 0.16, null, 'clap');
}
