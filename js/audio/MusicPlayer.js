/**
 * Precision Chiptune Tracker Engine (v0.3 Tier 1)
 * - Full looping, startAtBeat/Chorus entry, live section reporting
 * - Groove engine: per-song swing shuffle, beat velocity accents, Chorus energy boost
 * - Explicit chip arpeggio support + safe octave shimmer on long channel_C notes
 * - Real-time drunken Lall-Effekt (tempo stretch + jitter + in-note pitch bend)
 */
const DRUM_INSTRUMENTS = new Set([
    'drum', 'kick', 'snare', 'hat', 'shaker', 'rim', 'woodblock', 'clap', 'gong'
]);

const TRACK_FEEL = {
    grinness:         { swing: 0.14, chorusBoost: 1.12 },
    heineklon:        { swing: 0.02, chorusBoost: 1.14 },
    jaegerkleister:   { swing: 0.00, chorusBoost: 1.12 },
    mack_damions_no8: { swing: 0.16, chorusBoost: 1.12 },
    caronas_extra:    { swing: 0.10, chorusBoost: 1.14 },
    budweicher:       { swing: 0.00, chorusBoost: 1.14 },
    schmirnoffski:    { swing: 0.04, chorusBoost: 1.18 },
    tyger_brew:       { swing: 0.05, chorusBoost: 1.14 },
    bierzelt_polka:   { swing: 0.03, chorusBoost: 1.12 }
};

