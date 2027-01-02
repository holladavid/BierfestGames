# Bierfest Games – Dorfkolorit (Designdokument)

Dieses Dokument hält fest, was das Spiel **urig, kauzig und sonderbar** macht, damit jeder neue Bildschirm, jede Disziplin und jeder Witz im selben Dorf spielt.

*   **Was hier steht, ist im Spiel**, wenn nichts anderes dabeisteht. Ideen sind mit **Vorschlag** gekennzeichnet.
*   **Bedienbarkeit geht vor.** Wo Kolorit und Lesbarkeit sich streiten, gewinnen die [UI/UX-Regeln](./bierfest-games-ui-ux-guidelines.md).
*   **Pfade sind gekürzt:** `inn/` und `tent/` liegen in `js/shared/`, `chug-siphon/` und `mass-lift/` in `js/disciplines/`, alles andere in `js/`.
*   Daneben gelten: [Figuren](./bierfest-games-characters.md), [Jury](./bierfest-games-judges.md), [Pixel-Art](./bierfest-games-pixel-art-specifications.md), [neue Disziplin](./ADDING_A_DISCIPLINE.md).

---

## 1. Leitbild

> Ein Volksfest in einem Dorf, in dem jeder jeden kennt und sich niemand mehr über etwas wundert.

| Wort | Heißt bei uns | Beispiel |
| :--- | :--- | :--- |
| **urig** | Alles ist aus Holz, Papier, Kreide, Stoff oder Bier. Es ist gebraucht. | Die Tafel hat Wischspuren, das Gästebuch einen Bierrand. |
| **kauzig** | Jeder hat eine Eigenart und einen Grund dafür. | Im Festzelt strickt eine Oma, während neben ihr gebrüllt wird. |
| **sonderbar** | Eine Sache im Bild stimmt nicht, und keiner spricht es an. | Im Spülbottich sitzt einer mit Schnorchel. |

**Der wichtigste Satz:** Das Dorf nimmt alles ernst. Komisch ist es nur für uns. Sobald jemand im Bild „Witz!“ ruft, ist der Witz kaputt.

**Das sind wir nicht:** Oktoberfest-Werbung, Après-Ski, Fantasy-Taverne, Internet-Humor. Und kein Menü darf nach Computer aussehen (einzige Ausnahme: der Ladebildschirm, denn der ist einer).

---

## 2. Das Dorf

### Orte

