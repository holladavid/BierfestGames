# Bierfest Games - Sponsors & Audio Specification (Version 3)
## Legally Safe Brand Parodies & Procedural Chiptune Audio Engine

This document defines the data structures and emulation engines for the game's **Drink Sponsors** and its real-time **Chiptune Audio Engine**. To protect intellectual property while retaining maximum retro humor and recognizability, all real-world brands are represented through legally safe **Verballhornungen (parodies/spoonerisms)**, altered logos, and modified flag designs. 

Music and sound effects are fully synthesized in real time via the browser's **Web Audio API**, simulating the legendary **Yamaha YM2149 sound chip** of the Atari ST without loading external audio assets.

---

## 1. Legally Safe Brand Parodies (Verballhornungen)

To prevent trademark and copyright violations, the game employs the following parodied sponsors. Each is designed to be instantly recognizable to players through color associations and beverage types, while remaining completely distinct on a legal level.

### A. grinness (Parody of *Guinness*)
*   **Beverage Sorte:** Irish Dry Stout.
*   **Visual Associations:** Deep ruby-black body, creamy ivory head, antique gold accents.
*   **Logo Parody:** A *grin* from ear to ear with one gold tooth, under a moustache of stout foam. No harp.
*   **Flag Design:** Black as the stout, with a cream hem.
*   **Atari ST 9-bit Palette Map:**
    *   `Color 0 (Background):` `#000` (RGB: 0, 0, 0)
    *   `Color 1 (Cream):` `#776` (Atari ST 9-bit: R:7, G:7, B:6)
    *   `Color 2 (Antique Gold):` `#651` (Atari ST 9-bit: R:6, G:5, B:1)

### B. Heineklon (Parody of *Heineken*)
*   **Beverage Sorte:** Dutch Premium Lager.
*   **Visual Associations:** Smaragd-green, polar white, and cherry red.
*   **Logo Parody:** One sheep, *cloned*: the same face twice, the same tulip twice. No star.
*   **Flag Design:** Meadow green with a white hem.
*   **Atari ST 9-bit Palette Map:**
    *   `Color 0 (Background):` `#030` (Atari ST 9-bit: R:0, G:3, B:0)
    *   `Color 1 (Red Accent):` `#700` (Atari ST 9-bit: R:7, G:0, B:0)
    *   `Color 2 (Green):` `#070` (Atari ST 9-bit: R:0, G:7, B:0)

### C. Jägerkleister (Parody of *Jägermeister*)
*   **Beverage Sorte:** Alpine Herbal Liqueur (Kräuterlikör).
*   **Visual Associations:** Dark forest green, warm amber orange, golden brown.
*   **Logo Parody:** A cross-eyed elk whose *paste* brush will not come off his mouth. No stag, no cross.
*   **Flag Design:** Amber orange, dark green paste running down from the top.
*   **Atari ST 9-bit Palette Map:**
    *   `Color 0 (Background):` `#010` (Atari ST 9-bit: R:0, G:1, B:0)
    *   `Color 1 (Amber):` `#740` (Atari ST 9-bit: R:7, G:4, B:0)
    *   `Color 2 (Gold Brown):` `#531` (Atari ST 9-bit: R:5, G:3, B:1)

### D. Mack Damion’s Old No. 8 (Parody of *Jack Daniel's Old No. 7*)
*   **Beverage Sorte:** Charcoal Mellowed Tennessee Whiskey.
*   **Visual Associations:** Coal-black and silver-white filigree.
*   **Logo Parody:** A barrel head with a white *8* and a white cowboy hat. No filigree, no label.
*   **Flag Design:** Black with four stars and a grey hem.
*   **Atari ST 9-bit Palette Map:**
    *   `Color 0 (Background):` `#000` (RGB: 0, 0, 0)
    *   `Color 1 (Silver):` `#666` (Atari ST 9-bit: R:6, G:6, B:6)
    *   `Color 2 (Slate Grey):` `#334` (Atari ST 9-bit: R:3, G:3, B:4)

