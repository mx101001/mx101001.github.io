export const ALIASES = {
  ll: 'ls', dir: 'ls', portfolio: 'projects', progetti: 'projects', project: 'projects',
  np: 'spotify', nowplaying: 'spotify', 'NowPlaying': 'spotify', music: 'spotify', musica: 'spotify',
  chi: 'about', aboutme: 'about', 'chi-sono': 'about',
  skill: 'skills', stack: 'skills', knowledge: 'skills', conoscenze: 'skills',
  mail: 'contact', email: 'contact', contatti: 'contact', contatto: 'contact',
  gh: 'github', repo: 'github',
  cls: 'clear', pulisci: 'clear',
  sysinfo: 'neofetch', fetch: 'neofetch', info: 'neofetch',
  sudo: 'sudo', quit: 'exit', logout: 'exit', esci: 'exit',
  man: 'help', aide: 'help', '?': 'help',
};

export const COMMANDS = [
  'help', 'about', 'whoami', 'ls', 'cd', 'cat', 'projects', 'open', 'skills',
  'contact', 'github', 'spotify', 'neofetch', 'echo', 'date', 'uname',
  'theme', 'clear', 'history', 'alias', 'version', 'sudo', 'exit',
];

export function canonical(name) {
  const key = String(name || '').toLowerCase();
  return ALIASES[key] || key;
}

export function parse(input) {
  const raw = String(input || '').trim();
  if (!raw) return { raw, name: '', args: [], aliasOf: null };
  const parts = raw.split(/\s+/);
  const typed = parts[0];
  const name = canonical(typed);
  return { raw, name, args: parts.slice(1), typed, aliasOf: ALIASES[String(typed).toLowerCase()] || null };
}

export function complete(prefix) {
  const p = String(prefix || '').toLowerCase();
  if (!p) return COMMANDS.slice();
  const names = [...COMMANDS, ...Object.keys(ALIASES)];
  return [...new Set(names.filter((n) => n.toLowerCase().startsWith(p)))].sort();
}

export function formatMs(ms) {
  const s = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
