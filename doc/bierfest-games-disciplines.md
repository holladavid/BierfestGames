# Detail-Spezifikation: Die Trink-Disziplinen (Minispiele)

Dieses Dokument definiert die spielmechanischen Details, die Eingabesteuerung und die softwareseitige Implementierung der einzelnen Trink-Disziplinen unseres Retro-Partyhits im Stil von *Summer Games* [36] und *World Games*.

## 1. Das modulare Disziplinen-Interface (`IDiscipline`)

> **Stand v0.4.0:** Umgesetzt ist die Schnittstelle als `DisciplineRunner` + `DisciplineRun` mit einer Registry in `js/disciplines/`. Verbindlich ist [`ADDING_A_DISCIPLINE.md`](./ADDING_A_DISCIPLINE.md); der folgende Entwurf ist der ursprüngliche Plan.

Um eine saubere Software-Architektur zu gewährleisten, wird jede Disziplin als eigenständiges Software-Modul implementiert, das eine standardisierte Schnittstelle bedient. Dies entspricht dem **Strategy Pattern** [1565] und erlaubt es dem globalen `TournamentManager`, Minispiele dynamisch zu laden, zu initialisieren und zu steuern.

```typescript
/**
 * Einheitliches Interface für alle Spieldisziplinen.
 * Ermöglicht die einfache Erweiterung des Turniers um neue Minispiele.
 */
interface IDiscipline {
    id: string;                  // Eindeutige Kennung (z.B. "masskrug_stemmen")
    name: string;                // Anzeigename für Menüs und Schiedsrichter
    description: string;         // Kurze Anleitung für den Ladebildschirm
    
    // Lebenszyklus-Methoden
    init(players: Player[], currentActivePlayerIndex: number): void;
    update(deltaTime: number, input: VirtualInputState): void;
    render(ctx: CanvasRenderingContext2D): void;
    
    // Status-Abfragen für den TournamentManager
    isFinished(): boolean;
    getScores(): Record<string, number>; // Spieler-ID -> Score (0.0 - 10.0)
    getDrunkennessDelta(): number;        // Erhöhung des Promillewerts des Spielers
}
```

---

## 2. Spezifikation der 4 Haupt-Disziplinen

