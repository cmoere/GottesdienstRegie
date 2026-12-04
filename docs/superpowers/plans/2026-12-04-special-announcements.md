# Sonderansagen und Verspätungsansagen

**Goal:** Gespeicherte Sondertexte und freigegebene Meldungen gezielt abspielen; die Verspätung der verknüpften Veranstaltung automatisch auch im Testbetrieb ansagen.

**Architecture:** Ein bestehender AnnouncementRun bleibt alleiniger Besitzer von Synthese, Gong, Musikabsenkung und Anzeige. Geräteweite Ansageneinstellungen speichern begrenzte Sondertexte. Ein eigener zustandsbehafteter Verzögerungsplaner erkennt neue Zeit-/Grundkombinationen unabhängig vom normalen Meldungsintervall.

**Tech Stack:** React, Zustand, TypeScript, vorhandene Electron-IPC und lokale Sprachausgabe.

**Spec:** Nutzerwunsch und bestätigte Antworten im Chat vom 04.12.2026: eigene Texte und vorhandene Meldungen; automatische Verspätungsansage auch im Testbetrieb.

## Grenzen und Verhalten

- Nur vorhandener Dreiklanggong, Stimme und Audioausgang; keine zusätzlichen Dienste.
- Automatisch nur bei aktivierter Ansagenfunktion, verknüpfter Veranstaltung und laufender Ausgabe vor Gottesdienstbeginn, auch im Testbetrieb. Nach Programmstart allein keine Tonausgabe.
- Einmal je bestätigter Zeit-/Grundkombination; zwei Sekunden Stabilisierung, keine Ansagenschleife. Neue ON-AIR-Sitzung beginnt neu. Gottesdienst, Nachprogramm, OFF AIR und Notfallanzeige stoppen automatische Verspätungsansagen.
- Anrede Sie, kein automatisch ergänztes „Grund:“. Keine Firebase-Strukturänderung.
- Sonderansagen nur nach ausdrücklichem Abspielen; Abbruch und Wiederherstellung des Musikpegels. Änderungen an Auswahl, Ausgabe und Freigabe invalidieren vorbereitete Sprache.
- Alte Einstellungen bleiben kompatibel; begrenzte und strikt validierte neue Felder.

## Umsetzung und Prüfungen

- [x] Tests für persistierte Sondertexte und Ablehnung ungültiger/überlanger Daten schreiben, scheitern sehen, Einstellungen erweitern.
- [x] Verzögerungsmodell mit Tests für Änderung, Überschreiten der Startzeit, Abbruch, fehlende/abgesagte Veranstaltung und Testbetrieb ergänzen.
- [x] Laufzeit in alleinigen Besitzer integrieren; echte Lifecycle-Tests für Parallelität, Syntheseabbruch und Ducking.
- [x] Oberfläche mit Auswahl eigener/freigegebener Texte und Speichern, Löschen, Abspielen, Stoppen; UI-Tests für Wiederladen und Fehler.
- [x] Typprüfung, vollständige Tests und Build; Änderungen manuell prüfen und dokumentieren. Veröffentlichung ist eine spätere separate Aufgabe.

## Review-Fokus

Nicht bestätigte Formulareingaben, schnelles Umschalten zwischen Präsentationen, geänderte Uhrzeit während Synthese, entfallene Termine, OFF AIR/Notfall während Gong und Abbruch vor dem Absenken dürfen keine veralteten Ansagen oder hängenbleibende Musikabsenkung verursachen.
