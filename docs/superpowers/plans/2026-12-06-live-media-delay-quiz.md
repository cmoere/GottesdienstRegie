# Live-Betrieb, Verspätungsgründe und native Loop-Folien

## Verbindlicher Umfang

- Medienfenster durchlaufen weder Anmeldung noch Wiederherstellung der Hauptregie. Nur die Hauptregie darf MAIN abschalten. Countdown-Auswahl bleibt im gewählten Abschnitt und verändert laufende Ausgabe und Sitzung nicht.
- ON-AIR-Erinnerung als modales Systemfenster ohne Schließen-Symbol mit zwei Aktionen: bestätigen/schließen oder bestätigen/normalen ON-AIR-Start aufrufen. Bei geänderten Voraussetzungen schließen; niemals Vorprüfung umgehen.
- Grund speichern und Startzeit ändern getrennt behandeln. Gründe atomar in den bestehenden flachen Firebase-Feldern speichern. Positive Verspätungen relativ zum geplanten Start auf volle fünf Minuten aufrunden; geplante Zeiten erhalten. Automatische Rückmeldungen dürfen eine bewusst gehaltene Vorprogrammrunde nicht freigeben.
- Veranstaltungsfolien übernehmen Verspätung einschließlich Grund, Ausfall und Ortswechsel. Ausgefallene Termine bleiben in der Besucherliste sichtbar, sind weiterhin nicht als aktuelle Veranstaltung auswählbar.
- Screenquiz rendert Fragen und Antworten selbst, ohne Website oder externe Skripte. Ein gemeinsamer Fragenkatalog und ein gemeinsamer Startzeitpunkt halten MAIN und Vorschau synchron. 17 Sekunden Frage, 13 Sekunden Auflösung.
- Soziale Netzwerke verwenden standardmäßig Du-Ansprache und besitzen pro Element eine Checkbox für Symbole. Eigene Überschriften bleiben erhalten.

## Durchführung und Nachweise

1. Regressionen für Sitzungsschutz, Countdown im Livebetrieb, Grund ohne Zeitänderung, Fünfminuten-Synchronisierung und Veranstaltungsstatus nachstellen.
2. Zuständigkeiten und Schreibpfade korrigieren, anschließend native Quizdarstellung und Systemdialog ergänzen.
3. Neue Bedienungstexte lokalisieren, gezielte Tests, Typ-/Produktionsbuild und passende Browserprüfungen durchführen.
4. Tatsächliche Prüfergebnisse und verbleibende Grenzen dokumentieren. Veröffentlichung erst im dafür angeforderten Schritt.
