/**
 * What the game says about the full screen: a line while it boots, and for iPhones a card.
 * They do not let a page fill the screen, but opened from the home screen the game has no bars
 * around it. The card says how to get it there; the menu (OverlayMenu.js) shows it.
 */
import { rgb } from '../render/palette.js';
import { drawText, textWidth } from '../render/PixelFont.js';
import { painted } from '../render/painted.js';

const ROW = 24;
const TILE = 19;
const BLUE = [2, 4, 7];

/** What the two entries are called on the phone, in the language it is set to. */
const ENTRIES = {
    en: { share: 'SHARE', add: 'ADD TO HOME SCREEN' },
    de: { share: 'TEILEN', add: 'ZUM HOME-BILDSCHIRM' }
};

export function homeScreenSteps(language = 'en') {
    const { share, add } = ENTRIES[language.slice(0, 2).toLowerCase()] ?? ENTRIES.en;
    return [
        { icon: 'share', text: `TAP "${share}"`, aside: 'NOT THERE? IT HIDES BEHIND THE THREE DOTS' },
        { icon: 'plus', text: `PICK "${add}"`, aside: 'FURTHER DOWN IN THE LIST. IT IS SHY' },
        { icon: 'mug', text: 'COME BACK THROUGH THE NEW ICON', aside: 'WORLD RECORDS STAY HERE, SO GO BEFORE YOU DRINK' }
    ];
}

// The two signs as the phone shows them, so that they are found again there
const PIXELS = {
    share: [
        '......#......', '.....###.....', '....#.#.#....', '...#..#..#...', '......#......', '.####.#.####.',
        '.#....#....#.', '.#....#....#.', '.#....#....#.', '.#.........#.', '.#.........#.', '.#.........#.', '.###########.'
    ],
    plus: [
        '.###########.', '#...........#', '#...........#', '#.....#.....#', '#.....#.....#', '#.....#.....#', '#..#######..#',
        '#.....#.....#', '#.....#.....#', '#.....#.....#', '#...........#', '#...........#', '.###########.'
    ],
    mug: [
        '..www.wwww...', '.wwwwwwwwww..', '.wwcwwcwwcw..', '..ggggggga...', '..gwggwgga##.', '..gwggwgga.#.', '..ggggggga.#.',
        '..gwggwgga.#.', '..gwggwgga.#.', '..ggggggga##.', '..ggggggga...', '..sssssssss..', '.............'
    ]
};
const COLOURS = {
    share: { '#': BLUE },
    plus: { '#': [2, 2, 2] },
    mug: { '#': [6, 6, 6], w: [7, 7, 7], c: [7, 6, 4], g: [7, 6, 1], a: [7, 4, 0], s: [5, 5, 5] }
};
const PAPER = { share: [7, 7, 7], plus: [7, 7, 7], mug: [0, 2, 5] };

const tiles = Object.fromEntries(Object.keys(PIXELS).map((name) => [name, painted(TILE, TILE, (ctx) => {
    ctx.fillStyle = rgb(PAPER[name]);
    ctx.fillRect(1, 0, TILE - 2, TILE); // corners off, as on a phone
    ctx.fillRect(0, 1, TILE, TILE - 2);
    PIXELS[name].forEach((row, y) => [...row].forEach((dot, x) => {
        if (!COLOURS[name][dot]) return;
        ctx.fillStyle = rgb(COLOURS[name][dot]);
        ctx.fillRect(x + 3, y + 3, 1, 1);
    }));
})]));

function drawSteps(steps, ctx, x, y) {
    steps.forEach(({ icon, text, aside }, i) => {
        const top = y + i * ROW;
        ctx.textAlign = 'left';
        ctx.font = 'bold 8px monospace';
        ctx.fillStyle = rgb([7, 6, 1]);
        drawText(ctx, `${i + 1}`, x + 12, top + 13);
        ctx.drawImage(tiles[icon](), x + 24, top);
        ctx.fillStyle = '#FFFFFF';
        drawText(ctx, text, x + 52, top + 8);
        ctx.font = '7px monospace';
        ctx.fillStyle = '#AAAAAA';
        drawText(ctx, aside, x + 52, top + 17);
    });
}

/** For OverlayMenu.open(). */
export function homeScreenCard(language) {
    const steps = homeScreenSteps(language);
    return {
        title: 'MORE TENT, LESS BROWSER',
        body: { h: steps.length * ROW, draw: (ctx, x, y) => drawSteps(steps, ctx, x, y) },
        options: [{ label: 'GOT IT', run: () => {} }]
    };
}

/** The four corners from the button beside SOUND, 7 x 7. */
function drawCorners(ctx, x, y) {
    for (const [right, down] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        ctx.fillRect(x + right * 5, y + down * 6, 2, 1);
        ctx.fillRect(x + right * 6, y + down * 5, 1, 2);
    }
}

/** One centred line: what the button does, or the key where there are keys. */
export function drawFullScreenTip(ctx, { way, isOn }, mobile, y) {
    if (way === 'none' || isOn) return;
    const text = way === 'home' ? 'HIDES THE BROWSER BARS' : 'FILLS THE SCREEN';
    ctx.save();
    ctx.font = '7px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#AAAAAA';
    const sign = mobile ? 7 : textWidth('[F]', ctx.font);
    const x = Math.round((320 - sign - 5 - textWidth(text, ctx.font)) / 2);
    drawText(ctx, text, x + sign + 5, y);
    ctx.fillStyle = rgb([4, 6, 7]);
    if (mobile) drawCorners(ctx, x, y - 6);
    else drawText(ctx, '[F]', x, y);
    ctx.restore();
}
