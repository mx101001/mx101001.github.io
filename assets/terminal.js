import { parse, complete, COMMANDS, ALIASES } from './terminal-core.mjs';
import { spotifyLine, progressBar } from './spotify.js';
import { formatMs } from './terminal-core.mjs';

export const THEMES = {
  mint:    { bg: '#000000', bar: '#000080', text: '#00ff00', dim: '#00aa00', accent: '#00ff00', prompt: '#00ff00', warn: '#ffff00', err: '#ff5555', link: '#00ffff', cursor: '#00ff00' },
  amber:   { bg: '#140d05', bar: '#241708', text: '#ffe3b3', dim: '#a37f4f', accent: '#ffb224', prompt: '#ffb224', warn: '#ffe08a', err: '#ff8a7a', link: '#ffd166', cursor: '#ffb224' },
  dracula: { bg: '#16121f', bar: '#211a33', text: '#f8f8f2', dim: '#9a8fc0', accent: '#bd93f9', prompt: '#50fa7b', warn: '#f1fa8c', err: '#ff5555', link: '#8be9fd', cursor: '#bd93f9' },
  ice:     { bg: '#0a1220', bar: '#122136', text: '#d7e9ff', dim: '#7593b8', accent: '#6ecbff', prompt: '#6ecbff', warn: '#ffd166', err: '#ff7a9e', link: '#a5f3fc', cursor: '#6ecbff' },
};

const GITHUB = 'https://github.com/mx101001';
const PROJECTS = {
  life: {
    name: 'life', title: 'Game of Life in C', file: 'life.txt',
    desc: 'Automa cellulare di Conway (B3/S23) in C99 offuscato stile IOCCC:',
    lines: ['  mondo toroidale 80x24, bitmask, Makefile', '  Gosper glider gun: pattern che si auto-costruisce'],
    tags: 'C99 · bitmask · make', url: `${GITHUB}/ioccc-glider-cannon`,
  },
  ekos: {
    name: 'ekos', title: 'EKOS — landing audio high-end', file: 'ekos.txt',
    desc: 'Landing per amplificatori high-end: hero, prodotti, storia del brand.',
    lines: ['  componente <Product> riutilizzato per i due prodotti', '  layout responsive desktop / tablet / mobile'],
    tags: 'React · TypeScript · Tailwind · Lovable', url: `${GITHUB}/ekos-style-landing`,
  },
};

const FILES = {
  'about.txt': [
    ['Sono Dario Mongardini, developer. ', 'text'],
    ['Costruisco interfacce web e sperimento', 'text'],
    ['con il codice: da React agli automi cellulari in C.', 'text'],
    ['', 'text'],
    ['Prova: ', 'dim'], ['projects', 'accent'], ['  per vedere i lavori, ', 'dim'], ['help', 'accent'], ['  per tutti i comandi.', 'dim'],
  ],
  'skills.txt': [
    ['Frontend   ', 'accent'], ['React, TypeScript, Tailwind, UI responsive', 'text'],
    ['Sistemi    ', 'accent'], ['C/C99, algoritmi, build e verifica', 'text'],
    ['Workflow   ', 'accent'], ['AI-assisted: prototipo → rifinisci → commit leggibile', 'text'],
  ],
  'contact.txt': [
    ['Email    ', 'accent'], ['dario.mongardini@gmail.com', 'link'],
    ['GitHub   ', 'accent'], ['github.com/mx101001', 'link'],
    ['', 'text'],
    ['Scrivi ', 'dim'], ['open email', 'accent'], [' o ', 'dim'], ['open github', 'accent'], [' per aprire il link.', 'dim'],
  ],
};
FILES['life.txt'] = [
  [`${PROJECTS.life.title}`, 'accent'],
  [PROJECTS.life.desc, 'text'],
  ...PROJECTS.life.lines.map((l) => [l, 'text']),
  [`Stack: ${PROJECTS.life.tags}`, 'dim'],
  [`Repo: github.com/mx101001/ioccc-glider-cannon`, 'link'],
];
FILES['ekos.txt'] = [
  [`${PROJECTS.ekos.title}`, 'accent'],
  [PROJECTS.ekos.desc, 'text'],
  ...PROJECTS.ekos.lines.map((l) => [l, 'text']),
  [`Stack: ${PROJECTS.ekos.tags}`, 'dim'],
  [`Repo: github.com/mx101001/ekos-style-landing`, 'link'],
];
FILES['readme.md'] = [
  ['# mx101001 — portfolio terminale', 'accent'],
  ['Un PC 3D al centro della pagina. Il suo schermo sei tu a usarlo:', 'text'],
  ['digita sulla tastiera (o tocca i comandi sotto).', 'text'],
  ['', 'text'],
  ['Alias alla Linux: ls, cat, cd, neofetch, sudo…', 'dim'],
  ['Spotify in basso a sinistra mostra cosa sto ascoltando.', 'dim'],
];

