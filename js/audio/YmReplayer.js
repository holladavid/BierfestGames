/**
 * Plays a track the way an Atari ST replay routine would: it puts the parts of the arrangement
 * onto the three voices of the YM2149 and writes the chip's registers 50 times a second.
 *
 *   voice A  the melody
 *   voice B  the second voice; where it is silent, the chord as a shimmering arpeggio, or as a
 *            guitar in the rhythm it is written in, with a shaker in the gaps
 *   voice C  "oom-pah" on one voice: bass, offbeat chords, and the drums on top of both
 *
 * On top of that: an echo of the melody and a snare roll that leads into each chorus.
 * Nothing here needs Web Audio, so a song can be rendered and measured in a test.
 */
import Ym2149 from './Ym2149.js';
import { LEADS, BASSES, STAB, PAD, COMP, SHAKER, NOISES, GONG, DIGI_RATE, digidrum } from './ymInstruments.js';

const TICK = 1 / 50;
const BAR_BEATS = { '2/4': 2, '4/4': 4, '3/4': 3, '6/8': 3 };
const CHORDS = {
    maj: [0, 4, 7], min: [0, 3, 7], 7: [0, 4, 7, 10], min7: [0, 3, 7, 10],
    5: [0, 7, 12], oct: [0, 12], pent: [0, 2, 4, 7, 9]
};
const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const PARTS = { lead: 'channel_A', bass: 'channel_B', chords: 'channel_C', harmony: 'channel_D', drums: 'noise_drums' };
const TAIL = 0.5; // seconds a song that does not loop may ring on

/** Loudness and place of the voices A, B, C in the stereo picture. */
const DESK = [{ gain: 0.16, pan: -0.12 }, { gain: 0.175, pan: 0.45 }, { gain: 0.175, pan: 0 }];
/** How much quieter than written for the melody each role plays, in volume steps of 3 dB. */
const LEVEL = { lead: -1, harmony: -2, pad: -1, comp: -1, bass: 0, stab: -1 };

