/**
 * The JSON files a new track or sponsor touches. A typo here is otherwise only
 * noticed when that one anthem plays at a ceremony.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LARGE, SMALL } from '../js/render/glyphs.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
const { sponsors } = read('data/sponsors.json');
const tracks = [
    'data/music/intro_theme.json',
    'data/music/einzug.json',
    'data/music/title_waltz.json',
    'data/music/ein_prosit.json',
    'data/music/funiculi.json',
    'data/music/bossa_noagerl.json',
    'data/music/holzhackerbuam.json',
    'data/music/augustin.json',
    'data/music/landmann.json',
    'data/music/cancan.json',
    'data/music/radetzky.json',
    'data/music/hoch.json',
    'data/music/gute_nacht.json',
    ...sponsors.map((s) => s.anthem_file)
];

test('the game is called Bierfest Games wherever it says its name', () => {
    const text = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
    const { version } = read('package.json');
    assert.match(text('index.html'), new RegExp(`<title>Bierfest Games v${version}</title>`));
    assert.match(read('manifest.webmanifest').name, /^Bierfest Games/);
    assert.ok(text('js/core/App.js').includes(`this.version = "v${version}"`), 'the boot screen shows another version');
    assert.ok(text('README.md').startsWith(`# Bierfest Games (\`v${version}\`)`), 'the README is about another version');
    for (const kind of ['release-notes', 'pull-request']) {
        assert.ok(fs.existsSync(path.join(ROOT, `doc/releases/v${version}-${kind}.md`)), `no ${kind} for v${version}`);
    }
    for (const file of ['index.html', 'manifest.webmanifest', 'js/core/App.js', 'js/ui/TitleScreen.js', 'js/ui/IntroAnimation.js']) {
        assert.doesNotMatch(text(file), /drinking games|atari st ed/i, file);
    }
});

test('every letter in the name of a song can be written', () => {
    for (const file of [...tracks, 'data/music/wellen.json', 'data/music/wellen_retour.json']) {
        const { title } = read(file);
        for (const [n, face] of [LARGE, SMALL].entries()) for (const char of title.toUpperCase()) assert.ok(char === ' ' || face[char] || face[char.normalize('NFD')[0]], `${title}: no ${char} in font ${n}`);
        assert.ok(LARGE['À'] && LARGE['Ì'] && SMALL['À'] && SMALL['Ì']);
    }
});

test('links between the documents lead somewhere', () => {
    const files = fs.readdirSync(path.join(ROOT, 'doc'), { recursive: true })
        .filter((file) => file.endsWith('.md')).map((file) => path.join('doc', file));
    for (const file of ['README.md', ...files]) {
        const dir = path.dirname(path.join(ROOT, file));
        const body = fs.readFileSync(path.join(ROOT, file), 'utf8');
        for (const [, target] of body.matchAll(/\]\((?!https?:|#|mailto:)([^)#\s]+\.md)(?:#[^)]*)?\)/g)) {
            assert.ok(fs.existsSync(path.join(dir, target)), `${file}: ${target}`);
        }
    }
});

test('eight sponsors, one per player, with unique ids', () => {
    assert.equal(sponsors.length, 8);
    assert.equal(new Set(sponsors.map((s) => s.id)).size, 8);
});

test('sponsor colours stay inside the 9-bit palette', () => {
    for (const sponsor of sponsors) {
        const colours = [
            ...sponsor.atari_palette_9bit,
            ...Object.values(sponsor.flag).filter((v) => v.startsWith('#')).map((v) => v.slice(1))
        ];
        assert.equal(sponsor.atari_palette_9bit.length, 16, sponsor.id);
        for (const colour of colours) assert.match(colour, /^[0-7]{3}$/, `${sponsor.id}: ${colour}`);
    }
});

test('every channel of every track is as long as the loop', () => {
    for (const file of tracks) {
        const track = read(file);
        assert.ok(track.tempo_bpm >= 60 && track.tempo_bpm <= 220, `${file}: tempo ${track.tempo_bpm}`);
        for (const [name, channel] of Object.entries(track.ym2149_channels)) {
            const beats = channel.track.reduce((sum, step) => sum + step.duration, 0);
            assert.ok(Math.abs(beats - track.total_beats) < 1e-6,
                `${file}: ${name} has ${beats} of ${track.total_beats} beats`);
        }
    }
});

test('note names are ones the synth can play', () => {
    for (const file of tracks) {
        for (const channel of Object.values(read(file).ym2149_channels)) {
            for (const step of channel.track) {
                if ('note' in step) assert.match(String(step.note), /^(R|REST|[A-G](#|b)?\d)$/, file);
            }
        }
    }
});

test('a track is made of whole bars and can be entered at its chorus', () => {
    const barBeats = { '2/4': 2, '4/4': 4, '3/4': 3, '6/8': 3 };
    for (const file of tracks) {
        const track = read(file);
        const bar = barBeats[track.meter];
        assert.ok(bar, `${file}: meter ${track.meter}`);
        assert.equal(track.total_beats % bar, 0, `${file}: ${track.total_beats} beats in ${track.meter}`);
        const chorus = track.sections.find((section) => section.name === 'CHORUS');
        assert.ok(chorus, `${file}: no chorus`);
        // the pickup notes may sit up to one bar ahead of the chorus itself
        const ahead = chorus.startBeat - track.chorus_start_beat;
        assert.ok(ahead >= 0 && ahead <= bar, `${file}: chorus_start_beat ${track.chorus_start_beat}`);
        // looping skips the lead-in: it restarts on a bar line, not later than the chorus
        assert.ok(track.loop_start_beat % bar === 0 && track.loop_start_beat <= chorus.startBeat, `${file}: loop start`);
    }
});