### E. Caronas Extra (Parody of *Corona Extra*)
*   **Beverage Sorte:** Mexican Beach Cerveza (Lager with lime).
*   **Visual Associations:** Sky blue, sand yellow, neon green (lime), white.
*   **Logo Parody:** A lime on holiday, with shades and a sombrero. No crown.
*   **Flag Design:** Sky, surf and beach.
*   **Atari ST 9-bit Palette Map:**
    *   `Color 0 (Background):` `#047` (Atari ST 9-bit: R:0, G:4, B:7)
    *   `Color 1 (Sand Yellow):` `#773` (Atari ST 9-bit: R:7, G:7, B:3)
    *   `Color 2 (Lime Green):` `#370` (Atari ST 9-bit: R:3, G:7, B:0)

### F. Budweicher (Parody of *Budweiser*)
*   **Beverage Sorte:** American Adjunct Lager.
*   **Visual Associations:** Crimson red, navy blue, antique silver.
*   **Logo Parody:** A *soft*-boiled egg ("weich") in a blue egg cup, asleep, its yolk running. No bow tie.
*   **Flag Design:** Red with white stripes that have gone soft.
*   **Atari ST 9-bit Palette Map:**
    *   `Color 0 (Background):` `#700` (Atari ST 9-bit: R:7, G:0, B:0)
    *   `Color 1 (Navy Blue):` `#014` (Atari ST 9-bit: R:0, G:1, B:4)
    *   `Color 2 (Silver):` `#555` (Atari ST 9-bit: R:5, G:5, B:5)

### G. Schmirnoffski (Parody of *Smirnoff*)
*   **Logo Parody:** Three nesting dolls: *triple distilled*, each a little further gone than the last. No eagle, no crown.
*   **Flag Design:** Ice white between two red borders.

### H. Tyger Brew (Parody of *Tiger Beer*)
*   **Logo Parody:** A derpy tabby with two eyes and two opinions. No striding tiger, no palm.
*   **Flag Design:** Navy with a gold hem; on the right he has tried out his claws.

**For the children:** every sponsor has a second name and something else on the stall, `"for_children": { "name": "Himbärski", "pours": "Raspberry pop" }` in `data/sponsors.json`. On the kids' day `nameOf()` and `poursOf()` in `js/shared/kids/day.js` bring those; crest and song stay, because there is nothing to drink on them. The toast for a record is *Hoch soll er leben* on that day.

**Drawing a crest:** the flags are painted in `js/shared/flagArt.js`, a cloth of 48 x 24 and a hand-drawn mini of 11 x 7 for each; `flag.logo_symbol` in `data/sponsors.json` names the crest. A sponsor without one gets a plain field in its colours until somebody draws it. How the cloth waves is not part of the crest: `js/shared/flagCloth.js` makes the phases of the animation from it. Look at every crest from a distance before it goes in: shrunk to a few pixels it must not turn into a political or religious sign.

---

## 2. Dynamic JSON Configuration (`Sponsors.json`)

To enable seamless extensibility without editing game code, sponsors are loaded from a standard JSON configuration. Note that color values utilize hexadecimal syntax but represent exact retro 9-bit palettes (mapped to Atari ST hardware colors `0-7` per channel):

```json
{
  "sponsors": [
    {
      "id": "grinness",
      "name": "grinness",
      "sorte": "Irish Stout",
      "flagColors": ["#000000", "#777766", "#665511"],
      "logoSpriteId": "logo_grinness_grin",
      "anthem": [
        {"note": "A4", "duration": 0.4},
        {"note": "D4", "duration": 0.4},
        {"note": "F4", "duration": 0.2},
        {"note": "A4", "duration": 0.8}
      ]
    },
    {
      "id": "heineklon",
      "name": "Heineklon",
      "sorte": "Dutch Lager",
      "flagColors": ["#003300", "#770000", "#007700"],
      "logoSpriteId": "logo_heineklon_clones",
      "anthem": [
        {"note": "C4", "duration": 0.3},
        {"note": "E4", "duration": 0.3},
        {"note": "G4", "duration": 0.3},
        {"note": "C5", "duration": 0.6}
      ]
    },
    {
      "id": "jaegerkleister",
      "name": "Jägerkleister",
      "sorte": "Kräuterlikör",
      "flagColors": ["#001100", "#774400", "#553311"],
      "logoSpriteId": "logo_jaegerkleister_moose",
      "anthem": [
        {"note": "E4", "duration": 0.5},
        {"note": "B3", "duration": 0.25},
        {"note": "E4", "duration": 0.25},
        {"note": "G4", "duration": 0.5}
      ]
    }
  ]
}
```

