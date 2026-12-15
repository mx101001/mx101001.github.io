// Cloudflare Worker — proxy Spotify "now playing" per GitHub Pages.
// I segreti vivono SOLO qui (secret Cloudflare), mai nel sito statico.
// Deploy e secret: vedi README.md in questa cartella.

const TOKEN_URL = 'https://accounts.spotify.com/api/token';
const API_URL = 'https://api.spotify.com/v1/me/player/currently-playing';

let cached = { token: null, expiresAt: 0 };

async function getAccessToken(env) {
  if (cached.token && Date.now() < cached.expiresAt) return cached.token;
  const basic = btoa(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`);
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: env.SPOTIFY_REFRESH_TOKEN,
    }),
  });
  if (!res.ok) throw new Error(`Token Spotify rifiutato: HTTP ${res.status}`);
  const data = await res.json();
  cached = {
    token: data.access_token,
    expiresAt: Date.now() + ((data.expires_in || 3600) - 60) * 1000,
  };
  // Se Spotify ruota il refresh token, va aggiornato il secret a mano (raro).
  return cached.token;
}

function cors(extra = {}) {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Max-Age': '86400',
    ...extra,
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors() });

    if (url.pathname === '/' || url.pathname === '/health') {
      return Response.json(
        { ok: true, service: 'spotify-now-playing', hint: 'GET /now-playing' },
        { headers: cors() }
      );
    }
    if (url.pathname !== '/now-playing') {
      return Response.json({ error: 'not found' }, { status: 404, headers: cors() });
    }
    if (!env.SPOTIFY_CLIENT_ID || !env.SPOTIFY_CLIENT_SECRET || !env.SPOTIFY_REFRESH_TOKEN) {
      return Response.json(
        { error: 'Worker non configurato: mancano i secret Spotify' },
        { status: 503, headers: cors() }
      );
    }

    try {
      const token = await getAccessToken(env);
      const res = await fetch(API_URL, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 204) {
        return Response.json(
          { isPlaying: false, title: null, artist: null, album: null, albumArt: null, durationMs: 0, progressMs: 0, url: null },
          { headers: cors({ 'Cache-Control': 'no-store' }) }
        );
      }
      if (!res.ok) throw new Error(`Spotify API: HTTP ${res.status}`);
      const data = await res.json();
      const item = data.item || {};
      const albumArt = item.album?.images?.[1]?.url || item.album?.images?.[0]?.url || null;
      return Response.json(
        {
          isPlaying: !!data.is_playing && !data.item?.is_local,
          title: item.name || null,
          artist: (item.artists || []).map((a) => a.name).join(', ') || null,
          album: item.album?.name || null,
          albumArt,
          durationMs: item.duration_ms || 0,
          progressMs: data.progress_ms || 0,
          url: item.external_urls?.spotify || null,
        },
        { headers: cors({ 'Cache-Control': 'no-store' }) }
      );
    } catch (err) {
      return Response.json({ error: String(err) }, { status: 502, headers: cors() });
    }
  },
};
