import { Terminal, THEMES } from './terminal.js';
import { createSpotifyPlayer } from './spotify.js';
import { formatMs } from './terminal-core.mjs';

const $ = (s) => document.querySelector(s);
const sceneWrap = $('#scene');
const mobileInput = $('#mobile-input');
const fallbackScreen = $('#fallback-screen');

let scene3d = null;

function renderSpotify(s) {
  const title = $('#sp-title'), artist = $('#sp-artist'), badge = $('#sp-badge');
  const prog = $('#sp-progress'), cur = $('#sp-cur'), dur = $('#sp-dur'), art = $('#sp-art');
  const eq = $('#sp-eq'), wrap = $('#spotify-widget');
  if (!title) return;
  badge.textContent = s.mode === 'demo' ? 'SPOTIFY · DEMO' : 'SPOTIFY · LIVE';
  badge.classList.toggle('live', s.mode === 'live');
  if (s.title) {
    title.textContent = s.title;
    artist.textContent = `${s.artist || ''} · ${s.album || ''}`;
  } else if (s.error) {
    title.textContent = 'Spotify non raggiungibile';
    artist.textContent = 'Controlla la configurazione del Worker';
  } else {
    title.textContent = 'Niente in riproduzione';
    artist.textContent = s.mode === 'demo' ? 'Avvio demo…' : 'Premi play su Spotify';
  }
  const pct = s.durationMs ? Math.min(100, (s.progressMs / s.durationMs) * 100) : 0;
  prog.style.width = pct + '%';
  cur.textContent = formatMs(s.progressMs);
  dur.textContent = formatMs(s.durationMs);
  eq.classList.toggle('playing', !!s.isPlaying);
  eq.classList.toggle('paused', !s.isPlaying);
  if (s.albumArt) {
    art.style.backgroundImage = `url("${s.albumArt}")`;
    art.style.backgroundSize = 'cover';
  } else {
    art.style.backgroundImage = `linear-gradient(135deg, hsl(${s.hue} 70% 38%), hsl(${(s.hue + 70) % 360} 70% 22%))`;
  }
  wrap.classList.toggle('is-live', s.mode === 'live' && !!s.title);
  wrap.setAttribute('aria-label', `Spotify: ${s.title ? s.title + ' di ' + s.artist : 'niente in riproduzione'} (${s.mode})`);
}

const spotify = createSpotifyPlayer({ onUpdate: renderSpotify });
spotify.start();

const terminal = new Terminal({
  spotify,
  onTheme: (name, theme) => { if (scene3d) scene3d.setGlowColor(theme.accent); },
  onCamera: () => { if (scene3d) scene3d.bumpCamera(); },
  onStatus: (text) => { const el = $('#sr-status'); if (el) el.textContent = text; },
});

async function initScene() {
  try {
    const mod = await import('./scene3d.js');
    scene3d = mod.createScene(sceneWrap, terminal.canvas);
    sceneWrap.addEventListener('pointermove', (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      scene3d.setPointer(nx, ny);
    });
    scene3d.setGlowColor(THEMES.mint.accent);
  } catch (err) {
    console.warn('Three.js non disponibile, uso lo schermo 2D.', err);
    document.body.classList.add('no-webgl');
    fallbackScreen.appendChild(terminal.canvas);
    terminal.canvas.classList.add('fallback-canvas');
  }
}

function frame() {
  if (terminal.dirty || document.body.classList.contains('no-webgl')) terminal.render();
  requestAnimationFrame(frame);
}

function focusMobile() {
  if (!window.matchMedia('(max-width: 720px), (pointer: coarse)').matches) return;
  try { mobileInput.focus({ preventScroll: true }); } catch { mobileInput.focus(); }
}

window.addEventListener('keydown', (e) => {
  if (e.target === mobileInput) return;
  if (e.metaKey || (e.ctrlKey && !['l', 'c'].includes(e.key.toLowerCase()))) return;
  if (['Tab'].includes(e.key)) { terminal.handleKey(e); return; }
  if (terminal.handleKey(e)) {
    if (mobileInput.value !== terminal.getInput()) mobileInput.value = terminal.getInput();
  }
});

mobileInput.addEventListener('input', () => terminal.setInput(mobileInput.value));
mobileInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    terminal.run(mobileInput.value);
    mobileInput.value = '';
  }
});

document.querySelectorAll('[data-cmd]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const cmd = btn.getAttribute('data-cmd');
    btn.blur();
    terminal.run(cmd);
    if (cmd !== 'clear') focusMobile();
  });
});

$('#spotify-widget').addEventListener('click', () => {
  const s = spotify.getState();
  if (s.url) window.open(s.url, '_blank', 'noopener');
  else terminal.run('spotify');
});

sceneWrap.addEventListener('pointerdown', () => focusMobile());
fallbackScreen.addEventListener('pointerdown', () => focusMobile());

if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { terminal.dirty = true; });

try {
  const counterEl = $('#hit-counter');
  if (counterEl) {
    let stored = 0;
    try { stored = parseInt(localStorage.getItem('mx-hits') || '0', 10) || 0; } catch {}
    const total = 13337 + stored + 1;
    try { localStorage.setItem('mx-hits', String(stored + 1)); } catch {}
    counterEl.insertAdjacentHTML('beforeend',
      String(total).padStart(6, '0').split('').map((d) => `<span class="dg">${d}</span>`).join(''));
  }
  const clockEl = $('#task-clock');
  const tickClock = () => {
    if (clockEl) clockEl.textContent = new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  };
  tickClock();
  setInterval(tickClock, 10000);
} catch {}

initScene();
frame();