---

## 3. Emulated Atari ST (Yamaha YM2149) Chiptune Sound Engine

Music is not sequenced on Web Audio oscillators. `js/audio/Ym2149.js` models the chip itself and `js/audio/YmReplayer.js` plays it like a demo-scene replay routine; the result is streamed to the speakers by `js/audio/MusicPlayer.js`.

**The chip:** three square waves, one noise generator (17-bit shift register), one envelope generator shared by the voices, 16 volume steps through the logarithmic DAC, about 3 dB apart. Two effects the ST did with its timers: **SID voice** (a second square wave lowers the volume in its low half, which makes the timbre sweep) and **digidrums** (samples in the 16 volume steps, made in code).

**Who plays what:**

| Voice | Part | Tricks |
| :--- | :--- | :--- |
| A | Melody | scoop or pluck on the attack, delayed vibrato, SID voice in the chorus, echo a dotted eighth later |
| B | Second voice; where it rests, the chord | arpeggio with a new note every 20 ms, held or strummed; shaker in its gaps; gong |
| C | Bass, offbeat chords, drums | envelope as oscillator ("buzz bass"), octave ping on the attack, drums on top of whatever sounds |

The square wave of a buzz bass starts at a fixed point of its period with every note (`phase` in `ymInstruments.js`). Without that, square and envelope meet by chance, and where they cancel out the note is some 20 dB quieter.

A snare roll leads into each chorus, and songs in 4/4 get offbeat hi-hats there.

**Per song** (`ym` in `tools/generate_music.mjs`):

| Setting | Values | Default |
| :--- | :--- | :--- |
| `bass` | `saw`, `tri`, `pluck` | `saw` |
| `sid` | `chorus`, `always`, `never` | `chorus` |
| `pad` | chord arpeggio where voice B rests | `true` |
| `hats` | offbeat hi-hats in the chorus | `true` in 4/4 |
| `fills` | snare roll into the chorus | `true` |
| `echo` | 0 to 1 | `0.24` |
| `comp` | voice B strums the chords in the rhythm they are written in, voice C keeps to the bass | `false` |
| `shaker` | the beat from which a shaker plays eighths in the gaps of voice B | none |
| `syncopated` | notes between the beats are as loud as those on it | `false` |
| `mix` | loudness of the voices A, B and C, compared with other songs | `[1, 1, 1]` |
| `delay` | beats until the echo of the melody; in 6/8 it has to be a whole number of eighths, or it stumbles | `0.75` |
| `arp` | volume steps that the shimmering chord is louder | `0` |

A part may have a `second` voice written out bar by bar. With `later(bars, beats)` it is the melody itself, only later: a canon costs the chip nothing.

**Many balalaikas on two voices** (`wellen`): a tremolo is a list of volumes that repeats 12.5 times a second. `balalaikas` (melody) and `domra` (second voice) have it the other way round: whenever the one is plucked the other one rests, so together they never stop. On long notes the tremolo sinks and swells again, `strings` slide a tenth of a second into every note, `waves()` lets a zither run up and down the chord of each bar, and in `lilt3` and `sway3` the second beat comes a little too early, as it does in Vienna. Backwards, `retour` swells into each note like a tape that is played from the wrong end.

**Jazz chords** have more notes than the chip has voices. The bass has the root anyway, so the arpeggio only gets third, seventh and ninth, each as close as possible to where the last chord had them (`CHORDS` in `tools/generate_music.mjs`). `tests/ym.test.mjs` checks that none of them rubs against the melody.

---

## 4. The Drunken Anthem Engine ("Lall-Effekt")

When the flag of the tournament winner goes up, their sponsor's anthem is played, as far as the rope allows: it stops with every `HAU` and goes on with every `RUCK`, until the flag is at the top. If their character has a high **Promillewert (BAC)**, the audio engine dynamically distorts the sound in real-time, creating an amusingly "slurred" and "pitch-bended" performance.

The Lall-Effekt acts on two distinct physical vectors:
1.  **Pitch Bending (Schwankende Tonhöhe):** every note is detuned a little and slides up, then sags, like a tape slipping.
2.  **Speed Bending (Lallendes Tempo):** the song is stretched by up to 65 % and its notes wobble in length, like a musician losing the rhythm.

