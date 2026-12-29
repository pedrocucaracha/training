# Training

Private Trainings-App als Web-App für den iPhone-Homescreen. Reines HTML, CSS und JavaScript, ohne Build-Schritt.
Die App liegt auf einem Webserver mit HTTPS, die Trainingsdaten liegen nur auf dem iPhone.

## Online stellen
**Webspace:** Den Inhalt dieses Ordners in einen eigenen Unterordner hochladen, z. B. `https://deine-domain.de/training/`.

**GitHub Pages:** Dateien in ein Repository legen, dann Settings > Pages > Deploy from a branch > `main`, `/ (root)`.

Die Adresse danach nicht mehr ändern: Der Speicher auf dem iPhone hängt an der Domain.

## Auf das iPhone
1. Adresse in Safari öffnen.
2. Teilen > Zum Home-Bildschirm.
3. App über das Icon öffnen und erst dort die Übungen anlegen (Safari und Homescreen-App speichern getrennt).

## Dateien
- `logik.js`: Datenmodell, Gewichtsempfehlung, Prüfung der Sicherung
- `app.js`: Oberfläche und Speichern
- `app.css`: Aussehen (Farbe: `--blau`)
- `sw.js`: Offline-Betrieb. **Bei jeder Änderung `VERSION` erhöhen.** Das iPhone zeigt den neuen Stand ab dem übernächsten Öffnen.

## Empfehlung
- Gut: ein Schritt mehr
- Mittel: Gewicht bleibt
- Schlecht: Gewicht bleibt, beim zweiten Mal in Folge ein Schritt weniger

## Sicherungsdatei `training-JJJJ-MM-TT.json`
Grundlage für Statistik, Trainingsplan oder ein Dashboard am Rechner.
- `uebungen`: `id`, `name`, `gewicht` (Empfehlung fürs nächste Mal, kg), `schritt` (kg), `geloescht`
- `verlauf`: ein Eintrag je Übung und Trainingstag
  - `uebung`, `uebungId`, `tag` (endet um 4 Uhr nachts), `zeit` (UTC)
  - `geplant` und `gewicht` (kg), `saetze`, `bewertung` (`gut`, `mittel`, `schlecht`), `empfehlung` (kg)
