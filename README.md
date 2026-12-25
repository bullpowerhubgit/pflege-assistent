# KI-Telefonassistent für medizinische Betriebe

Sprach-Assistentin „Nina“ für Praxen, Therapie, Pflege, Apotheken, Kliniken und Tierärzte: nimmt Anrufe an, klärt mehrere Anliegen in einem Gespräch, bucht freie Termine und legt alles ins Dashboard des Teams.

> Pilotphase. Noch nicht für echte Patientendaten freigegeben: Verträge zur Auftragsverarbeitung, Verschwiegenheit (§ 203 StGB) und der Cloud-Nachweis nach § 393 SGB V stehen aus.

| Teil | Datei / Ort |
|---|---|
| Produktseite | `medizin.html` |
| Dashboard (Login, Anliegen, Termine, Einstellungen) | `dashboard.html`, `dashboard.js` |
| Datenbank und Schnittstelle | Supabase, Region Frankfurt (Quelltext nicht in diesem Repo) |
| Sprach-Agent | ElevenLabs |
| Browser-Test | `python3 tests/dashboard_test.py` (benötigt Playwright) |

Der Schlüssel in `dashboard.js` ist der öffentliche Schlüssel. Der Schutz läuft über Zugriffsregeln je Betrieb in der Datenbank.

---

# Frühere Konzept-Demo: Pflege-Telefonassistent

Konzept-Demo eines digitalen Telefonassistenten für ambulante Pflegedienste: nimmt Anrufe an, sortiert Routine von Dringendem und leitet alles Sensible an einen Menschen weiter. Der Assistent sagt dem Anrufer offen, dass er digital ist.

**Live:** [Demo öffnen](https://bullpowerhubgit.github.io/pflege-assistent/) · [Produktseite](https://bullpowerhubgit.github.io/pflege-assistent/werbung.html)

> Konzept-Modell zur Veranschaulichung, noch kein laufendes Produkt. Die Gespräche sind simuliert, alle Namen und Adressen sind erfunden. Keine medizinische Beratung.

## Was die Demo zeigt

- **Zwei Beispielanrufe** mit natürlicher Stimme: neue Pflegeanfrage einer Angehörigen (abends) und Krankmeldung einer Mitarbeiterin (früh)
- **E-Mail-Assistent:** automatische Eingangsbestätigung mit Weiterleitung ans Team
- **Klare Aufgabenteilung:** was der Assistent erledigt (Anfragen aufnehmen, Routinefragen, Krankmeldungen) und was sofort an einen Menschen geht (Medizinisches, Notfälle, Sensibles)
- **Transparenz** im Sinne des EU AI Act: der Anrufer erfährt, dass er mit einem digitalen Assistenten spricht

## Technik

| Bereich | Umsetzung |
|---|---|
| Oberfläche | eine einzelne HTML-Datei, reines JavaScript ohne Framework und ohne Build-Schritt |
| Audio | vorab erzeugte Sprachaufnahmen, als MP3 direkt in die Seite eingebettet (deshalb ist `index.html` rund 800 KB groß) |
| Hosting | GitHub Pages |
| Qualitätssicherung | Prüfskript für HTML-Struktur, lokale Verweise und Skript-Syntax, auch als GitHub-Actions-Workflow |

## Aufbau

```
index.html     Die Demo (simulierte Gespräche, E-Mail-Beispiel)
werbung.html   Produkt- und Preisseite
.github/       automatische Prüfung
```

## Lokal starten

```bash
git clone https://github.com/bullpowerhubgit/pflege-assistent.git
cd pflege-assistent
python3 -m http.server 8000
```

Danach <http://localhost:8000> öffnen. Die Demo läuft auch per Doppelklick auf `index.html`.

## Prüfen

```bash
python3 .github/scripts/check_pages.py
```

Benötigt Python 3.9+ und Node.js.

## Datenschutz

Die Demo verarbeitet keine Eingaben und überträgt keine Daten. Die Produktseite lädt Schriften von Google Fonts.

## Verwandt

[Dienstplan-Wächter](https://github.com/bullpowerhubgit/dienstplan-waechter) – eine aufgenommene Krankmeldung passt zum Einspringer-Finder im Dienstplan.

## Kontakt

AIITEC · Rudolf Sarkany · <aiitecbuuss@gmail.com> · [aiitec.online](https://www.aiitec.online/)

© 2026 Rudolf Sarkany. Alle Rechte vorbehalten. Der Quelltext ist einsehbar, aber nicht zur Weiterverwendung freigegeben.
