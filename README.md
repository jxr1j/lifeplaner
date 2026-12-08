# Lifeplaner

Schlanke Alltags-App als Progressive Web App: **Gewohnheiten** (mit Zeit-Tracking per Timer) und **Geburtstage**.
Alle Daten bleiben lokal im Browser (IndexedDB), es gibt kein Backend und kein Login.

**App:** https://jxr1j.github.io/lifeplaner/

## Installieren

- **iPhone:** Link in Safari öffnen → Teilen → „Zum Home-Bildschirm“.
- **Android:** Link in Chrome öffnen → ⋮ → „App installieren“.

Danach läuft die App offline. Neue Versionen werden im Hintergrund geladen; ein Hinweis „Neue Version verfügbar“ bietet das Neuladen an.

## Funktionen

- **Heute:** fällige Gewohnheiten nach Tageszeit, abhaken mit einem Tipp, Zahlen per Schnelleingabe, Timer für Zeit-Gewohnheiten, Wochenfortschritt, Stimmung und Tagesnotiz, vergangene Tage nachtragen.
- **Gewohnheiten:** Abhaken, Zahl mit Ziel, Zeit mit Ziel, Ablegen („seit X Tagen“, Rückfall mit einem Tipp); täglich, x-mal pro Woche, an Wochentagen oder als Wochensumme; Tageszeit, Farbe und Emoji; Reihenfolge per Drag & Drop; Archiv statt Löschen.
- **Timer:** Stoppuhr oder Countdown (Ton und Vibration, auf dem iPhone nur Ton und Anzeige), immer nur einer gleichzeitig, läuft über Schliessen und Neustart weiter. Zeit nachtragen, Sitzungen bearbeiten und löschen; Rückfrage bei Läufen über 4 h.
- **Statistik:** aktuelle und längste Serie, Jahres-Heatmap, Erfüllung pro Woche und Monat, Stunden pro Woche mit Ziellinie, Verlauf für Zahlen, Stimmungsverlauf. Pausen (global oder pro Gewohnheit) unterbrechen keine Serie und zählen nicht in die Quote.
- **Geburtstage:** sortiert nach nächstem Geburtstag („morgen“, „wird 30“), Suche, Geschenkideen zum Abhaken, Karte auf „Heute“ für die nächsten 7 Tage. 29. Februar erscheint in Nicht-Schaltjahren am 28. Februar. Gratulieren per WhatsApp oder SMS mit Textvorlage (`{name}`, `{alter}`).
- **Kalender-Erinnerungen:** .ics-Dateien statt Abo: Geburtstage als jährliche Termine mit Wecker (am Tag und einige Tage vorher), tägliche Gewohnheits-Erinnerung. Feste UIDs, darum ersetzt ein erneuter Import die alten Termine. Anleitung für iPhone und Android in der App.
- **Daten:** JSON-Backup mit Schema-Version (speichern und laden), CSV-Export der Einträge und Zeiten (Semikolon, UTF-8, öffnet direkt in Excel), Hinweis auf das letzte Backup.

## Grenzen

- Die App kann keine Mitteilungen schicken; Erinnerungen laufen über den Kalender.
- Ein Countdown klingelt nur, solange die App offen ist. Wird sie vorher geschlossen, wird die Zeit beim nächsten Öffnen gutgeschrieben. Für lange Countdowns gibt es die Option „Bildschirm anlassen“.
- Das iPhone kann aus einer Web-App nicht vibrieren.
- Google Kalender übernimmt beim Import keine Wecker aus der Datei.
- Die Daten liegen nur auf dem Gerät: regelmässig ein Backup speichern.

## Entwicklung

```bash
npm install
npm run dev      # Entwicklungsserver
npm test         # Unit-Tests (Vitest)
npm run build    # Typprüfung + Produktions-Build nach dist/
```

Stack: React, TypeScript, Vite, Tailwind CSS, Dexie (IndexedDB), Recharts, dnd-kit, vite-plugin-pwa.

Jeder Push auf `main` testet, baut und veröffentlicht die App über GitHub Actions auf GitHub Pages
(`.github/workflows/deploy.yml`). In den Repo-Einstellungen muss unter *Pages* als Quelle „GitHub Actions“ gewählt sein.

### Aufbau

- `src/domain/` – reine Logik ohne UI: Fälligkeit, Wochenfortschritt, Streaks, Ablegen, Timer, Geburtstage, .ics, Backup/CSV
- `src/stores/` – Lesen und Schreiben in IndexedDB
- `src/features/` – Bildschirme (Heute, Gewohnheiten, Timer, …)
- `src/lib/` – Datum (Wochen beginnen am Montag), Formatierung, Dateien, Ton

Tage werden als lokale Daten `YYYY-MM-DD` gespeichert. Der laufende Timer speichert nur seine Startzeit;
die Dauer wird immer daraus berechnet, deshalb überlebt er Schliessen, Sperren und Neustart.
