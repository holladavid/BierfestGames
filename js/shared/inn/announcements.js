/**
 * "Attention, please": what comes out of the loudspeaker of a village fair. Two short lines each.
 * They run through the title screen and hang on the results as notes. tests/inn.test.mjs checks
 * that every line fits.
 */
import { rgb } from '../../render/palette.js';
import { stamp } from '../tent/pixelMaps.js';
import { at } from '../trickSounds.js';

export const ANNOUNCEMENTS = [
    ['THE OWNER OF THE GREEN TRACTOR:', 'YOUR LIGHTS ARE ON. SO IS THE PLOUGH.'],
    ['LOST: ONE SET OF TEETH.', 'LAST SEEN IN A PRETZEL.'],
    ['LITTLE MAXI WANTS TO BE PICKED UP.', 'LITTLE MAXI IS 43.'],
    ['THE FIRE BRIGADE NEEDS ITS HOSE BACK.', 'PLEASE FINISH DRINKING.'],
    ['TOMBOLA: FIRST PRIZE IS HALF A PIG.', 'SECOND PRIZE IS THE OTHER HALF.'],
    ['THE BICYCLE ON TOP OF THE MAYPOLE', 'BELONGS TO THE PRIEST. HE IS STILL ON IT.'],
    ['TO EVERYBODY BEHIND THE TENT:', 'WE CAN SEE YOUR SHADOWS.'],
    ['THE COW AT THE BACK ENTRANCE HAS PAID.', 'PLEASE LET HER IN.'],
    ['LOST: ONE HUSBAND, GREEN HAT.', 'NO NEED TO HURRY.'],
    ['FOUND: A WOODEN LEG, LEFT.', 'THE OWNER CANNOT BE FAR.'],
    ['THE MUSHROOMS HAVE BEEN CHECKED.', 'THERE IS NO SOUP TODAY.'],
    ['THE LAST BUS LEAVES AT NINE.', 'IT LEFT IN 1987.'],
    ['THE 1962 BUS HAS JUST GONE PAST.', 'FIVE PASSENGERS GOT OFF ANYWAY.'],
    ['PLEASE DO NOT FEED THE MAYOR.', 'HE HAS TO GIVE A SPEECH LATER.'],
    ['THE TUG OF WAR HAS BEEN OVER SINCE FOUR.', 'LOWER VILLAGE MAY LET GO NOW.'],
    ['WHOEVER HAS THE KEY TO THE TOILET:', 'HURRY.'],
    ['THE FIRE BRIGADE IS READY FOR ACTION.', 'ONLY STANDING UP IS DIFFICULT.'],
    ['THE ARM WRESTLING WENT TO GRANDMA HUBER.', 'THE ARM WENT TO THE DOCTOR.'],
    ['FREE TO A GOOD HOME: ONE ROOSTER.', 'STARTS AT FOUR. SUNDAYS TOO.'],
    ['THE DOCTOR ASKS EVERYBODY', 'TO FALL OVER TO THE LEFT.'],
    ['THE ECHO OF THIS MORNING IS HERE.', 'PLEASE COLLECT IT AT THE BAR.'],
    ['THE BAND NEEDS A NEW TUBA.', 'SOMEBODY LIVES IN THE OLD ONE.'],
    ['WHO PARKED THE COMBINE HARVESTER', 'IN THE BEER GARDEN? NICE HEDGE.'],
    ['TODAY AT TEN: SPEED DATING.', 'BOTH OF THEM HAVE CONFIRMED.'],
    ['FINGER PULLING IS FOR EVERYBODY.', 'BRING AT LEAST ONE FINGER.'],
    ['FOUND: ONE FINGERNAIL, WELL KEPT.', 'THE BLACKSMITH WANTS IT BACK.'],
    ['CANS ARE FORBIDDEN IN THIS TENT.', 'THE TRAILER IS BEHIND IT.'],
    ['THE OWNER OF THE GREEN TRACTOR:', 'IT IS DARK NOW. YOU CAN COME OUT.']
];

/** All of them in one line, as they run past at the bottom of the title screen. */
export const ticker = (from = 0) => ANNOUNCEMENTS.map((_, i) => ANNOUNCEMENTS[(i + from) % ANNOUNCEMENTS.length].join(' ')).join('   ***   ');

/** Ding, dong, and somebody with a very old microphone. */
export function playAnnouncement(synth, delay = 0) {
    const now = at(synth, delay);
    if (now === null) return;
    [[659.25, 0], [523.25, 0.26]].forEach(([pitch, after]) => {
        synth.playTone(pitch, now + after, 0.4, 0.11, 0, 'marimba', null, 0, { echo: 0.1 });
    });
    for (let i = 0; i < 11; i++) { // nobody has ever understood a word of it
        const start = now + 0.75 + i * 0.105 + (i > 5 ? 0.12 : 0);
        synth.playNoise(start, 0.07, 0.11, null, [900, 1300, 700, 1600, 1050][(i * 3) % 5], 'bandpass', 5);
        synth.playTone([247, 294, 220, 262, 277][(i * 2) % 5], start, 0.07, 0.05, 0, 'horn', null, 0, { echo: 0 });
    }
    synth.playNoise(now + 2.1, 0.05, 0.1, null, 2400, 'bandpass', 2);
}

const HORN = ['......kkk', '....kkgGk', '..kkgggGk', 'kkkggggGk', 'kbkggggGk', 'kkkggggGk', '..kkgggGk', '....kkgGk', '......kkk'];
const HORN_COLOURS = { k: '#000000', g: rgb([5, 5, 6]), G: rgb([7, 7, 7]), b: rgb([3, 1, 0]) };

/** The loudspeaker; `loud` lets it tremble. It looks to the right, `flip`ped to the left. */
export function drawHorn(ctx, x, y, time, loud, flip = false) {
    const shake = loud ? Math.floor(time * 24) % 2 : 0;
    stamp(ctx, HORN, x + shake, y, HORN_COLOURS, flip);
    if (!loud) return;
    ctx.fillStyle = rgb([7, 7, 4]);
    [[11, 0, 1], [12, 1, 2], [12, 6, 2], [11, 8, 1]].forEach(([dx, dy, h]) => ctx.fillRect(flip ? x + 8 - dx : x + dx, y + dy, 1, h));
}
