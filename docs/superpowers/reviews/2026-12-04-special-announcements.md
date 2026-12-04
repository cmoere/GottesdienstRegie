# Sonderansagen und automatische Verspätungsansagen

## Umsetzung

Sonderansagen sind in den vorhandenen Ansageneinstellungen erreichbar. Eigene Titel/Texte werden über die strikt validierten Geräteeinstellungen gespeichert; freigegebene Gemeindemeldungen bleiben in ihrer bestehenden Quelle. Keine neue Firebase-Struktur, kein zusätzlicher Audiospieler, keine neue Stimme oder Installation. Ein gemeinsamer Besitzer koordiniert Synthese, originalen Dreiklanggong, Background-Audio-Ausgang, Lautsprecheranzeige und Wiederherstellung der Musiklautstärke.

Manuelles Abspielen funktioniert bewusst auch während des Gottesdienstes und OFF AIR. Notfall-Schnellanzeigen verhindern bzw. beenden es. Auswahlentzug, Stimme/Ausgaberoutingwechsel und Präsentationswechsel invalidieren vorbereitete Sprache. Das Schließen der Einstellungen stoppt weiterhin Tonproben; ausdrücklich gestartete Sonderansagen können weiterlaufen und nach Wiederöffnen gestoppt werden.

Automatische Verspätungsansagen setzen eine laufende ON-AIR-/Testausgabe, eine verknüpfte nicht abgesagte Veranstaltung, aktivierte Ansagen und eine bestätigte mitgelieferte Stimme voraus. Der zusätzliche Schalter ist standardmäßig aktiv, aktiviert aber nicht die übergeordnete Ansagenfunktion. Nur Vorprogramm/Ankommen/Countdown, nicht Gottesdienst oder Nachprogramm. Nach zwei Sekunden stabiler Zeit-/Grundkombination wird einmal gesprochen; neue Zeit oder neuer Grund lösen eine neue Ansage aus. Reine Uhrticks und das Erreichen der verschobenen Anfangszeit wiederholen sie nicht. Die Ansage wartet hinter bereits laufender Sprache, unabhängig vom normalen Meldungsintervall.

## Durchsicht und behobene Befunde

- Ein Ausgabesnapshot hat keine Veranstaltungs-ID: Bei gleichen geplanten Anfangszeiten hätte eine vorige Veranstaltung ihren Grund liefern können. Sprache liest deshalb ausschließlich die aktuell verknüpfte Veranstaltungsquelle. Ein reproduzierender Test scheiterte mit dem alten Grund und besteht nach der Korrektur.
- Lokale bestätigte Anfangszeitänderungen brauchen einen zeitweiligen Vorrang vor dem alten Gemeindedaten-Echo, auch im Testbetrieb. Ein Lifecycle-Test prüft Änderung, altes Echo und bestätigtes Echo ohne doppelte Ansage.
- Das Serialisieren sämtlicher Einstellungen pro Tick würde die bis zu 50 Sondertexte unnötig einbeziehen und eine laufende Meldung beim Speichern fremder Texte abbrechen. Die reguläre Wiedergabesignatur enthält ausschließlich ihre relevanten Audio-/Intervallwerte. Reproduzierender Abbruchtest ergänzt und korrigiert.
- Direkt nach Speichern kann die native Aktualisierungsnachricht noch unterwegs sein. Manuelles Abspielen liest die bestätigten Geräteeinstellungen neu und prüft nach dem await erneut den alleinigen Wiedergabebesitzer. Test prüft sofortiges Abspielen ohne vorausgesetzte Nachricht.
- Ein explizites textarea/label-Paar erhält eine eindeutige zugängliche Beschriftung auch nach Wiederladen langer Texte; im echten Chromium geprüft.

## Prüfung

Gezielte Tests für neue Persistenzgrenzen, Intervallkompatibilität, Meldungsentzug, Servicebeginn, OFF AIR, Notfallunterbrechung, Musikabsenkung und Parallelität. Browser-Smoke speichert einen Text, lädt ihn erneut, zeigt freigegebene Meldungen und prüft horizontales Überlaufen bei 1280/640/390 Pixeln. Screenshots unter `work/special-announcements-review` wurden visuell kontrolliert. Keine echte Tonausgabe auf Saallautsprecher während der Entwicklung.

Alle neuen technischen Bedienbegriffe sind auf Deutsch/Englisch registriert und in den 31 Regionalpaketen auf Standarddeutsch ergänzt. Frei verfasste Texte und der höfliche deutsche Besuchertext bleiben von der Bedienoberflächensprache unabhängig. Regionalvollständigkeitsprüfung: 31 Pakete, keine offenen Quelltexte.

## Abschließende Ergebnisse

- `npm run build`: erfolgreich, einschließlich Renderer, Electron und 31 kopierter Regionalressourcen. Bestehende Vite-Warnung zu großen Chunks bleibt bestehen.
- Vollständiger Regressionstest: 369 Dateien / 1554 Fälle; 368 Dateien mit 1553 Fällen bestanden. Der einzige aufgezeichnete Fehler war eine bisherige Annahme im Lokalisierungstest, dass nur eine einzige Meldungsauswahl existiert. Die neue Oberfläche hat ausdrücklich zwei Auswahlen: Tonprobe und Sonderansagen. Die Implementierung war im abschließenden Lauf unverändert; die Testkorrektur erfolgte während dieses Laufs, nachdem die alte Testfassung bereits ausgeführt worden war.
- `src/announcementControlsLocalization.test.tsx` anschließend separat: alle 34 Fälle bestanden. Die korrigierte Prüfung kontrolliert beide Auswahlfelder und ihre getrennten Werte sowie unveränderte öffentliche Meldungstexte. Damit sind sämtliche Fälle des Gesamtchecks abgedeckt; der oben genannte Einzellauf wird ausdrücklich nicht als fehlerfreier Gesamtlauf ausgegeben.
- `tests/smoke/special-announcements.cjs`: erfolgreich, einschließlich tatsächlichem Wiederladen aus Browser-Speicher, freigegebener Meldungsvorschau, schmaler Fenster und keiner Browser-Ausnahme.
- Vollständigkeitsprüfung: 31 Regionalpakete, null offene Quelltexte, null Fehler. `git diff --check`: erfolgreich.

Nach der abschließenden Testkorrektur wurden keine Produktdateien mehr geändert. Versionsnummer und veröffentlichte Update-Dateien bleiben bis zum Veröffentlichungsauftrag unverändert. Die vorhandene unversionierte Datei `tests/smoke/startup-diagnostic.cjs` wurde weder gelesen noch geändert oder übernommen.
