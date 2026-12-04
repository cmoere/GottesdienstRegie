# Lokaler Notbetrieb – Durchsicht und Prüfung

## Ergebnis und Grenzen

Das bestehende Anmeldesystem, seine 2FA-Prüfung, Cloud-Datenstrukturen und Server-Endpunkte werden nicht geändert. Ein separater, betriebssystemgeschützt gespeicherter Geräte-Grant ermöglicht eine ausdrücklich gestartete lokale Sitzung. Er wird ausschließlich nach erfolgreicher serverseitiger 2FA und erfolgreicher Sitzungserstellung erstellt, nicht aus alten Anmeldedateien oder fehlgeschlagenen Versuchen. Benutzer müssen nach dem Update daher einmal auf diesem OS-Profil mit 2FA anmelden.

Sieben Tage Gültigkeit ab bestätigter Anmeldung, maximal vier Stunden je lokaler Sitzung, zusätzlich auf das Ende der Gerätefreischaltung begrenzt. Starten, Neustarten und lokales Abmelden verlängern die Gerätefreischaltung nicht. Keine Anmeldung an einem echten Konto: eigene lokale Kennung, keine echte E-Mail, kein Server-Sessiontoken und keine Passwortnachweise im Grant. Lokale Berechtigungen werden aus der bestätigten Sitzung begrenzt und bei erreichbarem Server mit aktuellen Rechten geschnitten. Bekannte Konto-/Zugriffsaufhebung verhindert den Einstieg.

