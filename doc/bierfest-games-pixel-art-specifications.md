# Bierfest Games: Pixel-Art- und Grafik-Spezifikation (Atari ST Style)

Dieses Dokument definiert die verbindlichen Grafik- und Pixel-Art-Spezifikationen für das Retro-Partyspiel. Ziel ist es, die technische Ästhetik des **Atari ST (Shifter-Videocodec)** originalgetreu nachzubilden und gleichzeitig eine saubere, hochperformante Implementierung über das HTML5 Canvas API zu ermöglichen.

---

## 1. Technische Hardware-Einschränkungen (Atari ST Shifter)

Um das authentische visuelle Gefühl der späten 1980er Jahre zu erreichen, muss das Grafikdesign streng innerhalb der Grenzen der originalen Atari ST Hardware arbeiten:

### 1.1 Auflösung & Aspect Ratio
*   **Aktives Spielfeld (Low-Res):** **320 x 200 Pixel**. Das Canvas wird im Browser ohne Weichzeichnung (CSS: `image-rendering: pixelated;`) vergrößert, nie verzerrt. In den Disziplinen und bei der Jury zeigen breitere Schirme links und rechts der Bühne bis zu 110 Pixel mehr vom Zelt (`js/render/view.js`).
*   **Statusleiste & Menüs:** dieselben Pixel wie das Spielfeld, mit eigener Pixelschrift (`js/render/PixelFont.js`). Es gibt keinen zweiten Bildmodus.

### 1.2 Die 9-Bit Farbpalette (Master Palette)
Der Atari ST Shifter verfügt über einen Farbraum von **512 Farben**.
*   Jeder Farbkanal (Rot, Grün, Blau) besitzt **3 Bit** Tiefe (Wertebereich von `0` bis `7`).
*   **16 Farben** sind die Richtschnur für ein einzelnes Bild (Figur, Wappen, Hintergrund), nicht für den ganzen Schirm. Mehr schaffte ein ST mit Raster-Interrupts.
*   Im Code steht jede Farbe als `rgb([R, G, B])` (0-7). Die Tabelle zeigt die Töne, mit denen alles angefangen hat:

```javascript
// Beispiel für eine Atari ST Master-Farbpalette (Low-Res)
const masterPalette = [
    [0, 0, 0], // Index 0: Transparent / Hintergrund-Schwarz
    [7, 7, 7], // Index 1: Weiß (Text, Glanzlichter)
    [3, 3, 3], // Index 2: Dunkelgrau (Schatten, Konturen)
    [5, 5, 5], // Index 3: Hellgrau (Metall, Details)
    [7, 5, 3], // Index 4: Hautton Hell (Judges / Spieler)
    [5, 3, 1], // Index 5: Hautton Dunkel / Holz (Tisch)
    [7, 0, 0], // Index 6: Knallrot (Sponsoren-Details, Clara-Jubel)
    [4, 0, 0], // Index 7: Dunkelrot (Schatten Rot)
    [0, 7, 0], // Index 8: Hellgrün (Bierflaschen, Heineklon-Branding)
    [0, 4, 0], // Index 9: Dunkelgrün (Schatten Grün)
    [0, 0, 7], // Index 10: Hellblau (Wassereffekte, Grinness-Logo)
    [0, 0, 4], // Index 11: Dunkelblau (Schatten Blau)
    [7, 7, 0], // Index 12: Goldgelb (Bier, Messing, Lorbeerkranz)
    [5, 5, 0], // Index 13: Dunkelgelb (Schatten Gelb)
    [7, 4, 0], // Index 14: Orange (Flüssigkeiten, Jägerkleister-Branding)
    [3, 1, 0]  // Index 15: Dunkelbraun (Möbel, Haare)
];
```

### 1.3 Raster statt Durchsichtigkeit
Ein ST kennt nur ganze Farben. Halb durchsichtige Schleier (`rgba()`, `globalAlpha`) gibt es deshalb nirgends; `tests/light.test.mjs` passt auf. Was weich wirken soll, besteht aus Punkten (`js/render/raster.js`):

