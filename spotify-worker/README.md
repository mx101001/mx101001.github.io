# Spotify "now playing" — guida completa (10 minuti, gratis)

Perché serve un Worker? GitHub Pages ospita solo file statici: tutto ciò che
metti nel sito è leggibile da chiunque, quindi **client_secret e refresh_token
non possono stare lì**. Il Worker Cloudflare è un mini-server gratuito che
tiene i segreti e risponde con solo i dati del brano. Il sito lo interroga
ogni 4 secondi. Ora il sito è in modalità **DEMO** (brani finti): con questa
guida passi al brano vero che stai ascoltando.

## Passo 1 — Crea l'app su Spotify (2 min)

1. Vai su https://developer.spotify.com/dashboard e fai login.
2. **Create app**: nome a piacere (es. `portfolio-now-playing`), descrizione idem.
3. Come **Redirect URI** inserisci esattamente: `http://localhost:8888/callback`
4. Salva. Dalla pagina dell'app copia **Client ID** e **Client secret**.
   (In modalità sviluppo è già incluso il tuo account: sei tu l'autore.)

## Passo 2 — Ottieni il refresh token (2 min, in locale)

Dalla cartella `spotify-worker/` di questo repo:

```bash
SPOTIFY_CLIENT_ID=IL_TUO_ID SPOTIFY_CLIENT_SECRET=IL_TUO_SECRET node get-refresh-token.mjs
```

Si apre il browser: fai login su Spotify e consenti. Torna al terminale:
lo script stampa il **refresh_token**. Copialo — è un segreto, non
condividerlo e non committarlo.

## Passo 3 — Deploy del Worker su Cloudflare (3 min)

Ti serve un account Cloudflare gratis (cloudflare.com) e `wrangler`:

```bash
npm install -g wrangler        # oppure: npx wrangler
cd spotify-worker
npx wrangler login
npx wrangler secret put SPOTIFY_CLIENT_ID
npx wrangler secret put SPOTIFY_CLIENT_SECRET
npx wrangler secret put SPOTIFY_REFRESH_TOKEN
npx wrangler deploy
```

A fine deploy wrangler stampa l'URL, qualcosa come:

```
https://spotify-now-playing.tuo-nome.workers.dev
```

Verifica che funzioni: apri `https://…workers.dev/health` → `{"ok":true,…}`
e `https://…workers.dev/now-playing` mentre ascolti musica su Spotify.

## Passo 4 — Collega il sito (1 min)

Apri `assets/spotify-config.js` nella root del repo e incolla l'endpoint:

```js
window.__SPOTIFY_NOW_PLAYING_ENDPOINT__ = 'https://spotify-now-playing.tuo-nome.workers.dev/now-playing';
```

Commit + push: GitHub Pages pubblica il nuovo widget in modalità **LIVE**
(badge verde, copertina vera, link alla traccia). Fine.

## Note

- **Il token scade?** No: il Worker usa il refresh_token per ottenere token
  temporanei da ~1 ora, in automatico. Il refresh_token resta valido finché
  non revochi l'accesso all'app dalle impostazioni Spotify.
- **Privacy**: l'endpoint `/now-playing` è pubblico e mostra solo il brano
  corrente (titolo, artista, copertina, progressi). È il comportamento voluto
  per un widget "cosa sto ascoltando".
- **Rate limit Spotify**: con lo polling ogni 4s sei largamente entro i limiti.
- **Problemi tipici**: `503` = secret mancanti nel Worker; `502` = token
  rifiutato (ripeti il Passo 2 e aggiorna il secret); redirect_uri mismatch =
  la Redirect URI nell'app Spotify deve essere identica, carattere per carattere.
