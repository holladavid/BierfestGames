/**
 * Plays the music. The notes are turned into sound by YmReplayer (a YM2149 in software); this
 * class streams what it renders into Web Audio, a small piece at a time and a little ahead of
 * the speakers.
 * - Looping with a lead-in, starting at the chorus, speed-up per loop, the drunken slur: all set
 *   in the track's JSON file and in the replayer
 * - Reports the current beat and section, for the lights and dancers that move to the music
 */
import YmReplayer from './YmReplayer.js';

const LOOK_AHEAD = 2.0;    // seconds of sound ready to play: a hidden tab runs timers once a second
const PUMP_MS = 100;
const PIECE = 0.1;         // seconds per audio buffer
const PER_PUMP = 0.4;      // seconds rendered at most in one go, so that the game does not stutter

export default class MusicPlayer {
    constructor(synth) {
        this.synth = synth;
        this.isPlaying = false;
        this.isLooping = false;
        this.activeTimeouts = [];

        this.trackGain = null;
        this.canvas = null;    // the filter of a song that is played inside while we are outside
        this.activeNodes = [];
        this.trackCache = {};

        // for the testing office (core/Meter.js), since the start: ms it took to make so many seconds of sound, and how often
        // the speakers had already played all of it, and for how long there was nothing then
        this.made = { ms: 0, seconds: 0, gaps: 0, missing: 0 };

        this.replayer = null;
        this.startFrame = 0;   // the context's sample frame at which the song began
        this.sections = [];
        this.currentTrackId = null;
    }

    registerTrack(id, trackData) {
        if (id && trackData) {
            this.trackCache[id] = trackData;
        }
    }

    /** A registered track, or undefined. */
    getTrack(id) {
        return this.trackCache[id];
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
        if (!this.isPlaying || !this.synth?.ctx || !this.replayer) return 0;
        const { currentTime, sampleRate } = this.synth.ctx;
        return this.replayer.beatAt(currentTime * sampleRate - this.startFrame);
    }

    /**
     * Faster (above 1) or slower while the song plays, without changing its pitch. What is on its way
     * to the speakers stays as it is: whoever wants to hear it soon starts the song with a short `lookAhead`.
     */
    setPace(pace) {
        if (this.isPlaying) this.replayer?.setPace(pace);
    }

    /**
     * Somebody opens the tent, or lets the canvas fall again: from now on this song, started with `muffled`, comes through
     * up to that frequency in Hz. `seconds`: how long that takes.
     */
    setMuffled(hertz, seconds = 0.12) {
        const { canvas, synth } = this;
        if (!this.isPlaying || !canvas || !synth?.ctx) return;
        const now = synth.ctx.currentTime;
        canvas.frequency.cancelScheduledValues(now);
        canvas.frequency.setValueAtTime(canvas.frequency.value, now);
        canvas.frequency.exponentialRampToValueAtTime(hertz, now + seconds);
    }

    /** The notes that sound right now (see YmReplayer.notesAt), or null while nothing plays. */
    getNotes() {
        if (!this.isPlaying || !this.synth?.ctx || !this.replayer) return null;
        const { currentTime, sampleRate } = this.synth.ctx;
        return this.replayer.notesAt(currentTime * sampleRate - this.startFrame);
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

    /**
     * options: loop, startAtBeat, muffled: the frequency in Hz above which nothing comes through
     * (the band as it sounds from outside the tent), and lookAhead in seconds (Infinity when rendering offline,
     * where no timer can keep up: everything up to the end of the song is made at once).
     */
    playTrack(trackData, bac = 0.0, options = {}) {
        this.stop();
        if (!trackData || !trackData.ym2149_channels) return;

        this.synth.resume();
        const ctx = this.synth.ctx;
        if (!ctx) return;

        this.isPlaying = true;
        this.isLooping = typeof options.loop === 'boolean'
            ? options.loop
            : Boolean(trackData.loop);
        this.currentTrackId = trackData.id || null;
        this.sections = Array.isArray(trackData.sections) ? trackData.sections : [];

        const rate = ctx.sampleRate;
        const replayer = new YmReplayer(trackData, {
            sampleRate: rate, bac, startBeat: options.startAtBeat, loop: this.isLooping
        });
        this.replayer = replayer;

        // "gain" in the track file evens out the differences between the arrangements.
        const trackGain = ctx.createGain();
        trackGain.gain.setValueAtTime(trackData.gain ?? 1.0, ctx.currentTime);
        const out = this.synth.musicInput || this.synth.masterInput;
        this.canvas = null;
        if (options.muffled) {
            const canvas = ctx.createBiquadFilter();
            canvas.type = 'lowpass';
            canvas.frequency.value = options.muffled;
            trackGain.connect(canvas);
            canvas.connect(out);
            this.canvas = canvas;
        } else {
            trackGain.connect(out);
        }
        const nodes = [];
        this.trackGain = trackGain;
        this.activeNodes = nodes;

        const lookAhead = options.lookAhead ?? LOOK_AHEAD;
        const pieceFrames = Math.round(PIECE * rate);
        this.startFrame = Math.ceil((ctx.currentTime + 0.05) * rate);
        let frames = 0; // rendered and scheduled so far
        let lastPump = ctx.currentTime;

        const pump = () => {
            if (!this.isPlaying || this.trackGain !== trackGain) return;
            const now = ctx.currentTime;

            // The timer was held up for longer than the music lasted: carry on from here.
            if (!replayer.done && this.startFrame + frames < now * rate) {
                this.made.gaps++;
                this.made.missing += now - (this.startFrame + frames) / rate;
                this.startFrame = Math.ceil((now + 0.05) * rate) - frames;
            }

            // A throttled timer (hidden tab) calls seldom, so then render all that is missing.
            const budget = now - lastPump > 0.5 || !Number.isFinite(lookAhead) ? Infinity : PER_PUMP * rate;
            lastPump = now;
            const horizon = Number.isFinite(lookAhead)
                ? (now + lookAhead) * rate
                : this.startFrame + replayer.round.samples + rate;

            let done = 0;
            const began = performance.now();
            while (this.startFrame + frames < horizon && done < budget && !replayer.done) {
                const buffer = ctx.createBuffer(2, pieceFrames, rate);
                const got = replayer.render(buffer.getChannelData(0), buffer.getChannelData(1), pieceFrames);
                const source = ctx.createBufferSource();
                source.buffer = buffer;
                source.connect(trackGain);
                source.start((this.startFrame + frames) / rate);
                nodes.push(source);
                source.addEventListener('ended', () => {
                    const at = nodes.indexOf(source);
                    if (at >= 0) nodes.splice(at, 1);
                    source.disconnect();
                }, { once: true });
                frames += got;
                done += got;
            }
            this.made.ms += performance.now() - began;
            this.made.seconds += done / rate;

            if (replayer.done && now * rate >= this.startFrame + frames) {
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