| Funktion | Wofür | Raster |
| :--- | :--- | :--- |
| `castShadow()` | Schatten unter Läufern, Kuh und Klohäuschen | jeder zweite Punkt; das Muster wandert mit der Figur, sonst flimmert es |
| `halo()` | Schein um Traktorlampe, Feuertonne und rote Laterne | Ringe: außen jeder vierte, innen jeder zweite Punkt |
| `raster()` | Lichtfleck auf der Wiese, Licht aus dem Zelteingang | jeder zweite oder vierte Punkt |

### 1.4 Licht ist ein Palettenwechsel
Kein `globalAlpha`, keine Verläufe: Geht irgendwo Licht an oder aus, werden die Farben des Bildes gegen ihre wärmeren, helleren oder dunkleren Geschwister getauscht (9-Bit), und wo zwei Lichter aneinanderstoßen, wird gerastert. Vorbild: `js/ui/opening/painting.js` (das gemalte Zelt der Eröffnung in vier Stimmungen, einmal gemalt und danach nur kopiert).

Für alles, was im Code gezeichnet wird, gibt es dasselbe als Hülle: `inLight(ctx, 'night', () => ...)` aus `js/render/light.js`. Was darin gezeichnet oder gestempelt wird, bekommt die Farben dieses Lichts, ohne davon zu wissen. Einmal Gemaltes (`litPainted()`) hebt sich je Licht ein Bild auf. Wo sich das Licht oft ändert, ist `plate()` aus `js/render/plate.js` besser: Das Bild besteht dort wie auf dem ST aus Farbnummern, und ein anderes Licht mischt nur die Palette neu. Was in `ctx.lamp(() => ...)` gemalt wird, leuchtet selbst und bleibt, wie es ist.

Dasselbe gibt es für das, was im Krug ist: Am Kindertag ist es Himbeerkracherl. Jede Farbe von etwas zu trinken geht darum durch `poured([7, 5, 0])` aus `js/render/occasion.js` (bei Stempeln `pouredSet(farben, 'yY')`, bei Figuren von der Seite die Plätze `S.DRINK` und `S.DRINK_DEEP`). An allen anderen Tagen kommt heraus, was hineingeht. Gold, das kein Getränk ist, bleibt Gold. Einmal Gemaltes wird neu gemalt, wenn sich der Tag ändert.

| Licht | Wofür | Wirkung |
| :--- | :--- | :--- |
| `fair0` bis `fair8`, `far0` bis `far8` | Volksfestlauf: die Buden vorn, alles weiter hinten | von Mitternacht bis Sonnenaufgang in neun Stufen |
| `shadow` | der Schatten des Schnellsten | eine einzige Farbe |
| `dusk` | Saal und Kapelle, solange die Bühne wichtiger ist; die Kulisse immer | etwa 20 % dunkler, Braun bleibt Braun |
| `night` | alles außer Fass und Spotlicht beim Trommelwirbel | halb so hell, bläulich, Haut bleibt Haut |
| `gold` | der Saal nach dem Anstich | wärmer, sonst nichts |
| `low`, `lower` | das Zelt, wenn alle die Luft anhalten, in zwei Schritten; der Saal hinter der Jury | dunkler; dunkles Braun wird rötlich, nie oliv |
| `hush` | „Psst!“ | halb so hell und violett, nur die Bühne nicht |
| `beam` | wo ein Scheinwerfer hinzeigt | eine Stufe heller und wärmer |
| `blue`, `red` | Blaulicht der Feuerwehr, im Wechsel | alles blau, alles rot |
| `photo` | die Fotowand bei der Figurenwahl | ein altes Foto: Creme bis Dunkelbraun, vom Bunten bleibt nur ein Hauch |

**Lichtkegel:** `inCone(ctx, cone, 'beam', draw)` malt dasselbe Bild noch einmal in hellerem Licht, aber nur innerhalb des Kegels. Es liegt also kein Schleier über den Leuten, sondern das Licht fällt auf Dach und Bretter hinter ihnen. Was sich nicht bewegt, wird fertig beleuchtet einmal gemalt (`tentInSpot` in `Festzelt.js`).

