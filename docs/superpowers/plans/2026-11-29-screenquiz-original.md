# Screenquiz – unveränderte Originalanzeige

**Ziel:** Das vom Nutzer gelieferte Quiz als optionales Element über „Element hinzufügen“ anbieten, ausschließlich im Vor-/Nachprogramm; für Countdown zuschaltbar.

**Freigegebene Gestaltung:** Original HTML/CSS/JavaScript unverändert. Der Nutzer hat ausdrücklich die Auswahl über „Element hinzufügen“ bestätigt. Keine automatische Ergänzung vorhandener/neuer Präsentationen. Originalquelle: https://pgbielefeld.neocities.org/screenquiz mit screenquiz.js und screenquiz.css. Alle drei URLs wurden am 29.11.2026 mit HTTP 200 abgerufen; Einbettung wird nicht per X-Frame-Options untersagt.

**Architektur:** Die vorhandene Original-Webseite läuft in einem isolierten, fest adressierten iframe ohne App-Zugriff oder Navigation der Anwendung. Ihre Firebase-Initialisierung bleibt ausschließlich im fremden Dokument; keine zusätzliche Initialisierung in GottesdienstRegie. Keine Änderungen an Quiz-Fragen, Datenbank oder Webseite. Nur read-only Darstellung. Der bestehende globale Test-/Banner-Layer bleibt darüber. Statische Miniaturen erzeugen keine zusätzliche laufende Quizinstanz.

**Bedienung:** Eigenes Element `screenQuiz`, getrennt vom bisherigen manuell gepflegten Loop-Quiz. Quelle nicht bearbeitbar, Anzeigedauer mindestens 30 Sekunden, Standard 60 Sekunden (Originalrunde 17 + 13 Sekunden). Internet erforderlich. Original-Zufallsauswahl und Timer bleiben unverändert: getrennte Fenster können unterschiedliche Fragen zeigen. In der Bearbeitung wird diese Grenze sichtbar erklärt. Countdown-Option standardmäßig aus; beim Aktivieren zeigt der Host einen kleinen Countdown oberhalb des Originalframes, ohne dessen Code zu verändern. Der vorhandene Countdown-Abschluss bleibt zuständig für die Navigation.

**Dateien:** src/screenQuiz/* für Quelle/Frame/Bearbeitung; bestehende Loop-Domain, Factory, Katalog, Placement und SlideRenderer ergänzen. CountdownView/QuickOverlay und deren Einstellungen verwenden dieselbe unveränderte Quelle. Eigene Bedientexte registrieren; Besucherdarstellung bleibt vollständig Eigentum der Originalseite.

## Umsetzung

- [x] Tests: Auswahl und strikte Platzierung, Dauer, Original-URL/Sandbox, keine iframes in Miniaturen, stabiler iframe bei Re-Render, Countdown-Auswahl und unveränderter Zeitanker.
- [x] Loop-Element und Bearbeitung ergänzen; keine Pflichtfolien und keine Doppelung des vorhandenen Loop-Quiz.
- [x] Countdown-Option für Schnellanzeige und Countdown-Folien ergänzen. Standard bleibt unverändert; Host-Chip belegt den freien Bereich oben links.
- [x] Browserprüfung mit Originalseite und unveränderten Skripten; Quell-Hashes vor/nach vergleichen. Original-CSS und JS werden nicht kopiert oder angepasst.
- [x] Typecheck, passende Regressionstests, Build, vollständiger Testlauf. Keine Veröffentlichung in diesem Arbeitsschritt angefordert.

## Prüfgrenzen

Externes Original benötigt Internet und die bestehenden Firebase-Leserechte. Die App kann die zufällige Fragenwahl mehrerer Originalinstanzen nicht synchronisieren, ohne die vorgegebene Originallogik zu verändern. Lange Originalinhalte werden wie auf der Webseite dargestellt, nicht durch lokale Ersatzlogik neu formatiert. Statische Vorschaubilder sind ausdrücklich keine aktuelle Live-Frage.

## Ergebnis

- 341 Testdateien, 1402 Tests erfolgreich; gezielte Integrationstests für Original-URL, Quelle ohne srcdoc, stabile iframe-Identität, Miniaturen ohne Skriptinstanz, Platzierung und Countdown-Anker.
- Typecheck und Desktop-Build erfolgreich. Bestehende Vite-Warnung zu großen Bundles unverändert.
- Live-Browserprüfung des Originals und der eingebetteten Anzeige bei 1920 × 1080 erfolgreich. Countdown-Ticks verursachen keinen Seiten-Neustart. Globales Test-Wasserzeichen bleibt darüber.
- HTML/CSS/JS-Prüfsummen vor/nach identisch: HTML 84e9b6fe0e16cbcd1ac3740cb830d6a828e5b538d41c56697c797da11a3afbf8; CSS a352f37d1ec6ae0b5f9ee2d02d4a7e7c5222547295ef3f894a67187a6feaf4bf; JS 7befd962445feacb4c5e095101bcc7ea36479beaca3dc7dcda4525d6052d2444. Originalseite wurde ausschließlich gelesen.
- 31-Regionen-Ressourcenprüfung erfolgreich, keine unklassifizierten Bedienungstexte. Neue technische Bedientexte in deutschen Regionalpaketen sind standarddeutsch.
- Quellvorschau als statisches Bild aus dem unveränderten Original erfasst; ausdrücklich kein aktueller Live-Fragenstand. Prüfberichte und Bilder liegen unter work/screenquiz-review.
- Kein Publish, kein Versionswechsel und keine Änderung an startup-diagnostic.cjs.
