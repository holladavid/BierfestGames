/**
 * Yamaha YM2149 / C64-SID-Inspired Procedural Audio Engine (v0.3 Tier 1)
 * - Exact Fourier PeriodicWave pulse widths (12.5%, 25%, 50%)
 * - Subtle 4-bit stepped warmth WaveShaper + DynamicsCompressor limiter
 * - Stereo panning bus + warm slapback echo send for regional leads
 * - 1-channel chip arpeggios, expressive regional instruments & percussion
 * - Real-time in-note drunken "Lall-Effekt" pitch wobble
 * - Built-in AnalyserNode for future real-time FFT visualizers
 */
const ARP_PATTERNS = {
    maj:  [0, 4, 7],
    min:  [0, 3, 7],
    '7':  [0, 4, 7, 10],
    min7: [0, 3, 7, 10],
    '5':  [0, 7, 12],
    oct:  [0, 12],
    pent: [0, 2, 4, 7, 9]
};

const INST_DEFAULTS = {
    lead:      { pan:  0.00, echo: 0.14 },
    bass:      { pan:  0.00, echo: 0.00 },
    brass:     { pan: -0.18, echo: 0.14 },
    horn:      { pan: -0.18, echo: 0.15 },
    trumpet:   { pan:  0.10, echo: 0.20 },
    accordion: { pan: -0.22, echo: 0.10 },
    whistle:   { pan:  0.08, echo: 0.22 },
    pluck:     { pan: -0.32, echo: 0.16 },
    banjo:     { pan:  0.15, echo: 0.12 },
    balalaika: { pan:  0.12, echo: 0.22 },
    marimba:   { pan: -0.30, echo: 0.24 },
    erhu:      { pan:  0.06, echo: 0.28 },
    kick:      { pan:  0.00, echo: 0.00 },
    snare:     { pan:  0.18, echo: 0.06 },
    clap:      { pan:  0.22, echo: 0.08 },
    hat:       { pan:  0.36, echo: 0.03 },
    shaker:    { pan:  0.38, echo: 0.05 },
    rim:       { pan:  0.32, echo: 0.06 },
    woodblock: { pan:  0.30, echo: 0.08 },
    gong:      { pan:  0.00, echo: 0.30 }
};

// Loudness of the whole game. It sits behind the analyser, so the visualisers keep their
// scale. Balance single sounds and tracks at their source, not here.
const OUTPUT_GAIN = 3.0;
const LIMIT_KNEE = 0.7;
const LIMIT_CEILING = 0.98;

/** Untouched below the knee, rounded off above it, never past the ceiling. */
function createSoftClipCurve(points = 2049) {
    const curve = new Float32Array(points);
    const room = LIMIT_CEILING - LIMIT_KNEE;
    for (let i = 0; i < points; i++) {
        const x = (i / (points - 1)) * 2 - 1;
        const level = Math.abs(x);
        const out = level <= LIMIT_KNEE ? level : LIMIT_KNEE + room * Math.tanh((level - LIMIT_KNEE) / room);
        curve[i] = Math.sign(x) * out;
    }
    return curve;
}

export default class ChiptuneSynth {
    constructor() {
        this.ctx = null;
        this.masterInput = null;
        this.echoSendBus = null;
        this.compressor = null;
        this.warmer = null;
        this.masterGain = null;
        this.analyser = null;
        this.outputGain = null;
        this.limiter = null;
        this.freqBins = null;

        this.waves = {};
        this.isInitialized = false;
        this.isMuted = false;
        this.baseMasterVolume = 0.42;
        this.noiseBuffer = null;
    }

