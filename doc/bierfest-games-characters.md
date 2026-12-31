# Bierfest Games — The Contestants

Sixteen regulars, oddballs and one goat. Each of them can be told apart by four things: the build, the colour of the clothes, the head, and a **trademark that comes from their story**. Whoever changes a story changes the picture too, and the other way round.

## In Lederhosen

| | Job | Trademark | Why they are odd | Here for | Trick |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Sepp** | Chair owner | His chair on his back, half-closed eyes, a belly, badges on shirt and hat | Has sat on the same chair for 20 years. It goes where he goes. Doctors say it could be removed. Neither of them wants that. | A cushion. For the chair. | The Regular |
| **Xaver** | Sword swallower | Bald, ginger beard with waxed ends, gold tooth, a sword across his back | The circus let him go: he had eaten the props. One sword is left. He calls it "dessert" and has not chewed a dumpling since 2009. | Something that goes down smoother. | Turbo Gullet |
| **Flori** | Heartbreaker | Blond curls, a rose behind the ear, a wink, open shirt with a gold chain | His curls have their own fan club. Svetlana says she is not a member. She is the treasurer. He winks in his sleep, to be on the safe side. | Officially, the beer. Also, Svetlana. | Charmer |
| **Hias** | Cabbage farmer | Half a cabbage as a hat (with a tenant), walrus moustache, a straw, two flies | Grows cabbage, eats cabbage, wears cabbage. His cows have asked for a barn of their own. The flies are on first name terms with him. | Fresh air. Everybody else wants it too. | Rocket Fart |
| **Wastl** | Guru, self-made | Eyes shut, headband, goatee with a bead, medallion of peace, rainbow socks | Meditates so deeply that he snores. His three followers are still waiting for the first lesson. That was the first lesson. | Nobody has told him he entered. | Sleep Drinker |
| **Korbi** | Yodel punk | Neon mohawk, spiked collar, rings in nose and brow, studs | Played three chords until his grandma taught him a fourth: holladio. His neighbours have moved twice. So has the echo. | Anarchy. And a small pretzel, please. | Yodeller |
| **Girgl** | Chimney sweep | Top hat with a clover, soot on his face, red neckerchief, chimney brush | Brings luck, and keeps most of it. Fell down 31 chimneys and landed in a kitchen every time. His guardian angel is paid in beer. | The angel has not been paid since May. | Lucky Devil |
| **Alois** | Retired since 1962 | Glasses like bottle bottoms, a beard down to the belt with a bow, walking stick with badges | One beer a day, doctor's orders. Some of those days were very long. The doctor has died since. So have the next two. | He thought this was the bus stop. | Iron Liver |

## In Dirndl

| | Job | Trademark | Why they are odd | Here for | Trick |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Vroni** | Waitress, ten mugs | Long blond braids, a pencil behind the ear, freckles, a gap in her teeth, five mugs in each hand | Carries ten Mass at once, and after closing time also Dieter. Has not seen her own feet since the Oktoberfest of 2011. | To be served. Just once. | The Regular |
| **Resi** | Auctioneer | A bun held by fork and spoon, gold hoops, a mouth that never stops | Talks so fast she has no time to swallow, so she skips it. Once sold a cow, a barn and the buyer before anybody could say "moo". | To finish a sentence. Any sentence. | Turbo Gullet |
| **Zenzi** | Flower whisperer | Ginger hair, flower wreath, and Gertrud: a sunflower with a face | Talks to flowers. The one on her head answers back. It is called Gertrud, has opinions and gets watered with wheat beer. | Gertrud made her do it. | Charmer |
| **Gretl** | Yoga teacher | Hair like a palm tree, sweatband, red cheeks and an innocent look, yoga mat, striped leg warmers | Her favourite is the "wind relieving pose". She does it often, loudly and with pride. Her class takes place outdoors now. In November. | Inner peace. It has to get out. | Rocket Fart |
| **Toni** | Bouncer, night shift | Black bob, shades, a wire in her ear, a plaster, strong arms, VIP on the apron | Sleeps standing up behind her shades. Nobody has ever dared to check. The last one who woke her is still flying. | She is on duty. This is her break. | Sleep Drinker |
| **Mitzi** | Avalanche expert | Afro with snow on the summit, ski goggles, the flag of the Alpine Club | Her yodel once started an avalanche. She was under it. Some of the snow never left, and the Alpine Club has put a flag on her. | To thaw. From the inside. | Yodeller |
| **Liesl** | Raffle queen | Dotted headscarf with a lucky ticket, a wink, and Gustl the goat over her shoulder | Has won every tombola since school: 14 toasters, a boat and Gustl the goat. Gustl eats the tickets that do not win. He is very thin. | Toaster number 15. Gustl wants the hops. | Lucky Devil |
| **Traudl** | Grandmother of nine | Lilac hair in pink curlers, heart-shaped glasses, "heart drops" on the apron | Calls her schnaps "heart drops" and has a very healthy heart. The curlers stay in: there is always a better party later. | New knees. First prize will do. | Iron Liver |