**Wie im Theater:** Die Bühne ist vor dem Anstich die hellste Stelle im Bild, der Saal bekommt, was übrig bleibt. Ein **Verfolger** (`renderSpotlights()`, `inOval()`) geht mit dem mit, der gerade die Szene hat: ein Fleck auf den Dielen und ein Kreis auf der Kulisse, beide aus ganzen Pixeln, der weiche Rand aus einer zweiten Stufe. Wer auf der Bühne steht, hat einen **Schatten unter den Füßen** (`shadow()`, aus dem dunklen Bild kopiert). Hauptrollen stehen immer in vollem Licht oder einer Stufe darunter, nie zwei.

---

## 2. Brand Parodies & Flaggen-Spezifikation (Rechtssicher)

Alle Sponsoren-Brands sind als humorvolle Verballhornungen realer Marken angelegt. Sie müssen sofort wiedererkennbar sein (über Farben und Getränketyp), dürfen jedoch keine Markenrechte verletzen.

| Originalmarke | Parodie-Name | Primärfarben (Atari ST 9-Bit RGB) | Logo-Motiv (Pixel-Art) | Flaggen-Layout (Low-Res 48x24) |
| :--- | :--- | :--- | :--- | :--- |
| **Guinness** | *Grinness* | `[0,0,0]` (Schwarz), `[7,5,1]` (Gold) | Ein **Grinsen** über beide Ohren (*Grinn*-ness), ein Goldzahn, darüber ein Schnurrbart aus Schaum. | Schwarz wie das Stout, cremefarbener Saum. |
| **Heineken** | *Heineklon* | `[0,5,0]` (Grün), `[7,0,0]` (Rot), `[7,7,7]` (Weiß) | Ein Schaf, **geklont**: zweimal dasselbe Gesicht, zweimal dieselbe Tulpe im Maul. | Wiesengrün, weißer Saum. |
| **Jägermeister** | *Jägerkleister* | `[7,3,0]` (Orange), `[0,4,0]` (Dunkelgrün) | Ein **schielender Elch**, dem der Kleisterpinsel im Maul festklebt. | Orange, von oben läuft grüner Kleister herunter. |
| **Jack Daniel's** | *Mack Damion’s* | `[0,0,0]` (Schwarz), `[7,7,7]` (Weiß) | Ein **Fassboden mit der Acht** und weißem Cowboyhut. | Schwarz mit vier Sternen und grauem Saum. |
| **Corona Extra** | *Caronas Extra* | `[0,4,7]` (Blau), `[7,7,0]` (Gelb), `[7,7,7]` (Weiß) | Eine **Limette im Urlaub**: Sonnenbrille und Sombrero. | Himmel, Brandung und Strand. |
| **Budweiser** | *Budweicher* | `[7,0,0]` (Rot), `[0,0,5]` (Blau), `[7,7,7]` (Weiß) | Ein **weich gekochtes Ei** (Bud-*weicher*) im blauen Eierbecher, das Eigelb läuft. | Rot mit weißen Streifen, die weich geworden sind. |
| **Smirnoff** | *Schmirnoffski* | `[7,0,0]` (Rot), `[7,7,7]` (Weiß), `[5,5,5]` (Silber) | **Drei Matrjoschkas**: dreifach destilliert, jede beschwipster als die vorige. | Eisweiß zwischen zwei roten Borten. |
| **Tiger Beer** | *Tyger Brew* | `[0,1,4]` (Nachtblau), `[7,4,0]` (Orange), `[7,6,0]` (Gold) | Ein **verpeilter Kater** mit zwei Augen und zwei Meinungen. | Nachtblau, rechts hat er seine Krallen ausprobiert. |

