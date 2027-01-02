# Bierfest Games (`v1.0.0`)

<p align="center"><img src="./doc/pictures/readme-title.png" width="816" alt="The title screen: BIERFEST GAMES in Bavarian lozenges over golden beer, the master of ceremonies on the left, the Maid with a heart above her head on the right"></p>
<table align="center">
  <tr>
    <td><img src="./doc/pictures/readme-chug.png" width="400" alt="Chug Siphon: Zenzi below a funnel, in which a goldfish swims"></td>
    <td><img src="./doc/pictures/readme-table.png" width="400" alt="Table Four: a lady with plaits has got up and calls Skål"></td>
  </tr>
  <tr>
    <td><img src="./doc/pictures/readme-fair.png" width="400" alt="The Fair Run: Hias with his cabbage runs past the final of Miss Milk, three cows on a podium"></td>
    <td><img src="./doc/pictures/readme-meadow.png" width="400" alt="The morning after: three contestants asleep in the grass, a cow with somebody's hat, a Ferris wheel"></td>
  </tr>
</table>

A turn-based beer tent party game inspired by the golden era of Epyx classics like *Summer Games*, *Winter Games*, and *World Games*, right in your browser. Its technical yardstick is the **Atari ST**: 320x200 pixels, 9-bit colours and a three-voice YM2149. No build step, zero external audio files, playable on **desktop (keyboard, mouse, gamepad)** and **phones/tablets (touch)**, with up to **8 players** on one screen!

> **The first full release.** Seven events, a prize-giving that is a play of its own, a festival booklet with everything one has to know (`G` on the title screen, `guide/` behind the address of the game, or as a PDF with the release), and no network needed once it has been opened. What is new: [`doc/releases/v1.0.0-release-notes.md`](./doc/releases/v1.0.0-release-notes.md).

> **New name:** up to `v0.4.0` the game was called *Drinking Games*. The older release notes keep that name.

---

## What's Working Right Now (`v1.0.0`)

* **A Title Screen Inside a Masskrug:** liquid gold from edge to edge with foam and bubbles, the logo in Bavarian lozenges, and guests who sway to the waltz together with it.
* **Atari ST Style Engine (`320x200`):** Double-buffered HTML5 Canvas, 9-bit RGB palette helpers, light as a change of palette, checkerboard dither, own `3x5` and `5x7` bitmap fonts, CRT scanlines drawn after upscaling at the screen's own resolution, and venetian-blind transitions between screens.
* **A Tent as Wide as Your Screen:** the stage is always 320x200, but a wider screen shows more beside it: the tent goes on bay by bay with more guests, the lobby shows the team, the jukebox its loudspeakers, the tables the best and the bearer of the red lantern, the ceremony a fairground. On a phone in landscape every screen fills the display (`js/render/view.js`).
* **Full Screen:** a button beside `SOUND` (or `F`) hides the browser and turns an Android phone to landscape, even if its rotation is locked. iPhones do not let a page do that; there the button explains how to put the game on the home screen, where it runs without bars.
* **A YM2149 in software, played like an Atari ST demo:**
  * Every song is rendered by an emulated sound chip: **three voices**, one noise generator, one envelope generator, the logarithmic DAC, and the demo scene's timer tricks, **SID voice** and **digidrums**.
  * A 50 Hz replayer sorts the arrangement onto the voices: **A** melody (scoops, vibrato, SID sweep in the chorus), **B** the second voice or a shimmering chord arpeggio, **C** buzz bass, offbeat chords and drums on one channel. An echo of the melody, a snare roll into each chorus, stereo.
  * Regional patches (`whistle` with grace cuts, `accordion` musette, `horn`/`brass`, `trumpet`, `banjo`/`pluck`, tremolo `balalaika`, alone or two by two, `zither`, `marimba`, sliding `erhu`, lion-dance **`gong`**), swing, accents that follow the meter and an in-note **drunken "Lall-Effekt"**.
  * One output stage for loudness (make-up gain into a soft clipper) and a `gain` per track file, so all tracks play equally loud (`-19.5 LUFS`); the sounds you play by are tuned for phone speakers.
  * Built-in `AnalyserNode` (live FFT spectrum + time-domain oscilloscope waveform) and a global **Mute toggle** for music and effects (`M` key or the top-right `SOUND: ON` button — safe while typing player names!).