export function noteToMidi(note) {
    const match = String(note || '').trim().match(/^([A-G])([#b]?)(-?\d+)$/);
    if (!match) return null;
    const [, key, accidental, octave] = match;
    const shift = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
    return (Number(octave) + 1) * 12 + SEMITONES[key] + shift;
}

const hertz = (midi) => 440 * 2 ** ((midi - 69) / 12);

/** True between the beats a listener taps along to (6/8 is counted in dotted quarters). */
function betweenPulses(beat, meter) {
    if (meter === '6/8') return beat % 1.5 > 0.06 && beat % 1.5 < 1.44;
    return beat % 1.0 > 0.25 && beat % 1.0 < 0.75;
}

/** The notes of a channel from `startBeat` on; a note that is already sounding is shortened. */
function notesFrom(channel, startBeat) {
    const notes = [];
    let cursor = 0;
    for (const item of channel) {
        const end = cursor + (item.duration || 0.25);
        if (end > startBeat + 0.0001) {
            notes.push(cursor < startBeat ? { ...item, duration: Math.max(0.05, end - startBeat) } : item);
        }
        cursor = end;
    }
    return notes;
}

export default class YmReplayer {
    /**
     * track: the JSON of data/music. options: sampleRate, bac (the drunker, the slower and more
     * out of tune), startBeat, loop.
     */
    constructor(track, { sampleRate = 44100, bac = 0, startBeat = 0, loop = track.loop } = {}) {
        this.track = track;
        this.sampleRate = sampleRate;
        this.looping = Boolean(loop);
        this.drunk = Math.min(Math.max(bac, 0) / 3, 1);
        this.stretch = 1 + this.drunk * 0.65;
        this.bpm = track.tempo_bpm || 140;
        this.barBeats = BAR_BEATS[track.meter] || 4;
        // comp: the chords are a guitar on voice B. shaker: the beat from which one plays along.
        // syncopated: notes between the beats are as loud as those on it. mix: how loud the voices
        // A, B and C are, compared with other songs. delay: beats until the echo of the melody.
        // arp: volume steps that the shimmering chord is louder
        this.style = {
            bass: 'saw', pad: true, sid: 'chorus', echo: 0.24, fills: true, hats: track.meter === '4/4',
            comp: false, shaker: null, syncopated: false, mix: [1, 1, 1], delay: 0.75, arp: 0,
            ...track.ym
        };

        this.channels = {};
        for (const [role, key] of Object.entries(PARTS)) {
            const channel = track.ym2149_channels?.[key];
            const notes = Array.isArray(channel) ? channel : channel?.track || [];
            this.channels[role] = { instrument: channel?.instrument || 'lead', notes };
        }
        const longest = Object.values(this.channels)
            .map(({ notes }) => notes.reduce((sum, n) => sum + (n.duration || 0), 0));
        this.totalBeats = track.total_beats > 0 ? track.total_beats : Math.max(1, ...longest);

        const within = (beat) => Math.max(0, Math.min(this.totalBeats - 0.5, Number(beat) || 0));
        this.loopStart = within(track.loop_start_beat);

        this.chip = new Ym2149(sampleRate);
        DESK.forEach(({ gain, pan }, i) => Object.assign(this.chip.voices[i], { gain: gain * this.style.mix[i], pan }));
        this.position = 0; // samples rendered so far
        this.pace = 1;     // how much faster than written; setPace()
        this.played = 0;   // samples of the song since this round began: as many as rendered, at pace 1
        this.rounds = [];  // where each time round starts, for whoever wants to know the beat
        this.solo = new Float32Array(0);
        this.echoLine = new Float32Array(Math.max(1, Math.round(((60 * this.style.delay) / this.bpm) * this.stretch * sampleRate)));
        this.echoAt = 0;
        this.echoIn = 0;
        this.echoHigh = 0;
        this.echoLow = 0;
        this.startRound(within(startBeat), 0, 0);
    }

    startRound(startBeat, index, startSample) {
        this.round = this.compile(startBeat, index);
        this.round.startSample = startSample;
        this.played = 0;
        this.round.marks = [{ sample: startSample, played: 0, pace: this.pace }]; // every change of pace
        this.roundIndex = index;
        this.cursor = [0, 0, 0];
        this.drumCursor = 0;
        this.gongCursor = 0;
        this.shakerCursor = 0;
        this.sounding = [null, null, null];
        this.hit = null;
        this.rounds.push(this.round);
        if (this.rounds.length > 4) this.rounds.shift();
    }

    /** Faster (above 1) or slower from the next sample on, while the song goes on; the pitch stays. */
    setPace(pace) {
        if (pace === this.pace) return;
        this.pace = pace;
        const mark = { sample: this.position, played: this.played, pace };
        const { marks } = this.round;
        if (marks.at(-1).sample === this.position) marks.pop();
        marks.push(mark);
    }

    /** Which time round sounds at a sample position, and how many seconds of the song into it. */
    placeAt(sample) {
        let round = this.rounds[0];
        for (const next of this.rounds) if (sample >= next.startSample) round = next;
        let mark = round.marks[0];
        for (const next of round.marks) if (sample >= next.sample) mark = next;
        return { round, seconds: (mark.played + (sample - mark.sample) * mark.pace) / this.sampleRate };
    }

    /** The beat (0..totalBeats) that sounds at a sample position counted from the start. */
    beatAt(sample) {
        const { round, seconds: now } = this.placeAt(sample);
        const seconds = Math.max(0, now);
        return (round.startBeat + seconds / round.secPerBeat) % this.totalBeats;
    }

    /**
     * What each voice plays at a sample position, for whoever shows the musicians:
     * { melody, second, low, drum }, each { inst, role, midi, age in s } or null.
     */
    notesAt(sample) {
        const { round, seconds: t } = this.placeAt(sample);
        const sounding = (events, ring = 0) => {
            let event = null;
            for (const next of events) {
                if (next.start > t) break;
                event = next;
            }
            if (!event || t >= (ring ? event.start + ring : event.end)) return null;
            return { inst: event.inst, role: event.role, midi: event.midi, age: t - event.start };
        };
        const [melody, second, low] = round.voices.map((events) => sounding(events));
        return { melody, second, low, drum: sounding(round.drums, 0.25) };
    }

    get done() {
        return !this.looping
            && this.played >= this.round.samples + TAIL * this.sampleRate;
    }

    sectionAt(beat) {
        let name = null;
        for (const section of this.track.sections || []) {
            if (beat >= section.startBeat || name === null) name = section.name;
        }
        return name;
    }

    // --- The arrangement ----------------------------------------------------

    /** One time round, as three lists of notes for the voices and two of drums. Times in s. */
    compile(startBeat, index) {
        const { per_loop: speedUp = 0, max: maxSpeedUp = 0 } = this.track.accelerando || {};
        const rate = 1 + Math.min(maxSpeedUp, index * speedUp); // Kalinka gets faster every time
        const secPerBeat = ((60 / this.bpm) * this.stretch) / rate;
        const swing = this.track.swing || 0;
        let length = Math.max(0.5, this.totalBeats - startBeat) * secPerBeat;

        const parts = {};
        for (const [role, { instrument, notes }] of Object.entries(this.channels)) {
            const events = [];
            let time = 0;
            let beat = startBeat;
            let previous = null;
            notesFrom(notes, startBeat).forEach((item, n) => {
                const beats = item.duration || 0.25;
                const jitter = this.drunk * 0.11 * Math.sin(n * 1.7);
                const seconds = Math.max(0.055, beats * secPerBeat + jitter);
                const late = Math.abs((beat % 1) - 0.5) < 0.06 ? swing * 0.5 * secPerBeat : 0;
                const midi = noteToMidi(item.note);
                if (midi !== null) {
                    const chorus = this.sectionAt(beat) === 'CHORUS';
                    let velocity = typeof item.vel === 'number' ? item.vel : 1;
                    if (beat % this.barBeats < 0.06) velocity *= 1.08;
                    else if (!this.style.syncopated && betweenPulses(beat, this.track.meter)) velocity *= 0.8;
                    if (chorus) velocity *= 1.12;
                    events.push({
                        start: time + late, end: time + seconds, beat, beats, midi, chorus,
                        inst: item.inst || instrument, chord: Array.isArray(item.arp) ? item.arp : CHORDS[item.arp] || null,
                        step: Math.round((20 * Math.log10(velocity)) / 3),
                        detune: 1 + this.drunk * 0.09 * Math.sin(n * 2.5),
                        slur: this.drunk > 0.1 ? this.drunk * 0.055 * (Math.sin(n * 5.7) >= 0 ? 1 : -1) : 0,
                        accent: beat % 2 < 0.06 && beats >= 0.45,
                        from: previous
                    });
                    previous = midi;
                }
                time += seconds;
                beat += beats;
            });
            parts[role] = events;
            length = Math.max(length, time);
        }

        const low = this.arrangeLow(parts.bass, parts.chords);
        const middle = this.arrangeMiddle(parts.harmony, parts.chords, startBeat, secPerBeat);
        const lead = parts.lead.map((e) => ({ ...e, role: 'lead', patch: LEADS[e.inst] || LEADS.lead }));
        const drums = this.arrangeDrums(parts.drums, startBeat, secPerBeat);

        return {
            startBeat, secPerBeat,
            seconds: length,
            samples: Math.round(length * this.sampleRate),
            voices: [lead, middle, low],
            drums: drums.filter((d) => d.inst !== 'gong'),
            gongs: drums.filter((d) => d.inst === 'gong'),
            shaker: this.arrangeShaker(startBeat, secPerBeat)
        };
    }

    /** Voice C: the bass, and the offbeat chords in the gaps it leaves. */
    arrangeLow(bass, chords) {
        const patch = BASSES[this.style.bass] || BASSES.saw;
        const low = bass.map((e) => ({ ...e, role: 'bass', patch }));
        for (const stab of this.style.comp ? [] : chords) {
            const busy = bass.some((e) => stab.start < e.end - 0.01 && stab.end > e.start + 0.01);
            if (!busy) low.push({ ...stab, role: 'stab', patch: STAB });
        }
        return low.sort((a, b) => a.start - b.start);
    }

    /** Voice B: the second voice where there is one, otherwise the chord held as an arpeggio. */
    arrangeMiddle(harmony, chords, startBeat, secPerBeat) {
        const sung = harmony.map((e) => ({ ...e, role: 'harmony', patch: LEADS[e.inst] || LEADS.lead }));
        if (this.style.comp) return this.arrangeComp(sung, chords);
        if (!this.style.pad) return sung;

        // one chord per half bar, taken from the offbeat chords in it
        const half = this.barBeats / 2;
        const pads = [];
        const end = Math.max(...chords.map((c) => c.beat + c.beats), 0);
        for (let beat = Math.floor(startBeat / half) * half; beat < end - 0.01; beat += half) {
            const chord = chords.find((c) => c.beat >= beat - 0.01 && c.beat < beat + half - 0.01);
            const last = pads[pads.length - 1];
            const current = chord || last?.source;
            if (!current?.chord) continue;
            const from = Math.max(0, (beat - startBeat) * secPerBeat);
            const to = (beat + half - startBeat) * secPerBeat;
            if (last && last.source.midi === current.midi && last.source.chord === current.chord
                && Math.abs(last.end - from) < 0.01) {
                last.end = to;
            } else if (to > from) {
                pads.push({ start: from, end: to, source: current });
            }
        }

        // cut out the stretches where somebody is singing
        const filled = [...sung];
        const drone = this.track.drone; // Irish pipes: a fifth instead of the chords
        for (const pad of pads) {
            let from = pad.start;
            const gaps = [];
            for (const note of sung) {
                if (note.end <= from || note.start >= pad.end) continue;
                gaps.push([from, note.start]);
                from = note.end;
            }
            gaps.push([from, pad.end]);
            const pipes = drone && pad.source.beat >= drone.from_beat
                ? { midi: noteToMidi(drone.notes[0]) + 12, chord: [0, 7] }
                : null;
            for (const [start, stop] of gaps) {
                if (stop - start < 0.12) continue;
                filled.push({
                    ...pad.source, ...pipes, start, end: stop, role: 'pad', patch: PAD, step: this.style.arp, from: null
                });
            }
        }
        return filled.sort((a, b) => a.start - b.start);
    }

    /** Voice B as a guitar: the chords as written, wherever the second voice leaves room. */
    arrangeComp(sung, chords) {
        const strummed = [];
        for (const chord of chords) {
            if (sung.some((note) => note.start < chord.start + 0.01 && note.end > chord.start + 0.01)) continue;
            const next = sung.find((note) => note.start > chord.start);
            strummed.push({ ...chord, end: Math.min(chord.end, next?.start ?? Infinity), role: 'comp', patch: COMP });
        }
        return [...sung, ...strummed].sort((a, b) => a.start - b.start);
    }

    /** Two shakes to the beat, the second one louder. */
    arrangeShaker(startBeat, secPerBeat) {
        const shakes = [];
        if (this.style.shaker === null) return shakes;
        for (let half = Math.ceil(Math.max(startBeat, this.style.shaker) * 2); half < this.totalBeats * 2; half++) {
            shakes.push({ start: (half / 2 - startBeat) * secPerBeat, loud: half % 2 });
        }
        return shakes;
    }

    /**
     * The drums, with a snare roll on the beat before each chorus and before the next round,
     * and hi-hats on the offbeats to lift a chorus in common time.
     */
    arrangeDrums(written, startBeat, secPerBeat) {
        if (written.length === 0) return written;
        const drums = this.style.hats ? [...written, ...this.offbeatHats(written, startBeat, secPerBeat)] : written;
        if (!this.style.fills) return drums.sort((a, b) => a.start - b.start);
        const targets = (this.track.sections || [])
            .filter((s) => s.name === 'CHORUS').map((s) => s.startBeat);
        if (this.looping) targets.push(this.totalBeats);

        let result = drums;
        for (const target of targets) {
            if (target - 1 < startBeat) continue;
            const from = (target - 1 - startBeat) * secPerBeat;
            const to = (target - startBeat) * secPerBeat;
            result = result.filter((d) => d.start < from - 0.01 || d.start >= to - 0.01);
            for (let k = 0; k < 4; k++) {
                const start = from + (k * secPerBeat) / 4;
                result.push({ start, end: start + secPerBeat / 4, inst: k === 3 ? 'clap' : 'snare' });
            }
        }
        return result.sort((a, b) => a.start - b.start);
    }

    offbeatHats(written, startBeat, secPerBeat) {
        const hats = [];
        for (let beat = Math.ceil(startBeat) + 0.5; beat < this.totalBeats; beat++) {
            const start = (beat - startBeat) * secPerBeat;
            const taken = written.some((d) => Math.abs(d.start - start) < secPerBeat / 4);
            if (!taken && this.sectionAt(beat) === 'CHORUS') hats.push({ start, inst: 'hat' });
        }
        return hats;
    }

    // --- The registers ------------------------------------------------------

    /**
     * Sets up voice `i` for the moment `t` of the round and says when it next has to be
     * touched again.
     */
    writeVoice(i, t) {
        const events = this.round.voices[i];
        const voice = this.chip.voices[i];
        while (this.cursor[i] < events.length - 1 && events[this.cursor[i] + 1].start <= t) this.cursor[i]++;
        const event = events[this.cursor[i]];

        voice.tone = true;
        voice.noise = false;
        voice.envelope = false;
        voice.sidFreq = 0;
        voice.volume = 0;

        if (!event || t >= event.end || t < event.start) {
            this.sounding[i] = null;
            const coming = event && t < event.start ? event : events[this.cursor[i] + 1];
            return coming ? coming.start : Infinity;
        }

        const age = Math.floor((t - event.start) / TICK + 1e-6);
        const isNew = this.sounding[i] !== event;
        this.sounding[i] = event;
        this.writeNote(voice, event, age, t, isNew);
        return Math.min(event.end, event.start + (age + 1) * TICK);
    }

    writeNote(voice, event, age, t, isNew) {
        const { patch } = event;
        let pitch = event.midi;
        if (patch.pitch && age < patch.pitch.length) pitch += patch.pitch[age];
        if (patch.grace && age === 0 && event.accent) pitch += patch.grace;
        if (patch.glide && event.from !== null && age < patch.glide) {
            pitch += (event.from - event.midi) * (1 - (age + 1) / (patch.glide + 1));
        }
        if (patch.arpTicks && event.chord) {
            pitch += event.chord[Math.floor(age / patch.arpTicks) % event.chord.length];
        }
        if (patch.vibrato && age >= patch.vibrato.delay) {
            const { delay, period, depth } = patch.vibrato;
            pitch += depth * Math.sin((2 * Math.PI * (age - delay)) / period);
        }
        let freq = hertz(pitch) * event.detune;
        if (event.slur) {
            // the drunk voice slides up, then sags below where it started
            const done = (t - event.start) / (event.end - event.start);
            freq *= 1 + event.slur * (done < 0.6 ? done / 0.6 : 1 - (done - 0.6) * 4);
        }
        voice.freq = freq * (patch.detune || 1);

        if (patch.envelope) {
            const rate = freq * patch.envelope.ratio;
            voice.envelope = true;
            if (isNew) {
                this.chip.restartEnvelope(patch.envelope.shape, rate);
                voice.phase = patch.phase;
            } else this.chip.envRate = rate;
            return;
        }

        const list = patch.volume;
        let volume = list[Math.min(age, list.length - 1)];
        if (patch.loop !== undefined && age >= list.length) {
            volume = list[patch.loop + ((age - patch.loop) % (list.length - patch.loop))];
        }
        volume += LEVEL[event.role] + event.step;
        // lift the finger shortly before the end, so that repeated notes can be told apart
        if (event.role !== 'pad' && event.end - t <= TICK * 1.01) volume -= 3;
        voice.volume = Math.max(0, Math.min(15, volume));

        const sid = patch.sid;
        if (sid && this.style.sid !== 'never' && (patch.always || event.chorus || this.style.sid === 'always')) {
            voice.sidFreq = freq * sid.ratio;
            voice.sidLow = Math.max(0, voice.volume - sid.drop);
        }
    }

    /** Drums go on top of whatever voice C is doing; a gong takes voice B. */
    writeDrums(t) {
        const { drums } = this.round;
        while (this.drumCursor < drums.length - 1 && drums[this.drumCursor + 1].start <= t) this.drumCursor++;
        const drum = drums[this.drumCursor];
        const voice = this.chip.voices[2];
        let next = Infinity;
        let digi = null;

        if (drum && t >= drum.start) {
            const noise = NOISES[drum.inst];
            const data = noise ? null : digidrum(drum.inst);
            const age = Math.floor((t - drum.start) / TICK + 1e-6);
            if (noise && age < noise.volume.length) {
                this.chip.noiseFreq = noise.noise;
                if (!this.sounding[2]) voice.tone = false;
                voice.noise = true;
                voice.envelope = false;
                voice.sidFreq = 0;
                voice.volume = noise.volume[age];
                next = drum.start + (age + 1) * TICK;
            } else if (data && t < drum.start + data.length / DIGI_RATE) {
                digi = data;
                next = drum.start + data.length / DIGI_RATE;
            }
        }
        if (drum && t < drum.start) next = drum.start;
        else if (drums[this.drumCursor + 1]) next = Math.min(next, drums[this.drumCursor + 1].start);

        if (digi !== voice.digi || (digi && this.hit !== drum)) {
            voice.digi = digi;
            voice.digiRate = DIGI_RATE;
            voice.digiPos = digi ? (t - drum.start) * DIGI_RATE : 0;
            this.hit = drum;
        }
        return Math.min(next, this.writeGong(t));
    }

    /** The shaker borrows voice B for a tick or three. */
    writeShaker(t) {
        const { shaker } = this.round;
        while (this.shakerCursor < shaker.length - 1 && shaker[this.shakerCursor + 1].start <= t) this.shakerCursor++;
        const shake = shaker[this.shakerCursor];
        if (!shake) return Infinity;
        if (t < shake.start) return shake.start;
        const volume = SHAKER.volume[shake.loud];
        const age = Math.floor((t - shake.start) / TICK + 1e-6);
        const voice = this.chip.voices[1];
        const busy = this.sounding[1] !== null;
        if (age < (busy ? 1 : volume.length)) {
            this.chip.noiseFreq = SHAKER.noise;
            voice.noise = true;
            if (!busy) {
                voice.tone = false;
                voice.volume = volume[age];
            }
            return shake.start + (age + 1) * TICK;
        }
        return shaker[this.shakerCursor + 1]?.start ?? Infinity;
    }

    writeGong(t) {
        const { gongs } = this.round;
        while (this.gongCursor < gongs.length - 1 && gongs[this.gongCursor + 1].start <= t) this.gongCursor++;
        const gong = gongs[this.gongCursor];
        if (!gong) return Infinity;
        if (t < gong.start) return gong.start;
        const age = Math.floor((t - gong.start) / TICK + 1e-6);
        if (age >= GONG.volume.length) return gongs[this.gongCursor + 1]?.start ?? Infinity;
        const voice = this.chip.voices[1];
        this.chip.noiseFreq = GONG.noise;
        voice.noise = age < 12;
        voice.tone = true;
        voice.envelope = false;
        voice.sidFreq = hertz(GONG.note) * 1.41;
        voice.freq = hertz(GONG.note);
        voice.volume = GONG.volume[age];
        voice.sidLow = Math.max(0, voice.volume - 4);
        return gong.start + (age + 1) * TICK;
    }

    // --- Rendering ----------------------------------------------------------

    /**
     * Fills left and right (both zeroed) with the next `count` samples. Returns how many were
     * written: fewer only when a song that does not loop is over.
     */
    render(left, right, count = left.length) {
        if (this.solo.length < count) this.solo = new Float32Array(count);
        const rate = this.sampleRate;
        let written = 0;

        while (written < count && !this.done) {
            let at = this.played;
            if (this.looping && at >= this.round.samples) {
                this.startRound(this.loopStart, this.roundIndex + 1, this.position);
                at = 0;
            }
            const t = at / rate;
            const next = Math.min(
                this.writeVoice(0, t), this.writeVoice(1, t), this.writeVoice(2, t), this.writeDrums(t), this.writeShaker(t)
            );
            const end = this.round.samples + (this.looping ? 0 : Math.round(TAIL * rate));
            const samplesTo = (moment) => Math.max(1, Math.ceil((moment - at) / this.pace)); // of the song, in samples that are heard
            let step = Math.min(count - written, samplesTo(end));
            if (next !== Infinity) step = Math.min(step, samplesTo(Math.ceil(next * rate - 1e-6)));
            this.chip.render(left, right, written, step, this.solo);
            this.echo(left, right, written, step);
            written += step;
            this.position += step;
            this.played += step * this.pace;
        }
        return written;
    }

    /** The melody once more, a dotted eighth later, softer and from the other side. */
    echo(left, right, from, count) {
        const line = this.echoLine;
        const amount = this.style.echo;
        for (let n = from; n < from + count; n++) {
            const x = this.solo[n];
            this.echoHigh = x - this.echoIn + 0.995 * this.echoHigh;
            this.echoIn = x;
            const delayed = line[this.echoAt];
            this.echoLow += 0.45 * (delayed - this.echoLow);
            line[this.echoAt] = this.echoHigh + this.echoLow * 0.32;
            this.echoAt = (this.echoAt + 1) % line.length;
            left[n] += this.echoLow * amount * 0.35;
            right[n] += this.echoLow * amount;
        }
    }
}