### Technische Vorgaben für Sponsoren-Flaggen (`js/shared/flagArt.js`):
*   **Ein Wappen, ein Witz:** Jedes Motiv spielt mit dem Namen und zeigt nichts, was die echte Marke verwendet (keine Harfe, kein Stern, kein Hirsch mit Kreuz, keine Krone, keine Fliege, kein Adler).
*   **Tuch:** **48 x 24 Pixel**, das Wappen füllt die ganze Höhe und hat einen schwarzen Rand, damit es auf jedem Feld steht. In der Sponsorenwahl wird das Tuch doppelt so groß gezeigt.
*   **Miniflagge:** **11 x 7 Pixel**, von Hand gezeichnet statt verkleinert: ein Feld und ein Zeichen, mehr erkennt niemand.
*   **Wehen (`js/shared/flagCloth.js`):** Acht vorab gezeichnete Phasen, acht pro Sekunde. Das Tuch hängt in Streifen von 4 Pixeln, höchstens 2 Zeilen höher oder tiefer; die Falten laufen vom Mast weg. Ihr Schatten ist ein dunklerer Palettenton mit harter Kante, nie eine halbdurchsichtige Fläche: **höchstens 16 Farben je Flagge**, alle Phasen zusammen.
*   **Auf Distanz prüfen:** Kein Motiv darf verkleinert wie ein politisches oder religiöses Zeichen wirken. (Ein weißer Kreis mit dunklem Zeichen auf Rot ist tabu, ebenso Kreuze mit Punkten in den Winkeln.)

---

## 3. Die 3 Schiedsrichter (Drinking Judges)

Das Schiedsrichter-Panel sitzt erhöht auf einer hölzernen Tribüne im Hintergrund des Spielfelds. Sie bewerten die Performance der Spieler nach jeder Disziplin.

### 3.1 Sprite-Abmessungen & Layout
*   **Bild pro Richter:** **72 x 72 Pixel** (sichtbar sind die oberen 64 Zeilen, der Rest liegt hinter dem Tisch).
*   **Anzahl der Richter:** 3 (2 Frauen, 1 Mann).
*   **Keine Bilddatei:** Die Richter werden im Code gezeichnet (`js/shared/judges/`), jede Pose ist aus Teilen zusammengesetzt (Kopf, Augen, Brauen, Mund, Arme, Requisiten). Details: [bierfest-games-judges.md](bierfest-games-judges.md).

```
   [ Clara ]             [ Dieter ]            [ Svetlana ]
   +---------------+     +---------------+     +---------------+
   |  (Kopf)       |     | (Hut, Kopf)   |     | (Haare, Kopf) |
   | [Wertungskarte]|    |  (Rauschebart)|     |    (Fächer)   |
   |  [Klemmbrett] |     |  [Maßkrug]    |     |  (Oberkörper) |
   +---------------+     +---------------+     +---------------+
   =============================================================
                     Gemeinsamer Richtertisch (Holztextur)
```

### 3.2 Die Richter-Charaktere

#### Richterin 1: Clara (Sportliche Lady)
*   **Aussehen:** Roter Pferdeschwanz, Stirnband, grüne Vereinsjacke, Trillerpfeife, Klemmbrett.
*   **Nachdenken:** Tippt mit dem Stift aufs Klemmbrett und schaut nach oben, oder legt den Finger ans Kinn.
*   **Reaktionen:** Springt auf und reißt die Fäuste hoch · Daumen hoch · notiert die Zeit · schüttelt den Kopf · schlägt die Hand vors Gesicht.

#### Richter 2: Dieter (Trinkfestes Urgestein)
*   **Aussehen:** Filzhut mit Gamsbart, brauner Rauschebart, rote Nase, kariertes Hemd, Hosenträger, Maßkrug.
*   **Nachdenken:** Streicht sich den Bart, oder nimmt einen kräftigen Schluck und wischt sich den Schaum ab.
*   **Reaktionen:** Stemmt die Maß hoch, dass der Schaum fliegt · Prost und Schluck · nickt bärtig · schüttelt den Kopf · sinkt hinter den Tisch.

#### Richterin 3: Svetlana (Üppige Diva)
*   **Aussehen:** Platinblonde Wellen mit Rose, violetter Lidschatten, rote Lippen, Schönheitsfleck, Samt-Dirndl, roter Nagellack, Fächer.
*   **Nachdenken:** Betrachtet ihre Fingernägel, oder fächelt sich Luft zu.
*   **Reaktionen:** Wirft Kusshände · Hand an die Wange und Zwinkern · Schulterzucken · versteckt sich hinter dem Fächer · fällt divenhaft in Ohnmacht.

---

## 4. Spieler-Charaktere & Animationen

Die Spieler-Sprites stellen die Athleten während der aktiven Minispiele dar.