* **Twenty-Two Well-Known Old Tunes (public domain, our own chiptune arrangements) and One of Our Own:** each sponsor has a sing-along chorus that the lobby preview starts with.
  * **Grinness:** *The Wild Rover* (`whistle`, claps on "No, nay, never", pipe fifths)
  * **Heineklon:** *Al die willen te kap'ren varen* (`accordion` shanty in 6/8)
  * **Jagerkleister:** *Ein Jäger aus Kurpfalz* (hunting `horn`s)
  * **Mack Damion's No.8:** *Little Brown Jug* (honky-tonk `banjo` shuffle)
  * **Caronas Extra:** *La Cucaracha* (mariachi `trumpet`s in thirds, shakers)
  * **Budweicher:** *When the Saints Go Marching In* (stadium brass)
  * **Schmirnoffski:** *Kalinka* (tremolo `balalaika`, faster every time round)
  * **Tyger Brew:** *Rasa Sayang* (`erhu`, `marimba`, lion-dance **`gong`**)
  * **Entrance:** *Entry of the Gladiators* (Julius Fučík), the circus march.
  * **Title:** *Trink, trink, Brüderlein trink* (Wilhelm Lindemann) as a Schunkelwalzer; *Drunken Sailor* is in the jukebox.
  * **Lobby:** *Funiculì, Funiculà* (Luigi Denza), written in 1880 for a funicular on a volcano and known by everybody since: on tiptoe with a mandolin, then at a gallop, then with the lamp out, and at last a tone higher. It makes way for a sponsor's song and then goes on where it was; the figures nod to it.
  * **Events:** *Bier her!* for Mass Lift, which goes on in the minor and on tiptoe, *Tiroler Holzhackerbuab'n* (Josef Franz Wagner) for Finger Pull, *O du lieber Augustin* for Bottle Caps, with variations for flute, saxophone and barrel organ over a rhythm section of bottle caps, Robert Schumann's *Fröhlicher Landmann* for Can Stab, which one hears through the canvas and properly whenever somebody opens it, and Offenbach's *Galop infernal*, the can-can, for the Fair Run, as fast as the pulse of whoever runs. Its chairoplane turns to Juventino Rosas' *Über den Wellen* (*Sobre las olas*), one bar a second and made for swaying: balalaikas two by two, a zither running up and down like the waves, violins that slide into every note. When it goes backwards, so does the waltz.
  * **New world record:** *Ein Prosit der Gemütlichkeit* (Georg Kunoth), drum roll first.
  * Composers, years and why each tune is free: [`doc/bierfest-games-sponsors-audio.md`](./doc/bierfest-games-sponsors-audio.md#5-the-tunes-and-their-rights).
* **Everything Is Made of Something:** no black boxes and no neon. Headlines are painted on a beam of the tent, buttons are boards with two nails, tables are written on slate with chalk (last place first, so it stays exciting), and the keyboard is made of beer mats.
  * **Frau Huber** of the festival office writes everybody into the sign-up book, stamps it, and has a remark for each of the 16 figures.
  * **Pee break:** the pause is a little house with a heart in the door, and it is occupied. Other questions are asked by the innkeeper, who has an opinion.
  * **Attention, please:** a loudspeaker with 27 announcements (*The owner of the green tractor: your lights are on. So is the plough.*) on the title screen and between the results, and 17 house rules nobody has ever read.
  * A fly, a cat, somebody's third teeth.
* **Music Box on the YM2149 (`J` key or button on Title Screen):** Browse all 24 tracks (8 anthems, *Entry of the Gladiators*, title waltz, *Funiculì, Funiculà*, our own *Bossa Noagerl*, *Drunken Sailor*, *Ein Prosit*, *Bier her!*, *Tiroler Holzhackerbuab'n*, *O du lieber Augustin*, *Fröhlicher Landmann*, the can-can, *Über den Wellen* in both directions, *Morgenstimmung*, the *Radetzkymarsch* and *Hoch soll er leben*) with a live green CRT oscilloscope, 16-band FFT spectrum, waving flags, live `VERSE`/`CHORUS` tags, **`BAC 0.0–3.0`** Lall-Mode toggle, and 6 clickable/tappable SFX pads (`1–6`).
* **Mobile-First Touch & Desktop Mouse Support:** Dedicated retro `A / START / B` buttons on touch devices (dynamic labels incl. `WAIT` during Chug Siphon swallowing, `LIFT` and `BREATHE` at Mass Lift), landscape layout without any buttons beside the picture: everything is tapped in it, and in the events the two barrels are out at the edges under your thumbs, a "turn your phone" notice in portrait, native mobile keyboard bar (`font-size: 16px`, no iOS zoom), multi-touch 1-frame tap latch, direct WebAudio unlock, and full desktop left-click mouse support.
* **Interactive Bierzelt Opening Ceremony:** a small play in four acts. To *Entry of the Gladiators* the master of ceremonies marches in under a follow spot, lifts his hat to the people (he is bald) and to a lady (she curtsies). The hall claps along, the brass band *Die Blechschädel* plays the notes you hear, a waitress carries full mugs through the aisle. Then the light goes out but for the keg: a drum roll, a mallet that goes back further the better the moment is, and a tent that holds its breath. *O'zapft is*: hats fly, the lamps go on, the Tusch. And then beer or Dirndl? He cannot make up his mind, so she makes it up for him, and empties his Maß in one go. From the tapped keg on everybody links arms and sways to the waltz (Schunkeln), and now and then somebody gets up, raises the Maßkrug, shouts, drinks and has foam on the lip, at the front table and far away in the hall.
  * The regulars: one who sleeps through it all, a grandmother whose scarf gets longer and longer, feet in a tub with a duck, a Gamsbart the size of a broom, a child with a balloon, a dachshund under the *no dogs* sign who howls at the end of every phrase, two sparrows, a cow behind the canvas, a man with a snorkel in the rinsing tub, a cuckoo clock that mocks whoever misses the tap, and on wide screens a Wolpertinger that watches you.
* **Boot Loader:** centered, TOS-style (`SYSTEM REVISION v1.0.0`), with checks (beer: cold, judges: bribed) and a 20-block bar. The title screen has four small boards to click, **`GUIDE [G]`**, **`TRAINING [T]`**, **`MUSIC BOX [J]`** and **`INTRO [I]`**, which taps the first keg once more, and the announcements running past, and the waltz plays on from the intro.
* **The Official Festival Booklet (`G` key or `GUIDE` on the title screen):** [24 pages](./guide/index.html), approved by Mrs. Huber and read by nobody. Two pages for every event, a story from the village on the left and how to play it on the right, with the golden moment, what the jury makes of it and a tip from grandpa; the sixteen regulars and what they came for; the fair with all its stops; everything on one page, to be cut out. The mayor sends his regards. Somebody without teeth has been writing in it with a pencil.
  * It lies on top of the title screen and the band plays on, or it is read [without the game](./guide/index.html), on a phone, as an open booklet on a big screen, or on paper (A5, from the browser's print menu or with `tools/print_guide.mjs`).
  * **It does not lie:** every number, name and wish in it is compared with the game by `tests/guide.test.mjs`, and every picture is taken in the running game.
* **No Network Needed:** open it once with a network, and as soon as the boot screen says `THE CELLAR: FULL`, everything is on the device, all seven events, every song and the booklet (4.8 MB). From then on it starts in flight mode, in the middle of a meadow, or in a tent with two hundred telephones in it.
  * A new version is carried down while you play the old one, only the files that have changed, and is tapped at the next start; whoever has not begun yet gets it at once. A line that breaks off goes on where it stopped, and the login page of a hotel is sent back.
  * On an iPhone, open it once from the new icon on the home screen as well: it may have a cellar of its own.
* **The Man from the Testing Office:** is this device fit for a feast? On the lower right of the boot screen, or with `?check` behind the address. Two thumbs, one ear, then he watches the five scenes with the most to do, for a minute altogether: pictures per second, how busy the device is, gaps in the music, and whether the cellar is full. In the end there is a form with a stamp on it and a **report to copy**, for whoever has to find out why the beer does not flow on somebody else's telephone. Nothing is sent anywhere, and nothing is written down: no record, no player, no tab. He does not drink on duty.
* **8-Player Pass-and-Play Lobby:** the sixteen figures hang on a wall of old photographs, and only the chosen one has colour; 2x4 roster with mini flags; behind the highlighted figure stands the place its story talks about, from the circus to the bus stop, moving with the music; the figure brings its name, and `RENAME` opens a German QWERTZ keyboard if wanted (up to 10 characters, umlauts, `ß` and spaces), direct canvas hitboxes, optional `START!` return menu, `CROSS OUT` with a red pencil, a way back to the title (`< TITLE` or `Esc`), live 9-bit palette swap, big waving sponsor flags, each crest a joke on the name (a grin, cloned sheep, a glued elk, a soft-boiled egg), Chorus-start looping anthem preview, and a real **8-band FFT equalizer**.
* **A Feast That Fits the Evening:** after the sign-up the innkeeper hangs up his slate. A **short feast** (chosen unless you want something else) is two events and the finale; a fly draws them by sitting down, because she is the only one in the village who has never been bribed. The **whole feast** is everything there is, and **your choice** is whatever beer mats you put down. The slate says how long it will take with so many people. Whoever has played an event before gets a shorter rules card, with their own best to beat.
* **Kids' Day:** the fourth sign on the slate is for whoever has to be home by eight. By order of Mrs. Huber there is **raspberry pop in every mug in the village**, in the jury's and the band's as well, and everybody minds their language. Four events without a drop of anything: *Mug Lift*, *Finger Pull*, *Bottle Caps* and a shorter *Fair Run*, on which one makes one's own **candy floss** instead of emptying a glass: sugar flies round in the drum, `A` catches it when it comes past the stick, in the golden moment it counts twice, and then bite, bite, bite. No permille, nobody goes behind the tent, a bucket of water instead of the funnel at the finish, sponsors with other things on their stalls (*Himbärski*), and records of their own that an eight-year-old can beat. The slate opens with it again until somebody wants something else.
* **Your Tab Is Still Open:** the tournament is written down after every turn, in the browser of the device that plays. An empty battery, a phone call or a closed window costs nobody more than the turn that was being played: the title screen has a beer mat with everybody on it, a stroke for every event, and whose turn it is, and `CARRY ON` goes on from there, down to who is behind the tent and which drunks are in the way at the Fair Run. The tab is torn up after the prize-giving, or with `END IT`.
* **Event 1 — Chug Siphon (*Trichter-Exen*):** on the stage of the tent, between two maypoles, the guests' table on the left, *Die Blechschädel* on the right.
  * The tent counts in: *Oans, zwoa, drei, g'suffa!* Then `A` and `B` in turn: red is swallowing (`WAIT`), green is the moment to tap, and tapping in the red ends in coughing (`1.25s`). **You drink a song:** every gulp plays the next note of *Trink, trink, Brüderlein trink* and is as long as that note, and a long note is a big gulp.
  * The band moves to what you drink: a clean run is a whole song, a cough sends it back to the start of its line.
  * **The tent goes along:** guests clap on the gulps, chant *EX! EX! EX!* on a streak, groan at a cough, hold their noses, duck, swoon (one faints) or jump on the benches, each to the trick that caused it. Every one of the 16 figures has its own line for its big moment. A good result makes everybody sway to the waltz while the card is open.
  * **Karl** the goldfish lives in the funnel. He panics before a bubble, and with the last mouthful he leaps into his bowl beside the stage. No Karl has ever been swallowed.
  * **Flow, bubbles and a rush:** gulp after gulp in the green gets the beer flowing, two air bubbles want patience, and when Karl jumps the last 15 % go down as fast as you can tap. A good run takes nine to ten seconds, and there is room below that.
  * Multi-harmonic sloshing **beer waves** + splash droplets, seamless steel/brass funnel-to-hose clamp collar, **progressively swelling beer belly**, and a guttural WebAudio **Elk-Roar MEGA BURP** that clears the room before the Tusch (`2.55s` pause before the score card!).
  * **Score:** `10.0` up to 8 s, then `-0.6` per second, and `-0.35` from 12 s on (minimum `1.0`). World record to beat: `9.00 s`.
* **Event 2 — Mass Lift (*Masskrug-Stemmen*):** a waitress serves a full Mass, and then it stays up on a stretched arm for as long as it goes.
  * `A` lifts, letting go sinks. Close to the white and blue cord the arm tires least. `B` is a deep breath: strength back every 6 seconds, but the arm is weak for a moment. The strength that is left is a **Weisswurst** that gets shorter.
  * **Visitors**, for everybody at the same second and announced: a neighbour who clinks too hard, a wasp, a waitress who tops the mug up, and **Waldi the dachshund**, who is after the sausage. A breath blows wasp and dog away.
  * **The snail** on the board below sets out with the clock and reaches her flag on the second of the world record. Beat the snail.
  * **The tent gets quieter:** it starts with *Bier her!* and goes on in the minor, on tiptoe, until everybody holds their breath and counts the seconds. The heart beats faster the less strength is left. In the end the mug breaks, the tent sings the last line, and on *um!* whoever has not done well falls over.
  * The eight tricks work here too, each with pictures and sounds of its own: a neck long enough for a secret sip, lift-off by Rocket Fart, a nightcap and a padlock for the Sleep Drinker, an avalanche, an angel on the rim.
  * **Score:** `4.0` for 10 seconds, then `0.2` more per second, `10.0` from 40 s on. World record to beat: `32.0 s`.
* **Event 3 — Table Four (*Zuprosten*):** five passengers of the 1962 bus have got off after all and sit at table four: **Hinnerk** from Hannover, **Lan**, who has a beer stall herself, **Giorgi**, who holds a horn and a speech, **Astrid**, who sings, and **Mr Tanaka**, a carpenter. Up to **four players** sit down between them in turn, five toasts each, and everybody gets every guest once.
  * **The band plays, and everybody is arm in arm**, grandpa too, asleep. Then it stops in the middle of the song, nobody moves, and somebody lifts a hat, counts the guests or hums: **white is talk, hands off** (`+1.2 s`).
  * **Gold is a toast.** Somebody gets up and calls *Prost!*, *Skål!*, *Kanpai!*, *Gaumarjos!* or *Một, hai, ba, dô!* Two beer mats, two words, one of them is right. The wrong one was Dutch, and the neighbour has to help.
  * **Then hold `A` and drink** what comes over the table, and mind what belongs to it: **a golden barrel means that thumb, now.** Pour the Korn into the beer (both glasses are in one hand), clink lower than Lan on the fourth beat and let go before the ice meets the nose, let the air out of the horn three times, look Astrid in the eyes before the glass is back on the table, hold Mr Tanaka's box with both hands. The clock runs from the call to the empty glass, and what goes wrong stays on the shirt.
  * Round by round the beer washes the pictures off the mats, the mats come late, the waltz gets a little faster, and in the end the wrong one looks almost right (*Gan bei!*). World record to beat: `12.2 s` for all five.
  * **The house has a say, too.** A **fly** walks over the mats until somebody calls, then she sits down on grandpa's nose. The **tuba** greets the horn as a colleague, always just before Giorgi has his turn: whoever has noticed that is ready. **Grandpa** reads aloud from his phrase book of 1954 in his sleep, and either word may be the right one. And from round three on **the others shout `LEFT!` or `RIGHT!`** from behind the bench. They are right two times out of three.
  * Everybody is greeted when they sit down (to Girgl: *That is my hat.*), and Alois has a word about the bus with each of the five. Meanwhile they break pretzels, clink with each other, sing along without the words and feed herring to grandpa.
  * The eight tricks, each once in five toasts and by itself: **Dieter** brings a straw for the horn (*Me too!*), a turbo gullet drinks Lan's glass **ice included** and lets the two mats change places with the next hiccup, a kiss makes any guest forget the custom, a rocket fart blows the drops back into the glass (mind the candle), somebody **sleeps** through all the talk and mumbles the right word, **one yodel fits every call** and goes along the bench as an echo, an angel forgives the first mistake for a sip, and against an iron arm no glass stands a chance. *CLANG!*
* **Event 4 — Finger Pull (*Fingerhakeln*), the first duel:** two players at one phone, two fingers in one leather strap, best of three.
  * One button each: **hold to pull** (that costs breath), **let go to breathe**, and **press afresh while the other one breathes: that is a jerk**. Whoever is pulling already lets go for a blink and pulls again. While it is possible your **barrel turns gold** and rings; each breath is good for one jerk, the sooner the harder. The accordions below the barrels are the lungs. Whoever watches the other one beats whoever hammers.
  * Both do what they always do first, side by side, then they sit down, and a picture from close up shows two fingers going into the strap.
  * **The innkeeper is the referee**, on a crate, so that he can look down on things. *Fertig... Ziagt's!* Too soon is a warning, the second time it costs the round. His Mass is the clock: five gulps, and when it is empty he has seen enough.
  * The band plays *Tiroler Holzhackerbuab'n*, **faster and faster the closer somebody is to the edge**. Then the strap gives: the loser flies over the table on the belly, the winner off the stool and into the arms of the **fire brigade** (one of the two is asleep), and Waldi gets the pretzel.
  * **Everybody has one trick per duel**, and it comes when it hurts most: Dieter emerges from below the table and drinks what stands on it, a schnapps replaces a breath and comes out again as a flame, a heart melts the first big jerk, a cloud finds its way under the table, the Sleep Drinker is locked to the strap until somebody rings a cowbell, painted Alps rise behind a yodeller, an angel hangs on to the braces, and whoever has an iron liver holds four cards and shows nothing at all.
  * **Neighbours in the table meet**, the best two last. Whoever is left over, or alone, gets the **Smith** of the Lower Village, who only takes his little finger.
  * One jury for both: two cards from every judge, two high strikers, and each end of the rope pulls for one of the two. World record to beat: a jerk of `110.0 kg`.
* **Event 5 — Bottle Caps (*Kronkorkenschnippen*):** the long table of the regulars, seen from its end, and up to **four players who flick one cap each in turn**, five times round.
  * The hand sways: hold `A`, and the **direction stays**; the longer it is held, the **further** the chalk line and the cap will go, and too long is too long. While the cap slides, `B` **blows** it a little further, as long as there is breath.
  * Beer mats are worth `3`, `5` and `8`, the **Mass below the edge** `10`. Whoever is too fast flies over it and hits somebody in the first row, and the band plays *alles ist hin*.
  * **Every cap stays where it is** and is in the way of the next one. What has been chalked up stays chalked up, even if somebody pushes it off the table; if they push it onto a better place, so much the better.
  * Before every round something new is on the table: a puddle, a radish and the arm of **grandpa**, who is asleep, somebody's **teeth**, which snap, and the **hen**, who has the right of way.
  * **Everybody has one trick**, and it comes by itself when it is worth something: Dieter turns up with his walking stick and pulls a mat to the cap, a turbo gullet breathes a lost cap back over the whole table (and has the hiccups at the next one), the hen carries a cap to a mat for love, two farts are a tailwind, a yodel makes the table shake and the cap hop over the others, an angel brings back what has been lost and holds the hand the second time. The Sleep Drinker's hand sleeps, with a nightcap on the finger, and whoever has an iron liver has an iron finger as well.
  * Five to eight players sit down at two tables, one after the other. The jury looks at two of them at a time. World record to beat: `37` of 50.
* **Event 6 — Can Stab (*Dosenstechen*), a duel behind the tent:** cans are forbidden inside, so the **trailer of the country youth** stands in the meadow, with birches, coloured bulbs and a green tractor whose light has been on for hours. Three cans each, one button each.
  * **Stab:** the can is a spirit level, and the key has to go in where the bubble is. A hole at the edge only drips. **Wait** for the horn of the tractor; the cow is not the horn. Then **hold to drink and let go to swallow**: when the cheeks are full the barrel turns to gold, and whoever lets go now gets it down in one, says "aaah!", and has a stroke of chalk on the board (two for the very last moment). With every stroke it runs a little faster, up to five. Whoever waits too long coughs, and the board is wiped. The last tap flattens the can on the forehead, and only then the clock stops.
  * **The innkeeper makes his rounds.** His shadow comes along the canvas as big as a giant, the canvas opens, the music gets loud, and everybody looks at the sky and whistles. Whoever is seen with a can is told off, and as long as that takes, **the other one can drink**. From the second can on it may be somebody harmless: the waitress, grandpa on his way to the loo, or a hare with antlers. At the last can he turns round once more in the door; as long as his moustache sticks out he has not gone.
  * The can is the gauge, and somebody has sawn it open: the beer runs to the lower end, slops back and foams, the can draws together the emptier it gets, and on top swims a **wasp** in a swimming ring. When the can is flat she has long been sitting on the next one. The cheeks are the other gauge, and one can hear them: the glugs climb a scale until it is time. When he looks, the pallet becomes a table with flowers on it, and the boots in the straw are gone.
  * After the last can: a burp, what the silo thinks of it, and the battery of the tractor.
  * Whoever is left over drinks with **Burgl**, who owns the tractor. `+0.4‰`. World record to beat: one can in `7.00 s`.
  * **Everybody's trick, once in three cans** and never in the first one: Dieter whistles from behind the bale and says the can is his, one pull empties a third of it (four hiccups), the cow stands in front of the one she loves and wants a kiss for it, a rocket start with the can at the mouth, drinking on in a nightcap while the innkeeper whispers, a yodel that makes him suspect the other one, an angel with an umbrella, a pat on the back or a flower pot, and a forehead on which cans go flat by themselves.
* **Event 7 — The Fair Run (*Volksfestlauf*), the finale:** across the whole village fair, one after the other, the leader of the big slate last. It is midnight when one starts and **sunrise at the finish**: stalls with what they sell as big as the roof allows, a big wheel, swing boats (*HOLD YOUR BEER*), a ghost train, a wooden railway pulled by a goat, *Miss Milk: The Final*, and behind it the village and the Alps, which begin to glow. **Four stops on the way:** push past the queue at the wheat beer stand while nobody looks, and down in one without foam in the nose; three balls at the cans from behind the tent, for which one needs a calm hand, and a lap round the dung heap for every can left standing, with a goose behind; a Wiener or half a metre of sausage, too hot either way; and the high striker, which needs a racing heart. **And the wheat beer wants out again:** turn off at one of the signs (*WC 2 KM*, it has always said that), run with your knees together, find two eyes in the door (*OCCUPIED!*), and then hide behind whatever is about as high as a hat: the innkeeper's geraniums, a tuba that is lived in, the radiator of the Bulldog, or the fire of the fire brigade. Stop when somebody hums. **Last of all the chairoplane:** everything has to stay down. Look at the church tower when the two rings meet, on the first beat of the waltz (the first time round it is only pointed out), swallow three times when the barrel says `GULP!`, and then somebody finds the reverse gear, and the barrel organ plays *Über den Wellen* backwards as well. If it comes back there are umbrellas below, and one point less. **At the finish** there is a tape to be torn, the hen from the church tower is on the arch, Clara has the time to a hundredth, and whoever sat in the first row all evening has got up for it. Behind the line everybody drops into the grass, and the fire brigade gives **first aid: one Mass, by hose and funnel**, until the hero is on his feet again, with a tablecloth for a cape. **The finale counts double;** from five players on the course is shorter (and there are no world records on it).
  * **Hold `A` to run, let go to trot.** Running drives up the pulse (the rim of the barrel, red cheeks, and the band plays faster); with the heart in the red comes a stitch, and that takes longer than any rest. **`B` jumps** over whatever lies there (a `B` hangs above the next one and turns green while a jump gets over it): puddles of beer, Waldi's lead, crates, a goose that is not sorry, guests who are asleep, the rope of the Lower Village. What walks (two who sing, the brass band, the cow, the tractor, grandpa) is only in the way for a while: whoever trots waits politely, whoever runs has to find the gap. A tray with five mugs goes over the head of whoever trots, and into the face of whoever runs.
  * What is in the way is new every evening and the same for everybody in it. The fastest so far runs along as a **shadow**, and at every station there is a split time. World record to beat: `84.0 s`.
  * **A gingerbread heart at every stall.** Each one takes one button and one thought, and each has one golden moment for whoever has practised: down in one just below the foam, all six cans with a ball to spare (one of them has a heart painted on it), biting on the beat, one blow for the bell, not a drop spilt, king of the chairoplane. Whoever does it is faster and wins the heart. It hangs at the corner of the stall and breaks as soon as it cannot be won any more. Six in one run is something to tell your grandchildren.
  * **Everybody's trick, on every run:** Dieter has kept a place at the wheat beer stand (with a towel), half a metre of sausage goes down in one, Miss Milk jumps off her podium and carries the one she loves, cabbage and sausage make a rocket, the sleeper dozes off on the chairoplane and walks to the line with a candle, a yodel makes even the puddles jump out of the way, an angel lets down a loo of one's own, and the bell rings for a forehead as well.
* **Training (`T` key or `TRAINING` on the title screen):** one event, one figure, as often as you like. It takes place **in the morning, before the tent opens**: daylight through the canvas, benches upside down on the tables, the waitress with a broom, the band at its rehearsal, two hands that clap.
  * Pick the **event** from the beer mats on the line, the **figure**, and how much they have in them already (**sober, merry or sideways**), to see what drink does to it. Finger Pull is against the Smith or a friend, Can Stab against Burgl or a friend, Bottle Caps alone or with one.
  * After every go **`AGAIN!`** starts the next one at once, without cards and rituals; `START OVER` in the pause menu does not even wait for the end.
  * The slate keeps the last ten tries and the best of all days. **World records do not count in the morning: nobody has seen it.** Nothing goes to the blood, either.
  * The **coach is grandpa**, champion of 1958. He sleeps, a whistle between his teeth, and mumbles what would help. The **jury is the cow**: a good go gets a moo, a very good one flowers and bells, and if she turns round, that is her opinion.
* **The Same Tent Everywhere:** in all events inside a hen walks up and down the table (and falls over when Hias does his trick), one guest sleeps nearest to the stage, a grandmother knits, the waitress squeezes through the aisle, Waldi looks out from under the cloth, shoes tap below it, and there are notes pinned to it (*Lost: teeth, still chewing*). While nothing happens on the stage somebody calls out what he thinks of it. How much there is room for depends on the screen.
* **World Records:** every discipline has one; Chug Siphon's starts at `9.00 s`. A run that beats it is saved at once with name, figure, result, date and time, and gets a certificate with a border of hops, which Frau Huber stamps while *Ein Prosit* plays. The record to beat is on the rules card and in a corner during play. Records are kept in the browser of the device (`localStorage`, key `bierfest-games.records`); clearing the site's data resets them.
* **Pause, Skip, Abort:** `Esc` / `P` / the `PAUSE` button (or switching away from the game) stops the clock. From there: resume (with a short count-in), skip the player (or the duel), or abort the event. Skip, abort and rematch ask first.
* **Tournament & Promille:** everyone starts a tournament at `0.0‰` and plays what is on the innkeeper's slate, one event after the other. Promille only go up where somebody drinks (Chug Siphon and Can Stab: `+0.4‰`, five small ones at Table Four: `+0.3‰`, the wheat beer of the Fair Run: `+0.5‰`, half of it with an iron liver); holding a Mass or pulling fingers sweats out `0.1‰`, and flicking caps changes nothing. A rematch carries it on, and going back to the lobby ends the tournament.
* **Behind the Tent:** between two events everybody can have some of what they have brought along: sixteen favourite drinks, each with a scene of its own (Sepp keeps his in a chair leg, Gretl drinks standing on her head, Gertrud goes first), enough for three times a tournament. Promille make you stronger and tougher, and worse at balance and technique; the slate shows what the next one would change for the next event. Nobody has to: one tap leads straight on.
* **Overall Table:** with two or more disciplines, each event's table is followed by the standings (judges' scores added up, the finale twice; a tie goes to whoever won more events), and the podium honours the overall ranking.
* **16 Figures to Choose From:** 8 Bavarians in Lederhosen and 8 in Dirndl, each an oddball with a build, a clothing colour, a face and a trademark of its own. There are barrels, beanpoles, wardrobes and half pints (who get a crate of beer to stand on when the hose hangs too high): Sepp carries his chair on his back, Hias wears a cabbage, Toni sleeps behind her shades, a goat looks over Liesl's shoulder. The whole cast: [`doc/bierfest-games-characters.md`](./doc/bierfest-games-characters.md). Picked first in the lobby, never twice; the player takes over the figure's name. Seen again at the Stammtisch, in the tables, above the judges and on the podium.
* **Eight Tricks, Sixteen Tall Tales:** every figure has a job, a short story about why it is odd and can hold its drink, a reason to enter, and a trick that a man and a woman share: the Rocket Fart pushes the beer down (and Clara holds her nose), the Sleep Drinker nods off and keeps drinking (do not wake them), the Yodeller, the Turbo Gullet, the Lucky Devil, the Iron Liver, the Charmer and the Regular. The lobby and the rules card say what each one does; the numbers sit in `tricks.js` of each discipline. Every trick has its own picture and sound at the funnel (two mugs clink, the fire brigade turns up, an anvil rings on the iron liver), and some follow the figure to the judges' desk or the result card.
* **Sixteen Habits Before the Start:** between the rules and the countdown everybody does what they always have to do first. Sepp tests the cushion for his chair, Xaver has his sword for dessert, Alois waits for the bus, and Gustl eats Liesl's winning ticket. Then a hand from close up plays with its fingers, each in its own way, and closes them one after the other round the handle or the hose. About seven seconds with noises of their own, and a tap skips it.
* **Disciplines as Modules:** an event is a folder under `js/disciplines/` plus one line in the registry; rules card, countdown, result card, judges and tables come for free. See [`doc/ADDING_A_DISCIPLINE.md`](./doc/ADDING_A_DISCIPLINE.md).
* **Everybody Pulls:** while the jury thinks, the phone lies on the table and the whole round plays a **tug of war**: tap left to cheer the contestant on, tap right to boo with the Lower Village. As many fingers as there is room for, up to three tenths either way, and the last second decides. On a computer each half of the keyboard is one end of the rope.
* **The front row knows you:** twelve originals of the village sit in front of the stage, seen from behind: a hat with a sparrows' nest, a perm of the wrong colour, the captain of the fire brigade, curlers that should have been out an hour ago. They toast, clap, hide their faces, and scratch themselves when nothing happens.
* **Animated 3-Judge Scoring Panel:** on a stand in the tent, crowd behind and in front, drawn in code, pixel by pixel: `Clara` (35%), the sporty one; `Dieter` (35%), beard, red nose and a *Maß*; `Svetlana` (30%), the diva with a fan. They think it over in their own ways (Dieter may nod off), look at each other's cards, say one of 130 lines (most events have some of their own) in voices of their own and react to what they gave: a yellow or red card from Clara, a Prost from Dieter, a kiss from Svetlana, or two red heels in the air after she has fainted. The band plays what each card is worth, and the total climbs a **high striker** (*Hau den Lukas*) with a bell at the top. From the second event on they come to the point faster. See [`doc/bierfest-games-judges.md`](./doc/bierfest-games-judges.md).
* **Festive Standings:** a big slate with medals, confetti, scribbles in the free space and a cat asleep on the frame. **After the last event of several the innkeeper hangs a tablecloth over it** (`js/ui/coveredSlate.js`): who has won is said on the podium. The cat does not think that this is meant for her.
* **The Prize-Giving, a Play in Several Pictures (`js/ui/PrizeGiving.js`):** the fairground on the morning after, before the same Alps as at the finish of the run. **Every tap is a pair of hands**: the more of you clap, the more of the village claps along, until the hats fly. No tap ends anything; `SHORTER, PLEASE` goes on to the point of each picture.
  * **The morning after:** everybody lies in the grass below a tablecloth, a flute is awake (Grieg), the hen is supposed to crow, and the master of ceremonies cannot find his hat. Then he finds the empty keg.
  * **The entrance:** to the *Radetzky March* **all who have taken part** come in, one after the other in the order of the sign-up book, so that nobody can guess anything. Each of the sixteen does it their own way, asleep if need be; from `1.2‰` on not quite straight, and from `2.0‰` on in the barrow of the fire brigade.
  * **Certificates:** from the last place to the fourth, Mrs. Huber stamps `DABEI` below **something that has really happened** this evening (`prizegiving/certificates.js`): who has spilled the most, who has emptied the bottle and who has carried it home again, who has won an event, briefly. Nobody gets the same line as somebody else. Whoever is last also gets the red lantern, and it is lit.
  * **The podium:** the three best are standing there already, **below tablecloths**. A chair is a chair and a brush is a brush, so everybody round the phone can guess. From bronze to gold a cloth flies off, the loudspeaker calls the name, the echo answers from both ends of the valley (the first time it asks *who?*), and the Maid puts the medal round a neck, from behind. Before gold **nobody breathes**: the Ferris wheel stops, the drip from the table hangs in the air, and whoever claps gets a `PSSST!`. Then three cheers (*Hoch soll er leben*), the winner gets what they have signed up for. Fewer than three players? A full Mass and a pretzel take the empty places, below cloths of their own, with medals.
  * **A wish comes true (`prizegiving/wishes/`):** the reason why somebody takes part is in the sign-up book, and everybody has read it at the beginning of the evening. Now the slate says it again, and it happens: a cushion for Sepp's chair, one sentence that Resi may finish, new knees for Traudl, and the bus stops for Alois. Sixteen scenes of five to six and a half seconds, twelve drawn phases a second, one star and one punchline in each. Mrs. Huber stamps `GRANTED`, and what can stay, stays until everybody goes home.
  * **The flag (`prizegiving/Heave.js`):** it gets stuck, for the Lower Village has hold of the other end of the rope. **All thumbs on the phone:** `HAU...`, `RUCK!`, and with every pull it goes up a bit, and so does the anthem, note for note and the more slurred the more promille the winner has. It gets there without any help as well, only not as soon. The Lower Village does not let go, and goes up with it.
  * **The photograph (`prizegiving/groupPhoto.js`):** everybody who has taken part, from the front, with whoever happened to stand nearby in the gaps. `SAY CHEESE!`, and three people come running who are called that. What comes out is brown, has the names on its edge and somebody's teeth in the front row. `TAKE IT HOME` shares it from a phone and saves it anywhere else; a small one stands on the shelf in the festival office until the next feast.
  * **The last dance (`prizegiving/lastDance.js`):** Brahms, at nine in the morning. The master of ceremonies puts down his beer for the first time since four o'clock and takes her hand. Behind the two of them everybody goes home, for as long as somebody wants to look at it: a bus, five people after it, the band one by one, and a broom.
  * **Now somebody can leave:** `REMATCH`, `SIGN-UP`, `SLATE` (the final result with all events) and `PHOTO`. A rematch asks before it clears the table, and its prize-giving takes a bit more than half a minute: with a wish, but the flag goes up right behind the podium, and then it is over.

---

## Controls

| Action | Keyboard | Desktop Mouse | Mobile Touch | Gamepad |
| :--- | :--- | :--- | :--- | :--- |
| Button A / Left / Prev / Rematch | `A` or `Left Arrow` | Left half of the picture (in game) / buttons in the picture | Barrel `A` or anywhere in the left half (in game), `A` button | D-Pad Left / Button A |
| Button B / Right / Next / Sign-Up | `D`, `B`, or `Right Arrow` | Right half of the picture (in game) / buttons in the picture | Barrel `B` or anywhere in the right half (in game), `B` button | D-Pad Right / Button B |
| Start / Confirm / Continue | `Space` or `Enter` | Click the picture | Tap the picture, or `START` button | Start / Button X |
| Answer and drink (Table Four) | `A` for the left mat, `D` / `B` for the right one; then hold `A`, and what a golden barrel says | Left half, right half; left half held | Left half, right half; left half held | The same |
| Flick and blow (Bottle Caps) | Hold `A`, let go; `D` / `B` while it slides | Left half held; right half | Left half held; right half | The same |
| Run and jump (The Fair Run) | Hold `A`; `D` / `B` | Left half held; right half | Left half held; right half | The same |
| At its stops | `A`: push in, tip (hold), throw, bite, mallet (hold and let go); `B`: blow, half a metre, swallow. At a WC sign `B` turns off: hammer `A` to run, hold it while nobody looks. The barrels say which | Left half; right half | Left half; right half | The same |
| Two at once (Finger Pull and Can Stab: hold; tug of war: hammer) | Any key on your half of the keyboard | Halves of the picture | Halves of the picture, or `A` and `B` | D-Pad Left / Right; with two gamepads each has a side, whatever is pressed on it |
| Pause (game & judges) | `Esc` or `P` | `PAUSE` | `PAUSE` | Select / Back |
| Rename (Lobby, sponsor screen) | `Up Arrow` | `RENAME` | `RENAME` | D-Pad Up |
| Back (Lobby / Training / Jukebox) | `Esc` | `< TITLE`, `< BACK` / `EXIT` | `< TITLE`, `< BACK` / `EXIT` | — |
| What is played (the innkeeper's slate) | `Left` / `Right` for the three signs, `Down` for the beer mats, `Space` | Click a sign or a beer mat | Tap a sign or a beer mat | D-Pad / Start |
| Carry on (Title Screen, while a tab is open) | `Space` or `C` | Click `CARRY ON` | Tap the picture | Start |
| Sign up instead (the same) | `N` | Click `NEW SIGN-UP [N]` | Tap `NEW SIGN-UP` | D-Pad Right, Start |
| Read the festival booklet (Title Screen) | `G` | Click `GUIDE [G]` | Tap `GUIDE` | — |
| In the booklet: turn the page / put it away | `Left`, `Right` / `Esc` | Scroll / `To the tent` | Swipe / `To the tent` | D-Pad Left, Right / Start |
| Open training (Title Screen) | `T` | Click `TRAINING [T]` | Tap `TRAINING` | — |
| Training: another line / change it / go | `Up`, `Down` / `Left`, `Right` / `Space` | Click a beer mat, an arrow, `TRAIN!` | Tap them | D-Pad / Start |
| Training, after a go: again / enough | `Space` or `A` / `B` | `AGAIN!` / `ENOUGH` | Anywhere / `ENOUGH` | A / B |
| Open the music box (Title Screen) | `J` | Click `MUSIC BOX [J]` | Tap `MUSIC BOX` | — |
| Watch the opening again (Title Screen) | `I` | Click `INTRO [I]` | Tap `INTRO` | — |
| From one sign to the next (Title Screen) | `Left` / `Right`, then `Space` | — | — | D-Pad Left / Right, Start |
| Sound on / off | `M` | `SOUND: ON` | `SOUND: ON` | — |
| Full screen | `F` | Button left of `SOUND` | Button beside or below `SOUND`; on an iPhone it shows the way to the home screen | — |
| Jukebox SFX Pads | `1`–`6` | Click pad | Tap pad | — |
| Clap (Prize-Giving) | Any letter, both hands | Click anywhere | Tap anywhere, all of you | A / B |
| Get on with it (Prize-Giving) | `Space` | Click `SHORTER` | Tap `SHORTER, PLEASE` | Start |
| Pull at the rope (Prize-Giving) | Any letter, both hands | Click anywhere | Tap anywhere, all of you | A / B |
| The final result (after the Prize-Giving) | `B` key | Click `SLATE` | Tap `SLATE` | B |
| The photograph (after the Prize-Giving) | `Up` | Click `PHOTO`, or the easel | Tap `PHOTO`, or the easel | Up |
| Test the device (Boot Screen, once it has loaded) | `T` | Click `T: TEST DEVICE` | Tap `TEST THE DEVICE`, lower right | — |

See [`doc/bierfest-games-ui-ux-guidelines.md`](./doc/bierfest-games-ui-ux-guidelines.md) for the full control matrix.

---

## Quick Start (Local Dev)

### Option 1: VS Code Live Server (great for Wi-Fi phone testing!)
1. Open the repo folder in VS Code.
2. Start **Live Server** (configured in `.vscode/settings.json` for port **`5501`**).
3. Open `http://127.0.0.1:5501` in your browser (or your machine's local IP with `:5501` on your phone).

Add `?event=3` to the address to play only the third event, or `?event=3,1` for two of them in that order, without being asked.

### Option 2: Vite Dev Server
```bash
npm install
npm run dev
```

### Deploying
**GitHub Pages** does it by itself: every push to `main` (or `master`) that passes `lint` and `test` is put on the web, as it is committed (`.github/workflows/pages.yml`). Once per repository, choose *GitHub Actions* under **Settings > Pages > Source**; the address is then shown there, and in every run of *The village on the web*. On a free account the repository has to be public. It may take ten minutes until a browser hears of a new version, and one more start until it is played (see below).

**Anywhere else** there is nothing to build, either: `node tools/collect_site.mjs _site` puts all that is needed to play and to read into a folder (`index.html`, `manifest.webmanifest`, `sw.js`, `assets/`, `css/`, `data/`, `guide/` and `js/`), and that goes to any static web host, also into a subfolder. It needs to be served over `http(s)://` (opening `index.html` as a file does not work).

**The cellar** (`sw.js`, a service worker) keeps the game for an evening without a network. The one thing that `collect_site.mjs` changes is a line in there: it gets a list of all files with their checksums. In the repository there is no such list, so nothing is kept while you work on the game: a reload always shows what you have just written, and if a cellar is left over at that address it is cleared. It needs `https://` (or `localhost`). Should a published cellar ever have to go, publish `sw.js` as it lies in the repository.

---

## Checks

```bash
npm run lint           # ESLint
npm test               # all rules, screens and figures without what takes long: less than half a minute
npm run test:all       # the same with hundreds of simulated evenings (trick balance) and every picture painted: a few minutes
npm run test:screens   # in Chromium: every shape of screen, full screen, training, the title screen, the booklet, a start without a network, and how loud everything is
npm run test:e2e       # in Chromium: a whole tournament and everything above
```

The last two need a browser once: `npx playwright install chromium`. The whole tournament has 8 players on a phone in landscape and takes about 50 minutes, because it is played in real time. `PLAYERS=2` shortens it, `node tests/e2e/smoke.mjs --only=evening` leaves out the rest (`--only=kids`: the children's day, six minutes), `SHOTS=<folder>` keeps screenshots. With `--offline` every page is loaded once from the site as it is published, and then the network is switched off: a whole evening in flight mode.

**Firefox and Safari:** `npx playwright install firefox webkit`, then `node tests/e2e/browsers.mjs firefox webkit`: every screen, a few seconds of every event, the booklet, the measuring by the testing office, and a start without a network. On GitHub: *Actions > Other browsers > Run workflow*; it also runs for every version tag.

**On a real phone** the man from the testing office does the measuring (`?check`, see above): his report says how many pictures a second each scene has, how long the game works on one, and whether the music has had gaps.

`node tests/e2e/audio.mjs` renders every track and feedback sound and prints how loud it is. After adding or changing music, run it: if a track is off, it suggests the `"gain"` to set for that track in `tools/generate_music.mjs`.

CI plays `lint`, `test:all` and `test:screens` for every push (`.github/workflows/ci.yml`), and the whole evening and the other browsers for every version tag or on request (`evening.yml`, `browsers.yml`). What is on `main` goes to the web (`pages.yml`).

---

## Regenerating the Music

```bash
node tools/generate_music.mjs           # the tracks in data/music/
```

Every tune is written out in that file, bar by bar, with its chords. Change notes there, not in the JSON files.

How a song sounds on the chip is decided in `js/audio/YmReplayer.js` (who plays on which voice) and `js/audio/ymInstruments.js` (the patches and drums). A song can set its own style with `ym` in the generator: `bass` (`saw`, `tri` or `pluck`), `sid` (`chorus`, `always`, `never`), `pad`, `hats`, `fills`, `echo`, `comp`, `shaker`, `syncopated` and `mix` (see the [audio spec](./doc/bierfest-games-sponsors-audio.md)).

---

## Regenerating the Icons (Zero Dependencies)

```bash
node tools/generate_app_icons.mjs       # home-screen icons
```

The players' figures and the three judges have no image file: they are drawn in code (`js/shared/athlete/`, `js/shared/judges/`).

---

## The Pictures and the Paper of the Festival Booklet

```bash
node tools/capture_guide.mjs            # takes every picture in guide/pictures/ again, in the running game
node tools/capture_guide.mjs run- cover # only those whose name begins like this
node tools/print_guide.mjs booklet.pdf  # 24 pages of A5; says so if something does not fit on its page
```

Both need the browser of the tests (`npx playwright install chromium`). The game stands still for its picture: the same clock, the same dice, so that a picture only changes if the game has. What is on it says `tools/guide/motifs.js`; the booklet itself is one page of HTML without a build step (`guide/index.html`, `booklet.css`). A number the game knows as well stands in an element with `data-fact`, and the test tells you which page to change. The typefaces (Grenze, Grenze Gotisch, Silkscreen, Reenie Beanie) come under the [SIL Open Font License](./guide/fonts/OFL.txt).

---

## Project Layout

```text
bierfest-games/
├── index.html                        # 320x200 canvas, mute button, mobile touch & name bars
├── sw.js                             # The cellar: keeps everything for an evening without a network
├── css/retro.css                     # pixel-crisp scaling & responsive layouts
├── data/
│   ├── sponsors.json                 # 8 parody sponsors, palettes & anthem_file links
│   └── music/
│       ├── einzug.json               # Opening ceremony: the walk to the keg
│       ├── title_waltz.json          # Once the keg is tapped, title screen, and Table Four
│       ├── funiculi.json             # Lobby
│       ├── bossa_noagerl.json        # Used to be the lobby's (jukebox)
│       ├── intro_theme.json          # Drunken Sailor (jukebox, fallback)
│       ├── ein_prosit.json           # New world record
│       ├── bier_her.json, mass_lift.json   # Mass Lift: the song, and what is left of it
│       ├── holzhackerbuam.json       # Finger Pull
│       ├── augustin.json             # Bottle Caps
│       ├── landmann.json             # Can Stab
│       ├── cancan.json               # The Fair Run
│       ├── wellen.json, wellen_retour.json # Its chairoplane, forwards and backwards
│       ├── morgenstimmung.json, radetzky.json # The prize-giving: before and after the keg
│       ├── hoch.json                 # ...and three cheers
│       ├── gute_nacht.json           # ...and the last dance
│       └── anthems/                  # 8 sponsor anthems, verse and chorus
├── assets/                           # The one painting that is an image file, and the icons
├── aseprite/                         # ...and what it was made from
├── guide/                            # The festival booklet: a web page of its own, its pictures and its typefaces
├── tools/                            # Node tools: music, icons, what goes to the web (collect_site.mjs), and the booklet (capture_guide, print_guide)
├── js/
│   ├── audio/                        # Ym2149, YmReplayer + instruments (music), MusicPlayer, ChiptuneSynth (effects)
│   ├── core/                         # App, Tournament, SavedGame, Programme, Training, Records, Cellar (is everything there without a network?), StateMachine, GameLoop, Meter (what a device can do), AssetLoader, fetchJson, FullScreen, ErrorBanner
│   ├── disciplines/                  # registry, DisciplineRunner, DisciplineRun, one folder per event
│   ├── input/                        # UnifiedInput.js
│   ├── render/                       # AtariRenderer, view (wide screens), PixelFont + glyphs, Picture + painted, Transition, palette, light (the same things by night), raster (shadows and glow made of dots)
│   ├── shared/                       # what every event draws and plays: athletes, judges, the tent (guests, band, voices, the morning before), training, HUD, cards, flags, particles
│   └── ui/                           # Intro, TitleScreen, BookletReader, Lobby, ProgrammeScreen, TrainingScreen, Jukebox, Scoring, Standings, PrizeGiving + prizegiving/ (script, entrance, applause, certificates, tablecloths, wishes, flag, photograph, last dance) and VictoryPodium, CheckScreen + check/ (the testing office), menus & buttons
├── tests/                            # node --test unit tests (slow.mjs marks the long ones), e2e/ browser run
└── doc/
    ├── bierfest-games-*.md           # Specs incl. judges & UI/UX guidelines
    ├── pictures/                     # Those at the top of this page (tools/capture_guide.mjs readme-)
    └── releases/                     # Release notes, PR docs & HOWTO-release.md
```

---

## Docs & Specs

* [`doc/ADDING_A_DISCIPLINE.md`](./doc/ADDING_A_DISCIPLINE.md) — how to build the next event
* [`doc/bierfest-games-dorfkolorit.md`](./doc/bierfest-games-dorfkolorit.md) — the design document for the look, the humour and the people of the village (German): **read this before adding anything**
* [`doc/bierfest-games-characters.md`](./doc/bierfest-games-characters.md) — the sixteen contestants: trademark, story, reason to enter
* [`doc/bierfest-games-judges.md`](./doc/bierfest-games-judges.md) — Clara, Dieter & Svetlana design, animations & scoring formulas
* [`doc/bierfest-games-ui-ux-guidelines.md`](./doc/bierfest-games-ui-ux-guidelines.md) — desktop, mouse, mobile & gamepad UX rules
* [`doc/bierfest-games-architecture.md`](./doc/bierfest-games-architecture.md) — overall architecture & Atari ST Shifter notes
* [`doc/bierfest-games-disciplines.md`](./doc/bierfest-games-disciplines.md) — specs of the disciplines: all seven are playable, the finale included
* [`doc/bierfest-games-sponsors-audio.md`](./doc/bierfest-games-sponsors-audio.md) — parody branding rules & YM2149 Lall-Effekt
* [`doc/bierfest-games-spritesheet-rules.md`](./doc/bierfest-games-spritesheet-rules.md) — Aseprite JSON & pivot guidelines
* [`doc/bierfest-games-programming-conventions.md`](./doc/bierfest-games-programming-conventions.md) — the **Scout Rule** (leave every place a little prettier than you found it), what an ST can and cannot do, code style & Conventional Commits
* [`doc/releases/HOWTO-release.md`](./doc/releases/HOWTO-release.md) — step-by-step release process

---

## What's Next (Roadmap)

* **An evening with real people on real phones.** What it turns up comes first, as `v1.0.1`
* Whatever [does not quite fit into the village yet](./doc/bierfest-games-dorfkolorit.md#12-noch-nicht-aus-einem-guss) (the list is empty just now)
* An eighth event, but only after that evening
* The booklet in German: its texts and pictures are kept apart already
