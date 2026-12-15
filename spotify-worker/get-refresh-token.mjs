#!/usr/bin/env node
// Ottiene il refresh_token Spotify in locale, una sola volta.
// Uso:
//   SPOTIFY_CLIENT_ID=xxx SPOTIFY_CLIENT_SECRET=yyy node get-refresh-token.mjs
// Poi apri l'URL stampato, fai login e consenti. Il token viene stampato qui:
// copialo nel secret del Worker (SPOTIFY_REFRESH_TOKEN). Non committarlo mai.

import http from 'node:http';
import { exec } from 'node:child_process';

const CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
const CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;
const REDIRECT_URI = 'http://localhost:8888/callback';
const SCOPES = 'user-read-currently-playing user-read-playback-state';

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error('Errore: imposta SPOTIFY_CLIENT_ID e SPOTIFY_CLIENT_SECRET.');
  console.error('Esempio: SPOTIFY_CLIENT_ID=xxx SPOTIFY_CLIENT_SECRET=yyy node get-refresh-token.mjs');
  process.exit(1);
}

const authorizeUrl =
  'https://accounts.spotify.com/authorize?' +
  new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: 'code',
    redirect_uri: REDIRECT_URI,
    scope: SCOPES,
  });

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, REDIRECT_URI);
  if (u.pathname !== '/callback') { res.writeHead(404); return res.end('not found'); }
  const code = u.searchParams.get('code');
  const error = u.searchParams.get('error');
  if (error || !code) {
    res.writeHead(400, { 'Content-Type': 'text/html' });
    res.end(`<h1>Errore: ${error || 'code mancante'}</h1><p>Chiudi questa scheda e riprova.</p>`);
    console.error('Autorizzazione fallita:', error || 'code mancante');
    server.close();
    return;
  }
  const basic = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64');
  const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: REDIRECT_URI,
    }),
  });
  const data = await tokenRes.json();
  res.writeHead(200, { 'Content-Type': 'text/html' });
  res.end('<h1>Fatto! Torna al terminale.</h1>');
  if (data.refresh_token) {
    console.log('\n✅ REFRESH_TOKEN (copialo nel secret del Worker, non condividerlo):\n');
    console.log(data.refresh_token);
    console.log('\nPoi chiudi questo script con Ctrl+C.\n');
  } else {
    console.error('Risposta token senza refresh_token:', data);
  }
  server.close();
});

server.listen(8888, () => {
  console.log('\n1) Verifica che nella tua app Spotify (developer dashboard) ci sia come Redirect URI:');
  console.log('   ' + REDIRECT_URI);
  console.log('\n2) Apri questo URL nel browser e consenti l\'accesso:\n');
  console.log(authorizeUrl + '\n');
  const opener = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'start' : 'xdg-open';
  exec(`${opener} "${authorizeUrl}"`, () => {});
});