### 4.1 Technische Spezifikationen
*   **Sprite-Größe (Hauptcharakter):** **48 x 80 Pixel**.
*   **Farbtiefe:** Teilt sich die 16-Farben-Masterpalette mit der Umgebung.
*   **Hauttöne:** Müssen strikt auf die Paletten-Indizes `4` (Hell) und `5` (Schatten/Dunkel) gemappt sein, um eine einfache Farbtransformation (Skin-Color-Swapping) im Code zu ermöglichen.

### 4.2 Animations-Zustände (Disziplin-Spezifisch)

#### 1. Trichter-Exen (Siphon-Sprinting)
*   **Idle / Start:** Charakter steht bereit, hält den Trichter fest umklammert.
*   **Schlucken (Loop, 4 Frames):** Der Kopf neigt sich nach hinten, die Kehle bewegt sich rhythmisch auf und ab. Flüssigkeitspegel im Trichter sinkt sichtbar.
*   **Verschlucken (Fehler-Animation, 3 Frames):** Der Charakter hustet wild, sprüht Flüssigkeitspixel nach vorne und hält sich keuchend die Brust (2 Sekunden Eingabesperre).

#### 2. Masskrug-Stemmen (Masskrug-Halten)
*   **Ausbalanciert (3 Frames):** Arm ist waagerecht ausgestreckt, leichter, realistischer Zittern-Effekt (1-Pixel-Verschiebung im Wechsel).
*   **Zittern (Kritischer Bereich, 4 Frames):** Der gesamte Oberkörper zittert heftig. Schweißtropfen spritzen vom Kopf ab, die Knie knicken leicht ein.
*   **Absturz (Fehlgeschlagen, 5 Frames):** Der Arm knickt nach unten weg, der Krug fällt zu Boden und zerspringt in gelbe Bier- und graue Tonscherben-Pixel.

#### 3. Schlangenlinien-Lauf (Drunken Obstacle Run)
*   **Laufen (Loop, 6 Frames):** Klassischer 8-Bit-Laufzyklus mit schwankendem Oberkörper.
*   **Taumeln (Ablenkung, 4 Frames):** Der Charakter stolpert unkontrolliert nach links oder rechts, fängt sich im letzten Moment wieder auf.

---

## 5. Technische Implementierung (HTML5 Canvas & JavaScript)

### 5.1 Sprite-Sheet-Blitting mit Transparenz-Maskierung
Um Sprites ohne Performance-Verlust auf das Canvas zu zeichnen, verwenden wir ein Offscreen-Canvas als Sprite-Sheet-Quelle und nutzen den nativen Alpha-Kanal für die Transparenz.

```javascript
class RetroSprite {
    constructor(imageSrc, spriteWidth, spriteHeight) {
        this.image = new Image();
        this.image.src = imageSrc;
        this.width = spriteWidth;
        this.height = spriteHeight;
    }

    // Blittet einen spezifischen Frame aus dem Sprite-Sheet auf den Ziel-Kontext
    draw(context, frameX, frameY, targetX, targetY) {
        context.drawImage(
            this.image,
            frameX * this.width, // Source X
            frameY * this.height, // Source Y
            this.width,          // Source Breite
            this.height,         // Source Höhe
            targetX,             // Target X
            targetY,             // Target Y
            this.width,          // Target Breite
            this.height          // Target Höhe
        );
    }
}
```

### 5.2 Die Zeilen des Monitors
Als letzten Schritt dunkelt `applyScanlineFilter()` in `js/render/AtariRenderer.js` den unteren Rand jeder Pixelzeile ab, wie es der Elektronenstrahl eines Röhrenmonitors tut. Ist der Schirm zu klein dafür, entfällt es, weil es das Bild nur dunkel und unscharf machen würde.

---

## 6. Git Commit Richtlinien (Conventional Commits)

Jede grafische Anpassung, jedes neue Sprite-Sheet oder jede Änderung an den Paletten-Registern muss über eine saubere **Conventional Commit Message** auf GitHub dokumentiert werden.

### Erlaubte Typen für Grafik-Assets:
*   `feat(assets): add parodied Caronas Extra flag and party crown logo`
*   `fix(sprites): correct Clara's Outraged animation frame alignment`
*   `perf(renderer): optimize scanline scan-split rendering routine`
*   `style(palette): adjust Jägerkleister orange to match Atari 9-bit RGB bounds`