Both happen in `YmReplayer.js`, so every voice is drunk in its own way.

---

## 5. The Tunes and Their Rights

The tracks in `data/music/` are written by `tools/generate_music.mjs`. They are our own chiptune arrangements of old melodies, and one tune of our own; no lyrics are used.

| Track | Tune | Origin | Notes checked against |
| :--- | :--- | :--- | :--- |
| Entrance | *Einzug der Gladiatoren* (*Entry of the Gladiators*, op. 68) | Julius Fučík (1872-1916), 1897, no words; free in the EU since 1987 | a MIDI file supplied with the project (melody and chords only; the file itself carries a notice by its maker, R. S. Ritchie, 2000, so nothing else was taken from it) |
| Title waltz, Table Four, its result card | *Trink, trink, Brüderlein trink* | Wilhelm Lindemann (1882-1941), words and music; free in the EU since 2012 | a MIDI file from liederkiste.com (melody and chords only) |
| Lobby (the wall of photographs), jukebox | *Funiculì, Funiculà* (`funiculi`) | Luigi Denza (1846-1922), 1880, for the opening of the funicular on Vesuvius; words by Peppino Turco (1846-1903), not used. Free in the EU since 1993 and everywhere else, too | ABC by John Chambers on folktunefinder.com (melody, chords and the thirds of the refrain); phrases of eight bars, build-up, canon, the dark verse and the way up a tone are ours |
| Jukebox (until December 2026 the lobby) | *Bossa Noagerl* | our own; its chorus quotes the refrain of *Trink, trink, Brüderlein trink* (see title waltz) | the quote: `title_waltz.json`, by a test |
| Jukebox | *Drunken Sailor* | traditional sea shanty | thesession.org |
| New world record | *Ein Prosit der Gemütlichkeit* | Georg Kunoth (1863-1927), words and music; free in the EU since 1998 | a MIDI file supplied with the project (melody and words only; chords are ours) |
| Mass Lift, its result card, jukebox | *Bier her, Bier her, oder ich fall um* (`bier_her`, and `mass_lift` for the contest) | student song, author unknown. The melody was printed in 1842 as a lullaby, *Stille, stille, kein Geräusch gemacht*, and was in the students' songbooks by the 1850s | a MIDI file supplied with the project (melody and chords only); origin: lieder-archiv.de, volksliederarchiv.de |
| Finger Pull, its result card, jukebox | *Tiroler Holzhackerbuab'n*, march op. 356 (`holzhackerbuam`) | Josef Franz Wagner (1856-1908), no words used; free in the EU since 1979 | a MIDI file supplied with the project (melody and chords only); the first bars also against the score example in the English Wikipedia |
| Bottle Caps, its result card, jukebox | *O du lieber Augustin* (`augustin`) | Viennese folk song, author unknown, in print since about 1800; the melody was known before that as a Bohemian waltz | a MIDI file supplied with the project (melody only; chords and variations are ours); origin: English Wikipedia, austria-forum.org |
| Can Stab, its result card, jukebox | *Fröhlicher Landmann, von der Arbeit zurückkehrend*, op. 68 no. 10 (`landmann`) | Robert Schumann (1810-1856), *Album für die Jugend*, 1848, no words; free everywhere | a MIDI file supplied with the project (melody and chords only; the file itself carries a notice by its maker, Bernd Krueger, 2008, so nothing of his tempo and dynamics was taken from it; the last two variations are ours) |
| The Fair Run, its result card, jukebox | *Galop infernal* from *Orphée aux enfers* (`cancan`), known as the can-can | Jacques Offenbach (1819-1880), 1858, no words used; free everywhere | a MIDI file supplied with the project (melody and chords only); order, voices, build-up and arrangement are ours |
| The chairoplane of the Fair Run, jukebox | *Über den Wellen* (*Sobre las olas*), waltz (`wellen`; `wellen_retour` is the same from the last note to the first) | Juventino Rosas (1868-1894), 1888, no words used; free everywhere | a MIDI file supplied with the project (melody and chords only); second voices, the flute's variation, the waves, balalaikas and the way back are ours |
| The prize-giving, before anybody is awake; jukebox | *Morgenstimmung* from *Peer Gynt*, Suite No. 1, op. 46 (`morgenstimmung`), the first bars a tone lower | Edvard Grieg (1843-1907), 1875, no words; free everywhere | a MIDI file supplied with the project (the notes of the flute only); the horn that follows in his sleep and the missing last note are ours |
| The prize-giving, everybody marches in; jukebox | *Radetzky-Marsch*, op. 228 (`radetzky`), without the trio | Johann Strauss the Elder (1804-1849), 1848, no words; free everywhere | a MIDI file supplied with the project (melody, chords and the call of the trumpets only); order, voices, drums and clapping are ours |
| The prize-giving, three cheers for the winner; jukebox | *Hoch soll er leben* (`hoch`) | author unknown, sung by 1900 at the latest; five notes | the letters above the notes at melodiemeister.com (melody only), origin and age: lieder.hilbricht.net; chords, drums and the flute's variation are ours. *Hoch soll er leben* in somebody else's arrangement may well be protected; the melody is not |
| The prize-giving, the last dance; jukebox | *Wiegenlied* op. 49 no. 4, *Guten Abend, gut' Nacht* (`gute_nacht`), in D | Johannes Brahms (1833-1897), 1868; the words, not used, are from *Des Knaben Wunderhorn*; free everywhere | ABC by Simon Wascher on folktunefinder.com (melody only); chords, voices, and the tuba that is left alone with it are ours |
| Table Four: what Astrid hums, first line only | *Helan går* | Swedish drinking song, author unknown; the melody is first heard of in an operetta of the 1840s | ABC by Frank Nordberg on folktunefinder.com (the first line); origin: Spritmuseum, Stockholm |
| Grinness | *The Wild Rover* | traditional folk song | thesession.org |
| Heineklon | *Al die willen te kap'ren varen* | Flemish sea song, printed 1856 | folktunefinder.com, German Wikipedia |
| Jagerkleister | *Ein Jäger aus Kurpfalz* | German hunting song, traditional | Essen Folksong Collection |
| Mack Damion's | *Little Brown Jug* | J. E. Winner (died 1918), 1869 | thesession.org |
| Caronas Extra | *La Cucaracha* | Mexican folk song | Jack Campin's ABC tune collection |
| Budweicher | *When the Saints Go Marching In* | American spiritual | German Wikibooks |
| Schmirnoffski | *Kalinka* | Ivan Larionov (died 1889), 1860 | folktunefinder.com |
| Tyger Brew | *Rasa Sayang* | Malay folk song (see below) | pitches: a kalimba tab; chords: a ukulele chart; the rhythm is our reconstruction |

