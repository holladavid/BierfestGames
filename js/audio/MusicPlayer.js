/**
 * Precision Chiptune Tracker Engine (v0.3 Tier 1)
 * - Full looping, startAtBeat/Chorus entry, live section reporting
 * - Groove engine: swing shuffle, accents that follow the meter, Chorus energy boost
 * - Set per track in its JSON file: meter, swing, a lead-in that is skipped when the track
 *   loops, speed-up per loop and a bagpipe drone
 * - Explicit chip arpeggio support + safe octave shimmer on long channel_C notes
 * - Real-time drunken Lall-Effekt (tempo stretch + jitter + in-note pitch bend)
 * - Look-ahead scheduling: notes become audio nodes only shortly before they sound
 */
const DRUM_INSTRUMENTS = new Set([
    'drum', 'kick', 'snare', 'hat', 'shaker', 'rim', 'woodblock', 'clap', 'gong'
]);

// Every node that is waiting to sound costs the audio thread time. A whole cycle of the title
// waltz is more than 3000 of them, which weak devices cannot keep up with: the sound breaks
// off. So only this much music exists at any time, topped up by a timer.
const LOOK_AHEAD = 2.0;   // seconds; a hidden tab may run timers only once a second
const PUMP_MS = 250;
const TOO_LATE = 0.05;    // after a stall, skip missed notes instead of playing them at once

// Length of a bar in (quarter) beats; a track without "meter" is in 4/4.
const BAR_BEATS = { '2/4': 2, '4/4': 4, '3/4': 3, '6/8': 3 };

/** True between the beats a listener taps along to (6/8 is counted in dotted quarters). */
function betweenPulses(beat, meter) {
    if (meter === '6/8') return beat % 1.5 > 0.06 && beat % 1.5 < 1.44;
    return beat % 1.0 > 0.25 && beat % 1.0 < 0.75;
}