    init() {
        if (this.isInitialized) return;

        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContextClass();

        // Precompute crisp Fourier pulse waves (12.5%, 25%, 50% duty cycle)
        this.waves.pulse12 = this.createPulseWave(0.125);
        this.waves.pulse25 = this.createPulseWave(0.25);
        this.waves.pulse50 = this.createPulseWave(0.50);

        // Soft 4-bit retro DAC warmth curve (clean, zero mobile lag)
        this.warmer = this.ctx.createWaveShaper();
        this.warmer.curve = this.createWarmRetroCurve();
        this.warmer.oversample = 'none';

        // Master compressor keeps 4-channel anthems punchy without clipping
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.setValueAtTime(-12, this.ctx.currentTime);
        this.compressor.knee.setValueAtTime(10, this.ctx.currentTime);
        this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
        this.compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
        this.compressor.release.setValueAtTime(0.12, this.ctx.currentTime);

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(
            this.isMuted ? 0.0 : this.baseMasterVolume,
            this.ctx.currentTime
        );

        // Real-time FFT analyser for the Lobby / Podium spectrum bars
        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 128;
        this.analyser.smoothingTimeConstant = 0.72;
        this.freqBins = new Uint8Array(this.analyser.frequencyBinCount);
        this.waveSamples = new Uint8Array(this.analyser.fftSize);

        // Subtle slapback retro echo send bus (widens regional leads cleanly)
        this.echoSendBus = this.ctx.createGain();
        this.echoSendBus.gain.setValueAtTime(1.0, this.ctx.currentTime);
        const echoDelay = this.ctx.createDelay(0.5);
        echoDelay.delayTime.setValueAtTime(0.145, this.ctx.currentTime);
        const echoFilter = this.ctx.createBiquadFilter();
        echoFilter.type = 'lowpass';
        echoFilter.frequency.setValueAtTime(2600, this.ctx.currentTime);
        const echoFeedback = this.ctx.createGain();
        echoFeedback.gain.setValueAtTime(0.22, this.ctx.currentTime);
        const echoWet = this.ctx.createGain();
        echoWet.gain.setValueAtTime(0.26, this.ctx.currentTime);

        this.echoSendBus.connect(echoDelay);
        echoDelay.connect(echoFilter);
        echoFilter.connect(echoFeedback);
        echoFeedback.connect(echoDelay);
        echoFilter.connect(echoWet);
        echoWet.connect(this.warmer);

        // Make-up gain into a soft clipper: a firework on top of an anthem rounds off
        // instead of cracking.
        this.outputGain = this.ctx.createGain();
        this.outputGain.gain.setValueAtTime(OUTPUT_GAIN, this.ctx.currentTime);
        this.limiter = this.ctx.createWaveShaper();
        this.limiter.curve = createSoftClipCurve();

        // Master chain: voices -> warmer -> compressor -> masterGain (mute) -> analyser
        //               -> outputGain -> limiter -> speakers
        this.warmer.connect(this.compressor);
        this.compressor.connect(this.masterGain);
        this.masterGain.connect(this.analyser);
        this.analyser.connect(this.outputGain);
        this.outputGain.connect(this.limiter);
        this.limiter.connect(this.ctx.destination);
        this.masterInput = this.warmer;

        this.noiseBuffer = this.createNoiseBuffer();
        this.isInitialized = true;
        console.log('YM2149 Audio Context Activated (v0.3 Tier-1 Pulse/Echo/Stereo)!');
    }

    createPulseWave(dutyCycle, harmonics = 32) {
        const real = new Float32Array(harmonics + 1);
        const imag = new Float32Array(harmonics + 1);
        for (let k = 1; k <= harmonics; k++) {
            imag[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * dutyCycle);
        }
        return this.ctx.createPeriodicWave(real, imag, { disableNormalization: false });
    }

    createWarmRetroCurve() {
        const n = 256;
        const curve = new Float32Array(n);
        for (let i = 0; i < n; i++) {
            const x = (i * 2) / n - 1;
            const quant = Math.round(x * 16) / 16; // gentle 16-step DAC flavor
            curve[i] = x * 0.84 + quant * 0.16;
        }
        return curve;
    }

    /**
     * Returns live FFT frequency byte array (0..255) for visual equalizers.
     */
    getFrequencyData() {
        if (!this.analyser || !this.freqBins || this.isMuted) return null;
        this.analyser.getByteFrequencyData(this.freqBins);
        return this.freqBins;
    }

    /**
     * Returns live time-domain waveform bytes (0..255, 128 = center) for oscilloscope.
     */
    getWaveformData() {
        if (!this.analyser || !this.waveSamples || this.isMuted) return null;
        this.analyser.getByteTimeDomainData(this.waveSamples);
        return this.waveSamples;
    }

    resume() {
        if (!this.isInitialized) {
            this.init();
        } else if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    setMuted(muted) {
        this.isMuted = Boolean(muted);
        if (!this.masterGain || !this.ctx) return;
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        this.masterGain.gain.linearRampToValueAtTime(
            this.isMuted ? 0.0 : this.baseMasterVolume,
            now + 0.015
        );
    }

    toggleMute() {
        this.setMuted(!this.isMuted);
        return this.isMuted;
    }

    getMuted() {
        return this.isMuted;
    }

    createNoiseBuffer() {
        const bufferSize = this.ctx.sampleRate * 1.5;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
        }
        return buffer;
    }