> **Schauplatz und Kolorit** der beiden geplanten Disziplinen: Vorschlag im [Dorfkolorit](./bierfest-games-dorfkolorit.md#vorschlag-für-die-beiden-geplanten-disziplinen).

Jede Disziplin ist nach dem Prinzip **„Easy to Learn, Hard to Master“** entworfen. Die Steuerung ist auf genau **zwei Tasten** (bzw. Touch-Zonen / Gamepad-Buttons) reduziert, erfordert jedoch präzises Timing, Rhythmusgefühl oder Ausdauer.

### Disziplin 1: „Trichter-Exen“ (Siphon-Sprinting)
*Inspiriert vom 100m-Sprint in Summer Games [231, 36]. Ein reiner Schnelligkeits- und Rhythmustest.*

> **Stand v0.5.0:** Abwechselnd A und B rund um eine rote Schluckphase (`HOLD`). Wertung `10.0` bis 4,0 s, danach −0,6 je Sekunde; 0,4 ‰ je Durchgang. Dazu kommen die acht Figuren-Tricks (`js/disciplines/chug-siphon/tricks.js`).
>
> **Bühne:** Festzelt mit Gästen, Blaskapelle und erster Reihe (`js/shared/tent/Festzelt.js`), angezählt wird „Oans, zwoa, drei, g'suffa!“. Jeder Schluck spielt den nächsten Ton von *Trink, trink, Brüderlein trink*, ein Huster wirft das Lied an den Anfang der Zeile zurück.

*   **Szenario:** Der Charakter steht vor einem gefüllten Biertrichter. Sobald das Startsignal ertönt, läuft die Zeit.
*   **Eingabemechanik (Rhythmisches Button-Mashing):**
    *   Der Spieler muss abwechselnd die Tasten **BUTTON_A** und **BUTTON_B** drücken.
    *   **Der Rhythmus-Faktor:** Einfaches, unkontrolliertes Hämmern führt zum „Verschlucken“ (kurze Lähmungsanimation von 1,5 Sekunden, in der keine Eingaben registriert werden). Der Spieler muss einen gleichmäßigen, schnellen Rhythmus finden, um das Getränk optimal herabzuschlucken.
    *   Die Durchflussgeschwindigkeit erhöht sich proportional zur Frequenz der fehlerfreien Tastenwechsel.
*   **Siegerehrungs-Relevanz:** Gewertet wird die Gesamtzeit bis zum vollständigen Leeren des Trichters. Eine Zeit unter 4,5 Sekunden führt zu einer Richterwertung nahe 10.0.
*   **Alkohol-Auswirkung:** Erhöht den Promillewert des Charakters um **0,4 ‰**.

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
*   **Wie lange halten sie?** Simulierte Spieler (Mitte): erste Runde 13 s, Partygast 20 s, Stammgast 30 s, Champion 37 s. Wer nur festhält, schafft 9 bis 10 s, wer nur hämmert, 15 s.
*   **Alkohol-Auswirkung:** **0,1 ‰** je Durchgang. Wer schon mehr hat, zittert stärker.

### Disziplin 3: „Kronkorken-Flippen“ (Bottlecap-Skeet)
*Ein zweistufiger Präzisionstest mit physikalischen Hindernissen, ähnlich dem Tontaubenschießen [231, 36].*

*   **Szenario:** Der Charakter muss einen Kronkorken über einen langen Kneipentisch schnippen. Auf dem Tisch befinden sich zufällig platzierte Hindernisse (Bierpfützen, leere Gläser, Erdnussschalen). Am Ende des Tisches befindet sich eine Zielzone mit unterschiedlichen Punktebereichen (Sektoren von 1 bis 10).
*   **Eingabemechanik (Zweistufiges Timing):**
    *   **Schritt 1 (Winkel):** Ein Zeiger schwenkt auf einem Halbkreis hin und her. Der Spieler drückt **BUTTON_A**, um den Winkel des Schusses festzulegen.
    *   **Schritt 2 (Kraft):** Ein vertikaler Balken füllt und leert sich rasant. Der Spieler drückt **BUTTON_A** ein zweites Mal, um die Schnipp-Stärke festzulegen.
    *   **Physik-Engine:** Der Korken gleitet über das Canvas-Spielfeld. Bierpfützen bremsen ihn stark ab (Reibungskoeffizient erhöht), Gläser lassen ihn abprallen (elastischer Stoß).
*   **Siegerehrungs-Relevanz:** Gewertet wird der Sektor, in dem der Kronkorken liegen bleibt. Rutscht er über den Tisch hinaus, gibt es 0 Punkte.
*   **Alkohol-Auswirkung:** Erhöht den Promillewert um **0,0 ‰** (Präzisionsspiel vor dem Trinken).

### Disziplin 4: „Der Schlangenlinien-Lauf“ (The Drunken Walk)
*Ein Geschicklichkeits- und Reaktionstest, der die physische Beeinträchtigung durch Alkohol direkt spürbar macht [236].*

*   **Szenario:** Der Charakter schwankt im Zickzack-Kurs über eine kurvige, schmale Kneipengasse voller Hindernisse (Barhocker, schlafende Gäste, Pfützen).
*   **Eingabemechanik (Gegenlenken mit simuliertem Input-Lag):**
    *   Der Charakter läuft automatisch vorwärts und driftet ständig sinusförmig nach links oder rechts ab.
    *   Der Spieler muss mit **BUTTON_A** (Gegensteuern nach links) und **BUTTON_B** (Gegensteuern nach rechts) die Balance halten.
    *   **Der Alkohol-Effekt:** Je höher der aktuelle Promillewert des Spielers ist, desto größer ist das **Eingabe-Lag (Input-Lag)**. Ein Tastendruck wird bei 1,5 ‰ erst mit einer Verzögerung von z.B. 400 Millisekunden im Spiel registriert! Dies simuliert eindrucksvoll die verzögerte Reaktionszeit im betrunkenen Zustand [238].
*   **Siegerehrungs-Relevanz:** Gewertet wird die zurückgelegte Distanz, bis der Charakter stolpert oder den Gehweg verlässt.
*   **Alkohol-Auswirkung:** Erhöht den Promillewert des Charakters um **0,3 ‰** am Ziel (Strafbier).

---

## 3. Datenstrukturen für Disziplinen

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
