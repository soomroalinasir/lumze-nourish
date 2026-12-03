// Lumze Nourish — optional sample workspace (every record is flagged sample:true)
import { uid, today, addDays, startOfWeek } from './util.js';

const ing = (quantity, unit, name, category) => ({ quantity, unit, name, category });

export const SAMPLE_RECIPES = [
  {
    title: 'Overnight Berry Oats', emoji: '🫐', category: 'Breakfast', tags: ['no-cook', 'make-ahead', 'easy'], prepTime: 5, cookTime: 0, servings: 2, favorite: true,
    ingredients: [ing(1, 'cup', 'rolled oats', 'Pantry staples'), ing(1, 'cup', 'milk', 'Dairy & eggs'), ing(0.5, 'cup', 'greek yogurt', 'Dairy & eggs'), ing(1, 'cup', 'mixed berries', 'Frozen'), ing(1, 'tbsp', 'honey', 'Pantry staples')],
    instructions: 'Stir oats, milk and yogurt together in two jars.\nTop with berries and a drizzle of honey.\nCover and chill overnight (or at least 2 hours).\nGrab a spoon and go.',
    notes: 'Keeps well for 2 days in the fridge.',
  },
  {
    title: 'Sheet-Pan Lemon Chicken & Veg', emoji: '🍋', category: 'Mains', tags: ['one-pan', 'family'], prepTime: 10, cookTime: 30, servings: 4, favorite: true,
    ingredients: [ing(600, 'g', 'chicken thighs', 'Meat & fish'), ing(500, 'g', 'baby potatoes', 'Produce'), ing(2, 'pcs', 'bell pepper', 'Produce'), ing(1, 'pcs', 'lemon', 'Produce'), ing(2, 'tbsp', 'olive oil', 'Pantry staples'), ing(3, 'clove', 'garlic', 'Produce')],
    instructions: 'Heat oven to 220°C / 425°F.\nHalve the potatoes and slice the peppers.\nToss everything with oil, garlic, lemon juice and salt on one tray.\nRoast for 30 minutes, turning once.\nSqueeze over extra lemon and serve.',
    notes: 'Leftovers make a great next-day wrap.',
  },
  {
    title: 'Fridge-Clearing Fried Rice', emoji: '🍳', category: 'Mains', tags: ['quick', 'leftovers', 'use-it-up'], prepTime: 5, cookTime: 10, servings: 2, favorite: false,
    ingredients: [ing(2, 'cup', 'cooked rice', 'Pantry staples'), ing(2, 'pcs', 'eggs', 'Dairy & eggs'), ing(1, 'cup', 'frozen peas', 'Frozen'), ing(2, 'tbsp', 'soy sauce', 'Pantry staples'), ing(2, 'pcs', 'spring onion', 'Produce')],
    instructions: 'Heat a large pan with a little oil.\nScramble the eggs, then push them to the side.\nAdd rice and peas, fry for 5 minutes.\nStir through soy sauce and spring onion.',
    notes: 'Day-old rice works best.',
  },
  {
    title: 'Tomato & Basil Soup', emoji: '🍅', category: 'Soups', tags: ['batch-cook', 'freezer-friendly'], prepTime: 10, cookTime: 25, servings: 4, favorite: false,
    ingredients: [ing(2, 'can', 'chopped tomatoes', 'Pantry staples'), ing(1, 'pcs', 'onion', 'Produce'), ing(500, 'ml', 'vegetable stock', 'Pantry staples'), ing(1, 'bunch', 'basil', 'Produce'), ing(2, 'clove', 'garlic', 'Produce')],
    instructions: 'Soften the onion and garlic in a pot.\nAdd tomatoes and stock; simmer 20 minutes.\nBlend with the basil until smooth.\nSeason to taste.',
    notes: 'Freezes in portions for low-energy days.',
  },
  {
    title: 'Hummus Veggie Wrap', emoji: '🌯', category: 'Mains', tags: ['no-cook', 'quick', 'lunchbox'], prepTime: 8, cookTime: 0, servings: 1, favorite: true,
    ingredients: [ing(1, 'pcs', 'tortilla wrap', 'Bakery'), ing(3, 'tbsp', 'hummus', 'Dairy & eggs'), ing(0.5, 'pcs', 'cucumber', 'Produce'), ing(1, 'pcs', 'carrot', 'Produce'), ing(1, 'cup', 'spinach', 'Produce')],
    instructions: 'Spread hummus over the wrap.\nAdd grated carrot, sliced cucumber and spinach.\nRoll tightly and slice in half.',
    notes: '',
  },
  {
    title: 'Creamy Pesto Pasta', emoji: '🍝', category: 'Mains', tags: ['quick', 'comfort', 'easy'], prepTime: 2, cookTime: 12, servings: 2, favorite: true,
    ingredients: [ing(200, 'g', 'pasta', 'Pantry staples'), ing(3, 'tbsp', 'pesto', 'Pantry staples'), ing(2, 'tbsp', 'cream cheese', 'Dairy & eggs'), ing(1, 'cup', 'cherry tomatoes', 'Produce'), ing(30, 'g', 'parmesan', 'Dairy & eggs')],
    instructions: 'Cook pasta in salted water.\nSave a splash of pasta water, then drain.\nStir in pesto, cream cheese and the splash of water.\nTop with halved tomatoes and parmesan.',
    notes: '',
  },
  {
    title: 'Peanut Noodle Bowl', emoji: '🥜', category: 'Mains', tags: ['quick', 'meal-prep'], prepTime: 10, cookTime: 8, servings: 2, favorite: false,
    ingredients: [ing(150, 'g', 'noodles', 'Pantry staples'), ing(3, 'tbsp', 'peanut butter', 'Pantry staples'), ing(2, 'tbsp', 'soy sauce', 'Pantry staples'), ing(1, 'pcs', 'carrot', 'Produce'), ing(1, 'pcs', 'cucumber', 'Produce'), ing(1, 'pcs', 'lime', 'Produce')],
    instructions: 'Cook noodles and rinse under cold water.\nWhisk peanut butter, soy, lime juice and a little warm water.\nToss noodles with sauce and shredded veg.',
    notes: 'Great cold for lunch the next day.',
  },
  {
    title: 'Banana Oat Pancakes', emoji: '🥞', category: 'Breakfast', tags: ['weekend', 'family'], prepTime: 5, cookTime: 15, servings: 2, favorite: false,
    ingredients: [ing(2, 'pcs', 'banana', 'Produce'), ing(2, 'pcs', 'eggs', 'Dairy & eggs'), ing(0.5, 'cup', 'rolled oats', 'Pantry staples'), ing(0.5, 'tsp', 'cinnamon', 'Pantry staples')],
    instructions: 'Blend banana, eggs, oats and cinnamon.\nRest batter for 5 minutes.\nCook small pancakes in a lightly oiled pan, 2 minutes per side.',
    notes: '',
  },
  {
    title: 'Chickpea Curry in a Hurry', emoji: '🍛', category: 'Mains', tags: ['batch-cook', 'freezer-friendly', 'pantry'], prepTime: 10, cookTime: 20, servings: 4, favorite: true,
    ingredients: [ing(2, 'can', 'chickpeas', 'Pantry staples'), ing(1, 'can', 'coconut milk', 'Pantry staples'), ing(2, 'tbsp', 'curry paste', 'Pantry staples'), ing(1, 'pcs', 'onion', 'Produce'), ing(2, 'cup', 'spinach', 'Produce'), ing(1, 'cup', 'rice', 'Pantry staples')],
    instructions: 'Cook rice according to the packet.\nSoften onion, stir in curry paste for 1 minute.\nAdd chickpeas and coconut milk; simmer 15 minutes.\nWilt in the spinach and serve with rice.',
    notes: '',
  },
  {
    title: 'Apple & Nut Butter Snack Plate', emoji: '🍏', category: 'Snacks', tags: ['no-cook', 'quick', 'easy'], prepTime: 3, cookTime: 0, servings: 1, favorite: false,
    ingredients: [ing(1, 'pcs', 'apple', 'Produce'), ing(2, 'tbsp', 'peanut butter', 'Pantry staples'), ing(1, 'tbsp', 'raisins', 'Pantry staples')],
    instructions: 'Slice the apple.\nServe with nut butter for dipping and a sprinkle of raisins.',
    notes: '',
  },
  {
    title: 'Salmon Rice Bowl', emoji: '🍣', category: 'Mains', tags: ['quick', 'fresh'], prepTime: 10, cookTime: 12, servings: 2, favorite: false,
    ingredients: [ing(2, 'pcs', 'salmon fillet', 'Meat & fish'), ing(1, 'cup', 'rice', 'Pantry staples'), ing(1, 'pcs', 'avocado', 'Produce'), ing(1, 'pcs', 'cucumber', 'Produce'), ing(2, 'tbsp', 'soy sauce', 'Pantry staples')],
    instructions: 'Cook rice.\nPan-fry or bake salmon for 10–12 minutes.\nSlice avocado and cucumber.\nBuild bowls and drizzle with soy sauce.',
    notes: '',
  },
  {
    title: 'Greek Salad Jar', emoji: '🥗', category: 'Salads', tags: ['no-cook', 'lunchbox', 'meal-prep'], prepTime: 10, cookTime: 0, servings: 2, favorite: false,
    ingredients: [ing(1, 'pcs', 'cucumber', 'Produce'), ing(1, 'cup', 'cherry tomatoes', 'Produce'), ing(100, 'g', 'feta', 'Dairy & eggs'), ing(0.5, 'cup', 'olives', 'Pantry staples'), ing(2, 'tbsp', 'olive oil', 'Pantry staples')],
    instructions: 'Chop cucumber and tomatoes.\nLayer dressing, veg, olives and feta in jars.\nShake before eating.',
    notes: '',
  },
];

