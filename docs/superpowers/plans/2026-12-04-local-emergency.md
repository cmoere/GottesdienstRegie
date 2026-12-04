# Lokaler Notbetrieb

**Goal:** Auf einem zuvor mit 2FA bestätigten Regie-PC auch ohne erneute erfolgreiche Kontoanmeldung lokale Präsentationen öffnen, bearbeiten und ausgeben.

**Spec:** Im Chat bestätigter lokaler Notbetrieb ohne Änderungen am Anmeldeserver. Standardentscheidungen: sieben Tage gerätegebundene Freischaltung nach erfolgreicher 2FA, maximal vier Stunden pro Sitzung. Alte Sessions ohne 2FA-Nachweis dürfen keinen Grant erzeugen. Cloud-/Kontoänderungen bleiben vollständig gesperrt.

**Architecture:** Eigener verschlüsselter Grant im Electron-Hauptprozess; kein Cloud-Token und keine gefälschte Benutzeranmeldung. Synthetische lokale Identität mit einer Schnittmenge der früher bestätigten lokalen Berechtigungen. Native IPC-Policy und Renderer-Netzwerksperre ergänzen die sichtbaren Einschränkungen. Der normale serverseitige Login bleibt unverändert. Ein erfolgreicher vollständiger Login beendet die Einschränkungen.

**Tech Stack:** TypeScript, vorhandene Electron safeStorage/IPC, React, Vitest und Browser-Smoke.

## Grenzen

- Grant nur nach erfolgreicher serverseitiger 2FA und erfolgreicher Sitzungserstellung. Sichere OS-Verschlüsselung erforderlich; Linux basic_text reicht nicht.
- Freischaltung nicht über Benutzerargumente, importierte Sessiontexte oder einen Fehlversuch erzeugbar. Gerätwechsel, manipulierte Daten, bekannte Sperrung und Ablauf lehnen Zugriff ab.
- Frist wird durch Starten/Abmelden nicht erneuert. Bei erreichbarem Server bekannte Konto-/Zugriffssperren berücksichtigen, ohne eine neue Serverfunktion einzuführen.
- Cloudrestriktion bleibt auch nach Ablauf/Abmelden aktiv, bis eine vollständige Anmeldung gelingt. Neue unbekannte IPC-Kanäle im Notbetrieb standardmäßig ablehnen.
- Laufende Ausgabe beim Fristablauf nicht abrupt abschalten. Neue Takes sperren, Speichern und Ausgabe beenden ermöglichen. Warnung vor Ablauf und dauerhafter Status in der Regie.
- Keine Freischaltung im Web-Editor oder über verbundene Geräte. Besucherfolien unverändert. Bestehende Sonderansagen-Änderungen und unversionierte Startup-Diagnose bewahren.

## Schritte

- [x] Native Grant-/Frist-/Berechtigungslogik testen (rot/grün), sichere Ablage ergänzen.
- [x] Fail-closed IPC-/Netzwerkpolicy testen (rot/grün) und mit Auth-Lebenszyklus verbinden.
- [x] Login-Schaltfläche und Status-/Ablaufanzeige samt Tests ergänzen; Cloud-LiveQuiz-Änderungen im Renderer vor dem Schreiben ablehnen.
- [x] Native Brücke, Plattformtypen, Lokalisierung, Browseransicht und Regressionen prüfen.
- [x] Build und Sicherheitsdurchsicht dokumentieren; Veröffentlichung ist nicht Teil dieses Auftrags.

## Review-Fokus

Keine stille Hochstufung alter Sessions, kein Rechtegewinn gegenüber der letzten bestätigten Anmeldung, keine Fristverlängerung durch Neustarts, keine Cloud-Warteschlange aus dem Notbetrieb, sichere Abmeldung ohne Konto-Session zu ändern, ablaufende Sitzung mit weiterhin erreichbarem Stoppen/Speichern.
