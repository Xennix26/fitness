# Fitness by Angie

Tägliches Intervalltraining mit Körpergewicht (Military Calisthenics). Web-App ohne Server, Daten bleiben auf dem Gerät. Deutsch, Italiano, English.

- Tests: `node --test`
- Lokal ansehen: `python -m http.server 8765` im Ordner, dann http://localhost:8765
- Figuren prüfen: http://localhost:8765/figuren.html
- Online: https://fitness-5ga.pages.dev (Cloudflare Pages, baut automatisch bei jedem Push auf `main`). Bei jeder neuen Version `CACHE` in `sw.js` hochzählen, sonst bekommen installierte Handys sie nicht.
- Gesundheitshinweis, Datenschutz und Kontakt: https://fitness-5ga.pages.dev/#info. Name und E-Mail stehen in `CONTACT` (js/i18n.js). Speichert oder überträgt die App etwas Neues, den Datenschutztext anpassen.

Übungsbilder: eigene Piktogramm-Figuren (js/figure.js, js/exercises.js).
