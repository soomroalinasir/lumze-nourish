// Lumze Nourish — shared helpers (dates, ids, quantities, formatting)

export const uid = (p = 'id') =>
  `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export const sum = (arr, f = (x) => x) => arr.reduce((a, x) => a + (Number(f(x)) || 0), 0);
export const by = (f) => (a, b) => (f(a) < f(b) ? -1 : f(a) > f(b) ? 1 : 0);

/* ---------- dates (local, ISO yyyy-mm-dd) ---------- */
const pad = (n) => String(n).padStart(2, '0');
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => iso(new Date());
export const parseISO = (s) => {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
export const addDays = (s, n) => {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};
export const diffDays = (a, b) => Math.round((parseISO(a) - parseISO(b)) / 86400000);
export const startOfWeek = (s, weekStart = 1) => {
  const d = parseISO(s);
  const delta = (d.getDay() - weekStart + 7) % 7;
  d.setDate(d.getDate() - delta);
  return iso(d);
};
export const weekDays = (start) => Array.from({ length: 7 }, (_, i) => addDays(start, i));
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const dayName = (s, short = false) => {
  const n = DAYS[parseISO(s).getDay()];
  return short ? n.slice(0, 3) : n;
};
export const fmtDate = (s, opts = {}) => {
  if (!s) return '';
  const d = parseISO(s);
  const base = `${MONTHS[d.getMonth()]} ${d.getDate()}`;
  return opts.weekday ? `${dayName(s, true)}, ${base}` : opts.year ? `${base}, ${d.getFullYear()}` : base;
};
export const fmtRange = (a, b) => {
  const da = parseISO(a), db = parseISO(b);
  if (da.getMonth() === db.getMonth()) return `${MONTHS[da.getMonth()]} ${da.getDate()} – ${db.getDate()}`;
  return `${fmtDate(a)} – ${fmtDate(b)}`;
};
export const relDay = (s) => {
  const d = diffDays(s, today());
  if (d === 0) return 'Today';
  if (d === 1) return 'Tomorrow';
  if (d === -1) return 'Yesterday';
  if (d > 1 && d < 7) return `In ${d} days`;
  if (d < -1 && d > -7) return `${-d} days ago`;
  return fmtDate(s, { weekday: true });
};
export const greeting = () => {
  const h = new Date().getHours();
  return h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

/* ---------- numbers & quantities ---------- */
const UNICODE_FRAC = { '½': 0.5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 0.25, '¾': 0.75, '⅛': 0.125, '⅕': 0.2 };
export function parseQty(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  let s = String(v).trim().replace(',', '.');
  for (const [k, n] of Object.entries(UNICODE_FRAC)) s = s.replace(k, ` ${n}`);
  let total = 0, any = false;
  for (const part of s.split(/\s+/).filter(Boolean)) {
    if (/^\d+\/\d+$/.test(part)) { const [a, b] = part.split('/').map(Number); if (b) { total += a / b; any = true; } }
    else if (/^\d*\.?\d+$/.test(part)) { total += parseFloat(part); any = true; }
    else return any ? total : null;
  }
  return any ? total : null;
}
const NICE_FRACS = [[0.125, '⅛'], [0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [0.75, '¾']];
export function fmtQty(n, unit = '') {
  if (n === null || n === undefined || n === '' || !Number.isFinite(Number(n))) return '';
  n = Number(n);
  const fracUnits = /^(cups?|tsp|tbsp|teaspoons?|tablespoons?|pieces?|pcs|cloves?|slices?|cans?|)$/i;
  if (fracUnits.test(unit || '') && n < 20) {
    const whole = Math.floor(n + 1e-9);
    const rest = n - whole;
    if (rest < 0.04) return String(whole);
    for (const [v, g] of NICE_FRACS) if (Math.abs(rest - v) < 0.04) return whole ? `${whole} ${g}` : g;
  }
  if (n >= 100) return String(Math.round(n));
  return String(Math.round(n * 100) / 100);
}
export const money = (n, cur = '$') => `${cur}${(Number(n) || 0).toFixed(2).replace(/\.00$/, '')}`;
export const compact = (n) => (n >= 10000 ? `${Math.round(n / 1000)}K` : n.toLocaleString());

/* ---------- ingredient normalization & unit conversion ---------- */
export function normName(s) {
  let n = String(s || '').toLowerCase().trim().replace(/\s+/g, ' ').replace(/[^a-z0-9 \-]/g, '');
  n = n.replace(/^(fresh|large|small|medium|chopped|diced|sliced|minced|ripe|dried) /, '');
  if (n.endsWith('ies') && n.length > 4) n = n.slice(0, -3) + 'y';
  else if (n.endsWith('oes') && n.length > 4) n = n.slice(0, -2);
  else if (n.endsWith('s') && !n.endsWith('ss') && n.length > 3) n = n.slice(0, -1);
  return n;
}
const UNIT_ALIASES = {
  g: 'g', gram: 'g', grams: 'g', kg: 'kg', kilogram: 'kg', kilograms: 'kg',
  ml: 'ml', millilitre: 'ml', milliliter: 'ml', l: 'l', litre: 'l', liter: 'l', liters: 'l', litres: 'l',
  tsp: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp', tbsp: 'tbsp', tablespoon: 'tbsp', tablespoons: 'tbsp',
  cup: 'cup', cups: 'cup', oz: 'oz', ounce: 'oz', ounces: 'oz', lb: 'lb', lbs: 'lb', pound: 'lb', pounds: 'lb',
  pc: 'pcs', pcs: 'pcs', piece: 'pcs', pieces: 'pcs', '': '',
};
export const normUnit = (u) => UNIT_ALIASES[String(u || '').toLowerCase().trim()] ?? String(u || '').toLowerCase().trim();
const BASE = { g: ['g', 1], kg: ['g', 1000], oz: ['g', 28.35], lb: ['g', 453.6], ml: ['ml', 1], l: ['ml', 1000], tsp: ['ml', 4.93], tbsp: ['ml', 14.79], cup: ['ml', 240] };
/** Convert qty from unit a into unit b; returns null when not convertible. */
export function convert(qty, a, b) {
  a = normUnit(a); b = normUnit(b);
  if (a === b) return qty;
  const A = BASE[a], B = BASE[b];
  if (!A || !B || A[0] !== B[0]) return null;
  return (qty * A[1]) / B[1];
}

/** Parse a free-text ingredient line, e.g. "2 1/2 cups rolled oats". */
export function parseIngredientLine(line) {
  const s = String(line).trim().replace(/^[-•*]\s*/, '');
  if (!s) return null;
  const m = s.match(/^([\d.,/½⅓⅔¼¾⅛⅕ ]+)?\s*([a-zA-Z]+\.?)?\s+(.*)$/);
  if (m && m[1] && parseQty(m[1]) !== null) {
    const unitRaw = (m[2] || '').replace('.', '');
    if (unitRaw && UNIT_ALIASES[unitRaw.toLowerCase()] !== undefined) {
      return { name: m[3].trim(), quantity: parseQty(m[1]), unit: normUnit(unitRaw) };
    }
    return { name: `${m[2] ? m[2] + ' ' : ''}${m[3]}`.trim(), quantity: parseQty(m[1]), unit: '' };
  }
  return { name: s, quantity: null, unit: '' };
}

export const debounce = (fn, ms = 250) => {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
};

export const pluralize = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Deterministic pastel gradient + accent for recipe art. */
const ART = [
  ['#f6d9dc', '#e9a8b4'], ['#dfeadf', '#a9c9ad'], ['#fbe6c8', '#efc07f'], ['#e7e0f3', '#b8a8dc'],
  ['#d9e9ef', '#9cc5d6'], ['#f7e3d6', '#e3ad8c'], ['#efe6d2', '#cdb98a'], ['#f3dde8', '#d9a3c0'],
];
export function artFor(seed) {
  let h = 0;
  for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return ART[h % ART.length];
}

export function downloadName(base, ext) {
  return `${base}-${today()}.${ext}`;
}

export function toCSV(rows, cols) {
  const cell = (v) => {
    const s = v === null || v === undefined ? '' : Array.isArray(v) ? v.join('; ') : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.map((c) => cell(c.label)).join(','), ...rows.map((r) => cols.map((c) => cell(c.get(r))).join(','))].join('\n');
}
