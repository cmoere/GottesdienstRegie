# Zusätzlicher lokaler Admin-Zugang und Veröffentlichung 0.99.77

**Basis:** Claudes aktueller Stand `origin/main` (0.99.76), einschließlich der neueren YouTube-Freigabe, Ansagen-, Medien- und Ablaufänderungen. Ältere unfertige Arbeit bleibt separat gesichert.

**Entwurf:** Der bestehende Anmeldedialog akzeptiert E-Mail oder Benutzernamen. Der angeforderte Admin-Zugang wird ausschließlich im nativen Hauptprozess geprüft; im Programm liegt nur ein gesalzener bcrypt-Prüfwert. Er erhält lokale Administrationsrechte, legt aber kein zentrales Gemeindekonto und keine Firebase-Sitzung an. Normale SSO-/2FA-Anmeldung bleibt unverändert. Angemeldet bleiben verwendet den Betriebssystemschutz, gemeinsame PCs merken die Sitzung nicht über einen Neustart. Fehlversuche werden begrenzt; Abmeldung und Ablauf werden nativ geprüft.

**Umsetzung:** Native Änderungen in diesem Chat, TDD für Anmeldung/Sitzungen und eine abschließende reine Codeprüfung.

- [x] Claudes Änderungen und aktuelle Veröffentlichung abgleichen; vorherige Arbeit bewahren.
- [x] Lokale Admin-Prüfung mit falschem Passwort, Sperre, Ablauf, Abmeldung und sicherer Wiederherstellung testen.
- [x] Anmeldedialog und Hauptprozess anschließen; zentrale Anmeldung nicht verändern.
- [x] Bedienungstexte und 31 Regionalpakete ergänzen.
- [x] Release-Katalog, Version, Hilfeübersetzungen der Versionshinweise und RSS für 0.99.77 vorbereiten.
- [x] Inventar zuletzt neu erzeugen, beide TypeScript-Prüfungen, vollständige Tests, Build und alle Guards.
- [ ] Vor Push origin/main erneut prüfen, veröffentlichen und alle Plattformdateien/Update-Manifeste kontrollieren.

Keine Zugangsdaten in Klartext, keine echten Saalausgaben und keine Produktionsänderungen zu Testzwecken. Die benutzereigene Startup-Diagnose bleibt unangetastet.

Abschlussprüfung: 490 Testdateien mit 2.105 Tests bestanden; beide TypeScript-Prüfungen, Vite-Build und 49 Guards erfolgreich. Die Windows-Pfadauflösung des bestehenden CommonJS-Testimports wurde mit fileURLToPath korrigiert; die fünf YouTube-Freigabetests bestehen ebenfalls. Kein echter Saalbetrieb oder Installationstest durchgeführt.
