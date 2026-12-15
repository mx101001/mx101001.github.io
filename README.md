# Dario Mongardini — Portfolio in un terminale 3D

Live: https://mx101001.github.io/

Un PC 3D al centro della pagina (Three.js, laptop costruito in codice, nessuno
scarico di modelli). Lo schermo è un terminale reale (`CanvasTexture`): digiti
sulla tastiera e il suo display risponde. Sotto, un widget Spotify mostra cosa
sto ascoltando.

## Comandi (alias Linux)

| Comando | Cosa fa | Alias |
|---|---|---|
| `help` | elenco comandi | `man`, `?` |
| `about` / `cat about.txt` | chi sono | `whoami`, `chi` |
| `ls` / `cd projects` | file e cartelle | `ll`, `dir` |
| `projects` | i miei lavori | `portfolio` |
| `open life` / `open ekos` | apre il repo | `open github`, `open email` |
| `skills` | stack e competenze | `stack` |
| `spotify` | brano in ascolto | `np`, `music` |
| `neofetch` | scheda sistema + musica | `sysinfo` |
| `theme dracula` | mint/amber/dracula/ice | |
| `clear`, `history`, `alias`, `sudo …` | classici | `cls` |

↑/↓ = cronologia, Tab = completion, Ctrl+L = clear, Ctrl+C = annulla.
Su mobile: tocca lo schermo o usa i pulsanti comando (chip) sotto il PC.

## Struttura

- `index.html` — shell della pagina (HUD + widget Spotify + chips)
- `assets/scene3d.js` — scena Three.js: laptop procedurale, scrivania, particelle
- `assets/terminal.js` — il terminale disegnato su canvas + comandi portfolio
- `assets/terminal-core.mjs` — logica pura: alias, parser, completion (testata)
- `assets/spotify.js` — player: DEMO locale o polling reale via endpoint
- `assets/spotify-config.js` — **qui** incolli l'URL del Worker (vuoto = demo)
- `assets/app.js` — colla: tastiera, HUD, fallback 2D se WebGL manca
- `spotify-worker/` — Worker Cloudflare + guida passo-passo per Spotify vero

## Spotify vero in 10 minuti

Segui `spotify-worker/README.md`: app su developer.spotify.com → refresh token
in locale (`get-refresh-token.mjs`) → segreti + deploy su Cloudflare Worker →
incolla l'URL in `assets/spotify-config.js`. I segreti non finiscono mai su
GitHub Pages (sito statico e pubblico): vivono solo nel Worker.

## Sviluppo locale

```bash
python3 -m http.server 8000   # poi apri http://localhost:8000
node --test scripts/terminal.test.mjs
python3 scripts/check_site.py
```

Nessun build step, nessuna dipendenza da installare: Three.js arriva da CDN
(ES module con importmap). Se la CDN o WebGL non sono disponibili, la pagina
mostra automaticamente lo stesso terminale in 2D dentro una cornice.
