// Lumze Nourish — local-first data store (IndexedDB, with localStorage fallback)
import { uid, today } from './util.js';

export const SCHEMA_VERSION = 1;
const DB_NAME = 'lumze-nourish';
const STORE = 'kv';
const KEY = 'workspace';

export const DEFAULT_SETTINGS = () => ({
  userName: '',
  onboarded: false,
  mealTypes: [
    { id: 'breakfast', name: 'Breakfast', emoji: '🥣' },
    { id: 'lunch', name: 'Lunch', emoji: '🥗' },
    { id: 'dinner', name: 'Dinner', emoji: '🍲' },
    { id: 'snack', name: 'Snack', emoji: '🍎' },
  ],
  mealLabels: ['Leftovers', 'Batch cook', 'Eat out', 'Quick', 'Family', 'Freezer meal'],
  groceryCategories: ['Produce', 'Dairy & eggs', 'Meat & fish', 'Bakery', 'Pantry staples', 'Frozen', 'Drinks', 'Household', 'Other'],
  recipeCategories: ['Breakfast', 'Mains', 'Soups', 'Salads', 'Snacks', 'Desserts', 'Drinks'],
  units: ['', 'pcs', 'g', 'kg', 'ml', 'l', 'tsp', 'tbsp', 'cup', 'oz', 'lb', 'can', 'pack', 'bunch', 'clove', 'slice'],
  locations: ['Fridge', 'Freezer', 'Cupboard', 'Counter'],
  currency: '$',
  weekStart: 1,
  useSoonDays: 3,
  reducedMotion: false,
  largeText: false,
});

export const emptyState = () => ({
  version: SCHEMA_VERSION,
  createdAt: new Date().toISOString(),
  meals: [],
  recipes: [],
  groceryLists: [{ id: uid('gl'), name: 'Weekly shop', createdAt: today(), items: [] }],
  activeListId: null,
  pantry: [],
  prepSessions: [],
  templates: [],
  activity: [],
  dismissedIdeas: [],
  settings: DEFAULT_SETTINGS(),
});

/* ---------- low-level persistence ---------- */
let dbp = null;
function openDB() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('IndexedDB unavailable'));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbp;
}
async function idbGet() {
  const db = await openDB();
  return new Promise((res, rej) => {
    const r = db.transaction(STORE).objectStore(STORE).get(KEY);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function idbPut(value) {
  const db = await openDB();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(value, KEY);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}

/* ---------- migration & validation ---------- */
export function migrate(raw) {
  const base = emptyState();
  const s = { ...base, ...raw };
  s.settings = { ...DEFAULT_SETTINGS(), ...(raw.settings || {}) };
  for (const k of ['meals', 'recipes', 'groceryLists', 'pantry', 'prepSessions', 'templates', 'activity', 'dismissedIdeas']) {
    if (!Array.isArray(s[k])) s[k] = base[k];
  }
  if (!s.groceryLists.length) s.groceryLists = base.groceryLists;
  s.groceryLists.forEach((l) => { if (!Array.isArray(l.items)) l.items = []; });
  s.prepSessions.forEach((p) => { if (!Array.isArray(p.tasks)) p.tasks = []; });
  s.recipes.forEach((r) => { if (!Array.isArray(r.ingredients)) r.ingredients = []; if (!Array.isArray(r.tags)) r.tags = []; });
  if (!s.groceryLists.find((l) => l.id === s.activeListId)) s.activeListId = s.groceryLists[0].id;
  s.version = SCHEMA_VERSION;
  return s;
}

/** Validate a parsed backup object. Returns an error message or null. */
export function validateBackup(obj) {
  if (!obj || typeof obj !== 'object') return 'This file is not a Lumze Nourish backup.';
  if (obj.app !== 'lumze-nourish' || !obj.data) return 'This file does not look like a Lumze Nourish backup (missing app signature).';
  const d = obj.data;
  if (typeof d.version !== 'number') return 'The backup is missing a version number.';
  if (d.version > SCHEMA_VERSION) return 'This backup was made by a newer version of the app. Please update the app first.';
  for (const k of ['meals', 'recipes', 'groceryLists', 'pantry']) {
    if (!Array.isArray(d[k])) return `The backup is incomplete: "${k}" is missing or damaged.`;
  }
  const badMeal = d.meals.find((m) => !m || typeof m.id !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(m.date || ''));
  if (badMeal) return 'One or more meals in the backup have an invalid date or id.';
  const badRecipe = d.recipes.find((r) => !r || typeof r.id !== 'string' || typeof r.title !== 'string');
  if (badRecipe) return 'One or more recipes in the backup are damaged.';
  return null;
}

/* ---------- reactive store ---------- */
let state = null;
const listeners = new Set();
let saveTimer = null;
let storageMode = 'indexeddb';
let lastSaveError = null;

export const getState = () => state;
export const getStorageMode = () => storageMode;
export const getSaveError = () => lastSaveError;

export async function loadState() {
  let raw = null;
  try {
    raw = await idbGet();
  } catch (e) {
    storageMode = 'localstorage';
    try { raw = JSON.parse(localStorage.getItem(DB_NAME) || 'null'); } catch { raw = null; }
  }
  state = raw ? migrate(raw) : emptyState();
  if (!state.activeListId) state.activeListId = state.groceryLists[0].id;
  return state;
}

async function persist() {
  try {
    if (storageMode === 'indexeddb') await idbPut(state);
    else localStorage.setItem(DB_NAME, JSON.stringify(state));
    lastSaveError = null;
  } catch (e) {
    lastSaveError = e;
    console.error('Save failed', e);
    window.dispatchEvent(new CustomEvent('ln:save-error', { detail: e }));
  }
}

export function flush() {
  clearTimeout(saveTimer);
  return persist();
}

/** Mutate state via fn(state); notifies subscribers and schedules a save. */
export function update(fn, { silent = false } = {}) {
  fn(state);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(persist, 150);
  if (!silent) listeners.forEach((l) => l(state));
}

export function replaceState(next) {
  state = migrate(next);
  listeners.forEach((l) => l(state));
  return flush();
}

export const subscribe = (fn) => (listeners.add(fn), () => listeners.delete(fn));

window.addEventListener('pagehide', () => flush());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });

/* ---------- activity log ---------- */
export function logActivity(s, eventType, relatedRecordId = null, value = null, date = today()) {
  s.activity.push({ id: uid('ev'), eventType, date, relatedRecordId, value });
}
export function unlogActivity(s, eventType, relatedRecordId) {
  const i = s.activity.findLastIndex?.((a) => a.eventType === eventType && a.relatedRecordId === relatedRecordId)
    ?? -1;
  if (i >= 0) s.activity.splice(i, 1);
}

/* ---------- lookups ---------- */
export const recipeById = (id) => state.recipes.find((r) => r.id === id);
export const mealTypeById = (id) =>
  state.settings.mealTypes.find((t) => t.id === id) || { id, name: id || 'Meal', emoji: '🍽️' };
export const activeList = () =>
  state.groceryLists.find((l) => l.id === state.activeListId) || state.groceryLists[0];

export function exportBackup() {
  return JSON.stringify({ app: 'lumze-nourish', exportedAt: new Date().toISOString(), data: state }, null, 2);
}

export function estimateSize() {
  try { return new Blob([JSON.stringify(state)]).size; } catch { return 0; }
}