/** Built-in idea cards for the meal decision helper (clearly labeled as sample ideas). */
export const IDEAS = [
  { title: 'Cheese toastie & apple slices', emoji: '🥪', minutes: 8, energy: 'low', types: ['lunch', 'dinner', 'snack'], noCook: false, keys: ['bread', 'cheese', 'apple'] },
  { title: 'Yogurt, granola & fruit bowl', emoji: '🥣', minutes: 3, energy: 'low', types: ['breakfast', 'snack'], noCook: true, keys: ['yogurt', 'granola', 'banana', 'berries'] },
  { title: 'Snack plate: crackers, cheese, veg sticks', emoji: '🧀', minutes: 5, energy: 'low', types: ['lunch', 'snack', 'dinner'], noCook: true, keys: ['crackers', 'cheese', 'carrot', 'cucumber'] },
  { title: 'Eggs on toast', emoji: '🍳', minutes: 10, energy: 'low', types: ['breakfast', 'lunch', 'dinner'], noCook: false, keys: ['eggs', 'bread'] },
  { title: 'Microwave baked potato with beans', emoji: '🥔', minutes: 12, energy: 'low', types: ['lunch', 'dinner'], noCook: false, keys: ['potato', 'baked beans', 'cheese'] },
  { title: 'Instant noodles + frozen veg + an egg', emoji: '🍜', minutes: 8, energy: 'low', types: ['lunch', 'dinner'], noCook: false, keys: ['noodles', 'frozen peas', 'eggs'] },
  { title: 'Peanut butter banana toast', emoji: '🍌', minutes: 4, energy: 'low', types: ['breakfast', 'snack'], noCook: false, keys: ['bread', 'peanut butter', 'banana'] },
  { title: 'Hummus & veggie dippers', emoji: '🥕', minutes: 5, energy: 'low', types: ['snack', 'lunch'], noCook: true, keys: ['hummus', 'carrot', 'cucumber'] },
  { title: 'Tuna & sweetcorn wrap', emoji: '🌯', minutes: 7, energy: 'low', types: ['lunch', 'dinner'], noCook: true, keys: ['tuna', 'sweetcorn', 'tortilla wrap'] },
  { title: 'Smoothie in a glass', emoji: '🥤', minutes: 5, energy: 'low', types: ['breakfast', 'snack'], noCook: true, keys: ['banana', 'milk', 'berries', 'oats'] },
  { title: 'Quesadilla with whatever is in the fridge', emoji: '🫓', minutes: 12, energy: 'medium', types: ['lunch', 'dinner'], noCook: false, keys: ['tortilla wrap', 'cheese', 'bell pepper', 'beans'] },
  { title: 'Pasta with jarred sauce & spinach', emoji: '🍝', minutes: 15, energy: 'medium', types: ['dinner', 'lunch'], noCook: false, keys: ['pasta', 'pasta sauce', 'spinach'] },
  { title: 'Omelette with leftover veg', emoji: '🥚', minutes: 12, energy: 'medium', types: ['breakfast', 'lunch', 'dinner'], noCook: false, keys: ['eggs', 'cheese', 'spinach', 'bell pepper'] },
  { title: 'Rice bowl with a fried egg', emoji: '🍚', minutes: 15, energy: 'medium', types: ['lunch', 'dinner'], noCook: false, keys: ['rice', 'eggs', 'soy sauce'] },
  { title: 'Loaded nachos (oven)', emoji: '🌮', minutes: 18, energy: 'medium', types: ['dinner', 'snack'], noCook: false, keys: ['tortilla chips', 'cheese', 'beans', 'salsa'] },
  { title: 'Frozen dumplings & quick greens', emoji: '🥟', minutes: 14, energy: 'low', types: ['lunch', 'dinner'], noCook: false, keys: ['dumplings', 'spinach', 'soy sauce'] },
  { title: 'Big batch chili', emoji: '🌶️', minutes: 45, energy: 'high', types: ['dinner'], noCook: false, keys: ['beans', 'chopped tomatoes', 'onion', 'minced beef'] },
  { title: 'Homemade pizza night', emoji: '🍕', minutes: 40, energy: 'high', types: ['dinner'], noCook: false, keys: ['flour', 'cheese', 'tomato', 'pasta sauce'] },
  { title: 'Roast veg traybake with feta', emoji: '🫑', minutes: 35, energy: 'medium', types: ['dinner'], noCook: false, keys: ['bell pepper', 'onion', 'feta', 'potato'] },
  { title: 'Stir-fry with frozen veg mix', emoji: '🥢', minutes: 15, energy: 'medium', types: ['dinner', 'lunch'], noCook: false, keys: ['frozen veg', 'noodles', 'soy sauce'] },
  { title: 'Avocado toast with chilli flakes', emoji: '🥑', minutes: 6, energy: 'low', types: ['breakfast', 'lunch'], noCook: false, keys: ['avocado', 'bread'] },
  { title: 'Cereal & milk (totally valid!)', emoji: '🥛', minutes: 2, energy: 'low', types: ['breakfast', 'snack', 'dinner'], noCook: true, keys: ['cereal', 'milk'] },
  { title: 'Bean & cheese burrito bowl', emoji: '🫘', minutes: 15, energy: 'medium', types: ['lunch', 'dinner'], noCook: false, keys: ['rice', 'beans', 'cheese', 'salsa'] },
  { title: 'Soup from the freezer + crusty bread', emoji: '🥖', minutes: 10, energy: 'low', types: ['lunch', 'dinner'], noCook: false, keys: ['soup', 'bread'] },
];

