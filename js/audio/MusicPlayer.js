/**
 * Precision Chiptune Tracker Engine
 * Parses JSON tracks, applies YM2149 instruments & drums,
 * stops cleanly without dangling oscillators, and syncs beats for UI/animations.
 */
const DRUM_INSTRUMENTS = new Set(['drum', 'kick', 'snare', 'hat']);

export default class MusicPlayer {
    constructor(synth) {
        this.synth = synth;
        this.isPlaying = false;
        this.isLooping = false;
        this.activeTimeouts = [];

        this.trackGain = null;
        this.activeNodes = [];

        // Timing sync variables
        this.startTime = 0;
        this.baseSecondsPerBeat = 0.5;
        this.effectiveSecondsPerBeat = 0.5;
        this.tempoStretch = 1.0;
        this.totalLoopBeats = 32;
    }

    stop() {
        this.isPlaying = false;
        this.isLooping = false;
        this.activeTimeouts.forEach(t => clearTimeout(t));
        this.activeTimeouts = [];

        const oldGain = this.trackGain;
        const oldNodes = this.activeNodes;
        this.trackGain = null;
        this.activeNodes = [];

        if (!oldGain || !this.synth?.ctx) return;

        const now = this.synth.ctx.currentTime;
        try {
            oldGain.gain.cancelScheduledValues(now);
            oldGain.gain.setValueAtTime(Math.max(0.0001, oldGain.gain.value), now);
            oldGain.gain.linearRampToValueAtTime(0.0001, now + 0.015);
        } catch (_) {}

        setTimeout(() => {
            oldNodes.forEach(node => {
                try { node.stop(); } catch (_) {}
                try { node.disconnect(); } catch (_) {}
            });
            try { oldGain.disconnect(); } catch (_) {}
        }, 25);
    }

    /**
     * Returns the exact current beat float (clamped >= 0) based on WebAudio Clock.
     */
    getCurrentBeat() {
        if (!this.isPlaying || !this.synth?.ctx || this.effectiveSecondsPerBeat <= 0) return 0;
        const elapsedSeconds = Math.max(0, this.synth.ctx.currentTime - this.startTime);
        return (elapsedSeconds / this.effectiveSecondsPerBeat) % this.totalLoopBeats;
    }

    normalizeChannel(channel, channelIndex) {
        if (Array.isArray(channel)) {
            return {
                instrument: channelIndex === 1 ? 'bass' : 'lead',
                volume: channelIndex === 0 ? 0.22 : 0.16,
                track: channel
            };
        }
        return {
            instrument: channel?.instrument || 'lead',
            volume: channel?.volume ?? 0.2,
            track: Array.isArray(channel?.track) ? channel.track : []
        };
    }

    computeTotalBeats(channels, explicitTotal) {
        if (explicitTotal && explicitTotal > 0) return explicitTotal;
        let maxBeats = 0;
        Object.values(channels).forEach((rawCh, idx) => {
            const ch = this.normalizeChannel(rawCh, idx);
            const sum = ch.track.reduce((acc, item) => acc + (item.duration || 0), 0);
            if (sum > maxBeats) maxBeats = sum;
        });
        return Math.max(1, maxBeats);
    }

