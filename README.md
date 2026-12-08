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
- **Gewohnheiten:** Abhaken, Zahl mit Ziel, Zeit mit Ziel, Ablegen („seit X Tagen“); täglich, x-mal pro Woche, an Wochentagen oder als Wochensumme; Reihenfolge per Drag & Drop; Archiv.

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

- `src/domain/` – reine Logik ohne UI: Fälligkeit, Wochenfortschritt, Streaks, Ablegen, Timer
- `src/stores/` – Lesen und Schreiben in IndexedDB
- `src/features/` – Bildschirme (Heute, Gewohnheiten, Timer, …)
- `src/lib/` – Datum (Wochen beginnen am Montag), Formatierung, Dateien, Ton

Tage werden als lokale Daten `YYYY-MM-DD` gespeichert. Der laufende Timer speichert nur seine Startzeit;
die Dauer wird immer daraus berechnet, deshalb überlebt er Schliessen, Sperren und Neustart.
