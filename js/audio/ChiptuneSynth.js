/**
 * Yamaha YM2149-Inspired Procedural Audio Engine (WebAudio API)
 * Features folk/regional chiptune instruments, filtered noise percussion,
 * master DynamicsCompressor, mute control, live in-note drunken pitch bend,
 * and centralized retro SFX.
 */
export default class ChiptuneSynth {
    constructor() {
        this.ctx = null;
        this.masterInput = null;
        this.compressor = null;
        this.masterGain = null;
        this.isInitialized = false;
        this.isMuted = false;
        this.baseMasterVolume = 0.40;
        this.noiseBuffer = null;
    }

    init() {
        if (this.isInitialized) return;

        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContextClass();

        // Soft limiter/compressor keeps dense 4-channel anthems punchy without clipping on phones
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.setValueAtTime(-12, this.ctx.currentTime);
        this.compressor.knee.setValueAtTime(10, this.ctx.currentTime);
        this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
        this.compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
        this.compressor.release.setValueAtTime(0.12, this.ctx.currentTime);

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.isMuted ? 0.0 : this.baseMasterVolume, this.ctx.currentTime);

        this.compressor.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
        this.masterInput = this.compressor;

        this.noiseBuffer = this.createNoiseBuffer();
        this.isInitialized = true;
        console.log('YM2149 Audio Context Activated (v0.3 synth)!');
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