export default class MusicPlayer {
    constructor(synth) {
        this.synth = synth;
        this.isPlaying = false;
        this.isLooping = false;
        this.activeTimeouts = [];

        this.trackGain = null;
        this.activeNodes = [];
        this.trackCache = {};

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

    getCurrentBeat() {
        if (!this.isPlaying || !this.synth?.ctx || this.effectiveSecondsPerBeat <= 0) return 0;
        const elapsedSeconds = Math.max(0, this.synth.ctx.currentTime - this.startTime);
        const elapsedBeats = elapsedSeconds / this.effectiveSecondsPerBeat;
        return (this.cycleBeatOffset + elapsedBeats) % this.totalLoopBeats;
    }

    getSectionAtBeat(beat) {
        if (this.sections.length === 0) return null;
        let active = this.sections[0]?.name || null;
        for (const sec of this.sections) {
            if (beat >= sec.startBeat) active = sec.name;
        }
        return active;
    }

    getCurrentSection() {
        if (!this.isPlaying) return null;
        return this.getSectionAtBeat(this.getCurrentBeat());
    }

    isChorus() {
        return this.getCurrentSection() === 'CHORUS';
    }

    normalizeChannel(channel, channelIndex) {
        if (Array.isArray(channel)) {
            return {
                instrument: channelIndex === 1 ? 'bass' : 'lead',
                volume: channelIndex === 0 ? 0.22 : 0.16,
                arp: null,
                pan: undefined,
                echo: undefined,
                track: channel
            };
        }
        return {
            instrument: channel?.instrument || 'lead',
            volume: channel?.volume ?? 0.2,
            arp: channel?.arp || null,
            pan: typeof channel?.pan === 'number' ? channel.pan : undefined,
            echo: typeof channel?.echo === 'number' ? channel.echo : undefined,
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

        const feel = TRACK_FEEL[this.currentTrackId] || {};
        const swing = typeof trackData.swing === 'number' ? trackData.swing : (feel.swing || 0);
        const chorusBoost = feel.chorusBoost || 1.12;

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

        // "gain" in the track file evens out the differences between the arrangements.
        const cycleGain = this.synth.ctx.createGain();
        cycleGain.gain.setValueAtTime(trackData.gain ?? 1.0, this.synth.ctx.currentTime);
        cycleGain.connect(this.synth.masterInput || this.synth.masterGain);

        const cycleNodes = [];
        this.trackGain = cycleGain;
        this.activeNodes = cycleNodes;

        const playCycle = (scheduledStartTime, startBeatOffset, cycleIndex = 0) => {
            if (!this.isPlaying || this.trackGain !== cycleGain) return;

            // Signature Kalinka accelerando! Resets cleanly when playTrack() is called again.
            const accel = (this.currentTrackId === 'schmirnoffski' && cycleIndex > 0)
                ? Math.min(0.32, cycleIndex * 0.09)
                : 0;
            const cycleRate = 1.0 + accel;
            const cycleSecPerBeat = (this.baseSecondsPerBeat * this.tempoStretch) / cycleRate;
            this.effectiveSecondsPerBeat = cycleSecPerBeat;

            const now = this.synth.ctx.currentTime;
            const cycleStart = Math.max(scheduledStartTime, now + 0.02);
            this.startTime = cycleStart;
            this.cycleBeatOffset = startBeatOffset;

            const expectedBeats = Math.max(0.5, this.totalLoopBeats - startBeatOffset);
            let maxChannelDuration = expectedBeats * cycleSecPerBeat;

            // Track returned nodes helper
            const registerNodes = (nodes) => {
                nodes.forEach(node => {
                    cycleNodes.push(node);
                    node.addEventListener('ended', () => {
                        const idx = cycleNodes.indexOf(node);
                        if (idx >= 0) cycleNodes.splice(idx, 1);
                    }, { once: true });
                });
            };

            // Grinness Irish bagpipe fifth drone (D3 + A3) underneath the CHORUS!
            if (this.currentTrackId === 'grinness' && typeof this.synth.playDrone === 'function') {
                const droneBeatStart = 16;
                const droneBeatEnd = this.totalLoopBeats - 0.5;
                if (startBeatOffset < droneBeatEnd) {
                    const localStart = Math.max(0, droneBeatStart - startBeatOffset);
                    const localDur = Math.max(0, droneBeatEnd - Math.max(startBeatOffset, droneBeatStart));
                    if (localDur >= 1) {
                        const tStart = cycleStart + localStart * cycleSecPerBeat;
                        const tDur = localDur * cycleSecPerBeat;
                        registerNodes(this.synth.playDrone(146.83, tStart, tDur, 0.042, cycleGain, -0.18)); // D3
                        registerNodes(this.synth.playDrone(220.00, tStart, tDur, 0.032, cycleGain,  0.18)); // A3
                    }
                }
            }

            Object.entries(channels).forEach(([channelName, rawCh], chIndex) => {
                const channel = this.normalizeChannel(rawCh, chIndex);
                const notes = this.sliceTrackFromBeat(channel.track, startBeatOffset);
                let timeOffset = 0;
                let beatCursor = startBeatOffset;

                notes.forEach((item, noteIndex) => {
                    const durBeats = item.duration || 0.25;
                    const baseDuration = durBeats * this.baseSecondsPerBeat;
                    const jitter = drunkenness * 0.11 * Math.sin(noteIndex * 1.7);
                    const actualDuration = Math.max(0.055, ((baseDuration * this.tempoStretch) / cycleRate) + jitter);

                    const frac = beatCursor % 1.0;
                    const isOffEighth = Math.abs(frac - 0.5) < 0.06;
                    const swingShift = isOffEighth ? swing * 0.5 * cycleSecPerBeat : 0;

                    const noteTime = cycleStart + timeOffset + swingShift;
                    const baseFreq = this.synth.noteToFreq(item.note);
                    const inst = item.inst || channel.instrument || 'lead';
                    const isChorusNow = this.getSectionAtBeat(beatCursor) === 'CHORUS';
                    const isDrum = DRUM_INSTRUMENTS.has(inst);

                    let vel = typeof item.vel === 'number' ? item.vel : 1.0;
                    if (beatCursor % 4.0 < 0.06) vel *= 1.08;
                    else if (frac > 0.25 && frac < 0.75) vel *= 0.80;
                    if (isChorusNow) vel *= isDrum ? Math.max(1.15, chorusBoost) : chorusBoost;

                    const finalVol = channel.volume * vel;
                    const arp = item.arp || channel.arp ||
                        (channelName === 'channel_C' && !isDrum && durBeats >= 0.75 ? 'oct' : null);

                    const extra = {
                        pan: typeof item.pan === 'number' ? item.pan : channel.pan,
                        echo: typeof item.echo === 'number' ? item.echo : channel.echo,
                        arp,
                        graceCut: inst === 'whistle' && (beatCursor % 2.0 < 0.06) && durBeats >= 0.45
                    };

                    if (baseFreq > 0) {
                        let nodes = [];
                        if (isDrum) {
                            nodes = this.synth.playDrum(
                                baseFreq,
                                noteTime,
                                actualDuration,
                                finalVol,
                                cycleGain,
                                inst,
                                extra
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
                                finalVol,
                                detuneHz,
                                inst,
                                cycleGain,
                                drunkenness,
                                extra
                            );
                        }
                        registerNodes(nodes);
                    }

                    timeOffset += actualDuration;
                    beatCursor += durBeats;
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
                        playCycle(nextStart, 0, cycleIndex + 1);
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

        playCycle(this.synth.ctx.currentTime + 0.05, initialBeat, 0);
    }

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