The man and the woman in the same line of the two tables share a trick.

## How they are built

Four builds, two men and two women of each (`js/shared/athlete/builds.js`), so that a row of figures is not eight times the same outline with another head on it:

| Build | | Who | What it looks like |
| :--- | :--- | :--- | :--- |
| `barrel` | *Fassl* | Sepp, Hias, Zenzi, Liesl | Short legs, round trousers or a wide skirt, a belly before the first beer |
| `beanpole` | *Lulatsch* | Wastl, Girgl, Resi, Gretl | Most of it legs, the rest is neck, thin arms |
| `wardrobe` | *Kleiderschrank* | Xaver, Flori, Vroni, Toni | Shoulders like a door frame, narrow waist, thick arms akimbo |
| `halfPint` | *Zwetschgenmanndl* | Korbi, Alois, Mitzi, Traudl | Half a portion with a whole head on it |

The tallest and the smallest are 17 px apart. The heads are the same size for all of them, that is where the faces are.

* **It is something to look at.** A build changes nothing about strength, time or luck: whoever picks a figure for its looks must not pay for it.
* **Real height** is what they have in the lobby, in front of their ritual, behind the tent, at the tables and on the podium. **In the events** funnel and cord hang at one height for everybody. So small ones stand on a crate of beer, and long ones bend their knees, which can be heard (`footing.js`, `level` in `drawFrontFigure()`).
* **Things follow the body.** Poses are written for a plain figure; hands move out with the shoulders and up with the head. In a ritual or a drink `front` moves with the head, `behind` stands on the ground, and `frame.floor` says where that is.
* `tests/athlete.test.mjs` compares the shadows of all sixteen: two of one build may be 88 % the same, everybody else 82 %. On average two figures share 58 % of their outline; before the builds it was 72 %.

## Where they come from

Behind the figure that is highlighted in the picker stands the place its story talks about (`js/ui/backdrops/`):

| | Place | What to look for |
| :--- | :--- | :--- |
| **Sepp** | His table in the inn | Photographs of 2006, 2016 and 2026: same man, same chair |
| **Xaver** | The circus | A unicycle and a juggling club with a bite missing, a sign: NOT FOOD |
| **Flori** | Under Svetlana's balcony | She waves with a handkerchief, the fan club with hearts on sticks |
| **Hias** | His cabbage field | A barn for COWS ONLY, and pegs on their noses |
| **Wastl** | The mountain top | Three followers with long beards. A bird has moved in with one, a spider with another |
| **Korbi** | A back yard | Two houses FOR SALE, grandma's amplifiers, a sprayed pretzel |
| **Girgl** | The roofs at dusk | The guardian angel with an empty mug: PAY! |
| **Alois** | The bus stop | NEXT BUS: 1962, three gravestones for three doctors, and a snail |
| **Vroni** | The taproom after closing time | Dieter, asleep on his arms |
| **Resi** | The auction | The barn, the cow and the buyer, all SOLD |
| **Zenzi** | Her garden | Two flowers who talk about beer |
| **Gretl** | The park in November | The class, wrapped up and at a safe distance |
| **Toni** | The door of the club | The last one who woke her, still flying past the moon |
| **Mitzi** | The Alps | Somebody's legs in the snow, a sign: PSST! |
| **Liesl** | The tombola | Exactly fourteen toasters, and the boat |
| **Traudl** | Her parlour | All nine grandchildren, the heart drops on the sideboard |

## What they have to do first

Before a turn each of them goes through a ritual of about four seconds (`js/shared/athlete/rituals/`), and then the hand is seen from close up (`js/shared/athlete/closeUp.js`). In full it is shown once per contestant and evening; from their second turn on it is the best two seconds of it (`highlight` in the ritual) and a grip without the playing about:

| | The ritual | The fingers |
| :--- | :--- | :--- |
| **Sepp** | Plumps up a cushion, sits down on it, and it is not the chair that makes that noise | Drum twice, no hurry |
| **Xaver** | Has his sword for dessert, and gives it back | Drum; a ring and red hair |
| **Flori** | The comb, the wink, a scream from the fan club, four roses, one of them between his teeth | The little one stays out |
| **Hias** | Eats a leaf of his hat, breathes out, and the flies fall down. A new leaf grows | Spits into his hand first |
| **Wastl** | Hums himself off the ground, falls asleep up there, and down | Thumb and index make a ring |
| **Korbi** | Three chords on a guitar that comes flying, and the fourth: holladio | Horns |
| **Girgl** | Sneezes himself clean, is shocked, and sees to it | Spits first; a sooty hand |
| **Alois** | Looks at his watch. The bus comes, and does not stop | Shaky, until it matters |
| **Vroni** | Ten mugs, four times, then all of them | Cracks her knuckles; a plaster |
| **Resi** | Auctions something off in three seconds. What was it? | Four rounds of drumming, very fast |
| **Zenzi** | Waters Gertrud with wheat beer until she has had enough | A wave |
| **Gretl** | Stands on one leg, breathes in, and out | A wave; painted nails |
| **Toni** | Sleeps, cracks her neck on both sides, looks over her shades: name? | Cracks her knuckles |
| **Mitzi** | Yodels very carefully. It is not careful enough | Shiver with cold |
| **Liesl** | A blank for Gustl. First prize! Also for Gustl | Crossed |
| **Traudl** | Three heart drops, and the other forty-seven | The little one stays out |

Rules for a ritual: it comes from the story, it can be understood without a sound and without reading, it does not repeat what the trick does during the turn, and it ends where it began. Everything moves in twelve drawn phases a second. One straight arm stretched up is not allowed, `tests/rituals.test.mjs` sees to that.

## What they have brought along