    playTrack(trackData, bac = 0.0) {
        this.stop();
        if (!trackData || !trackData.ym2149_channels) return;

        this.synth.resume();
        if (!this.synth.ctx) return;

        this.isPlaying = true;
        this.isLooping = Boolean(trackData.loop);

        const bpm = trackData.tempo_bpm || 140;
        const drunkenness = Math.min(Math.max(bac, 0) / 3.0, 1.0);
        const channels = trackData.ym2149_channels;

        this.baseSecondsPerBeat = 60 / bpm;
        this.tempoStretch = 1.0 + (drunkenness * 0.7);
        this.effectiveSecondsPerBeat = this.baseSecondsPerBeat * this.tempoStretch;
        this.totalLoopBeats = this.computeTotalBeats(channels, trackData.total_beats);

        const cycleGain = this.synth.ctx.createGain();
        cycleGain.gain.setValueAtTime(1.0, this.synth.ctx.currentTime);
        cycleGain.connect(this.synth.masterGain);

        const cycleNodes = [];
        this.trackGain = cycleGain;
        this.activeNodes = cycleNodes;

        const playCycle = (scheduledStartTime) => {
            if (!this.isPlaying || this.trackGain !== cycleGain) return;

            const now = this.synth.ctx.currentTime;
            const cycleStart = Math.max(scheduledStartTime, now + 0.02);
            this.startTime = cycleStart;

            let maxChannelDuration = this.totalLoopBeats * this.effectiveSecondsPerBeat;

            Object.values(channels).forEach((rawCh, chIndex) => {
                const channel = this.normalizeChannel(rawCh, chIndex);
                let timeOffset = 0;

                channel.track.forEach((item, noteIndex) => {
                    const baseDuration = (item.duration || 0.25) * this.baseSecondsPerBeat;
                    const jitter = drunkenness * 0.12 * Math.sin(noteIndex * 1.7);
                    const actualDuration = Math.max(0.08, (baseDuration * this.tempoStretch) + jitter);

                    const noteTime = cycleStart + timeOffset;
                    const baseFreq = this.synth.noteToFreq(item.note);
                    const inst = item.inst || channel.instrument || 'lead';

                    if (baseFreq > 0) {
                        let nodes = [];
                        if (DRUM_INSTRUMENTS.has(inst)) {
                            nodes = this.synth.playDrum(
                                baseFreq,
                                noteTime,
                                actualDuration,
                                channel.volume,
                                cycleGain,
                                inst
                            );
                        } else {
                            let detuneHz = 0;
                            if (drunkenness > 0.1) {
                                const maxDetune = baseFreq * 0.10 * drunkenness;
                                detuneHz = maxDetune * Math.sin(noteIndex * 2.5);
                            }
                            nodes = this.synth.playTone(
                                baseFreq,
                                noteTime,
                                actualDuration,
                                channel.volume,
                                detuneHz,
                                inst,
                                cycleGain
                            );
                        }

                        nodes.forEach(node => {
                            cycleNodes.push(node);
                            node.addEventListener('ended', () => {
                                const idx = cycleNodes.indexOf(node);
                                if (idx >= 0) cycleNodes.splice(idx, 1);
                            }, { once: true });
                        });
                    }

                    timeOffset += actualDuration;
                });

                if (timeOffset > maxChannelDuration) {
                    maxChannelDuration = timeOffset;
                }
            });

            if (this.isLooping) {
                const nextStart = cycleStart + maxChannelDuration;
                const wakeMs = Math.max(20, (nextStart - this.synth.ctx.currentTime - 0.08) * 1000);
                const loopTimeout = setTimeout(() => {
                    if (this.isPlaying && this.isLooping && this.trackGain === cycleGain) {
                        playCycle(nextStart);
                    }
                }, wakeMs);
                this.activeTimeouts.push(loopTimeout);
            } else {
                const endMs = Math.max(20, (cycleStart + maxChannelDuration - this.synth.ctx.currentTime) * 1000);
                const endTimeout = setTimeout(() => {
                    if (this.trackGain === cycleGain) {
                        this.isPlaying = false;
                    }
                }, endMs);
                this.activeTimeouts.push(endTimeout);
            }
        };

        playCycle(this.synth.ctx.currentTime + 0.05);
    }

    /**
     * Plays a sponsor anthem (supports both doc/sponsors.json and data/sponsors.json formats).
     */
    playSponsorAnthem(sponsor, bac = 0.0) {
        if (!sponsor) return;

        if (sponsor.chiptune_anthem && sponsor.chiptune_anthem.ym2149_channels) {
            this.playTrack({
                tempo_bpm: sponsor.chiptune_anthem.tempo_bpm || 115,
                loop: false,
                ym2149_channels: sponsor.chiptune_anthem.ym2149_channels
            }, bac);
            return;
        }

        if (Array.isArray(sponsor.anthem)) {
            this.playTrack({
                tempo_bpm: 120,
                loop: false,
                ym2149_channels: {
                    channel_A: { instrument: 'lead', volume: 0.22, track: sponsor.anthem }
                }
            }, bac);
        }
    }
}