    noteToFreq(note) {
        if (typeof note === 'number') {
            return 440 * Math.pow(2, (note - 69) / 12);
        }
        const match = String(note || '').trim().match(/^([A-G])([#b]?)(-?\d+)$/);
        if (!match) return 0;

        const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
        const [, key, accidental, octave] = match;
        let semitone = SEMITONES[key];
        if (accidental === '#') semitone += 1;
        if (accidental === 'b') semitone -= 1;

        const midi = (parseInt(octave, 10) + 1) * 12 + semitone;
        return 440 * Math.pow(2, (midi - 69) / 12);
    }

    cleanupOnEnd(source, nodesToDisconnect) {
        source.onended = () => {
            try { source.disconnect(); } catch (_) {}
            nodesToDisconnect.forEach(n => {
                try { n.disconnect(); } catch (_) {}
            });
        };
    }

    /**
     * Routes a voice node with stereo pan & optional slapback echo send.
     * Note: echo send taps pre-masterGain so mute kills both dry and wet cleanly.
     */
    routeVoice(voiceOut, dest, startTime, panValue, echoAmount, disconnectList) {
        let finalNode = voiceOut;
        if (typeof this.ctx.createStereoPanner === 'function' && Math.abs(panValue) > 0.01) {
            const panner = this.ctx.createStereoPanner();
            panner.pan.setValueAtTime(Math.max(-1, Math.min(1, panValue)), startTime);
            voiceOut.connect(panner);
            disconnectList.push(panner);
            finalNode = panner;
        }

        finalNode.connect(dest);

        if (echoAmount > 0.01 && this.echoSendBus && dest === this.masterInput) {
            const sendGain = this.ctx.createGain();
            sendGain.gain.setValueAtTime(echoAmount, startTime);
            finalNode.connect(sendGain);
            sendGain.connect(this.echoSendBus);
            disconnectList.push(sendGain);
        } else if (echoAmount > 0.01 && this.echoSendBus && dest !== this.masterInput) {
            // Music tracks use a dedicated trackGain routed to masterInput -> gate echo via trackGain
            const sendGain = this.ctx.createGain();
            sendGain.gain.setValueAtTime(echoAmount, startTime);
            finalNode.connect(sendGain);
            sendGain.connect(this.echoSendBus);
            disconnectList.push(sendGain);
        }
    }

    applyArpeggio(param, baseFreq, startTime, duration, arpSpec, lallIntensity = 0) {
        const intervals = Array.isArray(arpSpec) ? arpSpec : ARP_PATTERNS[arpSpec];
        if (!intervals || intervals.length < 2 || duration < 0.12) return false;

        const stepSec = 0.036;
        let t = startTime;
        let idx = 0;
        while (t < startTime + duration - 0.01) {
            const semi = intervals[idx % intervals.length];
            let f = baseFreq * Math.pow(2, semi / 12);
            if (lallIntensity > 0.1) {
                f *= 1 + Math.sin(idx * 1.9 + startTime * 4) * 0.045 * lallIntensity;
            }
            param.setValueAtTime(Math.max(20, f), t);
            t += stepSec;
            idx++;
        }
        return true;
    }

    /**
     * Plays a YM2149 / SID-style melodic voice (or delegates percussion).
     * extra: { pan, echo, arp }
     */
    playTone(
        freq,
        startTime,
        duration,
        volume = 0.2,
        detuneHz = 0,
        inst = 'lead',
        outputNode = null,
        lallIntensity = 0.0,
        extra = {}
    ) {
        if (!this.isInitialized || !this.ctx || freq <= 0) return [];

        const drumSet = new Set(['drum', 'kick', 'snare', 'hat', 'shaker', 'rim', 'woodblock', 'clap', 'gong']);
        if (drumSet.has(inst)) {
            return this.playDrum(freq, startTime, duration, volume, outputNode, inst, extra);
        }

        const safeDur = Math.max(0.025, duration);
        const safeVol = Math.max(0.002, volume);
        const baseFreq = Math.max(20, freq + detuneHz);
        const dest = outputNode || this.masterInput;
        const stopAt = startTime + safeDur + 0.02;
        const defaults = INST_DEFAULTS[inst] || INST_DEFAULTS.lead;
        const pan = typeof extra.pan === 'number' ? extra.pan : defaults.pan;
        const echo = typeof extra.echo === 'number' ? extra.echo : defaults.echo;

        const createdNodes = [];
        const disconnectList = [];
        const env = this.ctx.createGain();
        disconnectList.push(env);

        let voiceOut = env;
        const addFilter = (type, cutoff, q = 1.0) => {
            const f = this.ctx.createBiquadFilter();
            f.type = type;
            f.frequency.setValueAtTime(cutoff, startTime);
            f.Q.setValueAtTime(q, startTime);
            disconnectList.push(f);
            env.connect(f);
            voiceOut = f;
        };

        const osc = this.ctx.createOscillator();
        osc.setPeriodicWave(this.waves.pulse25);
        osc.frequency.setValueAtTime(baseFreq, startTime);
        createdNodes.push(osc);

        const attachVibrato = (targetParam, rateHz, depthHz) => {
            const lfo = this.ctx.createOscillator();
            const lfoGain = this.ctx.createGain();
            lfo.type = 'sine';
            lfo.frequency.setValueAtTime(rateHz, startTime);
            lfoGain.gain.setValueAtTime(depthHz, startTime);
            lfo.connect(lfoGain);
            lfoGain.connect(targetParam);
            this.cleanupOnEnd(lfo, [lfoGain]);
            lfo.start(startTime);
            lfo.stop(stopAt);
            createdNodes.push(lfo);
        };

        let secondOscFreqParam = null;

        if (inst === 'bass') {
            osc.setPeriodicWave(this.waves.pulse50);
            addFilter('lowpass', 880, 0.9);
            env.gain.setValueAtTime(safeVol * 1.05, startTime);
            env.gain.exponentialRampToValueAtTime(0.001, startTime + Math.max(0.02, safeDur * 0.84));
        } else if (inst === 'brass' || inst === 'horn') {
            osc.setPeriodicWave(this.waves.pulse25);
            addFilter('lowpass', 2100, 1.0);
            const atk = Math.min(0.018, safeDur * 0.22);
            env.gain.setValueAtTime(0.001, startTime);
            env.gain.linearRampToValueAtTime(safeVol, startTime + atk);
            env.gain.setValueAtTime(safeVol * 0.86, startTime + Math.max(atk, safeDur * 0.72));
            env.gain.exponentialRampToValueAtTime(0.001, startTime + safeDur);
        } else if (inst === 'trumpet') {
            osc.setPeriodicWave(this.waves.pulse25);
            addFilter('lowpass', 3200, 1.2);
            // Bright narrow bite layer + mariachi lip scoop
            const bite = this.ctx.createOscillator();
            bite.setPeriodicWave(this.waves.pulse12);
            bite.frequency.setValueAtTime(Math.max(20, baseFreq * 0.96), startTime);
            bite.frequency.linearRampToValueAtTime(baseFreq, startTime + Math.min(0.028, safeDur * 0.25));
            const bGain = this.ctx.createGain();
            bGain.gain.setValueAtTime(0.28, startTime);
            bite.connect(bGain);
            bGain.connect(env);
            this.cleanupOnEnd(bite, [bGain]);
            bite.start(startTime);
            bite.stop(stopAt);
            createdNodes.push(bite);
            secondOscFreqParam = bite.frequency;

            osc.frequency.setValueAtTime(Math.max(20, baseFreq * 0.96), startTime);
            osc.frequency.linearRampToValueAtTime(baseFreq, startTime + Math.min(0.028, safeDur * 0.25));
            env.gain.setValueAtTime(0.001, startTime);
            env.gain.linearRampToValueAtTime(safeVol, startTime + 0.01);
            env.gain.exponentialRampToValueAtTime(0.001, startTime + safeDur);
        } else if (inst === 'accordion') {
            osc.setPeriodicWave(this.waves.pulse50);
            addFilter('lowpass', 2400, 0.7);
            const osc2 = this.ctx.createOscillator();
            osc2.setPeriodicWave(this.waves.pulse25);
            osc2.frequency.setValueAtTime(baseFreq + 3.5, startTime);
            const g2 = this.ctx.createGain();
            g2.gain.setValueAtTime(0.42, startTime);
            osc2.connect(g2);
            g2.connect(env);
            this.cleanupOnEnd(osc2, [g2]);
            osc2.start(startTime);
            osc2.stop(stopAt);
            createdNodes.push(osc2);
            secondOscFreqParam = osc2.frequency;

            env.gain.setValueAtTime(0.001, startTime);
            env.gain.linearRampToValueAtTime(safeVol * 0.85, startTime + 0.015);
            env.gain.setValueAtTime(safeVol * 0.74, startTime + Math.max(0.02, safeDur * 0.78));
            env.gain.exponentialRampToValueAtTime(0.001, startTime + safeDur);
        } else if (inst === 'whistle') {
            osc.type = 'triangle';
            const harm = this.ctx.createOscillator();
            harm.setPeriodicWave(this.waves.pulse25);
            harm.frequency.setValueAtTime(baseFreq, startTime);
            const hGain = this.ctx.createGain();
            hGain.gain.setValueAtTime(0.24, startTime);
            harm.connect(hGain);
            hGain.connect(env);
            this.cleanupOnEnd(harm, [hGain]);
            harm.start(startTime);
            harm.stop(stopAt);
            createdNodes.push(harm);
            secondOscFreqParam = harm.frequency;

            // Authentic Irish tin-whistle grace-note cut on accented notes
            if (extra.graceCut && safeDur >= 0.16) {
                osc.frequency.setValueAtTime(baseFreq * 1.06, startTime);
                osc.frequency.linearRampToValueAtTime(baseFreq, startTime + 0.022);
                harm.frequency.setValueAtTime(baseFreq * 1.06, startTime);
                harm.frequency.linearRampToValueAtTime(baseFreq, startTime + 0.022);
            }

            if (safeDur >= 0.20) {
                attachVibrato(osc.frequency, 5.8, baseFreq * 0.012);
                attachVibrato(harm.frequency, 5.8, baseFreq * 0.012);
            }
            env.gain.setValueAtTime(0.001, startTime);
            env.gain.linearRampToValueAtTime(safeVol * 1.18, startTime + 0.012);
            env.gain.exponentialRampToValueAtTime(0.001, startTime + safeDur);
        } else if (inst === 'pluck' || inst === 'banjo') {
            // Sharp 12.5% nasal pulse wave = unmistakable banjo/lute twang!
            osc.setPeriodicWave(this.waves.pulse12);
            addFilter('highpass', inst === 'banjo' ? 320 : 160, 0.8);
            if (inst === 'banjo') {
                osc.frequency.setValueAtTime(Math.max(20, baseFreq * 1.018), startTime);
                osc.frequency.linearRampToValueAtTime(baseFreq, startTime + 0.018);
            }
            const decay = Math.min(safeDur, inst === 'banjo' ? 0.16 : 0.23);
            env.gain.setValueAtTime(safeVol * 1.15, startTime);
            env.gain.exponentialRampToValueAtTime(0.001, startTime + Math.max(0.04, decay));
        } else if (inst === 'balalaika') {
            osc.setPeriodicWave(this.waves.pulse12);
            addFilter('highpass', 260, 0.8);
            const trem = this.ctx.createOscillator();
            const tremGain = this.ctx.createGain();
            const tremBase = this.ctx.createGain();
            trem.type = 'square';
            trem.frequency.setValueAtTime(13.0, startTime);
            tremGain.gain.setValueAtTime(safeVol * 0.42, startTime);
            tremBase.gain.setValueAtTime(safeVol * 0.72, startTime);
            trem.connect(tremGain);
            tremGain.connect(tremBase.gain);
            this.cleanupOnEnd(trem, [tremGain, tremBase]);
            trem.start(startTime);
            trem.stop(stopAt);
            createdNodes.push(trem);

            env.gain.setValueAtTime(safeVol, startTime);
            env.gain.exponentialRampToValueAtTime(0.001, startTime + safeDur);
            voiceOut.connect(tremBase);
            disconnectList.push(tremBase);
            voiceOut = tremBase;
        } else if (inst === 'marimba') {
            osc.type = 'triangle';
            addFilter('lowpass', 1850, 1.0);
            env.gain.setValueAtTime(safeVol * 1.28, startTime);
            env.gain.exponentialRampToValueAtTime(0.001, startTime + Math.min(safeDur, 0.24));
        } else if (inst === 'erhu') {
            osc.setPeriodicWave(this.waves.pulse25);
            addFilter('bandpass', Math.min(3400, baseFreq * 2.0), 1.1);
            osc.frequency.setValueAtTime(Math.max(20, baseFreq * 0.93), startTime);
            osc.frequency.linearRampToValueAtTime(baseFreq, startTime + Math.min(0.06, safeDur * 0.35));
            if (safeDur >= 0.20) {
                attachVibrato(osc.frequency, 5.4, baseFreq * 0.015);
            }
            const atk = Math.min(0.028, safeDur * 0.25);
            env.gain.setValueAtTime(0.001, startTime);
            env.gain.linearRampToValueAtTime(safeVol * 1.45, startTime + atk);
            env.gain.exponentialRampToValueAtTime(0.001, startTime + safeDur);
        } else {
            // Classic crisp 25% pulse lead (much livelier than flat 50%!)
            osc.setPeriodicWave(this.waves.pulse25);
            env.gain.setValueAtTime(safeVol, startTime);
            env.gain.exponentialRampToValueAtTime(0.001, startTime + safeDur);
        }

        // Apply fast 1-channel chip arpeggio OR live in-note drunken pitch slur
        const arped = extra.arp
            ? this.applyArpeggio(osc.frequency, baseFreq, startTime, safeDur, extra.arp, lallIntensity)
            : false;

        if (arped && secondOscFreqParam) {
            this.applyArpeggio(secondOscFreqParam, baseFreq + (inst === 'accordion' ? 3.5 : 0), startTime, safeDur, extra.arp, lallIntensity);
        } else if (!arped && lallIntensity > 0.1 && safeDur >= 0.16) {
            const slurAmt = baseFreq * 0.055 * lallIntensity;
            const driftDir = Math.sin(startTime * 5.7) >= 0 ? 1 : -1;
            osc.frequency.linearRampToValueAtTime(
                Math.max(20, baseFreq + driftDir * slurAmt),
                startTime + safeDur * 0.6
            );
            osc.frequency.linearRampToValueAtTime(
                Math.max(20, baseFreq - driftDir * slurAmt * 0.6),
                startTime + safeDur
            );
        }

        osc.connect(env);
        this.routeVoice(voiceOut, dest, startTime, pan, echo, disconnectList);

        this.cleanupOnEnd(osc, disconnectList);
        osc.start(startTime);
        osc.stop(stopAt);
        return createdNodes;
    }

    /**
     * Warm filtered 12.5% pulse drone (used for Grinness Irish bagpipe fifth in Chorus).
     */
    playDrone(freq, startTime, duration, volume = 0.04, outputNode = null, pan = -0.1) {
        if (!this.isInitialized || !this.ctx || freq <= 0 || duration < 0.3) return [];

        const dest = outputNode || this.masterInput;
        const osc = this.ctx.createOscillator();
        osc.setPeriodicWave(this.waves.pulse12);
        osc.frequency.setValueAtTime(freq, startTime);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(760, startTime);
        filter.Q.setValueAtTime(1.2, startTime);

        const env = this.ctx.createGain();
        const fade = Math.min(0.28, duration * 0.2);
        env.gain.setValueAtTime(0.0005, startTime);
        env.gain.linearRampToValueAtTime(Math.max(0.002, volume), startTime + fade);
        env.gain.setValueAtTime(Math.max(0.002, volume), startTime + duration - fade);
        env.gain.exponentialRampToValueAtTime(0.0005, startTime + duration);

        const cleanup = [filter, env];
        osc.connect(filter);
        filter.connect(env);
        this.routeVoice(env, dest, startTime, pan, 0.08, cleanup);
        this.cleanupOnEnd(osc, cleanup);

        osc.start(startTime);
        osc.stop(startTime + duration + 0.03);
        return [osc];
    }

    playNoise(
        startTime,
        duration,
        volume = 0.15,
        outputNode = null,
        filterFreq = 0,
        filterType = 'bandpass',
        q = 1.0,
        pan = 0.0,
        echo = 0.0
    ) {
        if (!this.isInitialized || !this.ctx || !this.noiseBuffer) return [];

        const safeDur = Math.max(0.02, duration);
        const safeVol = Math.max(0.002, volume);
        const dest = outputNode || this.masterInput;

        const noiseSource = this.ctx.createBufferSource();
        noiseSource.buffer = this.noiseBuffer;
        noiseSource.loop = true;

        const gain = this.ctx.createGain();
        // Without this the gain is 1 until startTime, and a start between two samples lets
        // one sample of noise through at full volume: an audible click.
        gain.gain.value = safeVol;
        gain.gain.setValueAtTime(safeVol, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + safeDur);

        const cleanupNodes = [gain];
        if (filterFreq > 0) {
            const filter = this.ctx.createBiquadFilter();
            filter.type = filterType;
            filter.frequency.setValueAtTime(filterFreq, startTime);
            filter.Q.setValueAtTime(q, startTime);
            noiseSource.connect(filter);
            filter.connect(gain);
            cleanupNodes.push(filter);
        } else {
            noiseSource.connect(gain);
        }

        this.routeVoice(gain, dest, startTime, pan, echo, cleanupNodes);
        this.cleanupOnEnd(noiseSource, cleanupNodes);
        noiseSource.start(startTime);
        noiseSource.stop(startTime + safeDur + 0.015);
        return [noiseSource];
    }

    playDrum(freq, startTime, duration, volume = 0.2, outputNode = null, drumType = 'drum', extra = {}) {
        if (!this.isInitialized || !this.ctx) return [];

        const dest = outputNode || this.masterInput;
        const resolved = drumType === 'drum' ? (freq < 180 ? 'kick' : 'snare') : drumType;
        const defaults = INST_DEFAULTS[resolved] || { pan: 0, echo: 0 };
        const pan = typeof extra.pan === 'number' ? extra.pan : defaults.pan;
        const echo = typeof extra.echo === 'number' ? extra.echo : defaults.echo;
        const nodes = [];

        if (resolved === 'kick') {
            const kickDur = Math.min(Math.max(0.07, duration), 0.16);
            const osc = this.ctx.createOscillator();
            osc.setPeriodicWave(this.waves.pulse50);
            const gain = this.ctx.createGain();
            osc.frequency.setValueAtTime(150, startTime);
            osc.frequency.exponentialRampToValueAtTime(40, startTime + kickDur);
            gain.gain.setValueAtTime(Math.max(0.002, volume * 0.92), startTime);
            gain.gain.exponentialRampToValueAtTime(0.001, startTime + kickDur);
            osc.connect(gain);
            gain.connect(dest);
            this.cleanupOnEnd(osc, [gain]);
            osc.start(startTime);
            osc.stop(startTime + kickDur + 0.01);
            nodes.push(osc);
            nodes.push(...this.playNoise(startTime, 0.025, volume * 0.3, dest, 600, 'lowpass'));
        } else if (resolved === 'hat') {
            nodes.push(...this.playNoise(startTime, Math.min(duration, 0.048), volume * 0.55, dest, 5800, 'highpass', 1.0, pan, echo));
        } else if (resolved === 'shaker') {
            nodes.push(...this.playNoise(startTime, Math.min(duration, 0.075), volume * 0.42, dest, 4600, 'highpass', 0.8, pan, echo));
        } else if (resolved === 'rim') {
            nodes.push(...this.playNoise(startTime, 0.032, volume * 0.8, dest, 1700, 'bandpass', 3.0, pan, echo));
        } else if (resolved === 'woodblock') {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            const f = Math.max(420, Math.min(1300, freq * 2.2));
            osc.frequency.setValueAtTime(f, startTime);
            osc.frequency.exponentialRampToValueAtTime(f * 0.72, startTime + 0.045);
            gain.gain.setValueAtTime(Math.max(0.002, volume * 1.1), startTime);
            gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.05);
            const cleanup = [gain];
            osc.connect(gain);
            this.routeVoice(gain, dest, startTime, pan, echo, cleanup);
            this.cleanupOnEnd(osc, cleanup);
            osc.start(startTime);
            osc.stop(startTime + 0.055);
            nodes.push(osc);
        } else if (resolved === 'clap') {
            nodes.push(...this.playNoise(startTime, 0.04, volume * 0.8, dest, 1450, 'bandpass', 1.5, pan, echo));
            nodes.push(...this.playNoise(startTime + 0.015, 0.09, volume * 0.85, dest, 1300, 'bandpass', 1.2, pan, echo));
        } else if (resolved === 'gong') {
            nodes.push(...this.playNoise(startTime, 1.35, volume * 0.95, dest, 950, 'bandpass', 0.7, 0, echo));
            nodes.push(...this.playNoise(startTime, 1.05, volume * 0.55, dest, 2600, 'highpass', 0.8, 0.1, echo));
            const res = this.ctx.createOscillator();
            const rGain = this.ctx.createGain();
            res.type = 'triangle';
            res.frequency.setValueAtTime(118, startTime);
            res.frequency.exponentialRampToValueAtTime(84, startTime + 1.2);
            rGain.gain.setValueAtTime(Math.max(0.002, volume * 0.8), startTime);
            rGain.gain.exponentialRampToValueAtTime(0.001, startTime + 1.3);
            res.connect(rGain);
            rGain.connect(dest);
            this.cleanupOnEnd(res, [rGain]);
            res.start(startTime);
            res.stop(startTime + 1.35);
            nodes.push(res);
        } else {
            const snareDur = Math.min(Math.max(0.05, duration), 0.14);
            nodes.push(...this.playNoise(startTime, snareDur, volume, dest, 1800, 'bandpass', 1.0, pan, echo));

            const body = this.ctx.createOscillator();
            body.setPeriodicWave(this.waves.pulse50);
            const bodyGain = this.ctx.createGain();
            body.frequency.setValueAtTime(195, startTime);
            body.frequency.exponentialRampToValueAtTime(95, startTime + 0.05);
            bodyGain.gain.setValueAtTime(Math.max(0.002, volume * 0.36), startTime);
            bodyGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.055);
            body.connect(bodyGain);
            bodyGain.connect(dest);
            this.cleanupOnEnd(body, [bodyGain]);
            body.start(startTime);
            body.stop(startTime + 0.06);
            nodes.push(body);
        }

        return nodes;
    }

    // --- CENTRALIZED RETRO SOUND EFFECTS (SFX) ---

    playSelectSFX() {
        this.resume();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        this.playTone(800, now, 0.045, 0.18, 0, 'lead', null, 0, { echo: 0 });
        this.playTone(1200, now + 0.04, 0.065, 0.18, 0, 'lead', null, 0, { echo: 0 });
    }

    playConfirmSFX() {
        this.resume();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        this.playTone(400, now, 0.06, 0.25, 0, 'brass', null, 0, { echo: 0.1 });
        this.playTone(600, now + 0.06, 0.06, 0.25, 0, 'brass', null, 0, { echo: 0.1 });
        this.playTone(1000, now + 0.12, 0.14, 0.26, 0, 'trumpet', null, 0, { echo: 0.15 });
    }

    playErrorSFX() {
        this.resume();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        this.playTone(180, now, 0.12, 0.26, 0, 'lead', null, 0, { echo: 0 });
        this.playTone(130, now + 0.10, 0.20, 0.26, 0, 'lead', null, 0, { echo: 0 });
        this.playNoise(now, 0.2, 0.16, null, 1100, 'bandpass');
    }

    playCardFlipSFX() {
        this.resume();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        this.playNoise(now, 0.045, 0.18, null, 2800, 'bandpass', 1.6);
    }

    playCorkPopFizzSFX() {
        this.resume();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        this.playTone(280, now, 0.055, 0.30, 0, 'bass');
        this.playTone(95, now + 0.035, 0.12, 0.30, 0, 'bass');
        this.playNoise(now + 0.05, 0.50, 0.18, null, 2600, 'highpass');
    }

    playCrowdCheerSFX(duration = 1.1) {
        this.resume();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.18, now + 0.15);
        g.gain.setValueAtTime(0.15, now + Math.max(0.2, duration * 0.6));
        g.gain.exponentialRampToValueAtTime(0.001, now + duration);
        g.connect(this.masterInput);
        this.playNoise(now, duration, 1.0, g, 1100, 'bandpass', 0.6);
    }

    playFireworkSFX() {
        this.resume();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        this.playNoise(now, 0.28, 0.16, null, 520, 'lowpass', 1.0, (Math.random() - 0.5) * 0.6, 0.2);
        this.playNoise(now + 0.04, 0.38, 0.10, null, 3800, 'highpass', 1.0, (Math.random() - 0.5) * 0.6, 0.2);
    }

    playCameraFlashSFX() {
        this.resume();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        this.playNoise(now, 0.035, 0.12, null, 3600, 'highpass');
    }

    playSadTromboneSFX() {
        this.resume();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        this.playTone(293.66, now, 0.18, 0.22, 0, 'brass');
        this.playTone(277.18, now + 0.18, 0.18, 0.22, 0, 'brass');
        this.playTone(261.63, now + 0.36, 0.18, 0.22, 0, 'brass');
        this.playTone(246.94, now + 0.54, 0.42, 0.24, 0, 'brass', null, 0.65);
    }
}
