/**
 * Registering a player: figure first, its name with it, another one only if wanted, typed
 * on a keyboard in the German layout.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { LARGE, SMALL } from '../js/render/glyphs.js';
import { LOOKS } from '../js/shared/athlete/looks.js';
import { KEYS, OK_KEY, centreOf, cleanName, keyAt, stepKey, stepRow } from '../js/ui/nameKeyboard.js';

// the lobby listens to the page; here there is none
globalThis.window = { addEventListener() {} };
globalThis.document = { getElementById: () => null, activeElement: null, body: { classList: { toggle() {} } } };
const { default: LobbyManager } = await import('../js/ui/LobbyManager.js');

const silent = () => {};
function openLobby() {
    const synth = { playSelectSFX: silent, playConfirmSFX: silent, playErrorSFX: silent, resume: silent };
    const music = { stop: silent, playSponsorAnthem: silent };
    const input = { setTextEntryMode: silent, isMobileMode: () => false };
    const lobby = new LobbyManager({}, synth, music, [{ name: 'Brew' }], input);
    lobby.enter();
    return lobby;
}
const type = (lobby, text) => [...text].forEach((char) => lobby.appendChar(char));
const register = (lobby) => {
    lobby.confirmLook();
    lobby.confirmPlayer();
    return lobby.players.at(-1);
};
const index = (id) => LOOKS.findIndex((look) => look.id === id);

test('the figure comes first and the player takes over its name', () => {
    const lobby = openLobby();
    assert.equal(lobby.mode, 'FIGURE');
    assert.equal(register(lobby).name, 'SEPP');
    lobby.startRegistration();
    lobby.lookIndex = index('resi');
    assert.equal(register(lobby).name, 'RESI');
});

test('a rename replaces the figure\'s name, going back or an empty name keeps it', () => {
    const lobby = openLobby();
    lobby.confirmLook();

    lobby.startRename();
    assert.deepEqual([lobby.mode, lobby.inputName, lobby.isDefaultName], ['NAME', 'SEPP', true]);
    type(lobby, 'JÜRGEN'); // the first letter replaces the whole name
    lobby.goBack();
    assert.deepEqual([lobby.mode, lobby.playerName], ['SPONSOR', 'SEPP']);

    lobby.startRename();
    type(lobby, 'JÜRGEN');
    lobby.finishRename();
    assert.deepEqual([lobby.mode, lobby.playerName], ['SPONSOR', 'JÜRGEN']);

    // the chosen name stays when the figure is changed afterwards
    lobby.goBack();
    lobby.lookIndex = index('vroni');
    lobby.confirmLook();
    assert.equal(lobby.playerName, 'JÜRGEN');

    lobby.startRename();
    while (lobby.inputName) lobby.deleteChar();
    lobby.finishRename();
    assert.equal(lobby.playerName, 'VRONI');
});

test('two players never end up with the same name by accident', () => {
    const lobby = openLobby();
    lobby.confirmLook();
    lobby.startRename();
    type(lobby, 'RESI'); // somebody calls himself like a figure that is still free
    lobby.finishRename();
    lobby.confirmPlayer();
    lobby.startRegistration();
    lobby.lookIndex = index('resi');
    assert.equal(register(lobby).name, 'RESI 2');
});

test('the way back leads from the figure picker to the list or the title', () => {
    const lobby = openLobby();
    assert.equal(lobby.getBackLabel(), '< TITLE');
    register(lobby);
    lobby.startRegistration();
    assert.equal(lobby.getBackLabel(), '< BACK');
    lobby.goBack();
    assert.equal(lobby.mode, 'NEXT');
});

test('the keyboard has the German QWERTZ layout and fits on the screen', () => {
    const rows = [];
    KEYS.forEach((cell) => { rows[cell.row] = (rows[cell.row] ?? '') + cell.key; });
    assert.deepEqual(rows, ['1234567890ß', 'QWERTZUIOPÜ', 'ASDFGHJKLÖÄ', 'YXCVBNM-DEL', ' OK']);
    for (const [i, cell] of KEYS.entries()) {
        assert.ok(cell.x >= 8 && cell.x + cell.w <= 312 && cell.y + cell.h <= 176, `${cell.key} is outside`);
        assert.equal(keyAt(centreOf(i), cell.y + cell.h / 2), i, `${cell.key} overlaps`);
    }
    assert.equal(keyAt(160, 190), -1);
});

test('the cursor steps through the keys and keeps its column going up and down', () => {
    const key = (i) => KEYS[i].key;
    assert.equal(key(stepKey(OK_KEY, 1)), '1');
    assert.equal(key(stepKey(0, -1)), 'OK');
    const aim = centreOf(OK_KEY);
    let at = OK_KEY;
    const seen = [];
    for (let i = 0; i < 5; i++) {
        at = stepRow(at, -1, aim);
        seen.push(key(at));
    }
    assert.deepEqual(seen, ['DEL', 'Ö', 'P', 'ß', 'OK']);
});

test('names keep umlauts and ß, everything foreign is dropped', () => {
    assert.equal(cleanName('jörg', 10), 'JÖRG');
    assert.equal(cleanName('Preuß ẞ', 10), 'PREUß ß');
    assert.equal(cleanName('René!  <b>', 10), 'RENE B');
    assert.equal(cleanName('ABCDEFGHIJKL', 10), 'ABCDEFGHIJ');
});

test('both faces of the pixel font have every character a name can contain', () => {
    const characters = [...new Set(KEYS.flatMap((cell) => [...cell.key]))];
    for (const char of characters) {
        assert.ok(SMALL[char] !== undefined, `no small ${char}`);
        assert.ok(LARGE[char] !== undefined, `no large ${char}`);
    }
});

test('the lobby has its own tune, which makes way for the sponsors and then goes on', () => {
    const heard = [];
    const music = {
        isPlaying: false, currentTrackId: null, at: 0,
        stop() { this.isPlaying = false; },
        getCurrentBeat() { return this.at; },
        play(id, from) { Object.assign(this, { isPlaying: true, currentTrackId: id, at: from }); heard.push([id, from]); },
        playTrack(track, _bac, { startAtBeat }) { this.play(track.id, startAtBeat); },
        playSponsorAnthem(sponsor) { this.play(sponsor.name, 0); }
    };
    const synth = { playSelectSFX: silent, playConfirmSFX: silent, playErrorSFX: silent, resume: silent };
    const input = { setTextEntryMode: silent, isMobileMode: () => false };
    const lobby = new LobbyManager({}, synth, music, [{ name: 'Brew' }], input, { id: 'bossa' });
    lobby.enter();
    lobby.stepLook(1);
    assert.deepEqual(heard, [['bossa', 0]], 'looking around does not start it again');

    music.at = 37.4;
    lobby.confirmLook();
    lobby.confirmPlayer();
    assert.deepEqual(heard.slice(1), [['Brew', 0], ['bossa', 32]], 'it goes on with the phrase it was in');

    music.at = 90;
    lobby.setHidden(true);
    assert.equal(music.isPlaying, false, 'not a sound from the pocket');
    lobby.setHidden(false);
    assert.deepEqual(heard.at(-1), ['bossa', 80]);
    assert.equal(heard.length, 4);
});
