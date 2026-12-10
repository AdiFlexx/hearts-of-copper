# Hearts of Copper

Großstrategie von 1936 bis 1950 direkt im Browser, angelehnt an Grand-Strategy-Spiele wie Hearts of Iron.
Es läuft auf PC, Tablet und Handy und braucht keine Installation.

**Jetzt spielen:** https://adiflexx.github.io/hearts-of-copper/

## Was drin ist
- Weltkarte mit 706 Provinzen und den Grenzen von 1936, dazu 72 Staaten
- Politik, Nationale Fokusse, Forschung, Diplomatie, Bau und Produktion
- Divisionen, Armeen, Schlachtpläne mit Frontlinie und Angriffsziel, Luftwaffe und Marine
- Historische Ereignisse vom Rheinland bis zum Winterkrieg, dazu eigene Musik und Soundeffekte
- Spielstände werden im Browser gespeichert

## Lokal starten
`Spielen (lokal).bat` doppelklicken oder im Ordner `python -m http.server 8765` ausführen und `http://localhost:8765` öffnen.

## Ordner
- `js/`: das Spiel (Simulation in `js/core`, Oberfläche in `js/ui`, Daten in `js/data`)
- `audio/`: Musik und Soundeffekte
- `tools/`: Werkzeuge für Karte, Musik und Simulationstests