| Ort | Wo im Spiel | Was ihn ausmacht |
| :--- | :--- | :--- |
| **Das Festzelt** | Eröffnung, Disziplinen, Jury, Ergebnistafel | Weiß-blaues Dach, Hopfengirlande, Biertische, Bühne aus Brettern. Es ist überall **dasselbe** Zelt. |
| **Das Zelt am Vormittag** | Training (`tent/morning.js`) | Dasselbe Zelt, bevor es aufmacht: Tageslicht durch die Plane, Lampen aus, Bänke verkehrt herum auf den Tischen, ein vergessener Hut. Die Kapelle probt, die Bedienung kehrt, Spatzen. Statt Jubel klatschen zwei Hände |
| **Das Festbüro** | Anmeldung | Bretterwand, Akten, Klingel, ein angebissenes Brot |
| **Hinter dem Zelt** | Zwischen den Disziplinen | Die Plane leuchtet von innen, die Schatten der Tische schunkeln darauf, die Musik ist gedämpft. Hier trinkt jeder, was er selbst mitgebracht hat |
| **Tisch vier** | Zuprosten (`table-four/table.js`) | Eine lange Bank mit dem Gesicht zu uns, ein weiß-blaues Tischtuch, eine Kerze in einer Flasche, Radi, Brezen, Senf, Opas Sprachführer von 1954 und das Gebiss in seinem eigenen Glas. Die Kapelle spielt, alle sind untergehakt; hört sie auf, rührt sich keiner |
| **Der Anhänger der Landjugend** | Dosenstechen (`can-stab/yard.js`) | Steht ebenfalls hinter dem Zelt, aber am anderen Ende: Birken, bunte Glühbirnen, Strohballen, ein Bulldog mit einem guten und einem verpflasterten Auge, am Rand ein Feuer in der Tonne, das Silo, die Kirche. Über dem Zeltausgang hängt „NO CANS!“. Auf der Bordwand steht mit Kreide *Country youth, aged 18 to 64*. Am Vormittag (Training) ist alles noch da, das Licht am Bulldog brennt immer noch. Nachts sind Glühwürmchen in der Wiese; schaut der Wirt heraus, haben auch sie noch nie ein Licht gehabt. Trinkt einer fünfmal hintereinander in einem Zug, fällt eine Sternschnuppe |
| **Das Häusl** | Pause; auf breiten Schirmen weit hinten auf der Wiese beim Dosenstechen | Holz, ein Herz in der Tür, besetzt |
| **Der Festplatz** | Siegerehrung | Der Morgen danach: dieselben Alpen und dasselbe Dorf wie hinter dem Zieleinlauf, die Sonne ist da, und die Lichterkette brennt immer noch. Riesenrad, Kettenkarussell, das Zelt nebenan. Zuerst ist nur die Wiese da: Nebel, Gänseblümchen, Tischdecken mit jemandem darunter, das leere Fass von gestern (`ui/prizegiving/meadow.js`). Dann liegen die Bretter, und das Podest steht unter einem Tuch. Um neun ist Kehraus: *Good night!* Es wird dabei nicht dunkel, das ist ja der Witz |
| **Der Rummelplatz bei Nacht** | Volksfestlauf (`fair-run/`) | Festplatz und Budengasse, hinten das Dorf mit Zwiebelturm, Höfen und einer Ruine, in der noch Licht brennt, dahinter die Alpen. Jede Bude trägt auf dem Dach, was sie verkauft, so groß, wie das Dach es aushält. Die Losbude heißt *Every ticket loses*, die Schiffschaukel *Hold your beer*, und Frau Huber sagt wahr. Um Mitternacht laufen die Glühbirnen, im Ziel geht die Sonne auf. Beim Training ist es Vormittag |
| **Daheim** | Figurenauswahl | Woher jede Figur kommt, siehe [Figuren](./bierfest-games-characters.md#where-they-come-from) |

### Festlegungen

1.  **Es ist immer derselbe Abend.** Zwischen Eröffnung und Siegerehrung liegt ein einziges Fest: Um Mitternacht beginnt das Finale, im Ziel geht die Sonne auf, und geehrt wird, wer dann noch steht.
2.  **Das Programm ist von 1988, das Dorf hat kein Datum.** Jahreszahlen kommen nur in Pointen vor (der Bus von 1962, der letzte Knödel von 2009) und müssen nicht zueinander passen. Nur ein Weltrekord trägt das echte Datum.
3.  **Technik endet beim Lautsprecher.** Es gibt Glühbirnen, Traktoren und eine Musikbox mit grüner Röhre. Es gibt keine Handys, keine Computer, kein Internet.
4.  **Die große Welt kommt nur als Sponsor vor, und einmal mit dem Bus.** Die Biermarken zahlen, das Dorf trinkt. Die fünf an Tisch vier sind Gäste, keine Witzfiguren: eigene Kleider, saubere Sätze, und jeder kann etwas besser als wir.
5.  **„Grandma Huber“ und Frau Huber sind dieselbe Person.** Sie führt das Festbüro und hat das Armdrücken gewonnen.
6.  **Die Bedienung ist nicht Vroni.** Vroni hat heute frei und will selbst einmal bedient werden.
7.  **Eigene Getränke sind verboten, und jeder hat welche dabei.** Der Wirt weiß es, denn er sieht die Schatten. Dosen sind noch verbotener.
8.  **Trainiert wird am selben Tag, aber vormittags.** Das Zelt macht um zehn auf. Vorher zählt kein Weltrekord, weil ihn niemand gesehen hat, und im Krug ist Wasser.
9.  **Das Dorf hat keinen Namen.** Einen Namen hat nur der Gegner: das Unterdorf (*Lower Village*).
10. **Am Kindertag ist es dasselbe Dorf mit denselben Leuten, nur nüchtern.** Frau Huber hat überall Himbeerkracherl einschenken lassen, auch bei der Jury und der Kapelle. Die Kinder haben damit kein Problem, die Großen schon. Es wird nichts erklärt und niemand belehrt: Der Witz ist, dass sich alle zusammenreißen müssen. Trinken, Rausch, Küsse und Anbandeln kommen nicht vor, Fürze, Gebisse und das Klo bleiben.

---

## 3. Sechs Fragen vor jedem neuen Detail

1.  **Kann man es anfassen?** Oder ist es nur Oberfläche?
2.  **Wem gehört es, und warum ist es hier?** Ein Satz genügt. Fehlt er, ist es Dekoration.
3.  **Gibt es das schon?** Einen laufenden Witz weitererzählen (Abschnitt 6) ist besser als ein neuer.
4.  **Was macht es, wenn im Spiel etwas passiert?** Das Huhn fällt um, wenn Hias seinen Trick macht. Ein Detail, das nie reagiert, ist Tapete.
5.  **Versteht man das Bild ohne Ton und ohne zu lesen?**
6.  **Stört es beim Spielen?** Dann muss es warten, leiser werden oder weg (Abschnitt 10).

Am besten sind Details, die **nebenbei etwas anzeigen**: Karl, der Goldfisch, zeigt an, dass das Bier zur Neige geht, und erschrickt vor der Luftblase. Die Schnecke erreicht ihre Fahne genau zur Weltrekordzeit.

---

## 4. Material: Woraus Dialoge sind

Alles, was Text trägt, ist ein Gegenstand aus dem Zelt. Die Bauteile stehen in `js/render/woodwork.js`, `js/shared/Hud.js` und `js/shared/inn/paper.js`.

| Zweck | Gegenstand | Funktion |
| :--- | :--- | :--- |
| Überschrift | auf einen Balken gemalt | `drawBeam()` (über `renderStatusHeader()`) |
| Knopf | Brett mit zwei Nägeln: `plain` Holz, `go` grün, `bad` rot, `off` | `drawSign()`; `hot` heißt: hier steht der Cursor |
| Regeln, Fragen | Schiefer im Holzrahmen, Kreide | `board()`, `chalkDust()`, `chalkLine()` |
| Ergebnis nach dem Durchgang | dieselbe Tafel, aber sie gehört dem Wirt und war schon beschrieben (`NOTICES`: Ziege zu verkaufen, Dieter schuldet uns 14 Bier). Er wischt sie mit einem Schwamm am Besenstiel, dann kommen die Zahlen Zeile für Zeile. Nach 1,4 s steht alles da, ein Tipper zeigt es sofort | `drawSlate()`, `reads()`, `inn/slate.js` |
| Wer mitmacht | braune Fotos an der Wand, das gewählte in Farbe, vergebene umgedreht | `renderPhotoWall()`, Licht `photo` |
| Liste zum Eintragen | das Gästebuch | `drawBook()` |
| Neuigkeiten, Hausregeln, Aushänge | Zettel mit Reißzwecke | `drawNote()`, `writeNote()` |
| Amtliches | Stempelabdruck; ein Weltrekord bekommt eine Urkunde mit Hopfenrand, auf der schon jemand sein Bier abgestellt hat | `drawPrint()`, `drawRecordCard()` |
| Was ein Knopf gerade tut | ein Holzschild unter dem Fass; wird das **Fass golden, heißt das: jetzt** | `drawActionButtons()` mit `subs` und `calls` |
| Tasten | Bierdeckel | `drawMat()` |
| Was gespielt wird | Bierdeckel auf der Tafel des Wirts. Was nicht gespielt wird, steht nur mit Kreide da: `drawIcon()` mit `CHALK` | `ui/ProgrammeScreen.js` |
| Abrechnung | Striche auf dem Bierdeckel | `drawTally()` |
| Ein Turnier, das noch nicht zu Ende ist | Der offene Deckel: *Your tab is still open.* Ein Strich für jede Disziplin, und wer alles draufsteht | `drawTab()` in `ui/TitleScreen.js` |
| Getränke | Glas, Krug, Dose, Schöpflöffel: Der Inhalt bleibt waagrecht, egal wie man sie hält | `drawVessel()` in `athlete/drinks/vessels.js` |
| Knopfleiste unten | ein Regalbrett | `drawShelf()`, `drawShelfHint()` |
| Gesprochenes | Sprechblase | `bubble()` in `js/shared/tent/pixelMaps.js` |

*   **Geschrieben wird, wie es zum Material passt:** Kreide erscheint nach und nach, Stempel fallen herunter, Zettel hängen auf einmal da.
*   Knöpfe außerhalb des Bildes (HTML) benutzen dieselben Farben: `--wood`, `--cream`, `--enamel` in `css/retro.css`.
*   **Neues Material** nur, wenn keines passt. Dann kommt es in den Baukasten, nicht in den einzelnen Bildschirm.

---

## 5. Wer hier wohnt

Wer schon da ist, wird wiederverwendet. Ein bekanntes Gesicht an einem neuen Ort ist mehr wert als ein neues Gesicht.

### Leute

| Wer | Wo | Eigenart |
| :--- | :--- | :--- |
| **Der Zeremonienmeister** | Eröffnung und Titelbild (`ui/opening/leads.js`) | Grüne Weste, goldene Uhrkette, gezwirbelter Schnauzer, Gamsbart. Zieht den Hut vor den Leuten, und darunter ist er ein anderer. Spuckt in die Hände, bevor er schlegelt. Kann sich zwischen Bier und Dirndl nicht entscheiden. Am Morgen danach fehlt ihm der Hut, und die Kuh hat einen auf. Er bittet sie darum, wie es sich gehört: *Madam. My hat.* Den Schlegel hat er noch, und ein leeres Fass klingt am lautesten. |
| **Die Maid** | Eröffnung und Titelbild (`ui/opening/leads.js`) | Blonder Zopf mit blauer Schleife, Blumenkranz, rotes Dirndl. Winkt mit dem Taschentuch, knickst, wirft Kussherzen, hält sich beim Fehlschlag die Augen zu. Hat die Geduld eines Trommelwirbels: Dann holt sie sich seine Maß und trinkt sie auf ex. Sie ist nie bloß Dekoration, die Pointe gehört ihr. |
| **Frau Huber** | Festbüro (`inn/clerk.js`), Weltrekordurkunde | Stempelt, streicht durch, hat zu jeder Figur etwas zu sagen. Hasst Papierkram. Ein Weltrekord gilt erst, wenn sie ihn abgestempelt hat (`RecordViews.js`). Bei der Siegerehrung stellt sie ihren Tisch vors Podest und stempelt jedem `DABEI` (`ui/prizegiving/desk.js`). Was darüber steht, ist wahr: Sie schreibt nichts auf, was nicht passiert ist. Nach Dienstschluss sagt sie am Volksfest wahr, als *Madame Huber*, mit demselben Dutt und derselben Brille: *She sees: you are thirsty.* |
| **Der Herr vom Prüfamt** | Startbildschirm rechts unten, `?check` (`ui/check/inspector.js`) | Aus der Kreisstadt. Melone, Nickelbrille, Bleistift hinter dem Ohr, Formular 7B. Prüft, ob ein Gerät ein Fest aushält. Trinkt nicht im Dienst: Am Ende sitzt der Hut schief, er hat Schaum am Mund, und auf dem Formular ist ein Ring vom Krug. Der Einzige, der fragt, wer das alles bezahlt. Er kommt von draußen und schaut nur auf das Gerät, darum darf er davon reden; im Dorf gibt es weiterhin keines. |
| **Der Wirt** | Rückfragen (`inn/callers.js`), Schiedsrichter beim Fingerhakeln (`finger-pull/crew.js`) | Glatze, Schnauzer, beide Hände am Schild. Denkt ans Geschäft. Beim Dosenstechen macht er seine Runde (`can-stab/visitors.js`), mit Schlüsselbund und Hand über den Augen, und tut so, als ginge er: Dann schaut der Schnauzer noch aus der Plane. Fliegt jemand über den Tisch, rettet er sein Bier und sonst nichts. Wer beim Hakeln einschläft, bekommt die Kuhglocke. |
| **Die 3 Cheeses** | Unter dem Kettenkarussell (`stations/rideView.js`) | Das Streichquartett der Molkerei, einer hat abgesagt. Sie spielen Balalaika auf Käseecken: drei Ecken hat so etwas auch, und die Löcher sind schon drin. Fährt das Karussell rückwärts, spielen sie rückwärts und wissen nicht warum. Beim Gruppenfoto ruft der Fotograf *Say cheese!*, und sie kommen: *Yes?* Darauf haben sie den ganzen Abend gewartet. |
| **Die Feuerwehr** | Fingerhakeln (`finger-pull/crew.js`) | Zwei Mann, ein langer und ein runder, mit den Helmen ihrer Großväter. Fangen den Sieger auf. Einer von beiden schläft immer im Stehen. Im Ziel des Volksfestlaufs leisten sie Erste Hilfe (`fair-run/finish.js`): eine Mass, durch den Trichter, langsam. Den Messinghelm haben sie auch von der Seite auf. |
| **Die erste Reihe** | Vor der Bühne und vor der Jury, von hinten (`tent/firstRow.js`) | Zwölf Originale, jedes mit eigenem Rücken und einer Macke: Gust mit dem Gamsbart setzt die Mass an, Lena wiegt sich, der kleine Blasi hat einen Propeller auf der Kappe und statt der Mass ein Windrad, der Metzger kratzt sich, auf Ignaz' Hut nisten zwei Spatzen, die Tante (frisch blondiert, leider lila) muss der Nachbarin etwas erzählen, der Kommandant nickt mit dem Helm, der Torwart mit der Elf raucht, Erna trägt noch die Lockenwickler. Dazu Hochwürden, der Vokuhila, die Hopfenkönigin, die mit dem Taschentuch winkt, und die Oma mit der Stricknadel im Dutt. Am Volksfest sind sie alle unterwegs und zum ersten Mal von der Seite zu sehen (`shared/fair/guests.js`, `athlete/villageSides.js`): am Fass, Arm in Arm, im Staub, vor dem Weizenstand und hinter dem Ziel. Nur der kleine Blasi fehlt, der sollte längst im Bett sein. |
| **Das ferne Volk** | Hinten im Dunkeln (`tent/farCrowd.js`) | Klein, aber mit Hut, Schnauzer oder Dutt. Schunkelt bankweise gegeneinander. |
| **Burgl** | Gegnerin beim Dosenstechen (`can-stab/burgl.js`), sonst am Steuer (`youth.js`) | Von der Landjugend. Ihr gehört der grüne Bulldog. Heu im Haar, Gummistiefel, in einem davon wohnt ein Frosch. |
| **Vitus** | Am Feuer; am Steuer, wenn Burgl trinkt | Auch Landjugend, und zwar länger, als er zugibt. Vereinsmütze verkehrt herum. |
| **Korbi** | Dosenstechen | Nimmt sich nichts von der Palette: Er hat immer eine Dose dabei. |
| **Der im Stroh** | Auf dem Anhänger | Man sieht nur die Gummistiefel. Er liegt da seit Donnerstag. Kommt der Wirt, sind auch die Stiefel weg. |
| **Svetlana**, die Richterin | Jury; auf ihrem Balkon, wenn der Flori ausgewählt ist; auf dem Podest, wenn er gewinnt (`SVETLANA_LOOK` in `athlete/looks.js`) | In Floris Fanclub ist sie kein Mitglied, sie ist die Kassiererin. Ein Kuss kostet zwei Mark, und sie schreibt ihn auf. |
| **Hinnerk, Lan, Giorgi, Astrid, Herr Tanaka** | Tisch vier (`table-four/guests.js`) | Fahrgäste aus dem Bus von 1962. Hinnerk ist Bruchmeister und lüpft den Zylinder, Lan zählt nach, wer nicht bezahlt hat, Giorgi stellt sein Horn nie ab, Astrid kennt noch sieben Strophen, Herr Tanaka prüft das Holz und füttert Opa mit Hering. Wer sich dazusetzt, wird begrüßt, aber gemustert wird er auch: Der Hut vom Girgl und der Zylinder von Hinnerk sind derselbe, und einer davon behauptet, er war zuerst da. Der Alois hat mit jedem ein Wort über den Bus. Was sie von einem Kuss halten, einem Furz oder einem Jodler, sagen sie höflich, und beim Jodeln machen sie mit, jeder eine Silbe. Jeder hat einen Brauch, und keiner ist böse, wenn man ihn verpasst: Hinnerk trauert um seinen Rock, Lan fragt nach der Nase, Giorgi lobt das Hemd, Astrid saß hier drüben, Herr Tanaka sagt nichts. |
| **Dieter**, der Richter | Jury, beim Fingerhakeln unter dem Tisch (`finger-pull/effects.js`), beim Kronkorkenschnippen an der Tischecke (`bottle-caps/trickViews.js`), beim Dosenstechen hinter dem Strohballen (`can-stab/trickViews.js`), beim Volksfestlauf am Weizenstand (`fair-run/trickViews.js`), beim Zuprosten hinter der Bank (`table-four/trickViews.js`) | Kennt die Stammgäste und jeden Tisch von unten. Trinkt, was herumsteht. Hat einen Hacklstecken mit Abzeichen, alle von Brauereien, und zieht damit Bierdeckel zurecht. Danach pfeift er. Hinter dem Zelt steht er Schmiere, auf zwei Fingern, und wenn der Wirt kommt, gehört jede Dose ihm. Seinen Platz am Weizenstand hält er mit einem Handtuch frei, auf dem sein Name steht. An Tisch vier kommt er, sobald er „Horn“ hört, und bringt den Strohhalm gleich mit. |
| **Clara**, die Richterin | Jury; im Ziel des Volksfestlaufs (`fair-run/village.js`); auf der Ehrentribüne; auf dem Gruppenfoto (`CLARA_LOOK`) | Die Sportliche: roter Pferdeschwanz, Schweißband, grüne Vereinsjacke, Pfeife. Hat von jedem die Zeit, auf Hundertstel, und noch nie hat jemand danach gefragt. |
| **Die Budenleute** | Hinter den Theken am Volksfest (`SHOWPEOPLE` in `shared/fair/guests.js`) | Kommen mit dem Fest und bleiben an ihrem Platz. Darum verkauft niemand gebrannte Mandeln und liegt gleichzeitig im Weg. |
| **Waldis Herrchen** | Volksfestlauf, immer am anderen Ende der Leine | Glatze, dicke Brille. Zieht. |
| **Jemand im Häusl** | Pause (`inn/callers.js`) | Zwei Augen im Herz. Man erfährt nie, wer es ist. |
| **Die Bedienung** | Eröffnung, Trichtersaufen, Maßkrugstemmen (`tent/Waitress.js`), im Training mit Besen | Beim Maßkrugstemmen schenkt sie auf der Bühne nach, also fehlt sie an den Tischen. |
| **Die Blechschädel** | Eröffnung, Disziplinen, Siegerehrung (`tent/BrassBand.js`) | Spielen wirklich, was man hört. |
| **Der Schläfer** | Eröffnung, Disziplinen | Sitzt der Bühne am nächsten. Hebt beim Prosit den Krug, ohne aufzuwachen. |
| **Opa** | Am Stammtisch beim Kronkorkenschnippen (`bottle-caps/things.js`) | Schläft mit dem Kopf auf der Tischplatte, ein Arm liegt im Weg. Hausregel 40 gilt ihm: *Let grandpa sleep.* Wer ihn trifft, muss flüstern. An Tisch vier sitzt er mit dem Sprachführer von 1954 am Ende der Bank, schunkelt im Schlaf mit liest im Schlaf daraus vor und macht nur auf, wenn jemand etwas Falsches sagt, und zwar ein Auge (*Wrong page!*). Beim Dosenstechen sucht er das Klo und kommt in der falschen Richtung heraus. Am Vormittag ist er der Trainer (`tent/grandpa.js`): Meister von 1958, Trillerpfeife im Mund, die beim Ausatmen pfeift, Stoppuhr in der Hand. Er schläft auch dann, aber was er im Schlaf murmelt, stimmt. |
| **Die strickende Oma** | Eröffnung, Disziplinen | In der Eröffnung wird der Schal immer länger. |
| **Fußbad, Gamsbart, Kind mit Ballon** | Eröffnung (`tent/regulars.js`) | Das Kind trinkt Limo. Kinder trinken bei uns immer Limo. |
| **Der im Bottich** | Eröffnung (`ui/opening/oddities.js`) | Hut und Schnorchel. Taucht nach dem Anstich auf und bekommt ab, was aus Sepps Krug überläuft. |

### Tiere

| Wer | Wo | Eigenart |
| :--- | :--- | :--- |
| **Waldi**, der Dackel | Eröffnung und Disziplinen, unterm Tisch; beim Maßkrugstemmen und beim Fingerhakeln auch auf der Bühne (dort holt er die Breze); an Tisch vier lupft er das Tischtuch, sobald die Musik spielt; vor der Jury zieht er als Letzter an unserem Tau; bei der Siegerehrung liegt er unter dem Tisch mit dem Freibier | Ist wegen der Wurst da. In der Eröffnung liegt er trotz Hundeverbot im Zelt und jault am Ende jeder Strophe. |
| **Das Huhn** | Am Morgen danach soll es krähen: *Cock-a... doodle... whatever.* Sonst auf dem Tisch der Disziplinen (`tent/tableLife.js`); beim Kronkorkenschnippen auch auf dem Stammtisch, mit Vorfahrt; in der Musikbox, mit Kopfhörern; bei der Siegerehrung auf der Dauerwelle der Tante; im Ziel des Volksfestlaufs auf dem Bogen, extra vom Kirchturm heruntergekommen | Geht auf und ab, pickt, flattert bei Lärm, bleibt bei Spannung stehen. Auf dem Anhänger brütet es im Stroh und fliegt auf, wenn der Bulldog hupt. Für Flori und Zenzis Gertrud trägt es Kronkorken bis ans Ende der Welt, oder wenigstens zum nächsten Dreier. |
| **Karl**, der Goldfisch | Trichter (`chug-siphon/karl.js`) | Zieht um, bevor es eng wird, und gibt damit das Zeichen zum Endspurt. Es wurde noch nie ein Karl verschluckt. |
| **Die Schnecke** | Maßkrugstemmen (`mass-lift/scene.js`) | Tritt gegen den Weltrekord an. |
| **Die Kuh** | Eröffnung, hinter dem Zelt, und im Training ganz (`tent/cow.js`) | Hat bezahlt. Beim Dosenstechen steht sie neben dem Anhänger und muht, wenn alle auf die Hupe warten. Wer ihr ein Bussi schickt, zu dem stellt sie sich auf den Anhänger, mit Blumenkranz, und holt sich ihres ab. Bei der Eröffnung sieht man, was vorne ist, hinter dem Zelt den Rest. Am Vormittag ist sie die Jury: Sie kaut, muht je nach Leistung, trägt bei einer sehr guten Blumen, und bei einer schlechten dreht sie sich um. |
| **Das Eichhörnchen** | Startbild und Balken des Titelbilds (`ui/company.js`) | Es ist die Firma: Albhörnchen. Knabbert an einer Eichel und mischt sich nicht ein. |
| **Die Katze** | auf der Ergebnistafel; nach der letzten Disziplin darunter (`ui/coveredSlate.js`) | Schläft. Nur wenn der Wirt ein Tischtuch über den Endstand hängt (*Nobody looks under it*), wird sie wach. Danach weiß sie, wer gewonnen hat, und nimmt Wurst. |
| **Die Fliege** | Titelbild, Gästebuch, Regelkarte, Frau Hubers Brot, Tisch vier (`table-four/fly.js`), die Tafel des Wirts; aus der Nähe `inn/fly.js` | Auf dem Titelbild hat sie einen Schwimmreifen. An Tisch vier sieht man sie zum ersten Mal aus der Nähe: Sie prüft die Bierdeckel, wäscht sich die Hände, und wenn es laut wird, setzt sie sich auf Opas Nase. Dort verscheucht sie keiner. Beim Kurzen Fest hat sie ein Amt: Wo sie sich hinsetzt, das wird gespielt. |
| **Die Wespe** | In der Dose beim Dosenstechen (`can-stab/wasp.js`) | Bei jedem Bier ist eine. Sie hat einen Schwimmring dabei und ist damit die einzige Tankuhr im Dorf, die stechen kann. Ist die Dose voll, taucht sie mit Schnorchel. Bis die Dose platt ist, sitzt sie längst auf der nächsten. Niemand hat je eine Wespe verschluckt. |
| **Zwei Spatzen** | Balken des Zelts | Fliegen auf, wenn es laut wird. |
| **Kuckuck und Wolpertinger** | Uhr und Pfosten | Der eine verspottet Fehlschläge, der andere schaut zu. Hinter dem Zelt sieht man ab und zu seinen Schatten hüpfen, und beim Dosenstechen kommt er heraus: der Schatten ein Riese, er selbst so groß wie ein Brotlaib. |
| **Gustl**, die Ziege | bei Liesl | Frisst Lose und Formulare. |

**Namen** bekommt jemand erst, wenn ein Witz einen braucht. Huhn, Kuh und Katze kommen bisher ohne aus.

---

## 6. Laufende Witze

Ein laufender Witz wird **weitergedreht, nicht wiederholt**: Jede neue Stelle erzählt ein Stück mehr oder zeigt die Folge.

| Thema | Bisher | Regel |
| :--- | :--- | :--- |
| **Das Gebiss** | Schwimmt im Titelbier, wird per Durchsage und Aushang gesucht, soll am Festbüro abgegeben werden, hat laut Hausregel ein eigenes Glas. Beim Kronkorkenschnippen steht es auf dem Stammtisch und beißt zu, an Tisch vier schwimmt es in seinem eigenen Glas. Auf dem Gruppenfoto lächelt es aus einer Maß in der ersten Reihe. Durch das Festheft zieht sich eine Bleistiftschrift ohne S: *haf anybody feen them?* Auf der letzten Seite kann sie wieder schreiben | Der Besitzer wird nie gezeigt. |
| **Seine Maß** | In der Eröffnung trinkt sie ihm leer, auf dem Titelbild hat sie eine eigene, und den Schaum noch auf der Lippe | Er bekommt immer eine neue. Er lernt nichts daraus. |
| **Das Klo** | Schild „WC 2 KM“, besetztes Häusl, gesuchter Schlüssel. Beim Volksfestlauf steht das Schild viermal am Weg und auf der Wiese alle paar Meter wieder, und es sind immer 2 KM. Über dem Weg hängen Zettel, die trösten sollen: *Halfway*, *Not yet* und kurz vor dem Ziel *Still 2 km*. Wer hinrennt, sieht zwei Augen im Herzen der Tür: *Occupied!*, und zwar seit vier Uhr. Beim letzten Tanz steht es neben dem Riesenrad, und die Tür geht zum ersten Mal von innen auf: *Over? Already?* | Es ist immer weit weg oder besetzt. |
| **Die Kuh** | Schaut ins Zelt, darf 60 Liter, verkauft wird eine mit wenig Milch, nimmt Beschwerden entgegen. Am Morgen danach trägt sie den Hut des Zeremonienmeisters und sagt nichts dazu | Sie wird behandelt wie jeder andere Gast. |
| **Verbotsschilder** | Unter dem Hundeverbot liegt der Dackel, unter „Own drinks forbidden“ steht die Kiste mit den eigenen Getränken, unter „No cans!“ die Palette mit den Dosen. Schaut der Wirt, ist sie ein gedeckter Tisch mit Blumen | Was verboten ist, passiert direkt darunter. Niemand zeigt darauf. |
| **Der Bus** | Haltestelle mit „Next bus: 1962“, er kommt und hält nicht, der letzte fuhr 1987. Fünf sind trotzdem ausgestiegen und sitzen seitdem an Tisch vier. Beim letzten Tanz laufen sie ihm mit den Koffern nach. Beim Volksfestlauf steht die Haltestelle am Weg, und er überholt jeden. Der Alois fragt trotzdem: *Is it coming?* und danach: *Next time.* | Er hält nie. Mit einer Ausnahme: Gewinnt der Alois, hält er direkt hinter dem Podest, mit offener Tür. Und der Alois hat keine Zeit. Mitgefahren ist aus dem Dorf also immer noch keiner. |
| **Die Feuerwehr** | Braucht ihren Schlauch zurück (er hängt am Trichter), ist bereit, kann aber schlecht stehen, und schläft beim Fingerhakeln im Dienst | Beim Volksfestlauf liegt endlich ein Schlauch da, quer über den Weg und undicht. Hinter dem Ziel deckt sie alle zu. Es brennt nie. Nur aus Xaver und Resi, und da reißen sie bloß die Hände hoch: Der Schlauch hängt ja am Trichter. |
| **Das Licht am Bulldog** | Der Besitzer wird seit Anfang an ausgerufen: Das Licht brennt, der Pflug auch. Beim Dosenstechen sieht man den Bulldog endlich, und nach der letzten Dose geht das Licht aus | Die Batterie ist jeden Abend wieder voll. Niemand fragt, warum. |
| **Das Echo** | Heute früh ist es an der Schänke abgegeben worden. Beim Dosenstechen wohnt es im Silo und antwortet auf jeden Rülpser. Wer jodelt, dem antwortet es hinter dem anderen. Bei der Siegerehrung ruft es die Namen nach, von beiden Enden des Tals; beim ersten fragt es noch: *Who?* | Es kommt immer zweimal zurück, beim zweiten Mal leiser. |
| **Die rote Laterne** | Hing einmal am letzten Wagen. Wer Letzter ist, hat sie neben der Tafel in der Hand, und bei der Siegerehrung bekommt er sie von Frau Huber: *Bring it back next year* | Sie brennt wirklich. |
| **Was im Anmeldebuch steht** | Jeder hat hingeschrieben, warum er mitmacht (`athlete/stories.js`), und wer gewinnt, bekommt es: auf dem Podest, vor allen Leuten, mit Stempel von Frau Huber (`ui/prizegiving/wishes/`). Dabei kommt heraus, dass der Stuhl vom Sepp reden kann, dass das Dorf Xavers Zähne noch nie im Einsatz gesehen hat und dass unter Mitzis Schnee einer auf den Lift wartet | Es geht immer in Erfüllung, und nie ganz so, wie es gemeint war. |
| **Das Gruppenfoto** | Alle, die dabei waren, von vorn, und in den Lücken wer gerade in der Nähe stand (`ui/prizegiving/groupPhoto.js`). Einer hat immer die Augen zu, einer von der Feuerwehr schläft. Ein Frosch ist nicht eingeladen. Danach steht es auf der Staffelei, und bis zum nächsten Fest im Festbüro im Regal | Es ist sofort braun. |
| **Seine Maß** | In der Eröffnung trinkt sie ihm die Maß weg. Beim letzten Tanz stellt er sie freiwillig ab, zum ersten Mal seit vier Uhr, und zwar auf den Platz des Siegers | Er bekommt sie nie zurück. Die Kuh hat den ganzen Abend darauf gewartet. |
| **Unter dem Tuch** | Die drei Besten stehen schon auf dem Podest, unter Tischtüchern. Man sieht niemanden, aber ein Stuhl bleibt ein Stuhl und zehn Krüge bleiben zehn Krüge (`ui/prizegiving/covers.js`) | Geraten wird laut, verraten wird nichts. |
| **Die Tuba** | Hat immer recht, ist bewohnt | Wer darin wohnt, bleibt offen. Man sieht nur die Augen, und wenn es tröpfelt, einen Schirm. An Tisch vier grüßt sie das Trinkhorn von Giorgi. Sie hält es für einen Kollegen. Wenn die Kapelle heimgeht, bleibt sie sitzen, denn da wohnt ja jemand. Irgendwann geht auch dort das Licht aus. |
| **Wo man es sonst noch kann** | Die Geranien vom Wirt (*Do not touch*, sie wachsen davon), die Tuba, der Kühler vom Bulldog (er kocht sowieso), das Feuer der Feuerwehr (*0 fires since 3 PM*) | Man sieht nur den Hut oder die Frisur, bei Männern wie bei Frauen. Nichts geht kaputt, alles hat etwas davon. |
| **Der Mähdrescher** | Laut Durchsage hat jemand den Mähdrescher im Biergarten geparkt, in der Hecke. Beim Volksfestlauf sieht man ihn: Der Motor läuft noch | Niemand holt ihn heraus. |
| **Das Himbeerkracherl** | Steht am Kindertag in jedem Krug und hat trotzdem einen Schaum. Der Wirt: *Pop for all! Dieter is crying.* Der Dieter trinkt es, und es schmeckt ihm | Es ist rot, und es ist Schaum darauf. Niemand fragt, wie das geht. |
| **Gleich wieder da** | Wer am Volksfest eine Bude zusperrt, hängt einen Zettel hin: *Back in 5 min.* | Der Zettel hängt, bis die Station gebaut ist; zur Zeit hängt keiner. |
| **Die Gans** | Kommt einem beim Volksfestlauf entgegen und wohnt am Misthaufen. Wer dort Strafrunden dreht, dreht sie mit ihr | Sie hat Vorfahrt, und am Ende ist sie zufrieden. |
| **Miss Milk** | Drei im Finale, alle verwandt. Sie stehen auf einem Siegertreppchen, Gold in der Mitte, und muhen, wenn man vorbeiläuft. Die in der Mitte ist verliebt und lässt für Flori und Zenzi das Finale sausen (*Back soon*) | Jede steht auf ihrem Platz, mit allen vier Beinen. |
| **Das Kettenkarussell** | Auf dem Zaun steht *Splash zone*, dahinter stehen alle und schauen mit offenem Mund hinauf. Der Mann am Hebel hat den Rückwärtsgang gefunden, und die Musik fährt mit. Die Balalaikas kommen von den *3 Cheeses* auf dem Wagen daneben | Unten hängen alle beieinander ein und schunkeln, und jeder hat einen Schirm dabei. Auf dem Kirchturm ist der Wetterhahn eine Henne. |
| **Das Gras hinter dem Ziel** | Da liegen alle, die schon da sind, unter karierten Tischdecken aus dem Festzelt. Die Feuerwehr bringt sie mit der Schubkarre. Am Morgen danach liegen sie immer noch da, auch wenn der Lauf gar nicht auf dem Programm stand, und keiner weiß, warum. Wer über zwei Promille hat, kommt auch zur Siegerehrung mit der Schubkarre | Auf jeder Decke ist noch der Ring von einem Masskrug. Alle atmen. |
| **Der halbe Meter** | Die Wurst ist einen halben Meter lang, die Semmel nicht. Der Koch hält das andere Ende mit der Gabel | Der Koch kennt nur die lange: Wer sich nicht entscheidet, bekommt sie. |
| **Bestechlich** | Beim Hochfahren heißt es: *3 judges: bribed.* Darum lost beim Kurzen Fest die Fliege aus: *She is honest.* Fragt man sie noch einmal, ist sie beleidigt. Bei der Siegerehrung sitzt die Jury auf der Ehrentribüne, jeder mit einem Schinken vor sich (`ui/prizegiving/tribune.js`). Vor dem vierten Platz steht ein leerer Teller, und daneben sitzt die Fliege. Ist die Fahne oben, gibt es Noten: Der Dieter gibt immer eine Zehn | Bestochen ist jeder, nur sie nicht. Sie weiß nichts davon. |
| **Der Bürgermeister** | Darf nicht gefüttert werden, muss kehren. Beim letzten Tanz kehrt er das Konfetti weg | Er kommt nie selbst ins Bild. Sein Besen reicht dafür bis zum anderen Ende. |
| **Das Unterdorf** | Hält seit vier Uhr das Tau fest, obwohl das Tauziehen vorbei ist | Es lässt nicht los. Lange hörte man nur von ihm, jetzt steht es vor der Jury und zieht. Beim Fingerhakeln schickt es seinen Schmied, der nur den kleinen Finger nimmt. Beim Volksfestlauf liegt das Tau quer über den Weg, und am Hau den Lukas steht der Schmied. Wer die Glocke gar nicht trifft, dem hilft er, mit einem Finger. Bei der Siegerehrung hat es das andere Ende vom Fahnenseil. Es lässt auch da nicht los und hängt seitdem an der Fahne. |

---

## 7. Sprache

### So klingt das Dorf

Erste Zeile sachlich, zweite Zeile kippt. Trocken, kurz, ohne Erklärung.

| Gut | Schlecht | Warum |
| :--- | :--- | :--- |
| LITTLE MAXI WANTS TO BE PICKED UP. / LITTLE MAXI IS 43. | FUNNY MAXI IS LOST AGAIN, LOL! | Die Durchsage weiß nicht, dass sie komisch ist. |
| THE COW AT THE BACK ENTRANCE HAS PAID. / PLEASE LET HER IN. | THERE IS A CRAZY COW IN THE TENT! | „Verrückt“ sagt im Dorf keiner. |
| WHO SPILLS, LICKS. | PLEASE TRY NOT TO SPILL YOUR BEER. | Hausregeln bitten nicht. |

### Wer wie redet

| Stimme | Tonfall | Steht in |
| :--- | :--- | :--- |
| Lautsprecher | amtlich, höflich, zwei Zeilen | `ANNOUNCEMENTS`, `inn/announcements.js` |
| Frau Huber | Befehle und Seufzer, immer passend zur Geschichte der Figur | `REMARKS`, `inn/clerk.js` |
| Wirt, Häusl | eine Frage oder ein Vorwurf | `says` und `FROM_THE_HOUSE`, `core/App.js` |
| Zwischenrufer | ungeduldig, mit den eigenen Sorgen beschäftigt; am Vormittag ist es die Bedienung, und es geht um den Boden | `HECKLES`, `tent/heckles.js`; `EARLY_HECKLES`, `tent/morning.js` |
| Opa als Trainer | im Schlaf, zwei Zeilen: erst der Rat, der wirklich hilft, dann der Nachsatz. Auf dem Auswahlbild prahlt er mit 1958 | `coach.js` jeder Disziplin |
| Hausregel | Verbot mit Nummer | `HOUSE_RULES`, `shared/Overlays.js` |
| Aushang | Kleinanzeige mit Bild | `POSTERS`, `tent/tableLife.js` |
| Lieblingstrunk | Etikett: was es ist, und warum man es lieber nicht wissen will | `about`, `athlete/drinks/` |
| Jury | siehe [Jury](./bierfest-games-judges.md) | `LINES`, `shared/judges/lines.js` |

### Deutsch oder Englisch?

*   **Englisch** ist alles, was man verstehen muss: Regeln, Knöpfe, Ergebnisse, Durchsagen.
*   **Bairisch oder deutsch** ist, was man auch ohne Übersetzung fühlt: Anzählen (*Oans, zwoa, drei*), Trinksprüche, Lieder, Lebkuchenherzen, der Stempel (*DABEI*), Bandname, Dieters Ausrufe, Laute, die Namen der Getränke (erklärt wird auf Englisch).
*   Gemischt wird nur mit Wörtern, die jeder kennt (*Have a Mass!*).

### Knöpfe sind keine Bühne

Der Witz steht in der Überschrift oder daneben. Auf dem Knopf steht, was passiert: über `RESUME` darf `PEE BREAK` stehen, aber `RESUME` bleibt `RESUME`.

### Platz

`tests/inn.test.mjs` und `tests/drinks.test.mjs` messen jede Zeile. Zum Schreiben reichen diese Richtwerte:

| Text | Höchstens etwa |
| :--- | :--- |
| Durchsage | 2 Zeilen zu 45 Zeichen |
| Frau Huber | 44 Zeichen |
| Zwischenruf | 21 Zeichen |
| Hausregel | 2 Zeilen zu 20 Zeichen |
| Aushang | Titel und 2 Zeilen zu 9 Zeichen |
| Lieblingstrunk | 2 Zeilen zu 27 Zeichen |
| Opas Rat | 2 Zeilen zu 22 Zeichen |
| Jury | 14 Zeichen, sonst klein auf 2 Zeilen |

M, N und W sind breiter als der Rest.

### Grenzen

*   Gelacht wird über Eitelkeit, Sturheit und Durst, nicht über Herkunft, Körper, Geschlecht oder Glauben.
*   **Tieren passiert nichts.** Sie sind meistens klüger als die Leute.
*   Wer umfällt, ist in der nächsten Runde wieder dabei.
*   **Trinken muss niemand.** Weitergehen kostet einen Tipp und keinen Spruch. Kinder kommen hinter dem Zelt nicht vor.
*   Keine echten Marken, Parteien, Vereine oder Personen.
*   Girgls Ruß bleibt bei Flecken, nie ein geschwärztes Gesicht. Ein einzelner gerade ausgestreckter Arm kommt nur vor, wenn er etwas hält, etwa einen Maßkrug.

---

## 8. Bild, Licht, Bewegung

*   **Alles steht auf etwas.** Tische haben Beine, Leute haben Schuhe, Möbel folgen den Bodendielen.
*   **Was näher ist, verdeckt.** Pfosten kommen zuletzt, wer durchs Zelt geht, geht hinter ihnen vorbei.
*   **Wer in derselben Reihe steht, ist gleich groß.**
*   **Nichts wird abgeschnitten.** Köpfe, Hüte und Schilder sind ganz im Bild, oder man lässt sie weg.
*   **Was getragen wird, bewegt sich mit.** Medaille, Krug, Hut und Blume hängen an der Figur.
*   **Wenige, gezeichnete Phasen und ganze Pixel.** Macken laufen mit zwölf Bildern pro Sekunde, die Fahrgeschäfte mit acht. Weiches Gleiten sieht nicht nach Atari ST aus.
*   **Niemand steht ganz still**, aber jeder hat seinen eigenen, langsamen Takt.
*   **Licht ist ein Palettenwechsel**, kein durchsichtiger Schleier, und Schatten sind Punkte ([Pixel-Art 1.3 und 1.4](./bierfest-games-pixel-art-specifications.md#13-raster-statt-durchsichtigkeit)).
*   **Jeden Ort etwas schöner hinterlassen, als man ihn vorgefunden hat:** die [Pfadfinder-Regel](./bierfest-games-programming-conventions.md#1-the-scout-rule-pfadfinder-regel).
*   **Regie führt das Licht.** Erst die Bühne, dann der Saal: Wer die Szene hat, steht am hellsten. Beim Trommelwirbel ist es Nacht bis auf das Fass, nach dem Anstich gehen alle Lampen an.
*   **Das Publikum spielt mit:** Es klatscht zum Einmarsch, hält beim Trommelwirbel die Luft an, schlägt beim Fehlschlag die Hände vors Gesicht, wirft beim Anstich die Hüte und hakt sich dann zum Schunkeln unter. Wer aufsteht, prostet, trinkt, hat Schaum auf der Lippe und setzt sich wieder.
*   **Bier ist flüssiges Gold:** sattes Gelb, helle Kante, weißer Schaum. Nie blass.

Farben der Materialien (9 Bit):

| Material | Dunkel | Fläche | Licht |
| :--- | :--- | :--- | :--- |
| Holz | `[2,1,0]` | `[4,2,0]` | `[6,4,1]` |
| Papier | `[5,4,2]` | `[7,7,5]` | – |
| Tinte, roter Stift | – | `[1,1,4]`, `[6,0,0]` | – |
| Grünes Brett | `[0,1,0]` | `[0,3,1]` | `[2,5,2]` |
| Kreide, Gold | – | `[6,6,6]`, `[7,6,1]` | – |

---

## 9. Ton

*   **Stimmen haben keine Worte.** Menschen sind Vokale (`shout()`), der Lautsprecher ist Rauschen und Horn. Was gesagt wird, steht in der Blase.
*   **Dinge klingen nach ihrem Material:** Stempel nach Holz auf Papier, Kreide kratzt, Bretter klopfen.
*   **Kolorit ist leiser als das Spiel.** Ein Zwischenruf darf nie ein Signal überdecken, auf das man reagieren muss. Neue Geräusche kommen in `tests/e2e/audio.mjs`.
*   **Jeder Tipp ist ein Klatscher**, sobald das Dorf klatscht (`ui/prizegiving/Applause.js`): Je mehr Hände, desto mehr Leute, und am Ende fliegen die Hüte. Klatschen beendet nie etwas.
*   **Vor Gold hält das Dorf den Atem an.** Dann steht alles: Riesenrad, Huhn, sogar der Tropfen unterm Tisch. Wer da klatscht, bekommt ein *Pssst!* Das gibt es nur an dieser einen Stelle.
*   **Das Zelt schunkelt erst nach dem Anstich**, und nur zu Musik, die man hört.
*   **Lieder** sind gemeinfrei oder selbst geschrieben ([Audio](./bierfest-games-sponsors-audio.md#5-the-tunes-and-their-rights)).

---

## 10. Dosierung

Viel ist nur dort gut, wo man Zeit zum Schauen hat.

| Moment | Wie viel | Umgesetzt |
| :--- | :--- | :--- |
| Titel, Anmeldung, Tafel, Pause | **viel**: lesen, entdecken, lachen | Durchsagen, Frau Huber, Katze, Häusl |
| Hinter dem Zelt | **viel**, aber die Tafel hat den ruhigen Platz | Schatten, Kuh, Musik von drinnen. Während getrunken wird, steht nur einer im Mittelpunkt |
| Regelkarte | **ein** Zettel, denn hier lernt man | Hausregel mit Fliege |
| Zelt, solange oben nichts los ist | **mittel**, links an den Tischen | Sepp und Resi spielen Karten, und Leni verrät ihr von hinten, was er hat. Alois beißt in Hansis Breze, legt sie zurück und pfeift (`tent/tableHabits.js`). Sobald es etwas zu klatschen gibt, liegt beides da und wartet; beim Luftanhalten bleibt die Karte in der Luft |
| Macke, Anzählen | **mittel**: Alle schauen auf die Figur | Zwischenrufe, frühestens nach 1,2 s, dann alle 5,5 bis 8,5 s |
| Spiel | **wenig**: nur, was hinten oder unten ist | Huhn, Schläfer, Schuhe. Zwischenrufe nur im Leerlauf |
| Höchste Spannung | **nichts** | Bei `hush`, `breath` und `gasp` bleibt sogar das Huhn stehen |
| Treffer, Trick, Missgeschick | **alle auf einmal** | `tent.react()`: Spatzen fliegen auf, Waldi verschwindet, das Huhn flattert oder fällt um |

*   **Eine Pointe zur Zeit.** In den Disziplinen ruft immer nur einer, und nie laufen zwei Durchsagen zugleich.
*   **Ein Bild, ein Star.** Alles andere ist kleiner, dunkler oder langsamer.
*   **Niemand ist zweimal da.** Wer auf der Bühne steht, fehlt an den Tischen (`tent.absent`).
*   **Schmale Schirme zuerst.** In 4:3 muss das Zelt schon leben. Breite Schirme zeigen mehr davon, aber nie etwas, das man wissen muss.
*   **Knöpfe bleiben frei.** Aushänge weichen den Fässern A und B aus (`placesIn()`).
*   **Was sich nie ändert, wird einmal gemalt** (`piece()`, `painted()`).

---

## 11. Rezept für eine neue Disziplin

1.  **Ort im Dorf** wählen, möglichst einen, der schon erwähnt wurde.
2.  **Ein Gegenstand als Anzeige**, wie die Weißwurst für die Kraft. Kein nackter Balken.
3.  **Ein Bewohner als Mitspieler**, der nebenbei etwas anzeigt, wie Karl oder die Schnecke.
4.  **Störer** sind Leute oder Tiere aus Abschnitt 5, für alle zur selben Zeit und vorher angekündigt.
5.  **Was macht der Alkohol?** Welche von Kraft, Ausdauer, Balance und Technik gefragt sind ([Promille](./bierfest-games-disciplines.md#3-promille-und-lieblingstrunk)).
6.  **Einen laufenden Witz weiterdrehen.**
7.  **Acht Tricks** mit eigenem Bild und Geräusch ([Tricks](./ADDING_A_DISCIPLINE.md#7-tricks)).
8.  **Reaktionen des Zelts** verteilen: Wann klatschen sie, wann halten sie die Luft an?
9.  **Texte:** ein bis zwei Durchsagen, Zwischenrufe und eine Hausregel, die nur wegen dieser Disziplin nötig wurden.

### Prüfliste

- [ ] Die sechs Fragen aus Abschnitt 3 sind beantwortet.
- [ ] Kein Kasten, Balken oder Knopf ohne Material aus Abschnitt 4.
- [ ] Mindestens ein bekannter Bewohner und ein weitergedrehter Witz.
- [ ] Das Zelt reagiert auf Gelingen, Missgeschick und Spannung.
- [ ] In 4:3 (1000 × 800) und breit (1600 × 640) angesehen: nichts abgeschnitten, nichts hinter den Knöpfen.
- [ ] Einmal ohne Ton und einmal ohne Lesen gespielt.
- [ ] Neue Texte in `tests/inn.test.mjs`, neue Geräusche in `tests/e2e/audio.mjs`.
- [ ] Neue Bewohner, Orte und laufende Witze hier eingetragen.
- [ ] Eine Doppelseite im Festheft: links eine Geschichte, rechts wie es geht ([Abschnitt 14](#14-das-festheft)).
- [ ] Pfadfinder-Runde gemacht: Etwas, das nicht zur Disziplin gehört, ist jetzt schöner als vorher.

---

## 12. Noch nicht aus einem Guss

Hier landet, was jemand im Vorbeigehen gesehen, aber nicht gleich erledigt hat ([Pfadfinder-Regel](./bierfest-games-programming-conventions.md#1-the-scout-rule-pfadfinder-regel)). Je Zeile einer Tabelle: wo, was nicht passt, und ein Vorschlag. Stand 31.12.2026: Die Prüfung aus [Abschnitt 13](#13-prüftabelle-figur-mal-ort) ist abgearbeitet, davor schon die Liste vom 27.12., zuletzt das Licht, die erste Reihe, die Gewohnheiten an den Tischen, die Tafel des Wirts und die Hände.

*Zurzeit steht hier nichts.* Der letzte Punkt, die kleinen Köpfe im Anmeldebuch, hat sich beim Hinschauen erledigt: Leni sitzt im Publikum und schreibt sich nicht ein, und die sechzehn, die es tun, sind auseinanderzuhalten.

---

## 13. Prüftabelle Figur mal Ort

Angelegt am 31.12.2026, einmal durch das ganze Spiel, vom Einlass bis zum letzten Tanz. Drei Fragen an jede Zeile: Sieht jemand überall gleich aus? Ist jemand zweimal zugleich da? Kennt jeder Ort wenigstens einen aus dem Dorf?

**v** = von vorn, **s** = von der Seite, **h** = von hinten, **g** = aus der Nähe

| Wer | Eröffnung, Titel | Festbüro, Pause | Bühne im Zelt | Tisch vier, Stammtisch | Hinter dem Zelt | Volksfest | Jury | Siegerehrung |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Die 16 Athleten | s | v | v | v, g | v | s, v | | s, v |
| Zeremonienmeister, Maid | s | | | | | | | s |
| Frau Huber | | g | | | | s | | g |
| Der Wirt | | g | v | | v | s, v | | |
| Die Bedienung | s | | s, v | | v | s | | |
| Opa | | | v | g, v | v | s | | v |
| Die erste Reihe | | | h | h | | s | h | h |
| Die Landjugend | | | h (breit) | | h | | | h |
| Burgl, Vitus | | | | | v | v | | v |
| Die Feuerwehr | | | v | | | s, v | | s, v |
| Clara | | | | | | s | g | s, v |
| Dieter | | | v | v | v | s | g | s, v |
| Svetlana | | v | | | | | g | s, v |
| Der Schmied, das Unterdorf | | | v | | | s | h | s |
| Die Fahrgäste von 1962 | | | | v | | | | s |
| Die Blechschädel | v | | v | v | | s | | v |
| Waldi, das Huhn, die Fliege | s | g | s | s, g | s | s | s | s |

**Befunde und was daraus wurde**

| Wo | Was nicht passte | Jetzt |
| :--- | :--- | :--- |
| Volksfest | Kein Einziger aus der ersten Reihe war da, dafür vierzehn Fremde | Zwölf aus der ersten Reihe, jeder mit seinem Markenzeichen von der Seite. Die Fremden stehen hinter den Theken |
| Volksfest | Dieselbe Frau am Fass und ein paar Schritte weiter im Staub, je nach Abend mehrere im selben Bild | `castOf()` verteilt alle reihum: Auf einem Bildschirm ist niemand doppelt, egal wie breit |
| Wahrsagerbude | *Madame Huber* hatte Lockenwickler | Dutt, Goldbrille, Lila: Das ist Frau Huber |
| Feuerwehr | Von der Seite ohne Helm, und beide mit demselben Kopf; am Löschwagen standen zwei Runde | Helm auf, ein Langer und ein Runder |
| Blechschädel | Am Volksfest in Blau, überall sonst in Rot | Rot |
| Der Schmied, der Wirt | Von der Seite ohne Schürze | Leder und Grün, wie von vorn |
| Alois, Traudl, Hias | Von der Seite ohne den langen Bart, ohne Herztropfen, ohne Strohhalm und Fliege | Nachgezogen |
| Clara | Kam außerhalb der Jury nicht vor | Stoppt im Ziel die Zeit, sitzt auf der Tribüne, steht auf dem Foto. Dafür räumt der Wirt schon ab |
| Das Zelt auf breiten Schirmen | Schon im Handyformat saßen zwei Gäste mehrfach da, auf sehr breiten Schirmen noch mehr, und die Oma strickte am Tisch und stand zugleich in der ersten Reihe | Vierzehn neue Gesichter, jeder Platz hat seinen eigenen Gast |
| Das Unterdorf am Fahnenseil | Hing scheinbar in der Luft | Einer hängt am Seil, einer an seinen Füßen, zwei stehen auf den Brettern und halten ihn |
| Promille auf dem Podest | Stand bei x = 312 fest | Seit dem Umbau der Siegerehrung nicht mehr nötig: Man sieht es am Gang |

Was davon ein Rechner merken kann, merkt `tests/village.test.mjs`: Niemand hat zwei Plätze, niemand ist zweimal im Bild, und wer von vorn ein Markenzeichen hat, hat auch von der Seite eines.

---

## 14. Das Festheft

*The Official Festival Booklet. Approved by Mrs. Huber. Read by nobody.* (`guide/`) Es erklärt das Spiel und ist zugleich die einzige Stelle, an der jemand aus dem Dorf in ganzen Absätzen erzählt. Was darin steht, gilt im ganzen Spiel:

| Seite | Was man seither weiß |
| :--- | :--- |
| Trichter-Exen | Den Trichter gibt es seit einem heißen Tag, an dem jemandem der Schlauch der Feuerwehr einfiel. Nur für fünf Minuten. Seither darf es nicht mehr brennen. Karl kam mit dem Trichter, und alle heißen Karl. Im Winter wohnt er im Feuerwehrhaus, dritter Eimer von links |
| Maßkrugstemmen | Die Schnecke ist beim letzten Fest losgelaufen. Das Dorf hat auf sie gewettet, und auf dich auch. Das Geld ist das von Dieter |
| Tisch vier | In den Koffern unter der Bank sind Geschenke: ein zweiter Zylinder, Hering, eine Rede, ein Hobel. In Lans ist eine Beschwerde, elf Seiten, über den Bus |
| Fingerhakeln | Der Schmied nimmt nur den kleinen Finger, aus Vorsicht. Seit er einmal die ganze Hand genommen hat, steht die Kirche etwas weiter links |
| Kronkorkenschnippen | Opas Arm gehört zur Landschaft. Einmal im Jahr kommt das Vermessungsamt |
| Dosenstechen | Die Stiefel im Stroh liegen dort seit Donnerstag. Niemand fragt, seit welchem |
| Volksfestlauf | Der Schildermaler wurde pro Schild bezahlt, nicht pro Kilometer. Einmal hat er nachgemessen, an einem Sonntag, und da waren es zwei |

**Regeln für jede weitere Seite**

1.  **Links Dorf, rechts Regeln.** Die Geschichte erklärt nichts, und die Regeln erzählen nichts. Wer nur spielen will, liest rechts.
2.  **Trocken.** Das Heft findet nichts davon lustig. Kein Ausrufezeichen in einer Geschichte.
3.  **Es verrät nicht alles.** Wem die Zähne gehören, wie der Bürgermeister aussieht und was der Sieger bekommt, steht nicht darin. Die Seite des Bürgermeisters bleibt leer.
4.  **Wo Platz bleibt, steht eine Anzeige**, wie in jedem Dorfblatt. Es werben die acht Sponsoren, jeder einmal, mit ein bis zwei Sätzen.
5.  **Zahlen nur mit `data-fact`.** `tests/guide.test.mjs` vergleicht sie mit dem Spiel.
6.  **Bilder nur aus dem Spiel** (`tools/guide/motifs.js`), in ganzen Pixeln, ohne weiche Kanten.
7.  **Was nicht auf die Seite passt, wird gekürzt**, nicht kleiner gedruckt.