Die Verschlüsselung verwendet die bestehende Electron-API; kein Klartext-Fallback und kein Linux-Backend `basic_text`. Sie schützt den Grant im Rahmen des jeweiligen OS-Benutzerprofils; sie behauptet keine Absicherung gegen ein kompromittiertes Betriebssystem oder vom lokalen Benutzer veränderte Programmdateien. Plattformverhalten: [Electron safeStorage](https://www.electronjs.org/docs/latest/api/safe-storage).

## Autorisierung und Lebenszyklus

- Die nativen lokalen Endpunkte akzeptieren keine Identität, Berechtigungen, Fristen oder Grants vom Renderer. Nur das Hauptfenster und sein Hauptframe dürfen sie aufrufen; nach asynchroner Prüfung wird der Absender erneut kontrolliert.
- Vorhandene aktive Ausgaben verhindern einen Moduswechsel. Nach erfolgreichem Einstieg lädt das Hauptfenster neu; vorherige Renderer-Verbindungen und unvollständige Loginversuche werden nicht weiterverwendet. Der native lokale Zustand bleibt während dieses Übergangs erhalten und wird von `auth:restore` als eigene lokale Sitzung zurückgegeben.
- Eine vorgeschaltete native IPC-Policy blockiert Konto-/Cloudänderungen sowie unbekannte Fähigkeiten im Notbetrieb. Sie bleibt auch nach Ablauf/Abmeldung gesperrt, bis eine vollständige Anmeldung gelingt. PowerPoint verwendet dieselbe vorgeschaltete Registrierung; normale Anmeldung/Wiedergabe behalten ihre bisherigen Pfade.
- Renderer-Anfragen an die Konto-/Firebase-/Apps-Script-Dienste werden zusätzlich unterbunden. LiveQuiz-Schreibfunktionen prüfen den Modus vor dem Schreiben und erneut nach asynchroner Vorbereitung, damit keine lokalen Cloudänderungen zur späteren Übertragung eingereiht werden.
- Der Medienbrowser erhält nur tatsächlich lokal gespeicherte Indexeinträge. Cloud-Upload und Cloud-Löschung sind nativ gesperrt; ihre asynchronen Übergänge prüfen vor dem eigentlichen Schreiben nochmals den Modus. Das Cloud-Medienprotokoll gibt im lokalen Modus keine neuen entfernten Dateien aus.
- Bei Ablauf werden neue Takes nativ abgelehnt und die automatische Weiterschaltung in der Regie pausiert. Laufende Ausgabe wird nicht abrupt geschlossen. Speichern bleibt für zuvor schreibberechtigte Bediener und Ausgabe beenden grundsätzlich erreichbar; ein reiner Betrachter erhält dadurch keine Schreibberechtigung. Der Hinweis reserviert Platz in der Regie und verändert keine Besucherfolie.
- Lokales Abmelden widerruft keine echte Server-Sitzung. Eine erfolgreiche vollständige Anmeldung beendet die lokale Restriktion. Vorhandene normale Wiederherstellung und Abmeldung bleiben bestehen; bekannte Ablehnung einer echten Session entfernt zusätzlich den passenden Geräte-Grant.

## Behobene Befunde

Ein überholter asynchroner Einstieg konnte einen neueren Grant überschreiben. Epochen invalidieren solche Vorgänge bereits bei neuer erfolgreicher 2FA; die verschlüsselte Ablage serialisiert Schreiben/Löschen. Tests reproduzierten sowohl alte Rechte nach Kontowechsel als auch konkurrierende temporäre Dateien. Ein neuer bestätigter Account ohne Präsentationszugriff oder ein fehlgeschlagenes Ersetzen behält keine älteren Geräte-Rechte. Auch ein online bestätigter Entzug des Präsentationszugriffs entfernt die Freischaltung.

Die nativen Datenmodelle wurden in ein reines gemeinsames Typmodul getrennt, damit ihre Typprüfung keinen Renderer mit `import.meta` und Plattform-UI importiert. Die Formatierung erhält `2FA` und `PC` korrekt. Die tatsächliche Anmeldemaske war bei 410 × 700 Pixeln nach Ergänzung 752 Pixel hoch; Anmeldung und 2FA-Dialog sind nun in dieser Situation begrenzt und scrollbar. Der Browsertest prüft den tatsächlichen Login-/2FA-Dialog und den lokalen Einstieg daraus, nicht ausschließlich eine isolierte Schaltfläche.

## Verifikation

51 gezielte Fälle in acht Dateien: Grant-Erzeugung und Ablauf, Berechtigungsschnitt, bekannte Sperren, Gerätewechsel, Uhr-Rücksprung, unsichere Speicherung, fehlgeschlagene Ersetzung, parallele Schreibvorgänge, veraltete asynchrone Vorgänge, fremde Absender, laufende Ausgaben, native IPC-/Netzwerksperre, Betrachterrechte, SDK-Schreibwarteschlange, UI und Typografie.

174 ergänzende Fälle in 24 Dateien für Präsentationsstart, normale Plattform-Brücke, Medien, Ansagen und PowerPoint bestanden. Kein erneuter vollständiger Gesamtlauf wird daraus behauptet. Browser-Smoke mit 1280/640/410 Pixeln bestätigt Status, reservierte Arbeitsfläche, Fristablauf, Speichern/Stoppen und den tatsächlichen Login-/2FA-Einstieg. Keine echten Kontoanmeldungen, Serveränderungen oder Saalausgaben wurden bei diesen Prüfungen ausgeführt.

Neue technische Bedientexte sind auf Deutsch/Englisch registriert und in den 31 Regionalpaketen auf Standarddeutsch ergänzt. Die vorausgehenden Sonderansagen-Änderungen wurden erhalten. `tests/smoke/startup-diagnostic.cjs` wurde weder gelesen noch geändert oder übernommen. Veröffentlichung und Installation sind nicht Teil dieses Auftrags; Versionsnummer und öffentliche Update-Dateien bleiben unverändert.

Abschließend `npm run build` erfolgreich (Renderer, Electron, Runtime-Bündel und 31 Regionalressourcen), Browser-Smoke mit vollständiger Produktions-CSS-Reihenfolge erfolgreich (einschließlich innerhalb des Viewports begrenzter tatsächlicher Anmeldung und 2FA-Dialog), Regionalvollständigkeit 31/31 mit null offenen Quelltexten und null Fehlern, `git diff --check` erfolgreich. Die bekannte Vite-Warnung zu großen Chunks besteht weiterhin. Belege liegen unter `work/local-emergency-*` und Screenshots unter `work/local-emergency-review`.