export default class MusicPlayer {
    constructor(synth) {
        this.synth = synth;
        this.isPlaying = false;
        this.isLooping = false;
        this.activeTimeouts = [];

        this.trackGain = null;
        this.activeNodes = [];
        this.trackCache = {};

        this.cycle = null;      // the time round that is sounding
        this.nextCycle = null;  // laid out, waiting for its start
        this.baseSecondsPerBeat = 0.5;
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
        if (!this.isPlaying || !this.synth?.ctx || !this.cycle) return 0;
        const now = this.synth.ctx.currentTime;
        const { start, beatOffset, secPerBeat } =
            this.nextCycle && now >= this.nextCycle.start ? this.nextCycle : this.cycle;
        const elapsedBeats = Math.max(0, now - start) / secPerBeat;
        return (beatOffset + elapsedBeats) % this.totalLoopBeats;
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

    /**
     * options: loop, startAtBeat, and lookAhead in seconds (Infinity when rendering offline,
     * where no timer can keep up).
     */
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

        const swing = trackData.swing || 0;
        const chorusBoost = trackData.chorus_boost || 1.12;
        const barBeats = BAR_BEATS[trackData.meter] || 4;
        const { per_loop: speedUp = 0, max: maxSpeedUp = 0 } = trackData.accelerando || {};
        const drone = trackData.drone;

        const bpm = trackData.tempo_bpm || 140;
        const drunkenness = Math.min(Math.max(bac, 0) / 3.0, 1.0);
        const channels = trackData.ym2149_channels;

        this.baseSecondsPerBeat = 60 / bpm;
        this.tempoStretch = 1.0 + (drunkenness * 0.65);
        this.totalLoopBeats = this.computeTotalBeats(channels, trackData.total_beats);

        const withinLoop = (beat) => Math.max(0, Math.min(this.totalLoopBeats - 0.5, Number(beat) || 0));
        const initialBeat = withinLoop(options.startAtBeat);
        const loopStart = withinLoop(trackData.loop_start_beat);

        // "gain" in the track file evens out the differences between the arrangements.
        const cycleGain = this.synth.ctx.createGain();
        cycleGain.gain.setValueAtTime(trackData.gain ?? 1.0, this.synth.ctx.currentTime);
        cycleGain.connect(this.synth.masterInput || this.synth.masterGain);

        const cycleNodes = [];
        this.trackGain = cycleGain;
        this.activeNodes = cycleNodes;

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

        // Works out what sounds when, without creating a single audio node yet.
        const layOutCycle = (scheduledStartTime, startBeatOffset, cycleIndex) => {
            // Kalinka gets faster every time round; playTrack() starts over at the old speed.
            const cycleRate = 1.0 + Math.min(maxSpeedUp, cycleIndex * speedUp);
            const cycleSecPerBeat = (this.baseSecondsPerBeat * this.tempoStretch) / cycleRate;

            const cycleStart = Math.max(scheduledStartTime, this.synth.ctx.currentTime + 0.02);
            const events = [];

            const expectedBeats = Math.max(0.5, this.totalLoopBeats - startBeatOffset);
            let maxChannelDuration = expectedBeats * cycleSecPerBeat;

            // Bagpipe drone (Irish fifth) underneath the chorus of The Wild Rover
            if (drone && typeof this.synth.playDrone === 'function') {
                const from = Math.max(drone.from_beat || 0, startBeatOffset);
                const length = this.totalLoopBeats - 0.5 - from;
                if (length >= 1) {
                    const tStart = cycleStart + (from - startBeatOffset) * cycleSecPerBeat;
                    const tDur = length * cycleSecPerBeat;
                    drone.notes.forEach((note, i) => events.push({
                        time: tStart,
                        play: () => this.synth.playDrone(
                            this.synth.noteToFreq(note), tStart, tDur, i ? 0.032 : 0.042, cycleGain, i ? 0.18 : -0.18
                        )
                    }));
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
                    if (beatCursor % barBeats < 0.06) vel *= 1.08;
                    else if (betweenPulses(beatCursor, trackData.meter)) vel *= 0.80;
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
                        let detuneHz = 0;
                        if (!isDrum && drunkenness > 0.1) {
                            const maxDetune = baseFreq * 0.09 * drunkenness;
                            detuneHz = maxDetune * Math.sin(noteIndex * 2.5);
                        }
                        events.push({
                            time: noteTime,
                            play: () => (isDrum
                                ? this.synth.playDrum(
                                    baseFreq, noteTime, actualDuration, finalVol, cycleGain, inst, extra
                                )
                                : this.synth.playTone(
                                    baseFreq, noteTime, actualDuration, finalVol, detuneHz, inst,
                                    cycleGain, drunkenness, extra
                                ))
                        });
                    }

                    timeOffset += actualDuration;
                    beatCursor += durBeats;
                });

                if (timeOffset > maxChannelDuration) {
                    maxChannelDuration = timeOffset;
                }
            });

            events.sort((a, b) => a.time - b.time);
            return {
                events,
                next: 0,
                index: cycleIndex,
                start: cycleStart,
                end: cycleStart + maxChannelDuration,
                beatOffset: startBeatOffset,
                secPerBeat: cycleSecPerBeat
            };
        };

        const lookAhead = options.lookAhead ?? LOOK_AHEAD;
        let queue = layOutCycle(this.synth.ctx.currentTime + 0.05, initialBeat, 0);
        this.cycle = queue;
        this.nextCycle = null;

        // Turns the notes of the next moments into audio nodes, then sleeps.
        const pump = () => {
            if (!this.isPlaying || this.trackGain !== cycleGain) return;
            const now = this.synth.ctx.currentTime;

            if (this.nextCycle && now >= this.nextCycle.start) {
                this.cycle = this.nextCycle;
                this.nextCycle = null;
            }
            const allCreated = queue.next >= queue.events.length;
            if (this.isLooping && allCreated && queue.end < now + LOOK_AHEAD) {
                queue = layOutCycle(queue.end, loopStart, queue.index + 1);
                this.nextCycle = queue;
            }

            while (queue.next < queue.events.length && queue.events[queue.next].time < now + lookAhead) {
                const event = queue.events[queue.next++];
                if (event.time >= now - TOO_LATE) registerNodes(event.play());
            }

            if (!this.isLooping && now >= queue.end) {
                this.isPlaying = false;
                return;
            }
            this.activeTimeouts = [setTimeout(pump, PUMP_MS)];
        };

        pump();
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
