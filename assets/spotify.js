import { formatMs } from './terminal-core.mjs';

export const DEMO_TRACKS = [
  { title: 'Midnight Drive (demo)', artist: 'Coding Playlist', album: 'Focus Sessions', durationMs: 214000, hue: 145 },
  { title: 'Neon Terminal (demo)', artist: 'Lo-Fi Beats', album: 'Late Night Code', durationMs: 187000, hue: 265 },
  { title: 'Compiler Hearts (demo)', artist: 'Synthwave Devs', album: 'Build 404', durationMs: 243000, hue: 330 },
  { title: 'Coffee & Commits (demo)', artist: 'Indie Focus', album: 'Morning Standup', durationMs: 176000, hue: 32 },
];

export function nextTrack(index, tracks = DEMO_TRACKS) {
  return (((index + 1) % tracks.length) + tracks.length) % tracks.length;
}

export function spotifyLine(state) {
  if (!state) return 'Spotify: stato sconosciuto';
  if (!state.title) return state.isPlaying ? 'Spotify: riproduzione…' : 'Spotify: niente in riproduzione';
  const bar = progressBar(state.progressMs, state.durationMs);
  return `${state.isPlaying ? '▶' : '❚❚'} ${state.title} — ${state.artist}  [${bar}] ${formatMs(state.progressMs)} / ${formatMs(state.durationMs)}${state.mode === 'demo' ? '  (demo)' : ''}`;
}

export function progressBar(progressMs, durationMs, width = 18) {
  if (!durationMs) return '·'.repeat(width);
  const filled = Math.round((Math.min(progressMs, durationMs) / durationMs) * width);
  return '█'.repeat(filled) + '·'.repeat(Math.max(0, width - filled));
}

export function createSpotifyPlayer({ onUpdate } = {}) {
  const endpoint = (globalThis.__SPOTIFY_NOW_PLAYING_ENDPOINT__ || '').trim();
  let state = {
    mode: endpoint ? 'live' : 'demo', isPlaying: false, title: null, artist: null,
    album: null, albumArt: null, durationMs: 0, progressMs: 0, url: null, hue: 145,
  };
  let timer = null;
  let fetchTimer = null;
  let trackIndex = 0;

  const emit = () => onUpdate && onUpdate({ ...state });

  function startDemo() {
    const t = DEMO_TRACKS[trackIndex];
    state = { ...state, mode: 'demo', isPlaying: true, title: t.title, artist: t.artist, album: t.album, albumArt: null, durationMs: t.durationMs, progressMs: 0, url: null, hue: t.hue };
    emit();
    timer = setInterval(() => {
      state.progressMs += 500;
      if (state.progressMs >= state.durationMs) {
        trackIndex = nextTrack(trackIndex);
        const nt = DEMO_TRACKS[trackIndex];
        state = { ...state, title: nt.title, artist: nt.artist, album: nt.album, durationMs: nt.durationMs, progressMs: 0, hue: nt.hue };
      }
      emit();
    }, 500);
  }

  async function pollLive() {
    try {
      const res = await fetch(endpoint, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      state = {
        mode: 'live', isPlaying: !!data.isPlaying, title: data.title || null,
        artist: data.artist || null, album: data.album || null,
        albumArt: data.albumArt || null, durationMs: data.durationMs || 0,
        progressMs: data.progressMs || 0, url: data.url || null, hue: state.hue,
      };
    } catch (err) {
      state = { ...state, mode: 'live', isPlaying: false, title: null, artist: null, album: null, albumArt: null, error: String(err) };
    }
    emit();
  }

  function start() {
    if (endpoint) {
      pollLive();
      fetchTimer = setInterval(pollLive, 4000);
    } else {
      startDemo();
    }
  }

  function stop() {
    if (timer) clearInterval(timer);
    if (fetchTimer) clearInterval(fetchTimer);
  }

  return { start, stop, getState: () => ({ ...state }), get endpoint() { return endpoint; } };
}