    /**
     * Converts Note String (e.g. "C4", "F#4", "Bb3") or MIDI number to Hz.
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

    cleanupOnEnd(source, nodesToDisconnect) {
        source.onended = () => {
            try { source.disconnect(); } catch (_) {}
            nodesToDisconnect.forEach(n => {
                try { n.disconnect(); } catch (_) {}
            });
        };
    }

    /**
     * Plays a YM2149-style melodic instrument (or delegates percussion).
     * Returns all scheduled source nodes (incl. vibrato/tremolo LFOs) for clean stop().
     */
    playTone(
        freq,
        startTime,
        duration,
        volume = 0.2,
        detuneHz = 0,
        inst = 'lead',
        outputNode = null,
        lallIntensity = 0.0
    ) {
        if (!this.isInitialized || !this.ctx || freq <= 0) return [];

        const drumSet = new Set(['drum', 'kick', 'snare', 'hat', 'shaker', 'rim', 'woodblock', 'clap', 'gong']);
        if (drumSet.has(inst)) {
            return this.playDrum(freq, startTime, duration, volume, outputNode, inst);
        }

        const safeDur = Math.max(0.025, duration);
        const safeVol = Math.max(0.002, volume);
        const baseFreq = Math.max(20, freq + detuneHz);
        const dest = outputNode || this.masterInput;
        const stopAt = startTime + safeDur + 0.02;
        const createdNodes = [];
        const disconnectList = [];

        const env = this.ctx.createGain();
        disconnectList.push(env);

        // Optional warmth filter for softer/regional voices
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
        osc.type = 'square';
        osc.frequency.setValueAtTime(baseFreq, startTime);
        createdNodes.push(osc);

        // Helper for subtle pitch vibrato (whistle / erhu)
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

        // Instrument shaping
        if (inst === 'bass') {
            addFilter('lowpass', 920, 0.8);
            env.gain.setValueAtTime(safeVol, startTime);
            env.gain.exponentialRampToValueAtTime(0.001, startTime + Math.max(0.02, safeDur * 0.84));
        } else if (inst === 'brass' || inst === 'horn') {
            addFilter('lowpass', 2200, 1.0);
            const atk = Math.min(0.018, safeDur * 0.22);
            env.gain.setValueAtTime(0.001, startTime);
            env.gain.linearRampToValueAtTime(safeVol, startTime + atk);
            env.gain.setValueAtTime(safeVol * 0.86, startTime + Math.max(atk, safeDur * 0.72));
            env.gain.exponentialRampToValueAtTime(0.001, startTime + safeDur);
        } else if (inst === 'trumpet') {
            addFilter('lowpass', 3000, 1.2);
            // Tiny upward mariachi/brass lip-scoop on attack
            osc.frequency.setValueAtTime(Math.max(20, baseFreq * 0.96), startTime);
            osc.frequency.linearRampToValueAtTime(baseFreq, startTime + Math.min(0.028, safeDur * 0.25));
            env.gain.setValueAtTime(0.001, startTime);
            env.gain.linearRampToValueAtTime(safeVol, startTime + 0.01);
            env.gain.exponentialRampToValueAtTime(0.001, startTime + safeDur);
        } else if (inst === 'accordion') {
            addFilter('lowpass', 2400, 0.7);
            // Dual detuned square reed chorus for classic squeezebox warmth!
            const osc2 = this.ctx.createOscillator();
            osc2.type = 'square';
            osc2.frequency.setValueAtTime(baseFreq + 3.2, startTime);
            const g2 = this.ctx.createGain();
            g2.gain.setValueAtTime(0.45, startTime);
            osc2.connect(g2);
            g2.connect(env);
            this.cleanupOnEnd(osc2, [g2]);
            osc2.start(startTime);
            osc2.stop(stopAt);
            createdNodes.push(osc2);

            env.gain.setValueAtTime(0.001, startTime);
            env.gain.linearRampToValueAtTime(safeVol * 0.82, startTime + 0.016);
            env.gain.setValueAtTime(safeVol * 0.72, startTime + Math.max(0.02, safeDur * 0.78));
            env.gain.exponentialRampToValueAtTime(0.001, startTime + safeDur);
        } else if (inst === 'whistle') {
            osc.type = 'triangle';
            const oscHarm = this.ctx.createOscillator();
            oscHarm.type = 'square';
            oscHarm.frequency.setValueAtTime(baseFreq, startTime);
            const hGain = this.ctx.createGain();
            hGain.gain.setValueAtTime(0.28, startTime);
            oscHarm.connect(hGain);
            hGain.connect(env);
            this.cleanupOnEnd(oscHarm, [hGain]);
            oscHarm.start(startTime);
            oscHarm.stop(stopAt);
            createdNodes.push(oscHarm);

            if (safeDur >= 0.22) {
                attachVibrato(osc.frequency, 5.5, baseFreq * 0.011);
                attachVibrato(oscHarm.frequency, 5.5, baseFreq * 0.011);
            }
            env.gain.setValueAtTime(0.001, startTime);
            env.gain.linearRampToValueAtTime(safeVol * 1.15, startTime + 0.014);
            env.gain.exponentialRampToValueAtTime(0.001, startTime + safeDur);
        } else if (inst === 'pluck' || inst === 'banjo') {
            addFilter('highpass', inst === 'banjo' ? 280 : 120, 0.7);
            const decay = Math.min(safeDur, inst === 'banjo' ? 0.16 : 0.22);
            env.gain.setValueAtTime(safeVol * 1.1, startTime);
            env.gain.exponentialRampToValueAtTime(0.001, startTime + Math.max(0.04, decay));
        } else if (inst === 'balalaika') {
            addFilter('highpass', 240, 0.7);
            // Rapid Russian tremolo amplitude flutter!
            const trem = this.ctx.createOscillator();
            const tremGain = this.ctx.createGain();
            const tremBase = this.ctx.createGain();
            trem.type = 'square';
            trem.frequency.setValueAtTime(12.5, startTime);
            tremGain.gain.setValueAtTime(safeVol * 0.4, startTime);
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
            voiceOut = tremBase;
        } else if (inst === 'marimba') {
            osc.type = 'triangle';
            addFilter('lowpass', 1800, 1.0);
            env.gain.setValueAtTime(safeVol * 1.25, startTime);
            env.gain.exponentialRampToValueAtTime(0.001, startTime + Math.min(safeDur, 0.24));
        } else if (inst === 'erhu') {
            addFilter('bandpass', Math.min(3400, baseFreq * 2.1), 1.1);
            // Expressive upward Asian bowed pitch slide!
            osc.frequency.setValueAtTime(Math.max(20, baseFreq * 0.92), startTime);
            osc.frequency.linearRampToValueAtTime(baseFreq, startTime + Math.min(0.06, safeDur * 0.35));
            if (safeDur >= 0.20) {
                attachVibrato(osc.frequency, 5.2, baseFreq * 0.014);
            }
            const atk = Math.min(0.03, safeDur * 0.25);
            env.gain.setValueAtTime(0.001, startTime);
            env.gain.linearRampToValueAtTime(safeVol * 1.45, startTime + atk);
            env.gain.exponentialRampToValueAtTime(0.001, startTime + safeDur);
        } else {
            // Classic YM2149 'lead' square wave
            env.gain.setValueAtTime(safeVol, startTime);
            env.gain.exponentialRampToValueAtTime(0.001, startTime + safeDur);
        }

        // Real-time in-note drunken "Lall-Effekt" pitch drift for sustained notes!
        if (lallIntensity > 0.1 && safeDur >= 0.16) {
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
        voiceOut.connect(dest);

        this.cleanupOnEnd(osc, disconnectList);
        osc.start(startTime);
        osc.stop(stopAt);

        return createdNodes;
    }

    playNoise(
        startTime,
        duration,
        volume = 0.15,
        outputNode = null,
        filterFreq = 0,
        filterType = 'bandpass',
        q = 1.0
    ) {
        if (!this.isInitialized || !this.ctx || !this.noiseBuffer) return [];

        const safeDur = Math.max(0.02, duration);
        const safeVol = Math.max(0.002, volume);
        const dest = outputNode || this.masterInput;

        const noiseSource = this.ctx.createBufferSource();
        noiseSource.buffer = this.noiseBuffer;
        noiseSource.loop = true;

        const gain = this.ctx.createGain();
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

        gain.connect(dest);
        this.cleanupOnEnd(noiseSource, cleanupNodes);
        noiseSource.start(startTime);
        noiseSource.stop(startTime + safeDur + 0.015);
        return [noiseSource];
    }

    /**
     * Synthesizes YM2149-style percussion (kick, snare, hat, shaker, rim, woodblock, clap, gong).
     */
    playDrum(freq, startTime, duration, volume = 0.2, outputNode = null, drumType = 'drum') {
        if (!this.isInitialized || !this.ctx) return [];

        const dest = outputNode || this.masterInput;
        const resolved = drumType === 'drum' ? (freq < 180 ? 'kick' : 'snare') : drumType;
        const nodes = [];

        if (resolved === 'kick') {
            const kickDur = Math.min(Math.max(0.07, duration), 0.16);
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(145, startTime);
            osc.frequency.exponentialRampToValueAtTime(42, startTime + kickDur);
            gain.gain.setValueAtTime(Math.max(0.002, volume * 0.9), startTime);
            gain.gain.exponentialRampToValueAtTime(0.001, startTime + kickDur);
            osc.connect(gain);
            gain.connect(dest);
            this.cleanupOnEnd(osc, [gain]);
            osc.start(startTime);
            osc.stop(startTime + kickDur + 0.01);
            nodes.push(osc);
            nodes.push(...this.playNoise(startTime, 0.025, volume * 0.3, dest, 600, 'lowpass'));
        } else if (resolved === 'hat') {
            nodes.push(...this.playNoise(startTime, Math.min(duration, 0.048), volume * 0.55, dest, 5800, 'highpass'));
        } else if (resolved === 'shaker') {
            nodes.push(...this.playNoise(startTime, Math.min(duration, 0.075), volume * 0.42, dest, 4600, 'highpass', 0.8));
        } else if (resolved === 'rim') {
            nodes.push(...this.playNoise(startTime, 0.032, volume * 0.8, dest, 1700, 'bandpass', 3.0));
        } else if (resolved === 'woodblock') {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            const f = Math.max(420, Math.min(1300, freq * 2.2));
            osc.frequency.setValueAtTime(f, startTime);
            osc.frequency.exponentialRampToValueAtTime(f * 0.72, startTime + 0.045);
            gain.gain.setValueAtTime(Math.max(0.002, volume * 1.1), startTime);
            gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.05);
            osc.connect(gain);
            gain.connect(dest);
            this.cleanupOnEnd(osc, [gain]);
            osc.start(startTime);
            osc.stop(startTime + 0.055);
            nodes.push(osc);
        } else if (resolved === 'clap') {
            // Double-burst retro handclap!
            nodes.push(...this.playNoise(startTime, 0.04, volume * 0.8, dest, 1450, 'bandpass', 1.5));
            nodes.push(...this.playNoise(startTime + 0.015, 0.09, volume * 0.85, dest, 1300, 'bandpass', 1.2));
        } else if (resolved === 'gong') {
            // Shimmering Asian lion-dance gong crash!
            nodes.push(...this.playNoise(startTime, 1.35, volume * 0.95, dest, 950, 'bandpass', 0.7));
            nodes.push(...this.playNoise(startTime, 1.05, volume * 0.55, dest, 2600, 'highpass', 0.8));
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
            // Crisp snare
            const snareDur = Math.min(Math.max(0.05, duration), 0.14);
            nodes.push(...this.playNoise(startTime, snareDur, volume, dest, 1800, 'bandpass'));

            const body = this.ctx.createOscillator();
            const bodyGain = this.ctx.createGain();
            body.type = 'square';
            body.frequency.setValueAtTime(195, startTime);
            body.frequency.exponentialRampToValueAtTime(95, startTime + 0.05);
            bodyGain.gain.setValueAtTime(Math.max(0.002, volume * 0.38), startTime);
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
        this.playTone(800, now, 0.045, 0.18);
        this.playTone(1200, now + 0.04, 0.065, 0.18);
    }

    playConfirmSFX() {
        this.resume();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        this.playTone(400, now, 0.06, 0.25);
        this.playTone(600, now + 0.06, 0.06, 0.25);
        this.playTone(1000, now + 0.12, 0.14, 0.26);
    }

    playErrorSFX() {
        this.resume();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        this.playTone(180, now, 0.12, 0.26);
        this.playTone(130, now + 0.10, 0.20, 0.26);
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
        this.playNoise(now, 0.28, 0.16, null, 520, 'lowpass');
        this.playNoise(now + 0.04, 0.38, 0.10, null, 3800, 'highpass');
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