const ASCII_PC = [
  '   ┌──────────────────┐',
  '   │  >_ mx101001     │',
  '   │  $ ./portfolio   │',
  '   └────────┬─────────┘',
  '      ══════╧══════',
];

function wrapSegments(segments, maxChars) {
  const rows = [];
  let current = [];
  let len = 0;
  const push = (text, color) => { if (text) current.push({ t: text, c: color }); };
  const flush = () => { rows.push(current); current = []; len = 0; };
  for (const [text, color] of segments) {
    let rest = String(text);
    while (rest.length) {
      const room = maxChars - len;
      if (room <= 0) { flush(); continue; }
      if (rest.length <= room) { push(rest, color); len += rest.length; rest = ''; }
      else {
        const cut = rest.lastIndexOf(' ', room);
        if (cut > 0) { push(rest.slice(0, cut), color); flush(); rest = rest.slice(cut + 1); }
        else { push(rest.slice(0, room), color); flush(); rest = rest.slice(room); }
      }
    }
  }
  flush();
  return rows;
}

export class Terminal {
  constructor({ spotify, open, onTheme, onCamera, onStatus } = {}) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 1024; this.canvas.height = 640;
    this.ctx = this.canvas.getContext('2d');
    this.spotify = spotify; this.open = open || ((u) => window.open(u, '_blank', 'noopener'));
    this.onTheme = onTheme; this.onCamera = onCamera; this.onStatus = onStatus;
    this.theme = THEMES.mint;
    this.lines = [];
    this.input = ''; this.cursor = 0;
    this.history = []; this.histIdx = -1;
    this.cwd = '~';
    this.cursorOn = true; this.dirty = true;
    this.blink = setInterval(() => { this.cursorOn = !this.cursorOn; this.dirty = true; }, 530);
    this.boot();
  }

  boot() {
    this.print([['mx101001@github', 'prompt'], [':', 'dim'], ['~', 'accent'], ['  —  portfolio_terminale v2.0', 'dim']]);
    this.print([['Ultimo accesso: ' + new Date().toLocaleString('it-IT'), 'dim']]);
    this.print([['Digita ', 'text'], ['help', 'accent'], [' e premi Invio. Oppure tocca un comando sotto lo schermo.', 'text']]);
    this.print([['Suggerimento: ', 'dim'], ['ls', 'accent'], [' · ', 'dim'], ['neofetch', 'accent'], [' · ', 'dim'], ['spotify', 'accent'], [' · ', 'dim'], ['sudo make-me-a-sandwich', 'warn']]);
    this.print([['─'.repeat(56), 'dim']]);
    const s = this.spotify && this.spotify.getState();
    if (s) this.print([[spotifyLine(s), 'link']]);
    this.print([['', 'text']]);
  }

  print(segments) {
    if (typeof segments === 'string') segments = [[segments, 'text']];
    this.lines.push(segments);
    if (this.lines.length > 400) this.lines.splice(0, this.lines.length - 400);
    this.dirty = true;
    if (this.onStatus) this.onStatus(segments.map((s) => s[0]).join(''));
  }

  println(text, color = 'text') { this.print([[text, color]]); }

  clear() { this.lines = []; this.dirty = true; }

  promptText() { return `visitor@mx101001:${this.cwd}$ `; }

  setInput(value) { this.input = value; this.cursor = value.length; this.dirty = true; }
  getInput() { return this.input; }

  run(input) {
    const cmdRaw = String(input || '').trim();
    if (cmdRaw) {
      this.print([[this.promptText(), 'prompt'], [cmdRaw, 'text']]);
      this.history.push(cmdRaw); this.histIdx = this.history.length;
    }
    this.input = ''; this.cursor = 0; this.dirty = true;
    if (!cmdRaw) return;
    this.execute(parse(cmdRaw));
  }

  execute({ name, args, typed }) {
    const arg = (args[0] || '').toLowerCase();
    switch (name) {
      case 'help': {
        this.print([['Comandi disponibili ', 'accent'], ['(Tab = completa · ↑/↓ = cronologia · Ctrl+L = pulisci)', 'dim']]);
        const rows = [
          ['help', 'mostra questo elenco'], ['about', 'chi sono (alias: whoami, chi)'],
          ['ls', 'elenco file e cartelle (alias: ll, dir)'], ['cd <dir>', 'entra in projects/ o torna con cd ~'],
          ['cat <file>', 'leggi un file: about.txt, skills.txt, contact.txt…'],
          ['projects', 'i miei progetti (alias: portfolio)'],
          ['open <life|ekos|github|email>', 'apre link nel browser'],
          ['skills', 'competenze e stack (alias: stack)'],
          ['spotify', 'cosa sto ascoltando ora (alias: np, music)'],
          ['neofetch', 'scheda sistema + brano in ascolto (alias: sysinfo)'],
          ['contact', 'come raggiungermi (alias: mail)'],
          ['github', 'profilo GitHub (alias: gh)'],
          ['theme <mint|amber|dracula|ice>', 'cambia colore del terminale'],
          ['rotate', 'muove la camera 3D'], ['clear', 'svuota lo schermo (alias: cls)'],
          ['alias', 'elenco degli alias'], ['history', 'cronologia comandi'],
          ['date', 'data e ora'], ['echo <testo>', 'ripete il testo'], ['uname', 'info sistema'],
          ['exit', 'esce (spoiler: non puoi)'],
        ];
        for (const [c, d] of rows) this.print([['  ' + c.padEnd(24), 'accent'], [d, 'text']]);
        break;
      }
      case 'about': case 'whoami':
        for (const [t, c] of FILES['about.txt']) this.print([[t, c]]);
        break;
      case 'ls': {
        if (this.cwd.endsWith('projects')) {
          this.print([['life.txt  ', 'accent'], ['ekos.txt  ', 'accent'], ['../', 'link']]);
        } else if (arg === 'projects') { this.cwd = '~/projects'; this.print([['life.txt  ', 'accent'], ['ekos.txt', 'accent']]); }
        else this.print([['about.txt  ', 'text'], ['skills.txt  ', 'text'], ['contact.txt  ', 'text'], ['readme.md  ', 'text'], ['projects/', 'accent']]);
        break;
      }
      case 'cd': {
        if (!arg || arg === '~' || arg === '/') { this.cwd = '~'; this.println('~'); }
        else if (arg === 'projects' || arg === 'projects/') { this.cwd = '~/projects'; this.println('~/projects'); }
        else if (arg === '..') { this.cwd = '~'; this.println('~'); }
        else this.println(`cd: nessuna directory cosi': ${args[0]}`, 'err');
        break;
      }
      case 'cat': {
        const file = (arg || 'readme.md').replace(/^\.\//, '');
        const key = this.cwd.endsWith('projects') && !file.includes('/') ? file : file.split('/').pop();
        const data = FILES[key] || FILES[file];
        if (data) for (const [t, c] of data) this.print([[t, c]]);
        else this.println(`cat: ${args[0] || ''}: file non trovato — prova: cat about.txt`, 'err');
        break;
      }
      case 'projects': {
        this.print([['~/projects — selezione lavori', 'accent']]);
        for (const p of Object.values(PROJECTS)) {
          this.print([['▸ ', 'accent'], [`${p.name}`, 'text'], [`  ${p.title}`, 'dim']]);
          this.print([['  ' + p.desc, 'text']]);
          for (const l of p.lines) this.print([[l, 'dim']]);
          this.print([['  ' + p.tags, 'dim']]);
          this.print([['  repo: ', 'dim'], [`github.com/mx101001/${p.name === 'life' ? 'ioccc-glider-cannon' : 'ekos-style-landing'}`, 'link'], ['   →  ', 'dim'], [`open ${p.name}`, 'accent']]);
          this.print([['', 'text']]);
        }
        break;
      }
      case 'open': {
        const target = arg;
        if (PROJECTS[target]) { this.println(`Apro ${PROJECTS[target].title} su GitHub…`, 'link'); this.open(PROJECTS[target].url); }
        else if (target === 'github' || target === 'gh') { this.println('Apro github.com/mx101001…', 'link'); this.open(GITHUB); }
        else if (target === 'email' || target === 'mail') { this.println('Scrivo a dario.mongardini@gmail.com…', 'link'); window.location.href = 'mailto:dario.mongardini@gmail.com'; }
        else if (target === 'spotify') this.execute({ name: 'spotify', args: [], typed: 'spotify' });
        else this.println(`open: bersaglio sconosciuto '${args[0] || ''}' — prova: open life | open ekos | open github`, 'err');
        break;
      }
      case 'skills':
        for (const [t, c] of FILES['skills.txt']) this.print([[t, c]]);
        break;
      case 'contact':
        for (const [t, c] of FILES['contact.txt']) this.print([[t, c]]);
        break;
      case 'github':
        this.open(GITHUB);
        this.println('Apro github.com/mx101001 nel browser…', 'link');
        break;
      case 'spotify': {
        const s = this.spotify ? this.spotify.getState() : null;
        if (!s) { this.println('Spotify non collegato.', 'err'); break; }
        if (s.mode === 'demo') this.print([['Modalita DEMO — collegati con il Worker per il brano reale. ', 'warn'], ['(guida: spotify-worker/README.md)', 'dim']]);
        if (!s.title) this.println(s.isPlaying ? 'Spotify: qualcosa sta suonando…' : 'Ora non sto ascoltando nulla. Premi ▶ su Spotify e riprova tra qualche secondo.', 'text');
        else {
          this.print([['♪ ', 'accent'], [s.title, 'text'], [' — ', 'dim'], [s.artist || '?', 'text']]);
          this.print([['  album: ', 'dim'], [s.album || '?', 'text'], [`   ${formatMs(s.progressMs)} / ${formatMs(s.durationMs)}`, 'dim']]);
          this.print([['  ' + progressBar(s.progressMs, s.durationMs, 24), 'accent']]);
          if (s.url) this.print([['  open.spotify.com ↗ (clicca il widget in basso a sinistra)', 'link']]);
        }
        break;
      }
      case 'neofetch': {
        const s = this.spotify ? this.spotify.getState() : null;
        const colA = 'accent', colT = 'text', colD = 'dim';
        const info = [
          ['visitor@mx101001', colA], ['─'.repeat(18), colD],
          ['OS:        WebTerm 3D / GitHub Pages', colT],
          ['Host:      PC procedurale (Three.js)', colT],
          ['Shell:     zsh-like, alias Linux', colT],
          ['Progetti:  2 (life · ekos)', colT],
          ['Musica:    ' + (s && s.title ? ('♪ ' + s.title + ' — ' + (s.artist || '')).slice(0, 34) : 'niente in riproduzione'), colD],
        ];
        const w = Math.max(...ASCII_PC.map((l) => l.length), 34);
        ASCII_PC.forEach((line, i) => {
          const inf = info[i];
          this.print([[line.padEnd(w + 2), colD], inf ? [inf[0], inf[1]] : ['', colT]]);
        });
        for (let i = ASCII_PC.length; i < info.length; i++) this.print([[' '.repeat(w + 2), colD], [info[i][0], info[i][1]]]);
        break;
      }
      case 'echo': this.println(args.join(' ')); break;
      case 'date': this.println(new Date().toString()); break;
      case 'uname': this.println('WebTerm 3D mx101001.github.io x86_64 JavaScript'); break;
      case 'theme': {
        const t = THEMES[arg];
        if (t) { this.theme = t; this.dirty = true; if (this.onTheme) this.onTheme(arg, t); this.println(`Tema "${arg}" applicato.`, 'accent'); }
        else this.println(`theme: temi disponibili: ${Object.keys(THEMES).join(', ')}`, 'err');
        break;
      }
      case 'rotate': if (this.onCamera) this.onCamera(); this.println('Camera spostata. Muovi il mouse per guardarti intorno.', 'dim'); break;
      case 'clear': this.clear(); break;
      case 'alias': {
        this.print([['Alias attivi:', 'accent']]);
        for (const [a, c] of Object.entries(ALIASES)) this.print([['  ' + a.padEnd(14), 'accent'], ['→ ' + c, 'text']]);
        break;
      }
      case 'history':
        if (!this.history.length) this.println('(cronologia vuota)');
        this.history.forEach((h, i) => this.print([[String(i + 1).padStart(4), 'dim'], ['  ' + h, 'text']]));
        break;
      case 'version': this.println('portfolio_terminale 2.0 — Three.js + CanvasTexture, nessun build step'); break;
      case 'sudo': {
        const rest = args.join(' ');
        if (/sandwich|panino/i.test(rest)) this.println('Ok: 🥪 consegnato. (sudo ti ha voluto bene)', 'accent');
        else if (!rest) this.println('[sudo] password per visitor: •••••••• — permessi concessi, ma non abusarne.', 'warn');
        else this.println(`[sudo] eseguito: ${rest} (a tuo rischio e pericolo)`, 'warn');
        break;
      }
      case 'exit':
        this.print([['logout', 'text'], ['', 'text'], ['…scherzavo. Da questo terminale non si esce: chiudi la scheda. 😉', 'warn']]);
        break;
      default:
        this.println(`zsh: comando non trovato: ${typed}`, 'err');
        this.print([['Prova ', 'dim'], ['help', 'accent'], [' oppure ', 'dim'], ['ls', 'accent'], ['. (Tab completa per te.)', 'dim']]);
    }
    this.dirty = true;
  }

  handleKey(e) {
    if (e.ctrlKey && (e.key === 'l' || e.key === 'L')) { e.preventDefault(); this.clear(); return true; }
    if (e.ctrlKey && (e.key === 'c' || e.key === 'C')) { e.preventDefault(); this.print([[this.promptText(), 'prompt'], [this.input + '^C', 'text']]); this.input = ''; this.cursor = 0; this.dirty = true; return true; }
    if (e.key === 'Enter') { e.preventDefault(); this.run(this.input); return true; }
    if (e.key === 'Backspace') {
      if (this.cursor > 0) { this.input = this.input.slice(0, this.cursor - 1) + this.input.slice(this.cursor); this.cursor--; }
      this.dirty = true; return true;
    }
    if (e.key === 'Delete') {
      this.input = this.input.slice(0, this.cursor) + this.input.slice(this.cursor + 1); this.dirty = true; return true;
    }
    if (e.key === 'ArrowLeft') { this.cursor = Math.max(0, this.cursor - 1); this.dirty = true; return true; }
    if (e.key === 'ArrowRight') { this.cursor = Math.min(this.input.length, this.cursor + 1); this.dirty = true; return true; }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (this.histIdx > 0) { this.histIdx--; this.setInput(this.history[this.histIdx] || ''); }
      return true;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (this.histIdx < this.history.length) { this.histIdx++; this.setInput(this.histIdx >= this.history.length ? '' : this.history[this.histIdx]); }
      return true;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const m = this.input.match(/^(\S*)(\s.*)?$/);
      const first = m ? m[1] : this.input;
      const cands = complete(first);
      const edited = parse(this.input);
      let follow = '';
      if (edited.args.length && (edited.name === 'open')) {
        const sub = complete(edited.args[0] || '');
        const pool = ['life', 'ekos', 'github', 'email'].filter((x) => x.startsWith((edited.args[0] || '').toLowerCase()));
        if (pool.length === 1) { this.setInput(`open ${pool[0]}`); return true; }
        if (pool.length > 1) follow = pool.join('  ');
      } else if (cands.length === 1) {
        const rest = this.input.slice(first.length);
        this.setInput(cands[0] + (rest || ' ')); return true;
      } else if (cands.length > 1) follow = cands.slice(0, 12).join('  ');
      else if (!first) follow = COMMANDS.slice(0, 14).join('  ');
      if (follow) this.print([[`  (${follow})`, 'dim']]);
      this.dirty = true;
      return true;
    }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      this.input = this.input.slice(0, this.cursor) + e.key + this.input.slice(this.cursor);
      this.cursor++; this.dirty = true; return true;
    }
    return false;
  }

  render() {
    const { ctx, canvas, theme: T } = this;
    const W = canvas.width, H = canvas.height;
    ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = T.bar; ctx.fillRect(0, 0, W, 46);
    ctx.font = '700 19px "Courier New", monospace';
    ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'middle';
    ctx.fillText('visitor@mx101001: ' + this.cwd + ' — terminal3d.exe', 16, 24);
    const clock = new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    ctx.textAlign = 'right'; ctx.fillText(clock, W - 112, 24); ctx.textAlign = 'left';
    ['_', '□', '×'].forEach((g, i) => {
      const bx = W - 92 + i * 28, by = 9;
      ctx.fillStyle = '#c0c0c0'; ctx.fillRect(bx, by, 24, 24);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
      ctx.strokeRect(bx + 1, by + 1, 22, 22);
      ctx.fillStyle = '#000000'; ctx.textAlign = 'center';
      ctx.font = '700 17px "Courier New", monospace';
      ctx.fillText(g, bx + 12, by + 13);
      ctx.textAlign = 'left';
    });
    ctx.font = '700 19px "Courier New", monospace';

    const maxChars = 72, lh = 27, top = 66;
    const wrapped = [];
    for (const line of this.lines) wrapped.push(...wrapSegments(line, maxChars));
    const maxLines = Math.floor((H - top - lh - 12) / lh);
    const visible = wrapped.slice(-maxLines);
    const colorOf = (c) => T[c] || T.text;
    ctx.font = '400 20px "Courier New", monospace';
    visible.forEach((row, i) => {
      let x = 28; const y = top + i * lh + 12;
      for (const seg of row) {
        ctx.fillStyle = colorOf(seg.c);
        ctx.font = (seg.c === 'accent' || seg.c === 'prompt' ? '700 ' : '400 ') + '20px "Courier New", monospace';
        ctx.fillText(seg.t, x, y);
        x += ctx.measureText(seg.t).width;
      }
    });

    const py = H - 38;
    const prompt = this.promptText();
    ctx.font = '700 20px "Courier New", monospace';
    ctx.fillStyle = T.prompt; ctx.fillText(prompt, 28, py);
    const px = 28 + ctx.measureText(prompt).width;
    ctx.fillStyle = T.text; ctx.font = '400 20px "Courier New", monospace';
    const before = this.input.slice(0, this.cursor);
    const after = this.input.slice(this.cursor);
    ctx.fillText(before, px, py);
    const cx = px + ctx.measureText(before).width;
    const curChar = after[0] || ' ';
    if (this.cursorOn) {
      ctx.fillStyle = T.cursor;
      const chw = ctx.measureText('█').width;
      ctx.fillRect(cx, py - 11, chw, 22);
      ctx.fillStyle = T.bg;
      ctx.fillText(curChar, cx, py);
    }
    ctx.fillStyle = T.text;
    ctx.fillText(after.slice(1) || after, cx + ctx.measureText(curChar).width, py);
    if (!this.cursorOn) ctx.fillText(after, cx, py);

    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1;
    for (let y = 60; y < H; y += lh) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    this.dirty = false;
  }
}
