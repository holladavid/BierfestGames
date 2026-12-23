/**
 * Precision Chiptune Tracker Engine (v0.3)
 * - Full looping support for anthems & background tracks
 * - startAtBeat / chorus_start_beat entry so Lobby previews jump straight into the Chorus
 * - Live section reporting (VERSE / CHORUS) via getCurrentSection() / isChorus()
 * - Sample-accurate scheduling + real-time drunken Lall-Effekt
 */
const DRUM_INSTRUMENTS = new Set([
    'drum', 'kick', 'snare', 'hat', 'shaker', 'rim', 'woodblock', 'clap', 'gong'
]);

export default class MusicPlayer {
    constructor(synth) {
        this.synth = synth;
        this.isPlaying = false;
        this.isLooping = false;
        this.activeTimeouts = [];

        this.trackGain = null;
        this.activeNodes = [];
        this.trackCache = {};

        // Timing & section sync
        this.startTime = 0;
        this.cycleBeatOffset = 0;
        this.baseSecondsPerBeat = 0.5;
        this.effectiveSecondsPerBeat = 0.5;
        this.tempoStretch = 1.0;
        this.totalLoopBeats = 32;
        this.sections = [];
        this.currentTrackId = null;
    }

    registerTrack(id, trackData) {
        if (id && trackData) {
            this.trackCache[id] = trackData;
        }
    }

    toggleMute() {
        return this.synth?.toggleMute ? this.synth.toggleMute() : false;
    }

