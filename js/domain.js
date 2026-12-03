// Lumze Nourish — domain logic shared across views
import { getState, recipeById } from './store.js';
import { today, diffDays, normName, normUnit, convert, parseQty, by } from './util.js';

/* ---------- pantry status (based ONLY on user-entered dates/thresholds) ---------- */
export function pantryStatus(item, soonDays = getState().settings.useSoonDays) {
  const out = [];
  if (item.expiryDate) {
    const d = diffDays(item.expiryDate, today());
    if (d < 0) out.push({ kind: 'past', label: 'Past your date', days: d });
    else if (d === 0) out.push({ kind: 'soon', label: 'Use today', days: d });
    else if (d <= soonDays) out.push({ kind: 'soon', label: `Use within ${d} day${d === 1 ? '' : 's'}`, days: d });
  }
  const q = parseQty(item.quantity);
  const th = parseQty(item.lowStockThreshold);
  if (th !== null && q !== null && q <= th) out.push({ kind: 'low', label: 'Running low' });
  return out;
}
export const useSoonItems = () =>
  getState().pantry.filter((p) => pantryStatus(p).some((s) => s.kind === 'soon' || s.kind === 'past'))
    .sort(by((p) => p.expiryDate || '9999'));
export const lowStockItems = () => getState().pantry.filter((p) => pantryStatus(p).some((s) => s.kind === 'low'));

/* ---------- meals ---------- */
export const mealsOn = (date) => {
  const s = getState();
  const order = s.settings.mealTypes.map((t) => t.id);
  return s.meals.filter((m) => m.date === date).sort((a, b) => order.indexOf(a.mealType) - order.indexOf(b.mealType) || (a.createdAt || '').localeCompare(b.createdAt || ''));
};
export const mealsBetween = (a, b) => getState().meals.filter((m) => m.date >= a && m.date <= b);

/* ---------- grocery generation ---------- */
/**
 * Build a reviewable draft list from planned meals.
 * Scales each recipe by meal.servings / recipe.servings, merges duplicates by
 * normalized name + compatible unit, and (optionally) subtracts pantry stock.
 */
export function draftFromMeals(mealIds, { pantryAware = true } = {}) {
  const s = getState();
  const lines = new Map();
  const sources = new Map();
  for (const id of mealIds) {
    const meal = s.meals.find((m) => m.id === id);
    const r = meal && recipeById(meal.recipeId);
    if (!r) continue;
    const factor = (Number(meal.servings) || r.servings || 1) / (Number(r.servings) || 1);
    for (const ing of r.ingredients) {
      if (!ing.name?.trim()) continue;
      const key = normName(ing.name);
      const unit = normUnit(ing.unit);
      const qty = parseQty(ing.quantity);
      let line = lines.get(key);
      if (!line) {
        line = { key, name: ing.name.trim(), category: ing.category || guessCategory(ing.name), parts: [] };
        lines.set(key, line);
        sources.set(key, new Set());
      }
      sources.get(key).add(r.title);
      // merge into a compatible part
      const part = line.parts.find((p) => (qty === null && p.qty === null) || (qty !== null && p.qty !== null && convert(1, unit, p.unit) !== null));
      if (part) {
        if (qty !== null) part.qty += convert(qty * factor, unit, part.unit);
      } else {
        line.parts.push({ qty: qty === null ? null : qty * factor, unit });
      }
    }
  }
  const out = [];
  for (const line of lines.values()) {
    for (const part of line.parts) {
      const item = {
        key: line.key, name: cap(line.name), quantity: part.qty, unit: part.unit, category: line.category,
        from: [...sources.get(line.key)], include: true, pantryNote: '',
      };
      if (pantryAware) {
        const p = s.pantry.find((x) => normName(x.name) === line.key);
        if (p) {
          const have = parseQty(p.quantity);
          const conv = have !== null && part.qty !== null ? convert(have, p.unit, part.unit) : null;
          if (conv !== null) {
            const need = Math.max(0, part.qty - conv);
            item.pantryNote = `You have ${fmtHave(p)}`;
            if (need <= 0.0001) { item.include = false; item.pantryNote += ' — enough for these meals'; }
            else { item.quantity = need; item.pantryNote += ` — adding the difference`; }
          } else {
            item.include = false;
            item.pantryNote = `You have ${fmtHave(p)} in your pantry`;
          }
        }
      }
      out.push(item);
    }
  }
  return out.sort(by((i) => `${i.category}|${i.name}`));
}
const fmtHave = (p) => `${p.quantity ?? ''}${p.unit ? ` ${p.unit}` : ''} ${p.name}`.trim();
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const CAT_HINTS = [
  ['Produce', /apple|banana|berr|lemon|lime|onion|garlic|tomato|potato|pepper|carrot|cucumber|spinach|lettuce|basil|herb|avocado|mushroom|broccoli|courgette|zucchini|kale|ginger|celery|grape|orange|pear|salad|spring onion/],
  ['Dairy & eggs', /milk|cheese|yogurt|yoghurt|butter|cream|egg|feta|parmesan|hummus/],
  ['Meat & fish', /chicken|beef|pork|lamb|turkey|salmon|tuna|fish|prawn|shrimp|bacon|sausage|mince/],
  ['Bakery', /bread|tortilla|wrap|bagel|bun|roll|pitta|naan/],
  ['Frozen', /frozen|ice cream|peas/],
  ['Drinks', /juice|coffee|tea|water|soda/],
  ['Household', /soap|paper|foil|bag|detergent|sponge/],
  ['Pantry staples', /rice|pasta|noodle|flour|sugar|oil|sauce|stock|can|bean|lentil|oat|spice|salt|honey|vinegar|paste|chickpea|nut|cereal/],
];
export function guessCategory(name) {
  const n = String(name).toLowerCase();
  for (const [c, re] of CAT_HINTS) if (re.test(n)) return c;
  return 'Other';
}
export const locationFor = (category) =>
  /Frozen/.test(category) ? 'Freezer' : /Produce|Dairy|Meat/.test(category) ? 'Fridge' : /Bakery/.test(category) ? 'Counter' : 'Cupboard';

/** Merge a grocery draft into a list (sums quantities for same name+unit). */
export function mergeIntoList(list, items, uidFn) {
  let added = 0, merged = 0;
  for (const it of items) {
    const ex = list.items.find((x) => !x.purchased && normName(x.name) === normName(it.name) && convert(1, it.unit, x.unit) !== null);
    if (ex && it.quantity !== null && parseQty(ex.quantity) !== null) {
      ex.quantity = round2(parseQty(ex.quantity) + convert(parseQty(it.quantity), it.unit, ex.unit));
      merged++;
    } else {
      list.items.push({ id: uidFn('gi'), name: it.name, quantity: it.quantity === null ? '' : round2(parseQty(it.quantity)), unit: it.unit || '', category: it.category || 'Other', estimatedCost: '', notes: it.from?.length ? `For: ${it.from.join(', ')}` : '', purchased: false });
      added++;
    }
  }
  return { added, merged };
}
export const round2 = (n) => Math.round(Number(n) * 100) / 100;