Between two events everybody can go behind the tent and have some of their own favourite (`js/shared/athlete/drinks/`), up to three times a tournament. What promille do to the body is in the [disciplines](./bierfest-games-disciplines.md#3-promille-und-lieblingstrunk).

| | Drink | ‰ | What happens |
| :--- | :--- | :--- | :--- |
| **Sepp** | Obstler | 0.3 | Unscrews the knob of his chair, a glass tube jumps out of the leg. Afterwards it is the chair that hiccups |
| **Vroni** | Noagerl | 0.3 | Pours the rest of ten mugs together, tastes it and knows which table it was |
| **Xaver** | Enzian | 0.4 | Drinks it burning, eats the glass, breathes fire |
| **Resi** | Rüscherl | 0.4 | Auctions it off to herself, then talks twice as fast |
| **Flori** | Pink Prosecco | 0.2 | Two straws and a hand mirror, which winks back |
| **Zenzi** | Maibowle | 0.2 | Gertrud goes first |
| **Hias** | Krautbrand | 0.3 | Drinks it out of his hat and puts the hat on again too early |
| **Gretl** | Federweißer | 0.3 | In a headstand. The bottle is still fermenting and leaves like a rocket |
| **Wastl** | Guru Tea | 0.4 | Pot and bowl come flying, his third eye opens, and then he loses the thread |
| **Toni** | Whisky, 18 years | 0.4 | Asks it for its passport |
| **Korbi** | Dosenbier | 0.3 | Shakes it, crushes the can on his forehead, changes the colour of his hair and says sorry |
| **Mitzi** | Jagatee | 0.3 | The snow on her head melts, and a small cloud sees to it |
| **Girgl** | Rauchbier | 0.2 | The guardian angel has its half through a straw, then the hat smokes |
| **Liesl** | Eierlikör | 0.2 | From a wafer cup. Gustl gets the cup |
| **Alois** | Medicine | 0.4 | One spoon a day. The beard rolls up like a blind |
| **Traudl** | Rumtopf | 0.4 | A cherry for the vitamins, then the whole pot |

Rules for a drink: it exists, it fits the story and it takes 4 to 5.5 seconds. Something goes wrong or somebody else gets a share, and in the end everything is back in its place. A man and a woman with the same trick have drinks of the same strength; Alois and Traudl feel half of it.

## What they get if they win

The reason to enter is in the sign-up book (`goal` in `js/shared/athlete/stories.js`), and whoever wins gets it on the podium, between the three cheers and the flag (`js/ui/prizegiving/wishes/`):

| | Signed up for | What comes of it | What stays |
| :--- | :--- | :--- | :--- |
| **Sepp** | A cushion for the chair | The chair sighs. *Who was that?* Nobody | The cushion |
| **Vroni** | To be served, just once | She sits down, and the master of ceremonies brings her a Mass as if it were a raw egg. *Keep the change* | |
| **Xaver** | Something that goes down smoother | A dumpling. He chews, for the first time, and the whole village chews along | |
| **Resi** | To finish a sentence | Nobody makes a sound, letter by letter: *I am so happy.* Then the butcher raises his hand and the band is sold | The sign on the band |
| **Flori** | The beer, and Svetlana | One kiss. She enters it in the cash book: two marks | The lipstick |
| **Zenzi** | Gertrud made her do it | Gertrud gets a medal of her size and thanks herself | The medal, and three flowers' worth of pride |
| **Hias** | Fresh air | A gust from the Alps takes along what has gathered in twenty years. The others get a clothes peg, the echo coughs | The pegs |
| **Gretl** | Inner peace, it has to get out | It does, the first row ducks. It is white and has a twig | It sits on the tuba |
| **Wastl** | Nobody has told him | Now somebody tells him. The third eye opens: *Entered what?* | |
| **Toni** | This is her break | A sign on a long pole, for nobody dares to come closer. One of them takes a photo; that was his camera | The sign |
| **Korbi** | Anarchy, and a small pretzel | *Thank you.* He has heard it himself | |
| **Mitzi** | To thaw | Below the snow there is a skier, who asks for the lift | No snow, and a puddle |
| **Girgl** | The angel has not been paid | An arm from a cloud takes the Mass and stamps the bill. *Next year: two* | A halo |
| **Liesl** | Toaster number 15 | Gustl eats the wreath of hops, the toast flies, and Gustl gets that as well | The toaster |
| **Alois** | He thought this was the bus stop | The bus stops, for the only time. *Not now. I have won.* | |
| **Traudl** | New knees | She dances so that the commander of the fire brigade calls for a medic. The curlers hold | The knees |

Rules for a wish: it says what is in the book, it takes 5 to 6.5 seconds after a second for reading, there is one star and one punchline, and nobody comes to any harm. It never goes wrong, and it never comes quite as it was meant. `tests/wishes.test.mjs` paints every moment of all sixteen, narrow and wide. A new figure needs one as well.

## Where it lives

| File | What |
| :--- | :--- |
| `js/shared/athlete/looks.js` | `build`, clothes, hair, hat, glasses, `eyes`, `mouth`, `girth`, trick |
| `js/shared/athlete/builds.js` | the four builds in numbers, and what follows from them: heights, legs, sleeves |
| `js/shared/athlete/footing.js` | the crate and the bent knees in the events |
| `js/shared/athlete/stories.js` | job, tale (three lines), reason to enter |
| `js/shared/athlete/effort.js` | arms that hold and hands that do something, and the faces of people at work |
| `js/shared/athlete/coats.js` | what people wear who are not from the village (`look.coat`; so far the five at Table Four) |
| `js/shared/athlete/quirks.js` | trademarks in the front view (lobby, disciplines), and what drifts up beside the figure in the lobby |
| `js/shared/athlete/rituals/` | what they do before a turn: `men.js`, `women.js`, `props.js` with the things, `sounds.js` |
| `js/shared/athlete/drinks/` | their favourite drinks: `men.js`, `women.js`, `vessels.js` with whatever they drink from, `sounds.js` |
| `js/ui/prizegiving/wishes/` | what they get if they win: `men.js`, `women.js`, `things.js`, `sounds.js`; `index.js` says how such a scene is written |
| `js/shared/athlete/closeUp.js` | the hand from close up: how the fingers play, nails, rings, plasters |
| `js/shared/athlete/sideQuirks.js` | trademarks in the side view (opening, Fair Run, prize-giving) |
| `js/shared/athlete/villageSides.js` | the same for the people of the village: whoever has a helmet, an apron or a nest on the hat has it from the side as well |
| `js/shared/athlete/portrait.js` | the 9 x 9 heads in lists and tables |
| `js/ui/backdrops/` | the places behind the highlighted figure: `men.js`, `women.js`, and `Scene.js` with the tools to draw them |

## Rules for a new trademark

* It is **mentioned in the story** and can be seen without reading it.
* In the lobby each head gets 27 x 42 pixels, so something of it has to be on or beside the head.
* Whatever sticks out does so on the **left**: the hose of Chug Siphon comes down on the right (`tests/athlete.test.mjs` checks this), and at Mass Lift the arm with the mug is there.
* Whatever is held in a hand follows it (`left` and `right` in `quirks.js`), and what is worn on the legs belongs in the `legs` layer, so that it bends and trembles with them.
* Sepp also plays the master of ceremonies in the intro. He leaves his chair at the table there.
* Colours stay inside the 9-bit palette of the Atari ST.

## Rules for a place

* 84 x 118 pixels, and the figure stands in the middle: what matters goes to the left, to the right, or above the head.
* **Sixteen colours** for all four phases together, nothing see-through, two colours are mixed by dithering. No large black area behind a head, or black hair and hats disappear.
* Four phases that change twice per beat of the lobby's music. Something small moves; the figure in front stays the main thing.
* It shows what the story says, in the same numbers. `tests/backdrops.test.mjs` counts the toasters.
