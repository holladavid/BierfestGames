/**
 * Renders every track and the feedback sounds through the game's own audio chain and
 * checks how loud they come out.
 *
 *   npm run test:e2e        (or: node tests/e2e/audio.mjs)
 *
 * A new track is too quiet or too loud? Put the suggested "gain" into its JSON file.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TARGET_LUFS = -19.5;   // integrated loudness of every track (ITU-R BS.1770)
const TOLERANCE = 1.0;
const MAX_PEAK_DB = -0.5;
const MIN_PHONE_PEAK_DB = -20; // feedback sounds above 500 Hz, about what a phone can play
const HUM = 'tent hum';        // the background: must stay HUM_BELOW_GULP under the quietest gulp
const HUM_BELOW_GULP = 6;

/** The song of Mass Lift falls silent on purpose; its first eight seconds are what counts. */
const FADING = { file: 'data/music/mass_lift.json', seconds: 8, loud: [-23.5, -20], silent: 6 };

const { sponsors } = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/sponsors.json'), 'utf8'));
const tracks = [
    'data/music/einzug.json',
    'data/music/title_waltz.json',
    'data/music/intro_theme.json',
    'data/music/ein_prosit.json',
    'data/music/funiculi.json',
    'data/music/bossa_noagerl.json',
    'data/music/bier_her.json',
    'data/music/holzhackerbuam.json',
    'data/music/augustin.json',
    'data/music/landmann.json',
    'data/music/cancan.json',
    'data/music/wellen.json',
    'data/music/wellen_retour.json',
    'data/music/morgenstimmung.json',
    'data/music/radetzky.json',
    'data/music/hoch.json',
    'data/music/gute_nacht.json',
    ...sponsors.map((sponsor) => sponsor.anthem_file.replace(/^\.\//, ''))
];

/** Runs in the page. */
async function measure([files, fading]) {
    const RATE = 48000;
    let seed = 1972; // the same noise every time, or a short thud passes today and fails tomorrow
    Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const { default: Synth } = await import('/js/audio/ChiptuneSynth.js');
    const { default: Player } = await import('/js/audio/MusicPlayer.js');
    const chug = await import('/js/disciplines/chug-siphon/sounds.js');
    const tent = await import('/js/shared/tent/tentSounds.js');
    const trick = await import('/js/shared/trickSounds.js');
    const jury = await import('/js/shared/judges/sounds.js');
    const mass = await import('/js/disciplines/mass-lift/sounds.js');
    const pull = await import('/js/disciplines/finger-pull/sounds.js');
    const caps = await import('/js/disciplines/bottle-caps/sounds.js');
    const four = await import('/js/disciplines/table-four/sounds.js');
    const prizes = await import('/js/ui/prizegiving/sounds.js');
    const ends = await import('/js/ui/prizegiving/farewellSounds.js');
    const helps = await import('/js/disciplines/table-four/trickNoises.js');
    const { GUESTS } = await import('/js/disciplines/table-four/guests.js');
    const favours = await import('/js/disciplines/bottle-caps/trickNoises.js');
    const cans = await import('/js/disciplines/can-stab/sounds.js');
    const outside = await import('/js/disciplines/can-stab/trickNoises.js');
    const race = await import('/js/disciplines/fair-run/sounds.js');
    const stops = await import('/js/disciplines/fair-run/stations/sounds.js');
    const jokes = await import('/js/disciplines/fair-run/trickNoises.js');
    const training = await import('/js/shared/training/sounds.js');
    const morning = await import('/js/shared/tent/morningSounds.js');
    const { RITUALS, ritualOf } = await import('/js/shared/athlete/rituals/index.js');
    const { WISHES } = await import('/js/ui/prizegiving/wishes/index.js');
    const { DRINKS } = await import('/js/shared/athlete/drinks/index.js');
    const hand = await import('/js/shared/athlete/rituals/sounds.js');
    const { default: Intro } = await import('/js/ui/IntroAnimation.js');
    const rope = await import('/js/shared/tug/sounds.js');
    const animals = await import('/js/ui/opening/sounds.js');
    const inn = await import('/js/shared/inn/sounds.js');
    const slate = await import('/js/shared/inn/slate.js');
    const { playAnnouncement } = await import('/js/shared/inn/announcements.js');
    const { playHeckle } = await import('/js/shared/tent/heckles.js');
    const { playSlam } = await import('/js/shared/tent/tableHabits.js');

    // `lead` seconds of silence first: at the very start the compressor is not up yet, and a
    // short sound would come out up to 12 dB quieter than it is in the game
    async function render(seconds, play, lead = 0) {
        const offline = new OfflineAudioContext(2, Math.ceil((seconds + lead) * RATE), RATE);
        offline.resume = () => Promise.resolve();
        let clock = 0;
        if (lead) Object.defineProperty(offline, 'currentTime', { get: () => clock, configurable: true });
        const RealAudioContext = window.AudioContext;
        window.AudioContext = function () { return offline; };
        const synth = new Synth();
        synth.init();
        window.AudioContext = RealAudioContext;
        clock = lead;
        play(synth);
        if (lead) delete offline.currentTime;
        const buffer = await offline.startRendering();
        return [buffer.getChannelData(0), buffer.getChannelData(1)];
    }

    function biquad(input, [b0, b1, b2], [a1, a2]) {
        const output = new Float32Array(input.length);
        let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
        for (let i = 0; i < input.length; i++) {
            const y = b0 * input[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
            x2 = x1; x1 = input[i]; y2 = y1; y1 = y;
            output[i] = y;
        }
        return output;
    }

    const peakDb = (channels) => {
        let peak = 1e-9;
        for (const channel of channels) for (const v of channel) peak = Math.max(peak, Math.abs(v));
        return 20 * Math.log10(peak);
    };

    /** Gated loudness: K-weighting, 400 ms blocks, gates at -70 LUFS and -10 LU. */
    function lufs(channels) {
        const weighted = channels.map((c) => biquad(
            biquad(c, [1.53512485958697, -2.69169618940638, 1.19839281085285], [-1.69065929318241, 0.73248077421585]),
            [1, -2, 1], [-1.99004745483398, 0.99007225036621]
        ));
        const block = 0.4 * RATE;
        const energies = [];
        for (let start = 0; start + block <= weighted[0].length; start += 0.1 * RATE) {
            let sum = 0;
            for (const channel of weighted) {
                let square = 0;
                for (let i = start; i < start + block; i++) square += channel[i] * channel[i];
                sum += square / block;
            }
            energies.push(sum);
        }
        const level = (energy) => -0.691 + 10 * Math.log10(energy || 1e-12);
        const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
        const audible = energies.filter((e) => level(e) > -70);
        return level(mean(audible.filter((e) => level(e) > level(mean(audible)) - 10)));
    }

    const music = [];
    for (const file of files) {
        const track = await (await fetch(`/${file}`)).json();
        const seconds = (track.total_beats * 60) / track.tempo_bpm;
        const channels = await render(seconds, (synth) => new Player(synth).playTrack(
            track, 0, { loop: false, lookAhead: Infinity }));
        music.push({ id: track.id, gain: track.gain ?? 1, lufs: lufs(channels), peak: peakDb(channels) });
    }

    const song = await (await fetch(`/${fading.file}`)).json();
    const channels = await render((song.total_beats * 60) / song.tempo_bpm, (synth) => new Player(synth).playTrack(
        song, 0, { loop: false, lookAhead: Infinity }));
    const part = (from, to) => lufs(channels.map((c) => c.subarray(from * RATE, to * RATE)));
    const fades = { start: part(0, fading.seconds), end: part(24, 32) };

    // The sounds a player acts on. Called like the screens call them.
    const feedback = {
        'ready tick': (s) => chug.playReadyTick(s),
        'gulp': (s) => chug.playGulp(s, 0, false),
        'perfect gulp': (s) => chug.playGulp(s, 6, true),
        'the rush, first': (s) => chug.playRush(s, 0),
        'the rush, last': (s) => chug.playRush(s, 11),
        'count-in oans': (s) => tent.playCountIn(s, 0),
        'count-in drei': (s) => tent.playCountIn(s, 2),
        "g'suffa": (s) => tent.playCountIn(s, 3),
        'crowd: ex!': (s) => tent.playChant(s),
        'crowd: groan': (s) => tent.playGroan(s),
        'crowd: gasp': (s) => tent.playGasp(s),
        'crowd: eeeww': (s) => tent.playYuck(s),
        'crowd: ovation': (s) => tent.playOvation(s, 1),
        'lullaby': (s) => chug.playLullaby(s),
        'wah-wah': (s) => chug.playWahWah(s, 0),
        // the voices of the tent while somebody drinks, as loud as they get: must stay below the gulps
        'tent hum': (s) => {
            const hum = new tent.TentHum();
            hum.start(s);
            hum.setHeat(0.72);
        },
        'heartbeat': (s) => chug.playHeartbeat(s, 0.13),
        'hiccup, everywhere': (s) => trick.playHic(s),
        'gold: now!': (s) => trick.playGold(s, -0.5),
        'mugs clinking': (s) => trick.playClink(s),
        'slurp': (s) => trick.playSlurp(s),
        'drain gurgle': (s) => trick.playDrain(s),
        'siren': (s) => trick.playSiren(s),
        'kiss': (s) => trick.playSmooch(s),
        'fart': (s) => trick.playFart(s),
        'snore': (s) => trick.playSnore(s),
        'yodel': (s) => trick.playYodel(s),
        'guardian angel': (s) => trick.playAngel(s),
        'anvil': (s) => trick.playClang(s),
        'intro keg hit': (s) => Intro.prototype.playTapSFX.call({ synth: s, trackNodes() {} }, 'good'),
        ...Object.fromEntries(Object.entries(animals).map(([name, play]) => [`opening ${name.slice(4).toLowerCase()}`, (s) => play(s)])),
        'stamp': (s) => inn.playStamp(s),
        'red pencil': (s) => inn.playStrike(s),
        'innkeeper wipes the slate': (s) => slate.playSlate(s),
        'chalk': (s) => inn.playChalk(s, 0, 0.8),
        'announcement': (s) => playAnnouncement(s),
        'heckle': (s) => playHeckle(s, 'MORE RADISH!'),
        'Karl leaps': (s) => chug.playLeap(s),
        // the jury: whatever sounds.js has to offer, and what it does with other settings
        'voice of Dieter': (s) => jury.chatter(s, 0, { id: 'dieter' }),
        'voice of Svetlana': (s) => jury.chatter(s, 0, { id: 'svetlana' }),
        'card: wild': (s) => jury.verdict(s, 0, { seat: 2, level: 'wild' }),
        'card: fair': (s) => jury.verdict(s, 0, { seat: 1, level: 'fair' }),
        'card: awful': (s) => jury.verdict(s, 0, { seat: 0, level: 'awful' }),
        'total: fair': (s) => jury.total(s, 0, 6),
        'total: poor': (s) => jury.total(s, 0, 3),
        ...Object.fromEntries(Object.entries(jury).map(([name, play]) => [`jury ${name}`, (s) => play(s)])),
        'rope: hau': (s) => rope.playHeave(s, 0, 0.3),
        'rope: ruck': (s) => rope.playHeave(s, 1, 1),
        'rope: ours win': (s) => rope.playTumble(s, 0.2),
        'rope: theirs win': (s) => rope.playTumble(s, -0.2),
        'rope: shove up': (s) => rope.playShove(s, 0.2),
        'rope: shove down': (s) => rope.playShove(s, -0.2),
        'crowd: count': (s) => tent.playCount(s, 5),
        'crowd: prost': (s) => tent.playProst(s),
        'lift heart, fresh': (s) => mass.playHeart(s, 0.075),
        'lift heart, empty': (s) => mass.playHeart(s, 0.15),
        ...Object.fromEntries(Object.entries(mass).filter(([name]) => name.startsWith('play') && name !== 'playHeart')
            .map(([name, play]) => [`lift ${name.slice(4).toLowerCase()}`, (s) => play(s, name === 'playBuzz' ? 1 : undefined)])),
        // two fingers in a strap
        'pull: fertig': (s) => pull.playCall(s, 0),
        "pull: ziagt's": (s) => pull.playCall(s, 1),
        'pull: jerk, weak': (s) => pull.playJerk(s, 0, 0),
        'pull: jerk, strong': (s) => pull.playJerk(s, 1, 1),
        'pull: strap at the edge': (s) => pull.playStrain(s, 1),
        ...Object.fromEntries(['Step', 'Touch', 'Slip', 'Clack', 'Bite', 'Spit', 'Snort', 'Cackle', 'Pling', 'Drop'].map((name) => [`caps ${name.toLowerCase()}`, (s) => caps[`play${name}`](s)])),
        ...Object.fromEntries(['puddle', 'arm', 'teeth', 'hen'].map((id) => [`caps: a ${id} comes`, (s) => caps.playPutDown(s, id)])),
        ...Object.fromEntries([1, 3, 5, 8].map((points) => [`caps: ${points} points`, (s) => caps.playPoints(s, points)])),
        ...Object.fromEntries([0.15, 0.6, 1].map((mood) => [`moo, mood ${mood}`, (s) => training.playMoo(s, mood)])),
        cowbells: training.playCowbells,
        'cow: her last word': training.playSplat,
        'grandpa breathes in': training.playSnoreIn,
        'grandpa whistles': training.playSnoreWhistle,
        'morning: the broom': morning.playSweep,
        'tables: a card that wins': (s) => playSlam(s),
        'morning: a sparrow': (s) => morning.playChirp(s, 0.4),
        ...Object.fromEntries([['applause', (s) => tent.playOvation(s, 0.5)], ['groan', tent.playGroan], ['chant', (s) => tent.playChant(s)]]
            .map(([name, play]) => [`morning: ${name}`, (s) => { tent.setAudience(true); play(s); tent.setAudience(false); }])),
        ...Object.fromEntries(Object.entries(favours).map(([name, play]) => [`caps trick: ${name.slice(4).toLowerCase()}`, (s) => play(s, name === 'playTrot' ? 0.6 : 0)])),
        ...Object.fromEntries(GUESTS.flatMap((guest) => [
            [`toast: ${guest.id} calls`, (s) => four.playCall(s, guest)], [`toast: ${guest.id} means nothing by it`, (s) => four.playFeint(s, guest, guest.feint.how)],
            [`toast: ${guest.id} is pleased`, (s) => four.playVerdict(s, guest, true)], [`toast: ${guest.id} is not`, (s) => four.playVerdict(s, guest, false)],
            [`toast: a ${guest.vessel} comes over`, (s) => four.playServed(s, guest.vessel)], [`toast: ${guest.vessel} on ${guest.vessel}`, (s) => four.playClink(s, guest.vessel)],
            [`toast: ${guest.id}'s custom`, (s) => four.playCustom(s, guest.vessel)], [`toast: ${guest.id}'s custom, missed`, (s) => four.playMissed(s, guest.vessel)],
            [`toast: a ${guest.vessel} is empty`, (s) => four.playEmpty(s, guest.vessel)]
        ])),
        ...Object.fromEntries(['Rises', 'Tuba', 'Mumble', 'Fumble', 'Stop', 'Mats', 'Early', 'Wrong', 'Thump', 'Stroke'].map((name) => [`toast ${name.toLowerCase()}`, (s) => four[`play${name}`](s)])),
        ...Object.fromEntries([0, 1, 2, 3].map((beat) => [`toast: Lan counts ${beat + 1}`, (s) => four.playBeat(s, GUESTS[1], beat)])),
        ...Object.fromEntries(Object.entries(helps).map(([name, play]) => [`toast trick: ${name.slice(4).toLowerCase()}`, (s) => play(s)])),
        'toast: six people sing': (s) => four.playSing(s, 67, 'i'),
        'inn: the slate comes down': (s) => inn.playHang(s),
        'inn: mats are dealt': (s) => inn.playDeal(s, 5),
        'inn: somebody leafs through the booklet': (s) => inn.playLeaves(s),
        'inn: the fly takes off': (s) => inn.playBuzz(s, 0.2, 0.6),
        'toast: from behind the bench': (s) => four.playShout(s, 'RIGHT!'),
        'toast: the neighbour whispers': (s) => four.playCall(s, GUESTS[2], { soft: true }),
        'toast: gulp, full': (s) => four.playGulp(s, 1),
        'toast: gulp, nearly empty': (s) => four.playGulp(s, 0.1),
        'caps: finger half bent': (s) => caps.playBend(s, 0.5),
        'caps: flick, soft': (s) => caps.playFlick(s, 0.4),
        'caps: flick, hard': (s) => caps.playFlick(s, 1.6),
        'caps: slides': (s) => caps.playScrape(s, 1),
        'caps: puff': (s) => caps.playPuff(s, 0.6),
        'caps: two meet': (s) => caps.playClick(s, 0.4),
        'caps: radish': (s) => caps.playThud(s, 0.4),
        ...Object.fromEntries(['Fault', 'Hook', 'Strain', 'Thud', 'Puff', 'Dry', 'Slide', 'Sit', 'Snap', 'Catch', 'Back', 'Gulp', 'Time',
            'Knock', 'Prost', 'Schnapps', 'Fire', 'Aww', 'Stifled', 'Yawn', 'Lock', 'Cowbell', 'Wake', 'Braces', 'Phew', 'Cards'].map((name) => [`pull ${name.toLowerCase()}`, (s) => pull[`play${name}`](s, 0)])),
        // behind the tent, where everybody whispers
        ...Object.fromEntries(['Take', 'Horn', 'Moo', 'Ha', 'Phew', 'Battery', 'Cricket'].map((name) => [`cans ${name.toLowerCase()}`, (s) => cans[`play${name}`](s)])),
        ...Object.fromEntries(['Shower', 'Cough', 'Empty', 'Klonk', 'Clatter', 'Whistling'].map((name) => [`cans ${name.toLowerCase()}`, (s) => cans[`play${name}`](s, 0)])),
        ...Object.fromEntries(['host', 'waitress', 'grandpa', 'hare'].map((who) => [`cans: a step of the ${who}, far away`, (s) => cans.playStep(s, who, 0, 1)])),
        ...Object.fromEntries(Object.entries(outside).map(([name, play]) => [`cans trick: ${name.slice(4).toLowerCase()}`, (s) => play(s, 0)])),
        'cans: a good hole': (s) => cans.playStab(s, 0, 1),
        'cans: a poor hole': (s) => cans.playStab(s, 1, 0.1),
        'cans: glug, full': (s) => cans.playGlug(s, 0, 1, 0),
        'cans: glug, nearly empty': (s) => cans.playGlug(s, 1, 0.1, 0.9),
        'cans: in one': (s) => cans.playSwallow(s, 0, true),
        'cans: in one, for the fifth time': (s) => cans.playSwallow(s, 0, true, 5),
        'cans: aaah': (s) => cans.playAah(s, 1, 2),
        'cans: through the nose': (s) => cans.playBreath(s, 0),
        'cans: the wasp leaves': (s) => cans.playBuzz(s, 0),
        'cans: bit by bit': (s) => cans.playSwallow(s, 0, false),
        'cans: the tent opens': (s) => cans.playCanvas(s, true),
        'cans: the tent shuts': (s) => cans.playCanvas(s, false),
        'cans: busted': (s) => cans.playScolding(s, [true, false]),
        'cans: burp': (s) => cans.playBurp(s, 0),
        'cans: the silo burps': (s) => cans.playBurp(s, 1),
        // across the fair
        ...Object.fromEntries(['Start', 'Jump', 'Land', 'Fall', 'Slide', 'Mugs', 'Rip', 'Hug', 'Boing', 'Sticky', 'Honk', 'Stitch', 'Hopp', 'Pant', 'Barrow', 'Cloth'].map((name) => [`run ${name.toLowerCase()}`, (s) => race[`play${name}`](s)])),
        ...Object.fromEntries(Object.entries(jokes).filter(([name]) => name !== 'playSnore').map(([name, play]) => [`trick run ${name.slice(4).toLowerCase()}`, (s) => play(s)])),
        'run: a foot, trotting': (s) => race.playFoot(s, 0, false),
        'run: a foot, running': (s) => race.playFoot(s, 1, true),
        'run: a station, faster': (s) => race.playSplit(s, true),
        'run: a station, slower': (s) => race.playSplit(s, false),
        ...Object.fromEntries(Object.entries(stops).filter(([name]) => !['playTrickle', 'playComes', 'playScold', 'playRelief'].includes(name)).map(([name, play]) => [`stop ${name.slice(4).toLowerCase()}`, (s) => play(s)])),
        'stop tuft, golden': (s) => stops.playTuft(s, 6, true),
        ...Object.fromEntries(['geraniums', 'tuba', 'bulldog', 'drum'].flatMap((place) => [['Trickle', 3], ['Comes'], ['Scold'], ['Relief']].map(([name, n]) => [`${place} ${name.toLowerCase()}`, (s) => stops[`play${name}`](s, place, n)]))),
        // the prize-giving
        ...Object.fromEntries(['Birds', 'Crow', 'Keg', 'Cloths', 'Hands', 'Hats', 'Name', 'Tusch', 'Call', 'Whip', 'Pat', 'Shush', 'Lantern', 'Hoch'].map((name) => [`prizes ${name.toLowerCase()}`, (s) => prizes[`play${name}`](s)])),
        'prizes: a drum roll': (s) => prizes.playRoll(s, 1.4),
        'prizes: the first echo': (s) => prizes.playCall(s, 0.75, 0.3),
        'prizes: the second echo': (s) => prizes.playCall(s, 0.5, -0.7),
        'the cat of the house': (s) => inn.playMeow(s),
        // one rope, one photograph, one dance
        ...Object.fromEntries(['Stuck', 'Lift', 'Flash', 'Quak'].map((name) => [`farewell ${name.toLowerCase()}`, (s) => ends[`play${name}`](s)])),
        ...Object.fromEntries([1, 6].map((many) => [`farewell: hands on the rope, ${many}`, (s) => ends.playPull(s, many)])),
        ...Object.fromEntries([0, 1].flatMap((power) => [[`farewell: hau, ${power}`, (s) => ends.playHau(s, power)], [`farewell: ruck, ${power}`, (s) => ends.playRuck(s, power)]])),
        'farewell: look at the hen': (s) => ends.playAsks(s),
        'farewell: say cheese': (s) => ends.playAsks(s, true),
        ...Object.fromEntries([0, 1, 2].map((i) => [`farewell: yes, says number ${i + 1}`, (s) => ends.playYes(s, i)])),
        ...Object.fromEntries(ends.FAREWELLS.map((what) => [`farewell: ${what}`, (s) => ends.playNoise(s, what)])),
        'prizes: two or three clap': (s) => prizes.playRow(s, 0.1),
        'prizes: all of them clap': (s) => prizes.playRow(s, 1),
        // before a turn: what each of the sixteen does, and the hand from close up
        ...Object.fromEntries(Object.entries({ ...RITUALS, smith: ritualOf({ id: 'smith' }), burgl: ritualOf({ id: 'burgl' }) }).flatMap(([id, { cues }]) => cues.map(([at, play]) => [`${id} at ${at.toFixed(2)}`, play]))),
        // on the podium: what each of them has wished for
        ...Object.fromEntries(Object.entries(WISHES).flatMap(([id, { cues }]) => cues.map(([at, play]) => [`${id}'s wish at ${at.toFixed(2)}`, play]))),
        // behind the tent: what each of them drinks
        ...Object.fromEntries(Object.entries(DRINKS).flatMap(([id, { cues }]) => cues.map(([at, play]) => [`${id} drinks ${at.toFixed(2)}`, play]))),
        ...Object.fromEntries([0, 1, 2, 3].flatMap((i) => [
            [`finger ${i} on glass`, hand.tap('handle', i)], [`finger ${i} on rubber`, hand.tap('hose', i)], [`finger ${i} closes`, hand.clasp(i)]
        ])),
        'onto the crate': hand.crate,
        'a firm grip': hand.squeeze,
        'into the hands': hand.spit
    };
    const sounds = [];
    for (const [name, play] of Object.entries(feedback)) {
        seed = 1972;
        const channels = await render(1.2, play, 0.3);
        // second-order high-pass at 500 Hz stands in for a phone speaker
        const w = (2 * Math.PI * 500) / RATE, alpha = Math.sin(w) / Math.SQRT2, cos = Math.cos(w), a0 = 1 + alpha;
        const phone = channels.map((c) => biquad(c,
            [(1 + cos) / 2 / a0, -(1 + cos) / a0, (1 + cos) / 2 / a0],
            [(-2 * cos) / a0, (1 - alpha) / a0]));
        sounds.push({ name, peak: peakDb(channels), phonePeak: peakDb(phone) });
    }
    return { music, sounds, fades };
}

const server = await serve();
const browser = await chromium.launch();
const problems = [];
try {
    const page = await browser.newPage();
    page.on('pageerror', (error) => problems.push(`page error: ${error.message}`));
    await page.goto(`${server.base}/index.html`);
    const { music, sounds, fades } = await page.evaluate(measure, [tracks, FADING]);

    console.log(`Music (target ${TARGET_LUFS} LUFS)`);
    for (const track of music) {
        const off = track.lufs - TARGET_LUFS;
        const hint = Math.abs(off) > TOLERANCE ? `  -> try "gain": ${(track.gain * 10 ** (-off / 20)).toFixed(2)}` : '';
        console.log(`  ${track.id.padEnd(18)} ${track.lufs.toFixed(1)} LUFS, peak ${track.peak.toFixed(1)} dB${hint}`);
        if (hint) problems.push(`${track.id}: ${track.lufs.toFixed(1)} LUFS`);
        if (track.peak > MAX_PEAK_DB) problems.push(`${track.id}: peak ${track.peak.toFixed(1)} dB`);
    }
    console.log(`  mass_lift          ${fades.start.toFixed(1)} LUFS at first, ${fades.end.toFixed(1)} LUFS in the hush`);
    if (fades.start < FADING.loud[0] || fades.start > FADING.loud[1]) problems.push(`mass_lift: starts at ${fades.start.toFixed(1)} LUFS`);
    if (fades.start - fades.end < FADING.silent) problems.push('mass_lift does not get quiet enough');
    console.log(`Feedback sounds (at least ${MIN_PHONE_PEAK_DB} dB on a phone speaker)`);
    for (const sound of sounds) {
        console.log(`  ${sound.name.padEnd(18)} phone ${sound.phonePeak.toFixed(1)} dB, peak ${sound.peak.toFixed(1)} dB`);
        if (sound.name !== HUM && sound.phonePeak < MIN_PHONE_PEAK_DB) problems.push(`${sound.name}: too quiet for a phone`);
    }
    const phonePeak = (name) => sounds.find((sound) => sound.name === name).phonePeak;
    if (phonePeak(HUM) > phonePeak('gulp') - HUM_BELOW_GULP) problems.push('the tent hum drowns the gulps');
} finally {
    await browser.close();
    server.close();
}

if (problems.length) {
    console.error(`\nFAILED\n${problems.join('\n')}`);
    process.exit(1);
}
console.log('\nOK');
