/**
 * Yamaha YM2149 Programmable Sound Generator (PSG) Emulator
 * Pure WebAudio API synthesis featuring Square Wave channels,
 * Pseudo-Random Noise percussion, and retro SFX routines.
 */
export default class ChiptuneSynth {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.isInitialized = false;
        this.noiseBuffer = null;
    }

    init() {
        if (this.isInitialized) return;

        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContextClass();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(0.35, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);

        this.noiseBuffer = this.createNoiseBuffer();
        this.isInitialized = true;
        console.log("YM2149 Audio Context Activated!");
    }

    resume() {
        if (!this.isInitialized) {
            this.init();
        } else if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    createNoiseBuffer() {
        const bufferSize = this.ctx.sampleRate * 1.0;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
        }
        return buffer;
    }

    /**
     * Converts Note String (e.g. "C4", "G#4", "Bb3") or MIDI number to Hz.
     */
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

    /**
     * Plays a YM2149 square-wave tone (or delegates drum instruments).
     * Returns scheduled AudioScheduledSourceNodes for instant stopping.
     */
    playTone(
        freq,
        startTime,
        duration,
        volume = 0.2,
        detuneHz = 0,
        inst = 'lead',
        outputNode = null
    ) {
        if (!this.isInitialized || !this.ctx || freq <= 0) return [];

        if (inst === 'drum' || inst === 'kick' || inst === 'snare' || inst === 'hat') {
            return this.playDrum(freq, startTime, duration, volume, outputNode, inst);
        }

        const safeDur = Math.max(0.02, duration);
        const safeVol = Math.max(0.002, volume);
        const dest = outputNode || this.masterGain;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'square';
        osc.frequency.setValueAtTime(Math.max(20, freq + detuneHz), startTime);

        if (inst === 'bass') {
            // Punchy oompah bass envelope
            gain.gain.setValueAtTime(safeVol, startTime);
            gain.gain.exponentialRampToValueAtTime(0.001, startTime + Math.max(0.02, safeDur * 0.85));
        } else if (inst === 'brass' || inst === 'chord') {
            // Short off-beat brass chord envelope
            const attack = Math.min(0.01, safeDur * 0.2);
            gain.gain.setValueAtTime(0.001, startTime);
            gain.gain.linearRampToValueAtTime(safeVol, startTime + attack);
            gain.gain.exponentialRampToValueAtTime(0.001, startTime + Math.max(attack + 0.01, safeDur * 0.7));
        } else {
            // Classic lead square envelope
            gain.gain.setValueAtTime(safeVol, startTime);
            gain.gain.exponentialRampToValueAtTime(0.001, startTime + safeDur);
        }

        osc.connect(gain);
        gain.connect(dest);

        osc.onended = () => {
            try { osc.disconnect(); } catch (_) {}
            try { gain.disconnect(); } catch (_) {}
        };

        osc.start(startTime);
        osc.stop(startTime + safeDur + 0.01);
        return [osc];
    }

    /**
     * Plays white-noise burst (optional filter for crisp kick/snare/hi-hat).
     */
    playNoise(
        startTime,
        duration,
        volume = 0.15,
        outputNode = null,
        filterFreq = 0,
        filterType = 'bandpass'
    ) {
        if (!this.isInitialized || !this.ctx || !this.noiseBuffer) return [];

        const safeDur = Math.max(0.02, duration);
        const safeVol = Math.max(0.002, volume);
        const dest = outputNode || this.masterGain;

        const noiseSource = this.ctx.createBufferSource();
        noiseSource.buffer = this.noiseBuffer;
        noiseSource.loop = true;

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(safeVol, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + safeDur);

        let filter = null;
        if (filterFreq > 0) {
            filter = this.ctx.createBiquadFilter();
            filter.type = filterType;
            filter.frequency.setValueAtTime(filterFreq, startTime);
            noiseSource.connect(filter);
            filter.connect(gain);
        } else {
            noiseSource.connect(gain);
        }

        gain.connect(dest);

        noiseSource.onended = () => {
            try { noiseSource.disconnect(); } catch (_) {}
            try { if (filter) filter.disconnect(); } catch (_) {}
            try { gain.disconnect(); } catch (_) {}
        };

        noiseSource.start(startTime);
        noiseSource.stop(startTime + safeDur + 0.01);
        return [noiseSource];
    }

    /**
     * Synthesizes YM2149-style percussion (auto-picks kick/snare by pitch for 'drum').
     */
    playDrum(freq, startTime, duration, volume = 0.2, outputNode = null, drumType = 'drum') {
        if (!this.isInitialized || !this.ctx) return [];

        const dest = outputNode || this.masterGain;
        const resolved = drumType === 'drum' ? (freq < 180 ? 'kick' : 'snare') : drumType;
        const nodes = [];

        if (resolved === 'kick') {
            const kickDur = Math.min(Math.max(0.06, duration), 0.14);
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(140, startTime);
            osc.frequency.exponentialRampToValueAtTime(45, startTime + kickDur);
            gain.gain.setValueAtTime(Math.max(0.002, volume * 0.9), startTime);
            gain.gain.exponentialRampToValueAtTime(0.001, startTime + kickDur);
            osc.connect(gain);
            gain.connect(dest);
            osc.onended = () => {
                try { osc.disconnect(); } catch (_) {}
                try { gain.disconnect(); } catch (_) {}
            };
            osc.start(startTime);
            osc.stop(startTime + kickDur + 0.01);
            nodes.push(osc);

            nodes.push(...this.playNoise(startTime, 0.025, volume * 0.35, dest, 600, 'lowpass'));
        } else if (resolved === 'hat') {
            nodes.push(...this.playNoise(startTime, Math.min(duration, 0.05), volume * 0.6, dest, 5500, 'highpass'));
        } else {
            // Snare
            const snareDur = Math.min(Math.max(0.05, duration), 0.14);
            nodes.push(...this.playNoise(startTime, snareDur, volume, dest, 1800, 'bandpass'));

            const body = this.ctx.createOscillator();
            const bodyGain = this.ctx.createGain();
            body.type = 'square';
            body.frequency.setValueAtTime(190, startTime);
            body.frequency.exponentialRampToValueAtTime(95, startTime + 0.05);
            bodyGain.gain.setValueAtTime(Math.max(0.002, volume * 0.4), startTime);
            bodyGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.055);
            body.connect(bodyGain);
            bodyGain.connect(dest);
            body.onended = () => {
                try { body.disconnect(); } catch (_) {}
                try { bodyGain.disconnect(); } catch (_) {}
            };
            body.start(startTime);
            body.stop(startTime + 0.06);
            nodes.push(body);
        }

        return nodes;
    }

    // --- RETRO SOUND EFFECTS (SFX) ---

    playSelectSFX() {
        this.resume();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        this.playTone(800, now, 0.05, 0.2);
        this.playTone(1200, now + 0.05, 0.08, 0.2);
    }

    playConfirmSFX() {
        this.resume();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        this.playTone(400, now, 0.06, 0.3);
        this.playTone(600, now + 0.06, 0.06, 0.3);
        this.playTone(1000, now + 0.12, 0.15, 0.3);
    }

    playErrorSFX() {
        this.resume();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        this.playTone(180, now, 0.12, 0.3);
        this.playTone(130, now + 0.1, 0.2, 0.3);
        this.playNoise(now, 0.2, 0.2);
    }
}