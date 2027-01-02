# Detail-Spezifikation: Die Trink-Disziplinen (Minispiele)

Dieses Dokument definiert die spielmechanischen Details, die Eingabesteuerung und die softwareseitige Implementierung der einzelnen Trink-Disziplinen unseres Retro-Partyhits im Stil von *Summer Games* und *World Games*.

## 1. Wie eine Disziplin aufgebaut ist

Jede Disziplin ist ein Ordner unter `js/disciplines/` und eine Zeile in `registry.js`. Ihre `index.js` beschreibt sie (Name, Regeln, Maß, Promille, Rekord, Trainertipps), ihr `Run` spielt einen Auftritt. Regeltafel, Einzählen, Macke, Ergebnis, Jury und Tabellen übernimmt der `DisciplineRunner` für alle gleich.

**Verbindlich ist [`ADDING_A_DISCIPLINE.md`](./ADDING_A_DISCIPLINE.md)**, mit allen Feldern und einem Beispiel zum Abschreiben.

---

## 2. Spezifikation der Disziplinen

> **Fahrplan:** Alle sieben Disziplinen sind spielbar: Trichter-Exen, Masskrug-Stemmen und Fingerhakeln seit `v0.6.0`, dazu mit `v0.7.0` das Kronkorkenschnippen, das Dosenstechen und das Finale, der Volksfestlauf. `v0.8.0` war der Feinschliff: goldene Momente, Lebkuchenherzen, Kreidestriche. Mit `v0.9.0` kam das Zuprosten dazu, an dritter Stelle, mit fünf Bräuchen und den acht Tricks. `v1.0.0` ändert an den Regeln nichts: Neu sind die Siegerehrung danach und das [Festheft](../guide/index.html), das alles erklärt. Was davon an einem Abend gespielt wird, steht auf der [Tafel des Wirts](./bierfest-games-ui-lobby.md).
>
> **Training:** Jede Disziplin lässt sich einzeln üben (Titelbild, `TRAINING` oder Taste `T`): Figur, Pegel (nüchtern, 0,8 ‰, 1,6 ‰) und bei Zuprosten, Fingerhakeln, Kronkorken und Dosenstechen ein Freund sind frei wählbar. Gewertet wird mit denselben Punkten wie am Abend, aber ohne Jury. Weltrekorde zählen nicht, der eigene Bestwert schon. Logik in `js/core/Training.js`, geprüft in `tests/training.test.mjs`.
>
> **Schauplatz und Kolorit** des Finales: [Dorfkolorit, Orte](./bierfest-games-dorfkolorit.md#orte).

Jede Disziplin ist nach dem Prinzip **„Easy to Learn, Hard to Master“** entworfen. Die Steuerung ist auf genau **zwei Tasten** (bzw. Touch-Zonen / Gamepad-Buttons) reduziert, erfordert jedoch präzises Timing, Rhythmusgefühl oder Ausdauer.

### Disziplin 1: „Trichter-Exen“ (Siphon-Sprinting)
*Rhythmus, Geduld und ein Endspurt: Man trinkt ein Lied.*

> **Stand:** spielbar, `js/disciplines/chug-siphon/`. Regeln in `ChugSiphonRun.js`, Lied in `sounds.js`, Tricks in `tricks.js`. Geprüft in `tests/chug.test.mjs`, `tests/tricks.test.mjs` und `tests/balance.test.mjs`.
>
> **Bühne:** Festzelt mit Gästen, Blaskapelle und erster Reihe (`js/shared/tent/Festzelt.js`), angezählt wird „Oans, zwoa, drei, g'suffa!“.

*   **Ziel:** 1,5 Liter in möglichst kurzer Zeit. Gute Läufe dauern 9 bis 10 Sekunden.
*   **Steuerung:** **A** und **B** abwechselnd. Rot heißt schlucken (`WAIT`), Grün heißt tippen. Zu früh oder die falsche Seite: Husten, 1,25 s Pause.
*   **Das Lied gibt den Takt:** Jeder Schluck spielt den nächsten Ton von *Trink, trink, Brüderlein trink* und dauert so lange wie dieser Ton. Lange Töne sind große Schlucke. Wer das Lied im Kopf mitsingt, kennt den Rhythmus. Die Leiste unter der Schluckbahn zeigt die Zeile, ein Huster wirft sie an ihren Anfang zurück.
*   **Der Fluss:** Schluck für Schluck im Grünen läuft das Bier besser (`combo`, bis 14). Zu spät getippt ist kein Fehler, aber der Fluss ist weg. Hier steckt der Unterschied zwischen gut und meisterhaft.
*   **Zwei Luftblasen** bei 36 % und 62 %, für alle an derselben Stelle: länger warten, dafür ein großer Schluck.
*   **Der Endspurt:** Bei den letzten 15 % springt **Karl** aus dem Trichter. Ab dann gibt es kein Rot mehr, nur noch A, B, A, B, so schnell es geht. Zweimal dieselbe Seite macht einen Schluckauf (0,35 s), aber keinen Fehler.
*   **Wertung:** `10.0` bis 8 s, danach −0,6 je Sekunde, ab 12 s nur noch −0,35. Jeder Huster ist ein Fehler. Startwert des Weltrekords: 9,00 s.
*   **Wie lange brauchen sie?** Simulierte Spieler (Mitte): erste Runde 17,6 s, Partygast 13,3 s, Stammgast 9,3 s, Champion 8,4 s. Eine fehlerfreie Maschine braucht 6,8 s, wer nur hämmert, über 40 s.
*   **Alkohol-Auswirkung:** **+0,4 ‰**, denn hier wird getrunken. Gefragt sind **Ausdauer** (kürzeres Husten) und **Technik** (die Kehle trifft den Takt nicht mehr), was nur in einer Revanche eine Rolle spielt: Beim ersten Mal sind alle nüchtern.

### Disziplin 2: „Masskrug-Stemmen“ (*Mass Lift*)
*Ein Balance- und Ausdauertest: Wer hält den vollen Masskrug am längsten mit gestrecktem Arm?*

> **Stand:** spielbar, `js/disciplines/mass-lift/`. Das Kräftemodell steht ohne Bild und Ton in `Arm.js`, die Störer in `nuisances.js`, die Tricks in `tricks.js`. Ausgewogenheit: `tests/mass-lift.test.mjs` und `tests/mass-balance.test.mjs`.

*   **Szenario:** Zwischen zwei Maibäumen hängt eine weiß-blaue Schnur auf Schulterhöhe. Die Bedienung bringt die Mass, auf „drei!“ geht der Arm hoch.
*   **Steuerung:**
    *   **BUTTON_A** halten hebt, loslassen senkt. Nah an der Schnur ermüdet der Arm am wenigsten, weit weg bis zu achtmal so schnell.
    *   **BUTTON_B** schnauft durch: gibt Kraft zurück und beruhigt das Zittern, höchstens alle 6 s. Der Arm ist dabei kurz schwach, und fern der Schnur bringt es kaum etwas. Der Atem pustet außerdem Wespe und Dackel weg.
    *   In den ersten vier Sekunden sinkt der Arm langsamer, damit niemand verliert, bevor er die Taste gefunden hat.
*   **Anzeige:** Der Krug selbst, dazu die Messlatte rechts (Grün, Gelb, Rot) und die Kraft als **Weißwurst**, die kürzer wird.
*   **Ende:** Der Krug hängt 0,45 s im Roten oder sackt ganz durch. Er zerspringt, das Zelt singt „... oder i fall um!“, und auf „um!“ fällt um, wer unter 8,0 Punkten geblieben ist.
*   **Störer**, für alle zur selben Sekunde und angekündigt; nach 30 s beginnt die Reihe von vorn:

    | Ab Sekunde | Wer | Was |
    | :--- | :--- | :--- |
    | 8 | Der Nachbar | stößt zu fest an, der Krug springt hoch |
    | 15 | Eine Wespe | der Arm zittert 2,5 s lang stärker |
    | 23 | Waldi, der Dackel | beißt ein Stück der Weißwurst ab |
    | 31 | Die Bedienung | schenkt nach, der Krug wird schwerer |

*   **Stimmung:** Das Zelt wird immer leiser: bis 8 s Schunkeln zu *Bier her*, dann dasselbe Lied in Moll auf Zehenspitzen, ab 21 s halten alle die Luft an, ab 25 s zählen sie jede Sekunde laut mit. Der Herzschlag wird schneller, je weniger Kraft übrig ist.
*   **Wertung:** Grundnote 4,0 bei 10 s, danach +0,2 je Sekunde, 10,0 ab 40 s. Jeder Schwapper ist ein Fehler (gelbe Karte). Startwert des Weltrekords: 32,0 s.
*   **Wie lange halten sie?** Simulierte Spieler (Mittel bei 0,4 ‰, dem Rest vom Trichter): erste Runde 13 s, Partygast 19 s, Stammgast 30 s, Champion 39 s. Wer nur festhält, schafft 9 bis 10 s, wer nur hämmert, 15 s.
*   **Alkohol-Auswirkung:** **−0,1 ‰**. Hier wird nur gehalten, ein Teil wird ausgeschwitzt. Gefragt sind **Kraft**, **Ausdauer** und **Balance** (das Zittern): Am besten hält man mit etwa 0,8 bis 1,0 ‰, ab 1,6 ‰ schlechter als vorher.

### Disziplin 3: „Zuprosten“ (*Table Four*)
*Fünf Gäste, fünf Sprachen, fünf Bräuche: zuhören, antworten, und austrinken, wie es sich dort gehört.*

> **Stand:** spielbar, `js/disciplines/table-four/`. Was ein Trinkspruch ist, steht ohne Bild und Ton in `Toast.js`, die fünf Bräuche in `customs.js`, wer wen wann ruft in `evening.js`, die fünf in `guests.js`, der Ablauf in `TableFourRun.js`. Was sie nebenbei miteinander treiben, ist `company.js`, Holz und Tischtuch `table.js`, die Gefäße aus der Nähe `bigVessels.js`, was am Tisch geredet wird `gossip.js`, die Fliege `fly.js`. Geprüft in `tests/table-four.test.mjs`, die simulierten Spieler sind in `tests/toast-bots.mjs`. Die Tricks: Zahlen und Texte in `tricks.js`, Haltungen in `trickPoses.js`, Bilder in `trickViews.js`, Geräusche in `trickNoises.js`; geprüft in `tests/toast-tricks.test.mjs`, die Ausgewogenheit in `tests/toast-balance.test.mjs`.

*   **Wer da sitzt:** Fünf Fahrgäste aus dem Bus von 1962. Er hat wie immer nicht gehalten, sie sind trotzdem ausgestiegen. Sie wissen genau, was sie tun; Mühe geben muss sich das Dorf. Jeder trägt, was er von daheim mitgebracht hat, und niemand spricht gebrochen.

    | Gast | Ruft | Ausgetrunken wird | Was er macht, wenn er niemanden meint |
    | :--- | :--- | :--- | :--- |
    | **Hinnerk**, Bruchmeister aus Hannover | *Prost!* | eine Lüttje Lage: Bier und Korn in einer Hand | lüpft den Zylinder |
    | **Lan**, hat selbst einen Bierstand | *Một, hai, ba, dô!* | Bier auf Eis | zählt die Gäste |
    | **Giorgi**, Tischmeister | *Gaumarjos!* | ein Horn Roten. Es hat keine Füße, also stellt er es nie ab | hält eine Rede, im Aufstehen |
    | **Astrid** aus Småland | *Skål!* | einen sehr kleinen Aquavit | summt |
    | **Herr Tanaka**, Zimmermann | *Kanpai!* | Sake aus einem Holzkästchen, selbst gemacht | poliert es |

*   **Am Tisch:** Bis zu vier spielen reihum, fünf Trinksprüche für jeden. Bei fünf bis acht Leuten gibt es zwei Tische. Jeder hat am Ende alle fünf Gäste gehabt, und in einer Runde hat keiner denselben wie ein anderer (`seating()`, ein lateinisches Quadrat). Wer wartet, steht hinter der Bank und lernt auswendig.
*   **Ein Trinkspruch:**
    1.  **Schunkeln.** Die Kapelle spielt *Trink, trink, Brüderlein trink*, alle sind untergehakt, auch Opa, der schläft. Dann hört sie mitten im Lied auf, aber immer am Ende eines Taktes. Nach dem Trinken geht es dort weiter.
    2.  **Lauern.** Keiner rührt sich, das Licht geht herunter. Wer jetzt etwas sagt oder den Hut lüpft, meint nichts damit: **Weiß ist Gerede.** Wer trotzdem drückt, bekommt 1,2 s dazu (`EXCUSE ME!`), höchstens einmal in 0,6 s.
    3.  **Der Ruf.** Jemand steht auf, die Sprechblase ist **golden**, beide Fässer sind grün. Ab jetzt läuft die Uhr. Vor einem liegen zwei Bierdeckel mit zwei Wörtern: BUTTON_A ist der linke, BUTTON_B der rechte. Der falsche war eine andere Sprache (`THAT IS GREEK!`), dann flüstert der Nachbar nach 1,5 s den richtigen. Wer gar nichts sagt, dem hilft er nach 5 s.
    4.  **Austrinken, wie es sich gehört.** Was dazugehört, kommt über den Tisch gerutscht, das Horn fliegt. Angestoßen wird mit allen, dann **BUTTON_A halten**, bis es leer ist. Wer mit A geantwortet hat und den Daumen liegen lässt, trinkt sofort. Unten sieht man das Gefäß groß, mit der eigenen Hand daran. Die Uhr hält an, wenn das Glas auf dem Tisch steht.
*   **Die fünf Bräuche** (`customs.js`) haben eine einzige Regel: **Wird ein Fass golden, ist dieser Daumen gemeint, und zwar jetzt.** Was zu tun ist, steht drauf. Ist er oben, geht er hinunter; ist er unten, lässt er los (`STOP!`).

    | Gast | Was dazugehört | Was man tut | Verpasst |
    | :--- | :--- | :--- | :--- |
    | **Hinnerk** | Beide Gläser sind in einer Hand, und der Korn läuft von oben ins Bier, sobald Platz ist | an der Linie **B**, `KORN!` | +0,6 s, der Korn läuft in den Ärmel |
    | **Lan** | Es wird bis vier gezählt, und wer höflich ist, stößt tiefer an als der andere. Dann kommt das Eis | **B auf *DÔ!***, und **A los**, bevor das Eis an der Nase ist, `STOP!`. Danach weitertrinken | +0,5 s und +0,6 s, blaue Nase |
    | **Giorgi** | Wo Wein herausläuft, muss Luft hinein. Die Blase wandert in die Spitze und will wieder heraus | dreimal **B**, wenn sie dort ist, `BLUBB!` | je +0,45 s, der Wein landet auf dem Hemd |
    | **Astrid** | Man schaut sich an, davor und danach, und erst dann kommt das Glas auf den Tisch | leer, dann **B**, bevor es unten ist, `LOOK!` | +0,6 s |
    | **Herr Tanaka** | Ein Masu hält man mit beiden Händen und trinkt von der flachen Kante | **A und B zusammen halten**, bei `STOP!` beide los: Ein Tropfen bleibt für den Zimmermann | +0,5 s |

    *   Ein goldener Moment dauert eine halbe Sekunde und wird mit den Promille kürzer (`patience()`). Wer B drückt, ohne dass jemand danach gefragt hat, zahlt 0,3 s (`NOT YET!`). Hämmern bringt also nichts.
    *   Mit nur einem Daumen am Masu trinkt man über die Ecke, so steht es in Opas Buch von 1954. Es tropft, dauert viermal so lange, und Herr Tanaka sagt nichts dazu.
    *   Was daneben geht, bleibt bis zum Schluss als Fleck auf dem Hemd.
    *   Woher das kommt: [Lüttje Lage](https://www.hannover.de/Kultur-Freizeit/Freizeit-Sport/Feste-Saisonales/Schützenfest-Hannover/Geschichte-und-Traditionen/Lüttje-Lage-trinken-ohne-zu-kleckern), [Zählen und tiefer Anstoßen](https://vietcetera.com/en/wine-in-vietnam-a-timeless-spirit-in-a-changing-world), [Trinkhorn](https://madloba.info/en/faq/wine-and-alcohol/georgian-drinking-horn-kantsi/), [der Blick davor und danach](https://fatherly.com/life/skal-toasting-like-a-swede), [Masu, Kante oder Ecke](https://media.jreast.co.jp/articles/5698). Die Luftblase, das Eis an der Nase und der letzte Tropfen für den Zimmermann sind von uns.
*   **Von Runde zu Runde** wird es gemeiner, für alle gleich (`COURSE`):

    | Runde | Finten | Bierdeckel | Dazu |
    | :--- | :--- | :--- | :--- |
    | 1 | keine | Wort und Bild | jeder wird begrüßt |
    | 2 | eine | Wort und Bild | die Fliege und die Tuba |
    | 3 | eine oder zwei | nur noch das Wort, das Bild hat das Bier weggewaschen | Opa liest vor, und wer wartet, sagt vor |
    | 4 | eine oder zwei | fallen erst mit dem Ruf auf den Tisch | |
    | 5 | eine bis drei | dazu ein echter Trinkspruch von anderswo, der fast genauso aussieht: *Proost, Gan bei, Geia mas, Sláinte, Uno, dos, tres* | |

*   **Das Haus redet mit.** Vier Störungen, und hinter jeder steckt etwas, das man lernen kann:
    *   **Die Fliege** (`fly.js`) spaziert über die Bierdeckel, solange man lauert, und putzt sich die Hände. Ruft jemand, fliegt sie Opa auf die Nase und bleibt dort sitzen. Sie lenkt ab und verrät nichts.
    *   **Die Tuba** grüßt mit `TUUUT!` das Horn als Kollegen. Sie tut das **nur vor Giorgi** und immer als Letzte: Wer das merkt, weiß ab Runde 2, was gleich kommt.
    *   **Opa** liest im Schlaf aus dem Sprachführer von 1954 vor (`KANPAI... ZZZ`), und zwar eines der beiden Wörter, die gleich auf dem Tisch liegen. Das richtige oder das andere. Gedrückt werden darf trotzdem erst bei Gold. Sagt man das falsche, kommt von ihm `WRONG PAGE!`.
    *   **Wer wartet, sagt vor** (`hearsay()`): ab Runde 3 ruft einer hinter der Bank `LEFT!` oder `RIGHT!`, gut eine halbe Sekunde nach dem Ruf. In 65 von 100 Fällen stimmt es. Wer selbst liest, ist schneller als jeder Zuruf. Beim Trinken gibt es Ratschläge, und die stimmen immer (`LISTEN TO IT!`). Wer ruft, steht neben der goldenen Blase und nie darunter (`whoShouts()`). Allein ist es still.
    *   Der Walzer wird je Runde um 3,5 % schneller. Bei 14 % ist Schluss, denn untergehakt muss man noch mitkommen.

*   **Die acht Tricks:** Jeder hat seinen **einmal in fünf Trinksprüchen**, und er kommt von selbst: bei dem Gast, für den er gemacht ist, in der Runde, in der er am meisten hilft, oder wenn etwas danebengegangen ist. Nur ein eiserner Arm ist den ganzen Abend aus Eisen.

    | Trick | Wann | Was er tut | Was es kostet | Was man sieht |
    | :--- | :--- | :--- | :--- | :--- |
    | Stammgast (Sepp, Vroni) | bei Giorgi | Dieter trinkt in 0,6 s fast das halbe Horn mit, und zwei der drei Luftblasen auch | nichts | Dieter taucht zwischen zwei Köpfen auf und hat einen sehr langen Strohhalm dabei: `ME TOO!` |
    | Turboschlund (Xaver, Resi) | bei Lan | Das Glas ist in 0,7 s leer, samt Eis, ohne Daumen | **Schluckauf** beim nächsten Ruf: Die zwei Bierdeckel fliegen hoch und tauschen den Platz, 0,6 s kann keiner antworten | Der Eiswürfel wandert von Rippe zu Rippe, Eiszapfen unter der Nase, `BRRR!` |
    | Charmeur (Flori, Zenzi) | Runde 3 | Der Gast erlässt den Brauch. Bei Herrn Tanaka darf man die Ecke nehmen, denn die ist unter Freunden erlaubt | nichts | Ein Herz fliegt über den Tisch (bei Zenzi wirft es Gertrud), der Gast wird rot, und jeder der fünf hat dazu einen Satz (`CHARMED`) |
    | Raketenfurz (Hias, Gretl) | beim ersten verpassten Brauch, sonst in der letzten Runde | Der Rückstoß bläst alles ins Glas zurück: keine Strafzeit, kein Fleck. In der letzten Runde schiebt er ein gutes Drittel hinunter | Clara −0,6 | Er hebt von der Bank ab, die Nachbarn werden grün, und aus der Kerze wird eine Stichflamme. `WHO WAS THAT?` |
    | Schläfer (Wastl, Toni) | Runde 5 | Keine Finte weckt ihn, und beim Ruf murmelt er nach 0,5 s das richtige Wort | 0,15 s zum Aufwachen | Zipfelmütze, und er schnarcht abwechselnd mit Opa, der dafür ein Auge aufmacht: `THAT IS MY JOB!` |
    | Jodler (Korbi, Mitzi) | Runde 4 | Auf beiden Deckeln steht `HOLLADIO!`, und beide stimmen. Eine geölte Kehle trinkt danach auch schneller | Svetlana hasst es, −0,5 | Das Echo geht die Bank entlang, jeder der fünf hat eine Silbe. Draußen antwortet noch der Berg |
    | Glückspilz (Girgl, Liesl) | beim ersten Fehler, egal welchem | zu früh: Der Engel hält ihm den Mund zu. Falsches Wort: Er sagt vor. Brauch verpasst: Er fängt die Tropfen auf. `CLOSE ENOUGH!` | 0,3 s, der Engel will einen Schluck | der Engel mit eigenem Krug |
    | Eisenleber (Alois, Traudl) | bei jedem Anstoßen | `CLANG!`, und es geht 0,18 s früher los. Bei Lan nicht, die zählt trotzdem bis vier | nichts, dazu nur die halben Promille | Der Gast zittert bis zum Hut, und die Gläser auf dem Tisch klirren mit |

*   **Was die Tricks bringen:** Simuliert, je 320 Durchgänge mit fünf Trinksprüchen und 0,3 ‰: 0 bis 1,8 s, mit dem, was die Jury dafür gibt oder nimmt, 0,05 bis 0,9 Punkte. Dieter, Turbo, Engel und Eisen bringen allen etwas. Der Schläfer hilft einem Anfänger sehr und einem Champion nicht, denn der wäre auch wach nicht hereingefallen. Eine Stufe mehr Übung bringt immer mehr als jeder Trick.
*   **Geselligkeit:** Beim ersten Mal wird jeder begrüßt, und zwar so, wie er aussieht (`WELCOMES`, sechzehn Stück): Den Girgl mustert Hinnerk (`THAT IS MY HAT.`), zum Alois sagt er `THE BUS IS GONE.`, und der hat zum Bus mit jedem der fünf ein eigenes Wort (`ANSWERS`). Beim Schunkeln singt der ganze Tisch die Melodie mit, auf Vokale, denn den Text kann keiner mehr. Solange nichts zu tun ist, brechen die fünf Brezen und teilen sie, stoßen miteinander an, erzählen sich den Witz mit dem Bus, füttern Opa mit Hering und prüfen das Holz. Ist ein Glas leer, wird genickt, auf die Schulter geklopft und auf den Tisch gehauen, dass alles hüpft. Bei einem Patzer macht Opa ein Auge auf. Unterm Tischtuch schaut Waldi nach, ob eine Breze herunterfällt.
*   **Wertung:** `1,4 + 8,6 · e^(−(t − 11,6) / 8)` für die Summe aller fünf, höchstens 10,0. Zu früh, falsch und unhöflich haben schon Zeit gekostet, darum zählen für die Jury zwei davon als ein Fehler, und mehr als drei werden es nie (`stainsOf`). Startwert des Weltrekords: 12,2 s.
*   **Wie lange brauchen sie?** Simulierte Spieler (Mitte, nüchtern / mit 0,5 ‰): erste Runde 22,8 / 21,9 s, Partygast 18,1 / 17,1 s, Stammgast 15,1 / 13,8 s, Champion 13,3 / 12,0 s. Den Brauch verpassen in der ersten Runde je nach Gast ein Viertel (Hinnerk, Astrid) bis gut drei Viertel (das Horn will es dreimal), ein Champion fast nie. Wer nur hämmert, zahlt für jeden Trinkspruch mehr als anderthalb Sekunden drauf. Ein Trinkspruch dauert mit allem Drum und Dran knapp neun Sekunden, ein voller Tisch rund drei Minuten, einer allein eine Dreiviertelminute.
*   **Alkohol-Auswirkung:** **+0,3 ‰**, fünf kleine. Gefragt sind **Ausdauer** (es läuft schneller) und **Technik** (Gold dauert kürzer). Bis etwa 0,5 ‰ gewinnt man damit gut eine Sekunde. Danach kommen Disziplinen, bei denen die 0,3 ‰ mitreden: Beim Dosenstechen macht das nichts aus, beim Kronkorkenschnippen kostet es einen Champion gut einen halben Punkt, alle anderen fast nichts. Es trifft jeden am Tisch gleich, nur eine Eisenleber die Hälfte.

### Disziplin 4: „Fingerhakeln“ (*Finger Pull*)
*Ein Duell: Zwei Finger, ein Lederriemen. Wer den anderen über den Tisch zieht, gewinnt.*

> **Stand:** spielbar, `js/disciplines/finger-pull/`. Die Regeln einer Runde stehen ohne Bild und Ton in `Bout.js`, der Kopf des Schmieds in `smith.js`. Wer zieht, steht in `pullers.js`, wer sonst am Tisch ist, in `crew.js`, das Ende einer Runde in `finale.js`. Die Zahlen der Tricks sind in `tricks.js`, ihre Posen in `trickPoses.js`, ihre Bilder in `effects.js`. Geprüft in `tests/duel.test.mjs`, die Ausgewogenheit in `tests/duel-balance.test.mjs`.

*   **Zwei auf einmal:** Das Handy liegt auf dem Tisch, links spielt A, rechts B. Am Rechner gehört jedem eine Hälfte der Tastatur. Es geht los, wenn beide `READY` gedrückt haben.
*   **Wer gegen wen:** Nachbarn in der Gesamttabelle, der Erste gegen den Zweiten, der Dritte gegen den Vierten. Das Spitzenduell kommt zuletzt. Wer übrig bleibt oder allein spielt, bekommt den **Schmied vom Unterdorf**. Er nimmt nur den kleinen Finger (`handicap`) und steht in keiner Tabelle.
*   **Steuerung, ein Knopf für jeden:**
    *   **Halten zieht** und kostet Luft (voll sind knapp drei Sekunden). Wer ganz leer ist, japst 0,7 s lang und kann gar nichts.
    *   **Loslassen schnauft.** Im ersten Drittel einer Sekunde hängt der Finger fast wehrlos im Riemen, danach hält er mit gut der halben Kraft.
    *   **Ziehen, während der andere schnauft, ist ein Ruck.** Es zählt der Moment, in dem man den Knopf **frisch drückt**. Wer gerade selbst zieht, lässt kurz los und drückt sofort wieder. Dafür sind ab dem Loslassen des anderen **0,9 s** Zeit (`OPEN`), und je früher, desto stärker.
    *   **Jeder Atemzug ist für einen Ruck gut**, danach muss der andere erst wieder ziehen und loslassen. Hämmern bringt also nichts. Ziehen gegen einen, der zieht, bewegt nichts und kostet zusätzlich Luft („NO GAP!“).
*   **Woran man es sieht:** Sobald ein Ruck möglich ist, wird das eigene **Fass golden**: `JERK!`, wenn man nur zu drücken braucht (Schild `PULL NOW!`), `AGAIN!`, wenn man vorher loslassen muss (`LET GO+PULL`). Dazu klingen auf der eigenen Seite zwei hohe Töne, und bei den ersten zwei Malen sagt es der Wirt. Über dem Riemen steht danach, was es gebracht hat: `82 KG!`, `TOO LATE` oder `NO GAP!`.
*   **Taktik in einem Satz:** Loslassen, solange noch Luft da ist und der andere gerade zieht; ziehen, sobald er loslässt. Wer wartet, bis er leer ist, japst, und so lange ist das Fass des anderen golden.
    *   Wer 2,2 s lang gar nicht zieht, wird gezogen. Zusehen gewinnt nicht.
*   **Vorher:** Beide machen gleichzeitig ihre Macke (die besten zwei Sekunden), setzen sich, und eine Nahaufnahme zeigt, wie zwei Finger in den Riemen einhaken. Ein Tipp überspringt die Macken.
*   **Ablauf:** Zwei gewonnene Runden entscheiden. „Fertig...“, dann nach 0,8 bis 2,0 s „Ziagt's!“. Wer vorher drückt, wird einmal verwarnt, danach kostet es die Runde. Drücken beide zu früh, gibt es nur Schimpfe. Wer den Ruf schneller hört, hat den ersten Ruck. Ab 5 s wird jede Runde schneller, nach **20 s** bricht der Schiedsrichter ab, und wer vorn liegt, gewinnt.
*   **Schiedsrichter** ist der Wirt, auf einer Bierkiste. Seine **Mass ist die Uhr**: fünf große Schlucke, einer alle vier Sekunden. Ist sie leer, ist die Runde vorbei.
*   **Anzeige:** Unter jedem Fass liegt eine **Ziehharmonika**, das ist die Luft: auseinandergezogen voll, zusammengedrückt leer, rot und blinkend heißt loslassen. Der Ring des Fasses zeigt dasselbe, dazu Gesicht, Farbe und Brustkorb der Figur. Unten liegt der **Tisch von oben**: Kommt der rote Knoten über die rote Linie, ist die Runde gewonnen. Beide Körper lehnen sich mit dem Riemen, ein Ruck geht durch beide.
*   **Ende einer Runde:** Der Riemen gibt nach. Der Verlierer fliegt bäuchlings über den Tisch, der Sieger rückwärts vom Hocker in die Arme der Feuerwehr. Der Wirt rettet nur sein Bier, die Breze bekommt Waldi. Vor der nächsten Runde geht alles denselben Weg zurück.
*   **Stimmung:** Bis zum Ruf hält das Zelt die Luft an. Mit „Ziagt's!“ legt die Kapelle mit *Tiroler Holzhackerbuab'n* los, in jeder Runde mit einem anderen Teil, und spielt bis zu 45 % schneller, je näher jemand der Kante ist. Die Gäste klatschen mit. Das Lied ist leiser als sonst, damit man den anderen schnaufen hört.
*   **Wertung:** Sieger 7,3 (2:0: +0,9), Verlierer 3,0 (+1,6 für eine gewonnene Runde, bis +2,0 für zähen Widerstand). Der stärkste Ruck bringt bis 1,6 oder 1,2 dazu. Ein Fehlstart ist ein Fehler. Es gibt **eine Jury für beide**: Jeder Richter zeigt zwei Karten.
*   **Die acht Tricks:** Jeder hat seinen **einmal im Duell**, und er kommt von selbst, wenn er am meisten bringt. Zwei Bedingungen gelten für alle: Man sieht am Tisch, was passiert ist (darum liegen zwischen zwei Tricks 1,6 s, nur der Engel wartet nicht), und wer ihn abbekommt, kann danach noch gewinnen.

    | Trick | Wann | Was er tut | Was es kostet | Was man sieht |
    | :--- | :--- | :--- | :--- | :--- |
    | **Stammgast** | nach 1,6 s | am Tisch nichts, Dieter gibt wie immer mehr Punkte | nichts | Dieter taucht hinter der Tischkante auf, stößt mit beiden Krügen an, die da stehen, trinkt und taucht wieder ab |
    | **Turbo-Schlund** | wenn er mit weniger als 40 % Luft loslässt oder leer ist | ein Schnaps: sofort volle Luft (leer: 60 %) | drei Schluckauf mit schwachem Griff | der Hals wird lang, dann kommt eine Stichflamme heraus |
    | **Charmeur** | beim ersten kräftigen Ruck gegen ihn | der Ruck verpufft | nichts | ein Herz fliegt über den Tisch (bei Zenzi wirft es Gertrud), der Riemen hängt durch |
    | **Raketenfurz** | wenn der andere schnauft und unter 60 % ist | 1 s lang keine Luft für ihn, dazu ein kleiner Rückstoß | Clara −0,6 | die Wolke zieht unter dem Tisch hinüber, der andere wird grün, der Wirt hält sich die Nase zu |
    | **Schlaftrinker** | wenn die Luft fast weg ist | schläft 1,2 s, der Finger ist verriegelt, die Luft kommt wieder | wacht mit einem Ruck in die falsche Richtung auf | Schlafmütze, Teddy, Vorhängeschloss am Riemen, der Wirt weckt mit der Kuhglocke |
    | **Jodler** | wenn beide schon länger ziehen | der andere lässt 0,5 s los | etwas Luft, Svetlana −0,5 | hinter dem Wirt fahren gemalte Alpen hoch, das Echo antwortet, alle halten sich die Ohren zu |
    | **Glückspilz** | an der Kante | wird einmal bis zur Hälfte zurückgeholt | etwas Luft | der Schutzengel hängt an den Hosenträgern |
    | **Eisenleber** | das ganze Duell | niemand sieht oder hört, wie viel Luft noch da ist; japst kürzer | man sieht es selbst auch nicht | Pokergesicht mit vier Karten, am Fass steht `? ? ?`, auf der Ziehharmonika ein `?`, und das Fass des anderen wird nie golden |

*   **Weltrekord:** der stärkste Ruck in **Kilo**, Startwert 110,0 kg. Den kann auch der Verlierer aufstellen, der Schmied nicht.
*   **Wer gewinnt?** Simuliert, je Runde: Wer auf den anderen schaut, schlägt alle, die nur halten, hämmern oder raten, in über 90 % der Fälle (2 bis 11 s). Ob man auf die Lücke wartet oder beim Ziehen kurz loslässt und neu drückt, ist gleich gut. Zwei gleich Gute brauchen meist gut 10 s. Gegen den Schmied gewinnt ein Anfänger jede dritte Runde, wer schaut, fast jede. Mit einem Trick gewinnt man gegen einen gleich Guten ohne Trick bei den meisten Spielweisen 50 bis 60 % der Duelle. Am meisten helfen Turbo, Furz und Schlaf denen, die nur halten oder raten (bis knapp 70 %). Was die Eisenleber verbirgt, kann die Simulation nicht bewerten: Ihre Spieler schauen nur, ob der andere zieht.
*   **Alkohol-Auswirkung:** **−0,1 ‰**, denn beide Hände haben zu tun. Gefragt sind **Kraft**, **Ausdauer** (längerer Atem) und **Technik** (der Ruck, und wie lange der Finger wehrlos ist): Bis gut 1 ‰ hilft es ein wenig (52 bis 60 % statt 50 % der Runden), ab 2 ‰ verliert man öfter als nüchtern, und wer sich auf seinen Blick verlässt, schon ab 1,6 ‰.

### Disziplin 5: „Kronkorkenschnippen“ (*Bottle Caps*)
*Zielen, spannen, schnippen, pusten: Jeder einen Korken, dann ist der Nächste dran.*

> **Stand:** spielbar, `js/disciplines/bottle-caps/`. Was auf dem Tisch passiert, steht ohne Bild und Ton in `Table.js`, die Hand in `Finger.js`, der Ablauf in `BottleCapsRun.js`. Die Tricks: Zahlen und Texte in `tricks.js`, wann einer kommt in `moments.js`, was dann passiert in `acts.js`, was man sieht in `trickPoses.js` und `trickViews.js`. Geprüft in `tests/bottle-caps.test.mjs`, `tests/caps-tricks.test.mjs` und `tests/caps-balance.test.mjs`.

*   **Ein ganzer Tisch auf einmal:** Bis zu vier sitzen zusammen und schnippen **abwechselnd**, fünf Runden lang. Bei fünf bis acht Leuten gibt es zwei Tische nacheinander, der bessere kommt zuletzt. Wer in der Gesamttabelle hinten liegt, fängt an.
*   **Steuerung, eine Bewegung:**
    *   Die Hand schwankt hin und her. **BUTTON_A** drücken legt die Richtung fest, **Halten** spannt den Finger: Die Kreidelinie wächst und zeigt, wie weit der Korken kommt. **Loslassen** schnippt.
    *   Nach 1,2 s ist der Finger ganz gespannt. Eine knappe halbe Sekunde geht das gut, dann rutscht er ab.
    *   Solange der Korken rutscht, **pustet BUTTON_B**. Die Luft reicht für fünf Stöße, und je früher sie kommen, desto mehr bringen sie. Wer nur hämmert, pustet jeden dritten Korken vom Tisch.
*   **Punkte:** Bierdeckel zählen 3, 5 und 8, das blanke Holz 1. In der **Mass unter der Tischkante** sind es 10. Wer zu schnell ist, fliegt darüber hinweg.
*   **Alles bleibt liegen.** Jeder Korken ist für den nächsten im Weg. **Angeschrieben ist angeschrieben:** Es zählt der beste Platz, an dem ein Korken je gelegen hat. Wegschubsen kostet niemanden etwas, und wer einen fremden Korken nach vorn schiebt, schenkt ihm Punkte.
*   **Vor jeder Runde kommt etwas auf den Tisch**, für alle dasselbe:

    | Ab Runde | Was | Wirkung |
    | :--- | :--- | :--- |
    | 2 | Bierpfütze | vor dem rechten Dreier, bremst |
    | 3 | Radi und **Opas Arm** | der Radi bewacht den linken Fünfer und lässt abprallen, der Ärmel liegt am rechten Rand und schluckt den Schwung („PSSST!“) |
    | 4 | **Das Gebiss** | steht vor der Mass, offen kommt man durch, zu prallt man ab, dazwischen wird man zerkaut und ausgespuckt |
    | 5 | **Das Huhn** | geht hin und her und hat Vorfahrt |

*   **Anzeige:** die Kreidelinie auf dem Tisch, dazu der Finger aus der Nähe. Der Ring des Fasses A ist die Spannung, der von B die Luft. Auf zwei Schiefertafeln steht jeder Korken einzeln.
*   **Wer am Tisch steht:** in der Mitte, wer schnippt, rechts der Nächste, links, wer gerade dran war. In der ersten Runde macht jeder zuerst seine Macke.
*   **Musik:** *O du lieber Augustin*. Fällt ein Korken vom Tisch, springt die Kapelle zu „alles ist hin“, die letzte Runde spielt sie einen Ton höher.
*   **Wertung:** 1,0 bei 0 Punkten, 5,0 bei 10, 7,0 bei 18, 8,8 bei 29, 10,0 ab 40. Ein verlorener Korken ist ein Fehler. Die Jury sieht sich immer zwei auf einmal an, die besten zwei zuletzt.
*   **Weltrekord:** 37 von 50 Punkten.
*   **Wie viele schaffen sie?** Simulierte Spieler (Mitte): erste Runde 9 Punkte, Partygast 17, Stammgast um die 30, Champion 37. Es wird von Runde zu Runde voller, aber bis zuletzt führt ein Weg zu den Achtern. Dem Letzten in der Reihe liegen die Korken der anderen im Weg: Wer sich sein Ziel danach aussucht, den kostet das im Schnitt 3 bis 4 Punkte, wer stur auf dieselbe Stelle zielt, verliert bis zu 11. Der Letzte ist, wer in der Gesamttabelle führt, also darf das so sein. Ein Korken dauert mit allem Drum und Dran etwa sechs Sekunden, ein voller Tisch gut zwei Minuten.
*   **Die acht Tricks:** Jeder hat seinen **einmal in fünf Korken**, und er kommt von selbst. Der Tisch rechnet vorher aus, was ohne und was mit dem Trick herauskäme (`Table.forecast()`). In der ersten Runde muss er mindestens fünf Punkte bringen, in der letzten reicht einer. So verschwendet ihn keiner, und kaum einer geht leer aus.

    | Trick | Wann | Was er tut | Was es kostet | Was man sieht |
    | :--- | :--- | :--- | :--- | :--- |
    | Stammgast (Sepp, Vroni) | der Korken liegt knapp neben einem Dreier oder Fünfer | Dieter zieht den Bierdeckel darunter. Angeschrieben ist angeschrieben, danach geht der Deckel zurück. An die Achter traut er sich nicht, Clara schaut | nichts | Dieter tritt an die Tischecke, hakt den Deckel mit dem Hacklstecken ein, dreimal ein Ruck, dann pfeift er |
    | Turboschlund (Xaver, Resi) | der Korken geht über die Kante, oder er liegt hinter einem Deckel | zieht ihn bis zu 30 cm zurück | beim nächsten Korken **Schluckauf**, der die Hand verreißt | Lippen wie ein Abfluss, Schaum und Brösel fliegen über den Tisch, Backen, Schluck, HIC! |
    | Charmeur (Flori, Zenzi) | der Korken liegt auf dem blanken Holz | das Huhn trägt ihn zum nächsten Dreier oder Fünfer, auf dem Platz ist | nichts | Kussherz, das Huhn kommt geflogen, trabt mit dem Korken im Schnabel und ist verliebt |
    | Raketenfurz (Hias, Gretl) | der Korken ist zu früh liegen geblieben | zwei Stöße Rückenwind bis zum Deckel dahinter | Clara hält sich die Nase zu | Er dreht sich um: Lederhose mit Flicken, bei ihr ein Rock mit Schleife. Beide Rohre, grüne Wolken über dem Tisch |
    | Schläfer (Wastl, Toni) | Korken 2, 4 und 5 | die Hand schläft: ruhig, langsam, rutscht nicht ab | im Schlaf pustet keiner | Zipfelmütze, auch auf dem Finger, und der hat die Augen zu |
    | Jodler (Korbi, Mitzi) | gleich stößt der Korken irgendwo an | der Tisch bebt, der Korken hüpft drüber und bleibt trotzdem liegen, wo die Kreidelinie es gesagt hat | Svetlana hasst Jodeln | Ringe über den Tisch, alles hüpft, das ganze Zelt auch, die anderen halten sich die Ohren zu |
    | Glückspilz (Girgl, Liesl) | der erste Korken ist verloren; ab Runde 3 genügt es, dass er auf dem Holz liegt | noch einmal schnippen, und der Engel führt die Hand | ein Punkt gehört dem Engel | Er taucht hinter dem Getroffenen auf („YOURS?“), bringt den Korken zurück und bleibt klein am Handgelenk |
    | Eisenleber (Alois, Traudl) | immer | ein Finger aus Eisen: zittert halb so viel, lässt sich Zeit, hält doppelt so lange gespannt | nichts | CLANG!, und in der Nahaufnahme ist er genietet |

*   **Was die Tricks bringen:** Simuliert, je 200 Abende zu dritt gegen zwei ohne Trick: ein bis dreieinhalb Punkte mehr auf dem Tisch. Mit dem, was die Jury dafür gibt oder nimmt, sind das 0,4 bis 0,9 in der Wertung für eine erste Runde, ähnlich viel für einen Partygast und 0,1 bis 0,6 für einen Champion. Am wenigsten hat der Champion von der schlafenden Hand: Er war schon vorher ruhig. Engel und Turboschlund helfen in Wirklichkeit mehr, denn die simulierten Spieler pusten nie und verlieren darum selten einen Korken. Ein Trick dauert zwei bis drei Sekunden.
*   **Alkohol-Auswirkung:** **0,0 ‰**, denn hier wird nicht getrunken. Gefragt ist **Technik**: Je mehr jemand hat, desto mehr zittert die Hand, auch noch beim Spannen.

### Disziplin 6: „Dosenstechen“ (*Can Stab*)
*Dosenbier hat im Festzelt Hausverbot. Also trifft man sich dahinter, und der Wirt weiß es, denn er sieht die Schatten.*

> **Stand:** spielbar, `js/disciplines/can-stab/`. Die Regeln stehen ohne Bild und Ton in `Drinker.js` (einer und seine Dose), `Patrol.js` (wer vorbeikommt) und `Round.js` (eine Dose für beide), Burgls Kopf in `burgl.js`, der Ablauf in `CanStabRun.js`. Was man sieht: `yard.js` (der Ort), `visitors.js` (Schatten und Zeltausgang), `youth.js` (die Landjugend), `drinkers.js` (die zwei), `can.js`, `pool.js` (wie das Bier in der großen Dose schwappt), `wasp.js`, `hud.js`. Die Tricks: Zahlen und Texte in `tricks.js`, wann einer kommt in `Round.js`, was man sieht in `trickPoses.js` und `trickViews.js`, was man hört in `trickNoises.js`. Geprüft in `tests/can-stab.test.mjs`, `tests/can-tricks.test.mjs` und `tests/can-balance.test.mjs`.

*   **Duell, drei Dosen.** Jeder hat eine Taste. Es zählt die Zeit für alle drei zusammen, deshalb werden immer alle drei getrunken.
*   **Eine Dose:**

    | Phase | Was man tut | Der Kniff |
    | :--- | :--- | :--- |
    | Stechen | tippen, wenn die Luftblase unter dem Schlüssel ist | Die Dose ist eine Wasserwaage. Von Dose zu Dose wandert die Blase schneller, mit Promille auch. Das schlechteste Loch lässt 30 % weniger durch. Nach 5 s stupst einen jemand an |
    | Warten | nichts | Der Bulldog hupt 1,1 bis 3,2 s nach dem zweiten Loch. Ab Dose 2 muht meistens vorher die Kuh. Wer drückt, duscht, und wischt sich noch 1 s nach der Hupe die Augen |
    | Trinken | **halten** = trinken, **loslassen** = schlucken, Dose hinter den Rücken | Sind die Backen voll (ab 72 %), wird das Fass **golden**. Wer jetzt loslässt, schluckt dreimal so schnell und bekommt einen Kreidestrich, ab 90 % zwei. Jeder Strich lässt es 4 % schneller laufen, bei fünf ist Schluss. Das goldene Fenster ist 0,3 s lang und wird mit jedem Strich kürzer. Wer platzt, hustet 1,3 s, und die Striche sind weg (auch beim Erwischtwerden) |
    | Zerdrücken | noch einmal tippen | Erst mit dem KLONK steht die Uhr |

*   **Der Wirt:** Sein Schatten kommt an der Plane entlang, riesengroß, mit Bauch, Schnauzer und Schlüsselbund, bleibt kurz stehen und geht zum Ausgang. Dann geht die Plane auf, und 0,45 s später zählt es: Wer jetzt noch trinkt oder zerdrückt, wird 1,8 s lang geschimpft. **Solange er den einen schimpft, kann der andere trinken.** Er kommt für beide gleich, egal was sie tun.

    | Dose | Wer kommt |
    | :--- | :--- |
    | 1 | nur der Wirt, und er lässt sich Zeit |
    | 2 | unter den ersten beiden ist einer harmlos: die Bedienung, Opa auf Klosuche oder der Wolpertinger. Wer sich vor denen versteckt, verliert Zeit |
    | 3 | Der Wirt dreht sich in der Tür noch einmal um. Solange die Plane einen Spalt offen steht und der Schnauzer herausschaut, ist er noch da |

*   **Trinken und Luftholen:** Man soll es spüren, ohne hinzuschauen. Jedes Gluck klettert eine Stufe die Tonleiter hinauf, solange die Backen voller werden; bei Gold klingelt es. Loslassen heißt: Schluck (einmal in die Knie), „AAAH!“ mit einer Atemwolke in der kühlen Nacht, und vor dem nächsten Ansetzen hört man das Luftholen durch die Nase. Der Bauch wächst von Dose zu Dose.
*   **Anzeige:** die beiden Dosen unten im Bild. Jemand hat sie aufgesägt, damit man hineinschauen kann: Das Bier läuft zum Mund hin, schwappt zurück, schäumt und perlt, rechts stehen Eichstriche für ein, zwei und drei Viertel, und die Dose zieht sich zusammen, je leerer sie ist. Obenauf schwimmt eine **Wespe** im Schwimmring, weil an jedem Biertisch eine ist; ist die Dose voll, taucht sie mit Schnorchel. Wird die Dose platt, sitzt sie längst auf der nächsten. Die Backen sieht man im Gesicht und am Ring der Fässer. Zeiten und Striche stehen mit Kreide auf der Bordwand.
*   **Gegnerin für Übriggebliebene:** Burgl von der Landjugend. Ihr gehört der Bulldog. Gegen einen Partygast gewinnt sie jedes vierte Duell, gegen einen Anfänger drei von vier.
*   **Musik:** Schumanns *Fröhlicher Landmann*, dumpf durch die Plane (`MusicPlayer.setMuffled()`) und laut, solange sie offen ist. Dazu Grillen, Kies und der Schlüsselbund: Wer da kommt, kann man auch hören.
*   **Schluss:** ein Rülpser, zweimal vom Silo zurück, dann ist die Batterie vom Bulldog leer.
*   **Wertung:** `1,4 + 7,4 · e^(−(Zeit − 23,5) / 17)`, dazu 0,9 für den Sieger: 25 s sind 8,2, 30 s 6,4, 36 s 4,9, 45 s 3,5 Punkte. Fehler sind Frühstart, Husten und Erwischtwerden.
*   **Weltrekord:** die schnellste einzelne Dose, 7,00 s. Seit es die Striche gibt, zählt eine neue Liste (`dosenstechen_2`).
*   **Wie viele schaffen sie?** Simulierte Spieler (Mitte, alle drei Dosen): Anfänger 36 s, Partygast 32 s, Stammgast 28 s, Champion 25 s. Jede Stufe schlägt die darunter in acht bis neun von zehn Duellen. Hämmern, Festhalten und Nichtstun bringen nichts, und wer nie zur Plane schaut, verliert vier von fünf Duellen gegen einen, der es tut. Ein Duell dauert etwa eine Minute.
*   **Alkohol-Auswirkung:** +0,4 ‰. Ausdauer macht die Backen größer, schlechte Technik die Blase schneller und den Weg zum Mund länger. Ein oder zwei Getränke davor helfen einem Partygast ein wenig, ab 1,2 ‰ schadet jedes weitere.
*   **Die acht Tricks:** Jeder hat seinen **einmal in drei Dosen**, und er kommt von selbst. In der ersten Dose nie, da lernt man noch. Haben beide einen, der seinen eigenen Moment braucht, bekommt der eine Dose 2 und der andere Dose 3. Wer den Wirt dafür braucht, zu dem kommt er in dieser Dose zuerst. Nur der Engel wartet nicht, und eine Eisenstirn hat man den ganzen Abend.

    | Trick | Wann | Was er tut | Was es kostet | Was man sieht |
    | :--- | :--- | :--- | :--- | :--- |
    | Stammgast (Sepp, Vroni) | der Schatten vom Wirt kommt | Dieter nimmt die Dose, solange der Wirt schaut („MINE!“). Der Daumen darf unten bleiben, danach geht es sofort weiter | einen Schluck, 3 % | Dieter taucht hinter dem Strohballen auf, pfeift auf zwei Fingern und trinkt. Er ist Richter, er darf das („EVENING, DIETER!“) |
    | Turboschlund (Xaver, Resi) | Dose angesetzt, höchstens 88 % drin | ein Zug, ein Drittel weg | viermal **Schluckauf**, je 0,6 s | SCHLURP!, die Dose zieht sich zusammen, der Schluck wandert den Hals hinunter, HIC! mit Luftsprung |
    | Charmeur (Flori, Zenzi) | der Schatten vom Wirt kommt | Die Kuh stellt sich davor. Der Wirt sieht eine Kuh („NICE COW.“), dahinter wird weitergetrunken | sie will ein Bussi, 0,5 s | Kussherz, die Kuh steigt mit Blumenkranz auf den Anhänger. Ihre Zunge kommt überall hin |
    | Raketenfurz (Hias, Gretl) | Dose angesetzt | hebt ab und trinkt oben 17 % | Clara hält sich die Nase zu | grüne Wolke, zwei Beine in der Luft, eine Landung, die die Bretter merken. Der andere hält sich die Nase zu |
    | Schläfer (Wastl, Toni) | die Plane geht auf | schläft im Stehen und nuckelt weiter, auch wenn der Wirt schaut („SHHH!“) | wacht mit Husten auf, 0,65 s | Zipfelmütze, und auf der Dose ein Schnuller |
    | Jodler (Korbi, Mitzi) | die Plane geht auf | das Echo antwortet hinter dem anderen, und der Wirt schaut nur noch den an („WAS THAT YOU?“) | 0,8 s fürs Jodeln, und Svetlana hasst es | beide Hände am Mund, Ringe, und der andere weiß von nichts |
    | Glückspilz (Girgl, Liesl) | beim ersten Missgeschick, auch schon in Dose 1 | zu früh gestochen: ein Schirm. Zu voll genommen: er klopft auf den Rücken. Erwischt: Aus der Dose wird ein Blumentopf („NICE GERANIUMS!“) | nichts, aber nur einmal | der Engel, klein und mit Schirm, oder zwei Hände voll Geranien |
    | Eisenleber (Alois, Traudl) | nach dem letzten Tropfen | die Dose wird an der Stirn von selbst platt, der Tipp entfällt. Unter den Augen vom Wirt wartet sie | nichts | CLANG!, und es ist nicht die Stirn, die nachgibt |

*   **Was die Tricks bringen:** Simuliert, je 500 Duelle gegen jemanden, der gleich gut ist und keinen Trick hat: Mit Trick gewinnt man 52 bis 71 von 100 Duellen statt etwa 50. Mit dem, was die Jury dafür gibt oder nimmt, sind das 0,1 bis 0,9 Punkte. Am meisten bringen einem Anfänger Dieter und der Engel, einem Champion die Kuh und Dieter. Jodler und Eisenstirn bringen Zeit, aber wenig Punkte.
*   **Eine Sprechblase nach der anderen:** Der Wirt hat das erste Wort. Solange er redet oder schimpft, sagt sonst keiner etwas, der Schluckauf steht dann nur am Fass.

### Disziplin 7, das Finale: „Der Volksfestlauf“ (*The Fair Run*)
*Laufen, stehen bleiben, ruhige Hand beweisen, weiterlaufen: wie der Biathlon in „Winter Games“, nur mit Weißbier. Los geht es um Mitternacht, im Ziel geht die Sonne auf.*

> **Stand:** Der Lauf ist spielbar, `js/disciplines/fair-run/`. Die Regeln stehen ohne Bild und Ton in `course.js` (Strecke, lang und kurz, Hindernisse) und `Runner.js` (Beine, Puls, Missgeschicke), der Ablauf in `FairRun.js`. Was man sieht: `js/shared/fair/backdrop.js` (Himmel, Alpen, Dorf; auch hinter der Siegerehrung), `rides.js` (Fahrgeschäfte), `stalls.js` und `sights.js` (Buden und Sehenswürdigkeiten), `ground.js` (der Weg), `things.js` (was im Weg ist), `folk.js` (alle Figuren von der Seite), `scene.js` (alles zusammen), `finish.js` (hinter der Ziellinie), `hud.js`. Die Stationen liegen in `stations/`. Die acht Tricks: `tricks.js` (Zahlen und Texte), `trickViews.js` und `stations/heavenView.js` (Bilder), `trickNoises.js` (Geräusche). Geprüft in `tests/fair-run.test.mjs` und `tests/run-tricks.test.mjs`, simulierte Läufer in `tests/run-bots.mjs`.

*   **Einer nach dem anderen**, der Letzte der Gesamttabelle zuerst, der Führende zuletzt (`chase: true`).
*   **Zwei Knöpfe:** **A halten** = rennen (118 px/s), loslassen = traben (62 px/s). **B** = springen, 0,6 s in der Luft.
*   **Puls:** Rennen füllt ihn in 9,5 s, Traben leert ihn doppelt so schnell. Voll heißt Seitenstechen: 1,9 s fast stehen bleiben und danach nur halb erholt. Man sieht ihn am Ring von Fass A und an roten Backen, hört ihn als Herzschlag, und die Kapelle wird schneller.
*   **Was im Weg ist:**

    | Sorte | Was | Wer trabt | Wer rennt |
    | :--- | :--- | :--- | :--- |
    | liegt da | Bierpfütze, Huhn, Kiste, Waldis Leine, Zuckerwatte, Strohballen, Gans (kommt entgegen), das Tau vom Unterdorf, der Schlauch der Feuerwehr, Schlafende | muss springen | muss springen |
    | hoch | die Bedienung mit fünf Mass (kommt entgegen) | duckt sich von selbst | hat sie im Gesicht |
    | geht hin und her | zwei, die singen, die Blaskapelle, die Kuh, der Bulldog, Opa | wartet höflich („AFTER YOU“) | braucht die Lücke |

    Ein Missgeschick kostet 1,5 bis 2,4 s, und ausgeruht ist man danach nicht. Wer in einer Lücke schon drin ist, wird durchgelassen. Den Tieren passiert nie etwas.
*   **Wann man stolpert:** Was am Boden liegt, trifft nur in der Mitte. `wide` in `course.js` ist schmaler als das Bild, und die Zehen stehen nur 5 px vor (`TOES`). Bei Waldi zählt der Hund mit dem gespannten Stück Leine, nicht das Herrchen dahinter.
*   **Am WC-Schild springt niemand:** Dort heißt B abbiegen. Deshalb liegt vom Schild bis gut 50 px dahinter nichts, wofür man springen müsste (`RUN_UP` in `course.js`).
*   **Wann man springt:** Über dem Nächsten, das einen Sprung braucht, hängt ein **B**. Solange ein Sprung jetzt darüber hinweg reicht, leuchtet es grün, und das Fass B auch (`runner.hop`). Für alles, was man laufen lassen muss, sagt Fass A `LET GO!` (`runner.trouble`), und die Bedienung ruft „DUCK!“.
*   **Jeden Abend neu, für alle gleich:** Was im Weg liegt, würfelt der Erste aus (`dice(seed)`), alle anderen laufen dieselbe Strecke.
*   **Der Schatten:** Der bisher Schnellste läuft als Schatten mit. An jeder Station gibt es eine Zwischenzeit mit dem Abstand zu ihm.
*   **Strecke:** gut 1000 m in fünf Abschnitten: Festzelt, Budengasse, Vieh, Technik, Morgen hinter den Wohnwagen. **Ab fünf Spielern die kurze** (`SHORT`): dieselben Stationen, weniger dazwischen, rund 20 s schneller, ohne Weltrekord.
*   **Laternen** stehen in den Lücken (`Course.lampPoles()`), nie unter einem Dach oder Wagen, und an Start und Ziel hängen sie am Tor.
*   **Licht:** neun Stufen von Mitternacht bis Sonnenaufgang, jede nur eine andere Palette (`fair0` bis `fair8`, `far0` bis `far8` in `render/light.js`, Bilder in `render/plate.js`). Beim Training ist es Vormittag.
*   **Musik:** Offenbachs *Höllengalopp*, so schnell wie der Puls (`MusicPlayer.setPace()`). Im Karussell *Über den Wellen*, ein Takt in der Sekunde (`BAR`), damit das ganze Zelt mitschunkeln könnte: Balalaikas im Tremolo, Zither und Geigen, die in jeden Ton hineinrutschen. Die ersten zwei Takte schwillt es nur an, mit dem Kirchturm kommt die Melodie, und nach genau acht Takten geht es rückwärts: dieselben Töne von hinten nach vorn (`wellen_retour`), wie auf einem Tonband.
*   **Wertung:** `1 + 8,8 · e^(−(Zeit − 87,7) / 21,5)`: 88 s sind 9,7, 94 s 7,6, 100 s 6,0, 114 s 3,6 Punkte; auf der kurzen Strecke mit 67,7 und 16,5. Wer im Karussell nicht alles bei sich behält: ein Punkt Abzug. **Das Finale zählt doppelt** (`counts: 2`). **Fehler zählen als Flecken:** Jeder Zusammenstoß, jedes Seitenstechen und jeder Patzer hat schon Zeit gekostet. Die Jury sieht nur, was davon auf dem Hemd geblieben ist: je vier einen Fleck, höchstens zwei (`stainsOf`). **Weltrekord:** 86,0 s.
*   **Wie viele schaffen sie?** Simulierte Läufer (Mitte): Anfänger 109 s, Partygast 98 s, Stammgast 93 s, Champion 91 s (kurze Strecke: 84, 75, 72, 70 s). Auf beide Knöpfe hämmern: 145 s. Nur den Knopf halten: 175 s. Nichts tun: 213 s, und auch so kommt man ins Ziel.
*   **Alkohol-Auswirkung:** +0,5 ‰, das Weizen. Ausdauer lässt den Puls langsamer steigen, schlechte Balance macht das Tempo kleiner, schlechte Technik den Ring beim Dosenwerfen größer, und Kraft hilft am Lukas.

**Leicht zu lernen, schwer zu meistern.** Jede Station geht mit einem Knopf und einem Gedanken, und niemand bleibt stecken. Dazu hat jede genau **einen goldenen Moment** für den, der es richtig kann. Wer ihn erwischt, ist schneller und bekommt ein **Lebkuchenherz** (`hearts.js`):

*   **Golden heißt jetzt.** Im Glas, an der Wurst, am Lukas und am Fass ist es immer dieselbe Farbe.
*   **Das Herz an der Ecke der Bude** ist rot, solange es noch zu haben ist, und bricht, sobald nicht mehr (`hopes`). So lernt man ohne ein Wort, worauf es ankommt.
*   **Gewonnen** hängt es kurz groß im Bild, fliegt auf die Bande und bleibt dort statt des Zeichens der Station. Auf der Ergebnistafel steht `HEARTS:4/6`. Punkte gibt es dafür keine: Die gesparte Zeit ist der Lohn.
*   **Tricks gewinnen keine Herzen** (`golden: null`), dann gibt es eben nur fünf.

| Station | So lernt man es | So meistert man es: das Herz | Was es bringt |
| :--- | :--- | :--- | :--- |
| Weizen | im Grünen bleiben | im **goldenen** Teil knapp unter dem Schaum trinken, ohne abzusetzen | läuft fast doppelt so schnell; danach ein Rülpser, und der Puls fällt auf 40 % |
| Dosen | irgendwo unten treffen | mit einem Ball übrig abräumen. Auf der mittleren unteren Dose ist ein **Herz**: genau dort fallen alle sechs auf einmal | jeder gesparte Ball ist gut eine Sekunde |
| Würstchen | pusten, bis es grün ist, dann beißen | sofort zubeißen, wenn der Mund leer ist (goldener Rahmen). Jeder Biss in der Reihe geht schneller | der halbe Meter in 3,5 statt 6 s |
| Lukas | hoch und loslassen | im goldenen Feld loslassen, und zwar beim **ersten** Schlag. Ein heißes Herz und der halbe Meter machen das Feld breiter | ein Schlag kostet 1,8 s; danach fällt der Puls auf 30 % |
| Karussell | A bei der Kirche, B wenn es hochkommt | alle sieben Türme und alle drei Schlucker | man torkelt nicht |
| Klo | loslassen, wenn jemand kommt | alles **in einem Zug**. Je länger es läuft, desto schneller läuft es. Wer früh abbiegt, hat weniger dabei und mehr Chancen | 1 bis 2 s |

**Wer schafft wie viele?** Simuliert, von sechs: Anfänger 1, Partygast 2 bis 3, Stammgast 4, Champion 5. Alle sechs gelingen dem Champion in jedem fünften Lauf. Vorher machte Können am Lukas keinen Unterschied (alle brauchten im Schnitt zwei Schläge, der Puls entschied), und Weizen, Wurst und Klo waren nach wenigen Läufen ausgelernt.

**Die fünf Stationen** (Regeln ohne Bild in `stations/`, die Uhr läuft weiter, der Puls sinkt derweil):

| Station | Was man tut | Was schiefgeht | Puls |
| :--- | :--- | :--- | :--- |
| **Weizenstand** (`Wheat.js`) | Drei Leute in der Schlange: **A**, solange der Vordermann wegschaut (erst „?“, dann „!“). Dann das Glas: **A halten** kippt es. Je leerer, desto weiter muss es | Ellbogen und ein Platz zurück; zu weit gekippt: Schaum in der Nase, Niesen, 1 s | egal |
| **Dosenwerfen** (`Alley.js`) | Der Ring kreist über den sechs platten Dosen vom Dosenstechen, **A** wirft. Drei Bälle. Wer unten zwischen zwei trifft, räumt fünf ab, wer das Herz trifft, alle | Jede Dose, die stehen bleibt: eine Runde um den Misthaufen, mit Gans | **ruhig:** Der Ring wird bis zu viermal so groß und schneller |
| **Würstchen** (`Grill.js`) | **A** = Wiener (4 Bissen, Puls steigt danach 10 % langsamer), **B** = halber Meter (9 Bissen, viel mehr Luft, Kraft für den Lukas). Dann **B** pusten, **A** beißen | Zu heiß: Zunge verbrannt, 1,1 s. Zu schnell: verschluckt | egal |
| **Hau den Lukas** (`Striker.js`) | **A halten** holt aus, der Zeiger steigt, im goldenen Feld loslassen (Fass A sagt `NOW!`). So oft, bis die Glocke läutet; jeder Schlag treibt den Puls, und das Feld wird jedes Mal breiter | Zu früh oder zu spät: „ONLY GRANDMA!“ | **hoch** macht das Feld breiter, der halbe Meter auch |
| **Kettenkarussell** (`Ride.js`) | Dauert für alle gleich lang, gut 17 Walzertakte. Ein großer Ring zieht sich um den kleinen zusammen: **A**, wenn beide aufeinanderliegen, denn dann ist auf der Eins der Kirchturm da (siebenmal). Beim ersten Mal wird er nur gezeigt, und niemand kann etwas falsch machen (`SHOWN`). **B**, wenn etwas hochkommt und zwischen den Strichen ist; der Ball wird golden und das Fass sagt `GULP!`: dreimal schlucken, das letzte Mal, wenn man schon steht. Auf halber Strecke geht es rückwärts | Eine Kuh angeschaut, den Turm verpasst, nicht geschluckt: Der Magen steigt. Ist er voll, gehen unten die Schirme auf, und es kostet einen Punkt | egal |

*   **Niemand bleibt stecken.** Die Schlange rückt von selbst nach, der Ball fliegt nach 5 s allein, der Koch füttert, und nach 5 s oder sieben Schlägen macht es der Schmied mit einem Finger. Alles davon ist langsamer als selber machen.
*   **Wiener oder halber Meter** ist ungefähr gleich schnell (Unterschied in der Simulation unter 2 s). Schwer im Magen liegt der halbe Meter erst im Karussell (`weight`).
*   **Wem es im Karussell schlecht wird:** Es zählt, was man gegessen hat, wie viel Balance der Abend übrig gelassen hat, und ob die Blase drückt. In der Simulation behalten Stammgäste und Champions so gut wie immer alles bei sich, Partygäste verlieren es nüchtern fast nie und mit 1 ‰ in einem von zehn Fällen, Anfänger nüchtern in 4, mit 1 ‰ in 7 von 10. Danach torkelt man, je schlechter einem ist, desto länger (0,5 bis 2,9 s).
*   **Die Schlange und das Würfeln** sind für alle an einem Abend gleich (`dice(seed + 7)`).
*   **Nahaufnahmen:** Weizen, Dosen, Wurst und Karussell zeigt ein Rahmen in der Mitte (`panel.js`), die Schlange, die Strafrunden und der Lukas bleiben in der Laufansicht (`outside.js`).

**Blase und Boxenstopp** (`Runner.js`, Regeln vor Ort in `stations/Loo.js`, die Verstecke in `stations/spots.js`):

*   **Die Blase** ist der Ring von Fass B. Sie füllt sich von selbst, mit jedem Promille vom Abend schon am Start ein Stück weiter, und das Weizen kommt über eine halbe Minute nach. Ab 72 % läuft man mit zusammengekniffenen Knien (10 % langsamer), ab 90 % springt man nicht mehr, bei 100 % muss man.
*   **Abbiegen:** An den vier Schildern „WC 2 KM“ mit **B**, sobald sich ein Drittel angesammelt hat; ein grünes B hüpft dann auf dem Schild. Dort liegt nie etwas im Weg. Wer bis zum Äußersten wartet, muss dort los, wo er gerade ist: Der Weg ist um die Hälfte weiter, und es zählt als Patzer.
*   **Spurt:** **A hämmern.** Alle paar Meter steht wieder ein Schild, darauf steht 2 KM. Die Tür ist zu, im Herz sind zwei Augen: *Occupied!*
*   **Kreativ werden:** **A halten**, solange keiner da ist. Wer brummt, kommt gleich (*Stop!*), dann schaut er. Je voller die Blase, desto länger dauert es.

    | Schild | Wo | Wem es gehört | Was davon wird |
    | :--- | :--- | :--- | :--- |
    | 1, vor dem Weizen | Geranien | dem Wirt, er macht das Fenster auf | Sie blühen, bis die Schmetterlinge kommen |
    | 2, vor den Dosen | Tuba | dem Tubisten, er kommt oft | Wer drin wohnt, spannt den Schirm auf |
    | 3, vor der Wurst | Kühler vom Bulldog | Burgl | Er dampft und macht zufrieden die Lampen halb zu |
    | 4, vor dem Lukas | Feuertonne | der Feuerwehr | Das Feuer geht aus |

*   **Wann lohnt es sich?** Schild 2 ist am schnellsten (und macht die Hand für die Dosen ruhig), Schild 3 kostet 1 bis 2,5 s mehr, gar nicht abbiegen 2 bis 5 s. Schild 1 geht nur, wenn man vorher schon ordentlich getrunken hat.
*   **Niemand bleibt stecken:** Man läuft auch ohne Hämmern an, und nach 2,4 s ohne Daumen hilft die Natur.
*   Zu sehen sind immer nur Hut oder Frisur, bei Männern wie bei Frauen. Erst wer erwischt wird oder fertig ist, steht auf.

**Was das Dorf aufgestellt hat** (`village.js`): Nichts davon steht im Weg, und keine Zeit hängt davon ab. Über dem Weg hängen *Halfway* (50 %), *Not yet* (70 %) und *Still 2 km* (88 %). Kurz vor dem Karussell steht die Haltestelle, der Bus überholt und hält nicht. Quer über der Linie ist ein Zielband gespannt: Es reißt genau dann, wenn die Uhr stehen bleibt, flattert dem Läufer eine Sekunde um die Brust und liegt dann im Staub. Daneben steht Clara mit der Stoppuhr, auf dem Bogen sitzt die Henne, und hinter dem Zaun (*Breakfast is beer*) steht, wer aufgestanden ist. Der Opa ist auch aufgestanden, aber nur mit den Füßen. `castOf()` verteilt die erste Reihe für den ganzen Abend auf Fässer, Hindernisse, Schlange und Ziel, so dass niemand zweimal im Bild ist.

**Hinter der Ziellinie** (`finish.js`): noch zwei Schritte mit den Armen oben, dann die Knie, dann das Gras. Dort liegen schon alle, die an dem Abend vorher dran waren (`evening.field`). Dann die **Erste Hilfe** (`FALLS`): Ein Feuerwehrmann mit Armbinde (ein Herz) kommt mit der Schubkarre, kniet sich hin, steckt einen Schlauch an den Trichter und lässt eine ganze Mass hineinlaufen. Man sieht jeden Schluck durch den Schlauch wandern und hört ihn. Nach gut 5 s ist man wieder auf den Beinen, mit der Tischdecke als Umhang und einer Mass in der Hand. Wer vorher dran war, steht noch da und prostet, und jeder Zweite ist unter seiner Tischdecke eingeschlafen.

**Die acht Tricks** (`tricks.js`): Jeder hat seinen auf jedem Lauf, lang oder kurz, und er kommt von selbst, immer an derselben Stelle. Einen dritten Knopf braucht niemand.

| Trick | Wo | Was er tut | Was es kostet | Was man sieht |
| :--- | :--- | :--- | :--- | :--- |
| Stammgast (Sepp, Vroni) | Weizenstand | Die Schlange tritt zur Seite, das Glas trinkt man selber | nichts | Dieter steht seit vier Uhr ganz vorn und winkt mit dem Weizen („HERE!“). Über der Theke hängt sein Handtuch |
| Turboschlund (Xaver, Resi) | Würstchen | Die ganze Wurst in einem Zug, ohne Pusten | Sie liegt im Karussell schwerer im Magen, und man hat viermal Schluckauf | SCHLURP!, Senf und Servietten fliegen hinterher, und der Koch hängt noch an der Gabel. HIC! mit Luftsprung |
| Charmeur (Flori, Zenzi) | *Miss Milk: The Final* | Die Siegerin springt vom Podest und trägt einen gut vier Sekunden im Galopp, über alles, was im Weg liegt. Vor einem WC-Schild hält sie an, wenn die Blase es braucht | Sie will ein Bussi, 0,7 s | Blumenkranz, Glocke, Herzen, eine Zunge wie ein Fußabstreifer. Auf dem Podest steht ein Schild: BACK SOON |
| Raketenfurz (Hias, Gretl) | gleich nach der Wurst | Zweieinhalb Sekunden Tiefflug über alle Hindernisse | Clara hält sich die Nase zu | Kraut trifft Wurst: Feuer, grüne Wolken, und ein Huhn, das nebenher fliegt und sich wundert |
| Schläfer (Wastl, Toni) | Karussell, ab dem Rückwärtsgang | Schläft, und im Schlaf kommt nichts mehr hoch | Rennen kann man im Schlaf nicht: Er schlafwandelt ins Ziel | Zipfelmütze und Schnarchblase, unten legt das ganze Dorf den Finger auf den Mund. Dann mit der Kerze in der Hand zur Linie, wo der Hahn kräht: GOOD MORNING! |
| Jodler (Korbi, Mitzi) | nach dem Weizen und nach der Wurst | Was im Weg ist, hüpft über die Absperrung, auch die Pfütze | Svetlana hasst es | beide Hände am Mund, Ringe, und die Alpen antworten: DIO... DIO.. DI. |
| Glückspilz (Girgl, Liesl) | am ersten WC-Schild | Der Engel lässt an zwei Seilen ein eigenes Häusl herunter. Kein Spurt, kein Verstecken | nichts, aber nur einmal | Es ist aus Gold, es ist frei, es gibt Papier und eine Zeitung |
| Eisenleber (Alois, Traudl) | Hau den Lukas | Ein Schlag mit der Stirn, und die Glocke läutet | nichts | Nieten auf der Stirn, Funken, und daneben lehnt der Hammer, den keiner gebraucht hat |

*   **Was die Tricks bringen:** Simuliert auf beiden Strecken: bis zu 4 s, meistens 1 bis 3. Mit dem, was die Jury dafür gibt oder nimmt, sind das 0 bis gut 1 Punkt. Am wenigsten hat ein Champion vom Schläfer, denn dem wird es auch wach nicht schlecht; ein Anfänger spart damit in jedem zweiten Lauf den Punktabzug.
*   **Der Schatten** des Schnellsten reitet mit, wenn der Schnellste geritten ist.

### Der Kindertag (*Kids' Day*)

Vier der sieben Disziplinen, ohne einen Tropfen Bier. Sie stehen in `js/disciplines/kids.js` und sind dieselben wie am Abend, unter eigener ID (`like` nennt das Vorbild) und mit eigenen Rekorden. Chug Siphon, Table Four und Can Stab fehlen: Dort ist das Trinken das Spiel.

| Disziplin | Was anders ist | Rekord |
| :--- | :--- | :--- |
| **Mug Lift** | nur der Name und was im Krug ist | `20 s` statt `32 s` |
| **Finger Pull** | Wo Xaver und Resi einen Schnaps kippen, beißen sie in eine Chili. Das Feuer bleibt | `90 kg` statt `110 kg` |
| **Bottle Caps** | nichts, außer dem Krug unter der Kante | `25` statt `37` |
| **The Fair Run** | eigene Strecke (`KIDS` in `course.js`): so kurz wie die kurze, keine Betrunkenen, **Zuckerwatte statt Weizen**; im Ziel ein Eimer Wasser statt des Trichters | `85 s` |

*   **Die Zuckerwatte** (`stations/Candy.js`): Zuerst die Schlange wie beim Weizen (`stations/Queue.js`). Dann fliegt ein Büschel Zucker in der Trommel herum. Ist es beim Stecken, fängt `A` es ein: im Grünen zählt es eins, im Goldenen zwei. Wer daneben drückt, hat Luft am Stecken und wartet 0,45 s. Bei sechs ist die Wolke so groß wie der eigene Kopf, und dann hilft nur noch beißen: achtmal `A`. Wer nur Gold erwischt, bekommt ein Lebkuchenherz. Nach 18 s holt sie der Wind, und es geht trotzdem weiter.
*   **Zucker macht durstig:** Zur Watte gibt es ein Kracherl. Die Blase drückt also auch hier, und das Klo ist auch hier besetzt.
*   **Die Jury hat es nicht eilig:** Wer das erste Mal läuft, braucht in der Simulation etwa 87 s und bekommt gut 6 Punkte, ein Champion mit 75 s über 9.
*   **Keine Promille:** Keine der vier bringt welche, niemand hat eine Flasche dabei, also gibt es auch keinen Gang hinters Zelt. Die Spalte fehlt auf der Tafel.
*   **Was geredet wird,** läuft durch ein Wörterbuch (`js/shared/kids/words.js`): Ganze Zeilen werden ersetzt, in allen anderen einzelne Wörter. Wer eine neue Zeile fürs Zelt schreibt, muss nicht an die Kinder denken, denn `tests/kids.test.mjs` liest alles, was im Dorf geschrieben steht, und schlägt Alarm.
*   **Wie lange er dauert:** vom Schild auf der Tafel bis zum Ende der Siegerehrung, und danach, bis jemand beim Wirt etwas anderes will. Anmeldung und Tafel sind so lange ebenfalls kindgerecht.

---

## 3. Promille und Lieblingstrunk

> **Stand:** spielbar. Wirkung in `js/shared/promille.js`, Getränke in `js/shared/athlete/drinks/`, Bildschirm in `js/ui/BreakScreen.js` und `js/ui/behindTheTent.js`, Buchhaltung in `Tournament.js`. Geprüft in `tests/drinks.test.mjs`.

1.  **Der Pegel steigt nur, wo getrunken wird.** In allen anderen Disziplinen bleibt er gleich oder sinkt (`promille` in der Beschreibung der Disziplin, darf negativ sein). Unter 0 geht es nicht.
2.  **Jeder Athlet hat seinen Lieblingstrunk dabei**, genug für **drei Portionen je Turnier**. Getrunken wird **zwischen den Disziplinen**, hinter dem Zelt, unmittelbar bevor man an der Reihe ist. Vor einem Duell gehen beide, einer nach dem anderen. Wie man die drei verteilt, ist jedem selbst überlassen.
3.  **Niemand muss.** Wer nicht will, geht mit einem Tipp weiter. Wer nichts mehr hat, kommt gar nicht erst hinter das Zelt.
4.  Vor der ersten Disziplin gibt es keine Pause: Alle beginnen nüchtern. Eine Revanche füllt nichts nach, ein ganzes neues Turnier schon.

### Was Promille bewirken

Für alle Disziplinen gleich, 1,00 ist nüchtern:

| ‰ | Kraft | Ausdauer | Balance | Technik |
| :--- | :--- | :--- | :--- | :--- |
| 0,4 | 1,10 | 1,16 | 0,63 | 0,83 |
| 0,8 | 1,20 | 1,33 | 0,39 | 0,64 |
| 1,2 | 1,26 | 1,43 | 0,25 | 0,48 |
| 1,6 | 1,29 | 1,48 | 0,18 | 0,37 |

Kraft und Ausdauer steigen anfangs und dann kaum noch, Balance und Technik fallen immer weiter. Deshalb lohnt sich nie alles auf einmal, und die Reihenfolge der Disziplinen ist Teil der Taktik:

| Disziplin | Gefragt (`needs`) | Promille danach | Ein Trunk davor |
| :--- | :--- | :--- | :--- |
| Trichter-Exen | Ausdauer, Technik | +0,4 | – (erste Disziplin) |
| Masskrug-Stemmen | Kraft, Ausdauer, Balance | −0,1 | hilft, aber nur einer oder zwei |
| Zuprosten | Ausdauer, Technik | +0,3 | einer oder zwei helfen: Es läuft schneller |
| Fingerhakeln | Kraft, Ausdauer, Technik | −0,1 | hilft ein wenig, aber nur einer |
| Kronkorkenschnippen | Technik | 0 | schadet, je mehr, desto deutlicher |
| Dosenstechen | Ausdauer, Technik | +0,4 | einer oder zwei helfen ein wenig |
| Volksfestlauf (Finale) | Kraft, Ausdauer, Balance, Technik | +0,5 | hilft am Lukas, stört beim Dosenwerfen; ab dem dritten wird man langsam |

### Stärke der Getränke

0,2 bis 0,4 ‰ je Portion. Mann und Frau mit demselben Trick haben gleich starke Getränke, eine eiserne Leber (Alois, Traudl) spürt nur die Hälfte. Wer was trinkt, steht bei den [Figuren](./bierfest-games-characters.md#what-they-have-brought-along).

---

## 4. Datenstrukturen für Disziplinen

Für das Speichern und Laden von Turnierzuständen deklariert die Spieldisziplin ihre Ergebnisse in folgender JSON-Struktur, die an das Haupt-Framework zurückgegeben wird:

```json
{
  "discipline_id": "masskrug_stemmen",
  "player_results": [
    {
      "player_id": "p1",
      "raw_value": 45.8,
      "unit": "seconds",
      "calculated_score": 9.2,
      "promille_added": 0.1
    },
    {
      "player_id": "p2",
      "raw_value": 22.1,
      "unit": "seconds",
      "calculated_score": 4.5,
      "promille_added": 0.1
    }
  ]
}
```
