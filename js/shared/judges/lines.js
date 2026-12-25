/**
 * What the judges say about a card, by how much they liked it (levelOf in director.js).
 * One line is up to 14 characters; a longer one is set small, on two lines.
 *
 * An event may add lines of its own in its description: judgeLines: { clara: { wild: [...] } }
 */
export const LINES = {
    clara: {
        wild: ['PURE RHYTHM!', 'TEXTBOOK!', 'WHAT A FORM!'],
        happy: ['STRONG RUN!', 'NICELY PACED!', 'GOOD LUNGS!'],
        fair: ['FAIR ENOUGH.', 'KEEP TRAINING.', 'ROOM TO GROW.'],
        poor: ['SO SLOPPY!', 'WARM UP FIRST!', 'I SAW THAT!'],
        awful: ['OFF YOU GO!', 'THAT IS A FOUL!', 'SHOWER. NOW.']
    },
    dieter: {
        wild: ['PROST MEISTER!', 'BIST DU GUAD!', 'HAVE A MASS!'],
        happy: ['SAUBER!', 'RESPEKT!', 'DES PASST!'],
        fair: ['PASST SCHO.', 'NED SCHLECHT.', 'WIRD SCHO NO.'],
        poor: ['MEHR SCHWUNG!', 'O MEI, O MEI.', 'NO AMOI!'],
        awful: ['JESSAS NA!', 'I NEED A BEER.', 'DO NOT LOOK AT ME.']
    },
    svetlana: {
        wild: ['MAGNIFICENT.', 'MARRY ME.', 'I AM... MOVED.'],
        happy: ['ACCEPTABLE.', 'NOT TERRIBLE.', 'HMPF. FINE.'],
        fair: ['MEDIOCRE.', 'I YAWNED.', 'HOW... RUSTIC.'],
        poor: ['DISGRACE.', 'MY POOR EYES.', 'TAKE IT AWAY.'],
        awful: ['CATCH ME...', 'MY SALTS!', 'I FEEL FAINT...']
    }
};

/** `pick` 0..1 chooses among them. */
export function lineFor(judge, level, pick = 0, extra = null) {
    const lines = [...(extra?.[judge]?.[level] ?? []), ...LINES[judge][level]];
    return lines[Math.min(lines.length - 1, Math.floor(pick * lines.length))];
}