*Ein Prosit* is often credited to Bernhard Dietrich (1840-1902). The German Wikipedia article on him says an authorised print of the sheet music gives words and music to Kunoth. It is free either way.

*Rasa Sayang* is passed down as a folk song in Malaysia, Singapore and Indonesia. Some Indonesian sources credit Paulus Pea (born 1907) with the Ambonese version *Rasa Sayange*; that is disputed. Swap the tune if the game is ever published commercially and nobody can settle it.

*Funiculì, Funiculà* has been taken for a folk song before: Richard Strauss put it into *Aus Italien*, and Denza sued him and won. That was in his lifetime. What else was looked at for the lobby: *Meine Oma fährt im Hühnerstall Motorrad* (Robert Steidl, died 1927; free, but only eight bars long) and *Berliner Luft* (Paul Lincke, died 1946; free, but it belongs to Berlin). *'O sole mio* is **not** free: a court has recognised Alfredo Mazzucchi (died 1972) as one of its composers.

*Über den Wellen* is not to be mixed up with *Über den Wolken* by Reinhard Mey, which is not free. Its balalaikas, its zither and its sliding violins sound like a Russian winter in the cinema, and that is on purpose; the famous waltz from *Doctor Zhivago* (*Lara's Theme*, Maurice Jarre, died 2009) is **not** free, and nothing of it is quoted: a colour belongs to nobody, a melody does.

**Before adding a tune:** every composer and lyricist must have been dead for more than 70 years (EU rule; for a joint work the last survivor counts), and nobody else's arrangement may be copied. *Böhmischer Traum*, for example, is **not** free: Norbert Gälle (born 1964) wrote it in 1997. Nor are the famous bossa novas: the style began in the late 1950s, and its composers died too recently or are still alive.