    isMuted() {
        return Boolean(this.synth?.getMuted?.());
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
     * Exact current beat inside the full song (0..totalLoopBeats), even when started mid-track!
     */
    getCurrentBeat() {
        if (!this.isPlaying || !this.synth?.ctx || this.effectiveSecondsPerBeat <= 0) return 0;
        const elapsedSeconds = Math.max(0, this.synth.ctx.currentTime - this.startTime);
        const elapsedBeats = elapsedSeconds / this.effectiveSecondsPerBeat;
        return (this.cycleBeatOffset + elapsedBeats) % this.totalLoopBeats;
    }

    /**
     * Returns current section name (e.g. 'VERSE', 'CHORUS') if track defines sections.
     */
    getCurrentSection() {
        if (!this.isPlaying || this.sections.length === 0) return null;
        const beat = this.getCurrentBeat();
        let active = this.sections[0]?.name || null;
        for (const sec of this.sections) {
            if (beat >= sec.startBeat) active = sec.name;
        }
        return active;
    }

    isChorus() {
        return this.getCurrentSection() === 'CHORUS';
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

    /**
     * Slices a note array so playback starts cleanly at startBeat (syncs all channels!).
     */
    sliceTrackFromBeat(track, startBeat) {
        if (startBeat <= 0) return track;
        const sliced = [];
        let cursor = 0;

        for (let i = 0; i < track.length; i++) {
            const item = track[i];
            const dur = item.duration || 0.25;
            const end = cursor + dur;

            if (end <= startBeat + 0.0001) {
                cursor = end;
                continue;
            }
            if (cursor < startBeat && end > startBeat) {
                sliced.push({ ...item, duration: Math.max(0.05, end - startBeat) });
            } else {
                sliced.push(item);
            }
            cursor = end;
        }
        return sliced;
    }

    playTrack(trackData, bac = 0.0, options = {}) {
        this.stop();
        if (!trackData || !trackData.ym2149_channels) return;

        this.synth.resume();
        if (!this.synth.ctx) return;

        this.isPlaying = true;
        this.isLooping = typeof options.loop === 'boolean'
            ? options.loop
            : Boolean(trackData.loop);

        this.currentTrackId = trackData.id || null;
        this.sections = Array.isArray(trackData.sections) ? trackData.sections : [];

        const bpm = trackData.tempo_bpm || 140;
        const drunkenness = Math.min(Math.max(bac, 0) / 3.0, 1.0);
        const channels = trackData.ym2149_channels;

        this.baseSecondsPerBeat = 60 / bpm;
        this.tempoStretch = 1.0 + (drunkenness * 0.65);
        this.effectiveSecondsPerBeat = this.baseSecondsPerBeat * this.tempoStretch;
        this.totalLoopBeats = this.computeTotalBeats(channels, trackData.total_beats);

        const initialBeat = Math.max(
            0,
            Math.min(this.totalLoopBeats - 0.5, Number(options.startAtBeat || 0))
        );

        const cycleGain = this.synth.ctx.createGain();
        cycleGain.gain.setValueAtTime(1.0, this.synth.ctx.currentTime);
        cycleGain.connect(this.synth.masterInput || this.synth.masterGain);

        const cycleNodes = [];
        this.trackGain = cycleGain;
        this.activeNodes = cycleNodes;

        const playCycle = (scheduledStartTime, startBeatOffset) => {
            if (!this.isPlaying || this.trackGain !== cycleGain) return;

            const now = this.synth.ctx.currentTime;
            const cycleStart = Math.max(scheduledStartTime, now + 0.02);
            this.startTime = cycleStart;
            this.cycleBeatOffset = startBeatOffset;

            const expectedBeats = Math.max(0.5, this.totalLoopBeats - startBeatOffset);
            let maxChannelDuration = expectedBeats * this.effectiveSecondsPerBeat;

            Object.values(channels).forEach((rawCh, chIndex) => {
                const channel = this.normalizeChannel(rawCh, chIndex);
                const notes = this.sliceTrackFromBeat(channel.track, startBeatOffset);
                let timeOffset = 0;

                notes.forEach((item, noteIndex) => {
                    const baseDuration = (item.duration || 0.25) * this.baseSecondsPerBeat;
                    const jitter = drunkenness * 0.11 * Math.sin(noteIndex * 1.7);
                    const actualDuration = Math.max(0.06, (baseDuration * this.tempoStretch) + jitter);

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
                                const maxDetune = baseFreq * 0.09 * drunkenness;
                                detuneHz = maxDetune * Math.sin(noteIndex * 2.5);
                            }
                            nodes = this.synth.playTone(
                                baseFreq,
                                noteTime,
                                actualDuration,
                                channel.volume,
                                detuneHz,
                                inst,
                                cycleGain,
                                drunkenness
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
                const wakeMs = Math.max(20, (nextStart - this.synth.ctx.currentTime - 0.09) * 1000);
                const loopTimeout = setTimeout(() => {
                    if (this.isPlaying && this.isLooping && this.trackGain === cycleGain) {
                        playCycle(nextStart, 0); // Subsequent loops always play full Verse -> Chorus!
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

        playCycle(this.synth.ctx.currentTime + 0.05, initialBeat);
    }

    /**
     * Plays a sponsor anthem (looping by default!).
     * options: { loop = true, startAtChorus = false, startAtBeat = 0 }
     */
    playSponsorAnthem(sponsor, bac = 0.0, options = {}) {
        if (!sponsor) return;

        const richTrack = sponsor.anthemData || this.trackCache[sponsor.id];
        const loop = typeof options.loop === 'boolean' ? options.loop : true;

        if (richTrack && richTrack.ym2149_channels) {
            const startBeat = options.startAtChorus
                ? (richTrack.chorus_start_beat || 0)
                : (options.startAtBeat || 0);
            this.playTrack(richTrack, bac, { loop, startAtBeat: startBeat });
            return;
        }

        if (sponsor.chiptune_anthem && sponsor.chiptune_anthem.ym2149_channels) {
            this.playTrack({
                id: sponsor.id,
                tempo_bpm: sponsor.chiptune_anthem.tempo_bpm || 115,
                loop,
                ym2149_channels: sponsor.chiptune_anthem.ym2149_channels
            }, bac, { loop });
            return;
        }

        if (Array.isArray(sponsor.anthem)) {
            this.playTrack({
                id: sponsor.id,
                tempo_bpm: 120,
                loop,
                ym2149_channels: {
                    channel_A: { instrument: 'lead', volume: 0.22, track: sponsor.anthem }
                }
            }, bac, { loop });
        }
    }
}