/* deterministic random so sample charts look the same every time */
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildSample(settings) {
  const R = rng(42);
  const t = today();
  const weekStart = startOfWeek(t, settings.weekStart);
  const recipes = SAMPLE_RECIPES.map((r) => ({
    id: uid('rc'), image: null, sample: true, createdAt: addDays(t, -60), ...r,
    tags: [...r.tags], ingredients: r.ingredients.map((x) => ({ ...x })),
  }));
  const pick = (cat) => recipes.filter((r) => r.category === cat);
  const breakfasts = pick('Breakfast');
  const mains = recipes.filter((r) => ['Mains', 'Soups', 'Salads'].includes(r.category));
  const snacks = pick('Snacks');
  const simple = { lunch: ['Leftovers', 'Soup & toast', 'Hummus Veggie Wrap', 'Cheese & crackers', 'Sandwich'], dinner: ['Takeaway night', 'Leftovers'] };

  const meals = [];
  const activity = [];
  // 7 past weeks + this week + part of next week
  for (let d = -49; d <= 9; d++) {
    const date = addDays(weekStart, d);
    const past = date < t;
    const isToday = date === t;
    const types = ['breakfast', 'lunch', 'dinner'];
    if (R() > 0.55) types.push('snack');
    for (const type of types) {
      if (!past && !isToday && d > 6 && type !== 'dinner') continue;
      if (R() < 0.12 && d < 0) continue; // flexible: not every slot is planned
      let title, recipe = null;
      if (type === 'breakfast') { recipe = breakfasts[Math.floor(R() * breakfasts.length)]; }
      else if (type === 'snack') { recipe = R() > 0.4 ? snacks[0] : null; title = recipe ? null : 'Fruit & nuts'; }
      else if (type === 'lunch') { if (R() > 0.55) recipe = mains[Math.floor(R() * mains.length)]; else title = simple.lunch[Math.floor(R() * simple.lunch.length)]; }
      else { if (R() > 0.15) recipe = mains[Math.floor(R() * mains.length)]; else title = simple.dinner[Math.floor(R() * simple.dinner.length)]; }
      const done = past ? R() < 0.62 + Math.min(0.25, (d + 49) / 180) : isToday && type === 'breakfast';
      const id = uid('ml');
      meals.push({
        id, date, mealType: type, title: recipe ? recipe.title : title, recipeId: recipe?.id || null,
        servings: recipe ? recipe.servings : 1, notes: '', label: title === 'Leftovers' ? 'Leftovers' : title === 'Takeaway night' ? 'Eat out' : '',
        status: done ? 'done' : 'planned', sample: true, createdAt: date,
      });
      if (done) activity.push({ id: uid('ev'), eventType: 'meal_completed', date, relatedRecordId: id, value: null, sample: true });
    }
  }
  // weekly spending, pantry usage, prep tasks, waste
  for (let w = -7; w <= 0; w++) {
    const ws = addDays(weekStart, w * 7);
    const trips = w === 0 ? 1 : 2;
    for (let i = 0; i < trips; i++) {
      const date = addDays(ws, i * 3 + 1);
      if (date > t) continue;
      activity.push({ id: uid('ev'), eventType: 'grocery_spend', date, relatedRecordId: null, value: Math.round((38 + R() * 46) * 100) / 100, sample: true });
    }
    const used = 5 + Math.floor(R() * 8), wasted = Math.max(0, 3 - Math.floor((w + 7) / 2) + Math.floor(R() * 2));
    for (let i = 0; i < used; i++) { const date = addDays(ws, Math.floor(R() * 7)); if (date <= t) activity.push({ id: uid('ev'), eventType: 'pantry_used', date, relatedRecordId: null, value: 1, sample: true }); }
    for (let i = 0; i < wasted; i++) { const date = addDays(ws, Math.floor(R() * 7)); if (date <= t) activity.push({ id: uid('ev'), eventType: 'pantry_discarded', date, relatedRecordId: null, value: 1, sample: true }); }
    const prep = 3 + Math.floor(R() * 6) + (w + 7);
    for (let i = 0; i < prep; i++) { const date = addDays(ws, Math.floor(R() * 7)); if (date <= t) activity.push({ id: uid('ev'), eventType: 'prep_task_done', date, relatedRecordId: null, value: 1, sample: true }); }
  }

  const P = (name, quantity, unit, location, expiryIn, category, low = null) => ({
    id: uid('pt'), name, quantity, unit, location, expiryDate: expiryIn === null ? '' : addDays(t, expiryIn), category, lowStockThreshold: low, notes: '', sample: true, createdAt: t,
  });
  const pantry = [
    P('Milk', 1, 'l', 'Fridge', 2, 'Dairy & eggs', 1),
    P('Eggs', 4, 'pcs', 'Fridge', 9, 'Dairy & eggs', 6),
    P('Greek yogurt', 1, 'pcs', 'Fridge', 1, 'Dairy & eggs'),
    P('Spinach', 1, 'pack', 'Fridge', 0, 'Produce'),
    P('Cherry tomatoes', 1, 'pack', 'Fridge', 3, 'Produce'),
    P('Rolled oats', 400, 'g', 'Cupboard', 120, 'Pantry staples', 200),
    P('Rice', 1.5, 'kg', 'Cupboard', 300, 'Pantry staples', 0.5),
    P('Chopped tomatoes', 3, 'can', 'Cupboard', 400, 'Pantry staples', 2),
    P('Pasta', 500, 'g', 'Cupboard', 250, 'Pantry staples', 250),
    P('Soy sauce', 1, 'pcs', 'Cupboard', null, 'Pantry staples'),
    P('Peanut butter', 1, 'pcs', 'Cupboard', 90, 'Pantry staples', 1),
    P('Mixed berries', 1, 'pack', 'Freezer', 60, 'Frozen', 1),
    P('Frozen peas', 1, 'pack', 'Freezer', 90, 'Frozen'),
    P('Bread', 1, 'pcs', 'Counter', 2, 'Bakery'),
    P('Bananas', 3, 'pcs', 'Counter', 3, 'Produce'),
    P('Hummus', 1, 'pcs', 'Fridge', -1, 'Dairy & eggs'),
  ];

  const G = (name, quantity, unit, category, estimatedCost, purchased = false) => ({ id: uid('gi'), name, quantity, unit, category, estimatedCost, notes: '', purchased, sample: true });
  const groceryLists = [
    {
      id: uid('gl'), name: 'Sample: This week', createdAt: t, sample: true,
      items: [
        G('Chicken thighs', 600, 'g', 'Meat & fish', 7.5), G('Baby potatoes', 500, 'g', 'Produce', 2.2), G('Bell pepper', 2, 'pcs', 'Produce', 1.6, true),
        G('Lemon', 1, 'pcs', 'Produce', 0.6), G('Avocado', 2, 'pcs', 'Produce', 2.4), G('Feta', 100, 'g', 'Dairy & eggs', 2.1, true),
        G('Tortilla wraps', 1, 'pack', 'Bakery', 1.8), G('Coconut milk', 1, 'can', 'Pantry staples', 1.4), G('Dish soap', 1, 'pcs', 'Household', 2.5),
      ],
    },
  ];

  const nextDinner = meals.find((m) => m.date >= t && m.mealType === 'dinner' && m.recipeId);
  const prepSessions = [{
    id: uid('ps'), title: 'Sunday batch prep', date: t, mealId: nextDinner?.id || null, recipeId: nextDinner?.recipeId || null, notes: 'Put on a podcast. Ten minutes at a time is fine.', status: 'active', sample: true, createdAt: t,
    tasks: [
      { id: uid('tk'), text: 'Cook a big pot of rice', done: true, timerMinutes: 18 },
      { id: uid('tk'), text: 'Wash and chop peppers & cucumber', done: true, timerMinutes: null },
      { id: uid('tk'), text: 'Make overnight oats jars', done: false, timerMinutes: null },
      { id: uid('tk'), text: 'Simmer tomato soup', done: false, timerMinutes: 20 },
      { id: uid('tk'), text: 'Portion soup into freezer tubs', done: false, timerMinutes: null },
    ],
  }];

  const templates = [{
    id: uid('tp'), name: 'Sample: Easy weekday dinners', sample: true,
    meals: [0, 1, 2, 3, 4].map((dayOffset, i) => {
      const r = mains[i % mains.length];
      return { dayOffset, mealType: 'dinner', title: r.title, recipeId: r.id, servings: r.servings, notes: '', label: '' };
    }),
  }];

  return { recipes, meals, activity, pantry, groceryLists, prepSessions, templates };
}
