import type { MealPlan, MealSlot, PlannedMeal, Profile } from "./types";

export interface Ingredient {
  name: string;
  qty: number;
  unit: string;
}

export interface Meal {
  id: string;
  name: string;
  slot: MealSlot;
  diet: "vegan" | "veg" | "nonveg";
  cuisine: "indian" | "western";
  cheap: boolean;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  ingredients: Ingredient[];
}

export const SLOTS: MealSlot[] = ["breakfast", "lunch", "dinner", "snack"];
const SLOT_SHARE: Record<MealSlot, number> = {
  breakfast: 0.25,
  lunch: 0.3,
  dinner: 0.3,
  snack: 0.15,
};

const g = (name: string, qty: number, unit = "g"): Ingredient => ({ name, qty, unit });

// Nutrition figures are estimates for one base serving.
export const MEALS: Meal[] = [
  // Breakfast
  { id: "oats-pb", name: "Oats with peanut butter and banana", slot: "breakfast", diet: "vegan", cuisine: "western", cheap: true, kcal: 480, protein: 17, carbs: 68, fat: 16, ingredients: [g("Rolled oats", 70), g("Peanut butter", 20), g("Banana", 1, "pc"), g("Soy milk", 200, "ml")] },
  { id: "eggs-toast", name: "Scrambled eggs on toast", slot: "breakfast", diet: "veg", cuisine: "western", cheap: true, kcal: 430, protein: 26, carbs: 32, fat: 21, ingredients: [g("Eggs", 3, "pc"), g("Wholemeal bread", 2, "slice"), g("Butter", 8)] },
  { id: "yogurt-bowl", name: "Greek yogurt, berries and granola", slot: "breakfast", diet: "veg", cuisine: "western", cheap: false, kcal: 400, protein: 28, carbs: 48, fat: 10, ingredients: [g("Greek yogurt", 250), g("Berries", 100), g("Granola", 40)] },
  { id: "poha", name: "Poha with peanuts", slot: "breakfast", diet: "vegan", cuisine: "indian", cheap: true, kcal: 400, protein: 10, carbs: 64, fat: 12, ingredients: [g("Flattened rice (poha)", 80), g("Peanuts", 20), g("Onion", 0.5, "pc"), g("Cooking oil", 8, "ml")] },
  { id: "besan-chilla", name: "Besan chilla with curd", slot: "breakfast", diet: "veg", cuisine: "indian", cheap: true, kcal: 420, protein: 24, carbs: 46, fat: 15, ingredients: [g("Gram flour (besan)", 80), g("Curd", 150), g("Onion", 0.5, "pc"), g("Cooking oil", 8, "ml")] },
  { id: "egg-bhurji", name: "Egg bhurji with 2 rotis", slot: "breakfast", diet: "nonveg", cuisine: "indian", cheap: true, kcal: 460, protein: 27, carbs: 38, fat: 22, ingredients: [g("Eggs", 3, "pc"), g("Wheat flour (atta)", 60), g("Onion", 0.5, "pc"), g("Tomato", 1, "pc"), g("Cooking oil", 8, "ml")] },

  // Lunch
  { id: "chicken-rice", name: "Chicken breast, rice and vegetables", slot: "lunch", diet: "nonveg", cuisine: "western", cheap: true, kcal: 560, protein: 48, carbs: 66, fat: 10, ingredients: [g("Chicken breast", 170), g("Rice (dry)", 80), g("Mixed vegetables", 150), g("Olive oil", 5, "ml")] },
  { id: "tuna-pasta", name: "Tuna pasta with tomato sauce", slot: "lunch", diet: "nonveg", cuisine: "western", cheap: true, kcal: 560, protein: 38, carbs: 78, fat: 9, ingredients: [g("Pasta (dry)", 90), g("Canned tuna", 120), g("Tomato sauce", 150)] },
  { id: "bean-burrito-bowl", name: "Bean and rice burrito bowl", slot: "lunch", diet: "vegan", cuisine: "western", cheap: true, kcal: 560, protein: 22, carbs: 92, fat: 11, ingredients: [g("Canned black beans", 200), g("Rice (dry)", 75), g("Sweetcorn", 60), g("Avocado", 0.25, "pc"), g("Salsa", 60)] },
  { id: "dal-rice", name: "Dal, rice and sabzi", slot: "lunch", diet: "vegan", cuisine: "indian", cheap: true, kcal: 540, protein: 22, carbs: 90, fat: 10, ingredients: [g("Lentils (dal, dry)", 70), g("Rice (dry)", 70), g("Mixed vegetables", 150), g("Cooking oil", 8, "ml")] },
  { id: "rajma-rice", name: "Rajma chawal with curd", slot: "lunch", diet: "veg", cuisine: "indian", cheap: true, kcal: 580, protein: 25, carbs: 94, fat: 10, ingredients: [g("Kidney beans (rajma, dry)", 70), g("Rice (dry)", 70), g("Curd", 100), g("Onion", 0.5, "pc"), g("Tomato", 1, "pc")] },
  { id: "chicken-curry-roti", name: "Chicken curry with 3 rotis", slot: "lunch", diet: "nonveg", cuisine: "indian", cheap: true, kcal: 600, protein: 46, carbs: 58, fat: 19, ingredients: [g("Chicken (boneless)", 170), g("Wheat flour (atta)", 90), g("Onion", 1, "pc"), g("Tomato", 1, "pc"), g("Cooking oil", 10, "ml")] },

  // Dinner
  { id: "salmon-potato", name: "Salmon, potatoes and greens", slot: "dinner", diet: "nonveg", cuisine: "western", cheap: false, kcal: 590, protein: 38, carbs: 46, fat: 27, ingredients: [g("Salmon fillet", 150), g("Potatoes", 250), g("Green vegetables", 150)] },
  { id: "beef-stirfry", name: "Lean beef stir-fry with noodles", slot: "dinner", diet: "nonveg", cuisine: "western", cheap: false, kcal: 600, protein: 42, carbs: 64, fat: 18, ingredients: [g("Lean beef", 150), g("Noodles (dry)", 75), g("Stir-fry vegetables", 200), g("Soy sauce", 15, "ml")] },
  { id: "tofu-stirfry", name: "Tofu stir-fry with rice", slot: "dinner", diet: "vegan", cuisine: "western", cheap: true, kcal: 540, protein: 28, carbs: 70, fat: 16, ingredients: [g("Firm tofu", 200), g("Rice (dry)", 75), g("Stir-fry vegetables", 200), g("Soy sauce", 15, "ml")] },
  { id: "paneer-roti", name: "Paneer bhurji with 3 rotis", slot: "dinner", diet: "veg", cuisine: "indian", cheap: false, kcal: 610, protein: 32, carbs: 58, fat: 27, ingredients: [g("Paneer", 130), g("Wheat flour (atta)", 90), g("Onion", 1, "pc"), g("Tomato", 1, "pc"), g("Cooking oil", 8, "ml")] },
  { id: "chana-roti", name: "Chana masala with 3 rotis", slot: "dinner", diet: "vegan", cuisine: "indian", cheap: true, kcal: 560, protein: 24, carbs: 88, fat: 12, ingredients: [g("Chickpeas (chana, dry)", 80), g("Wheat flour (atta)", 90), g("Onion", 1, "pc"), g("Tomato", 1, "pc"), g("Cooking oil", 8, "ml")] },
  { id: "fish-curry-rice", name: "Fish curry with rice", slot: "dinner", diet: "nonveg", cuisine: "indian", cheap: false, kcal: 560, protein: 40, carbs: 66, fat: 14, ingredients: [g("White fish", 180), g("Rice (dry)", 80), g("Onion", 1, "pc"), g("Tomato", 1, "pc"), g("Cooking oil", 10, "ml")] },

  // Snacks
  { id: "whey-banana", name: "Protein shake and a banana", slot: "snack", diet: "veg", cuisine: "western", cheap: false, kcal: 260, protein: 27, carbs: 32, fat: 3, ingredients: [g("Whey protein", 30), g("Banana", 1, "pc"), g("Milk", 150, "ml")] },
  { id: "pb-toast", name: "Peanut butter toast", slot: "snack", diet: "vegan", cuisine: "western", cheap: true, kcal: 290, protein: 11, carbs: 30, fat: 14, ingredients: [g("Wholemeal bread", 2, "slice"), g("Peanut butter", 25)] },
  { id: "boiled-eggs", name: "Boiled eggs and fruit", slot: "snack", diet: "veg", cuisine: "western", cheap: true, kcal: 240, protein: 14, carbs: 22, fat: 11, ingredients: [g("Eggs", 2, "pc"), g("Apple", 1, "pc")] },
  { id: "roasted-chana", name: "Roasted chana and a banana", slot: "snack", diet: "vegan", cuisine: "indian", cheap: true, kcal: 270, protein: 12, carbs: 48, fat: 4, ingredients: [g("Roasted chana", 45), g("Banana", 1, "pc")] },
  { id: "sprouts-chaat", name: "Sprouts chaat", slot: "snack", diet: "vegan", cuisine: "indian", cheap: true, kcal: 220, protein: 15, carbs: 34, fat: 3, ingredients: [g("Moong sprouts", 150), g("Onion", 0.5, "pc"), g("Tomato", 1, "pc"), g("Lemon", 0.5, "pc")] },
  { id: "curd-peanuts", name: "Curd with peanuts and fruit", slot: "snack", diet: "veg", cuisine: "indian", cheap: true, kcal: 280, protein: 14, carbs: 28, fat: 13, ingredients: [g("Curd", 200), g("Peanuts", 20), g("Apple", 1, "pc")] },
];

export const mealById = (id: string) => MEALS.find((m) => m.id === id);

export interface Targets {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  maintenance: number;
  note?: string;
}

export function targets(p: Profile): Targets {
  // Mifflin-St Jeor resting energy, times an activity factor.
  const bmr =
    10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === "male" ? 5 : -161);
  const factor = { light: 1.4, moderate: 1.55, high: 1.75 }[p.activity];
  const maintenance = Math.round(bmr * factor);

  let goal = p.goal;
  let note: string | undefined;
  if (p.age < 18 && goal === "lose") {
    goal = "maintain";
    note =
      "Under 18: this plan stays at maintenance calories. Talk to a doctor before dieting.";
  }
  const adjust = { lose: 0.85, maintain: 1, gain: 1.1 }[goal];
  const floor = p.sex === "male" ? 1500 : 1200;
  const kcal = Math.max(floor, Math.round((maintenance * adjust) / 10) * 10);

  const protein = Math.round(p.weightKg * (goal === "lose" ? 2 : 1.8));
  const fat = Math.round(p.weightKg * 0.8);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, carbs, fat, maintenance, note };
}

/** Meals that fit the profile for one slot. Loosens filters before returning nothing. */
export function candidates(p: Profile, slot: MealSlot): Meal[] {
  const dietOk = (m: Meal) =>
    p.diet === "nonveg" || m.diet === "vegan" || (p.diet === "veg" && m.diet === "veg");
  const base = MEALS.filter((m) => m.slot === slot && dietOk(m));
  const byCuisine = base.filter((m) => p.cuisine === "any" || m.cuisine === p.cuisine);
  const byBudget = byCuisine.filter((m) => !p.budget || m.cheap);
  if (byBudget.length > 0) return byBudget;
  if (byCuisine.length > 0) return byCuisine;
  return base;
}

function portion(meal: Meal, slotKcal: number): number {
  const raw = slotKcal / meal.kcal;
  return Math.min(2.5, Math.max(0.5, Math.round(raw * 4) / 4));
}

export function generatePlan(p: Profile, seed = 0): MealPlan {
  const t = targets(p);
  const days = Array.from({ length: 7 }, (_, day) => {
    const entries = SLOTS.map((slot) => {
      const options = candidates(p, slot);
      const meal = options[(day + seed) % options.length];
      return [slot, { mealId: meal.id, mult: portion(meal, t.kcal * SLOT_SHARE[slot]) }];
    });
    return Object.fromEntries(entries) as Record<MealSlot, PlannedMeal>;
  });
  return { days };
}

/** The next fitting meal for a slot, sized for that slot's share of the day. */
export function swapMeal(p: Profile, slot: MealSlot, currentId: string): PlannedMeal {
  const options = candidates(p, slot);
  const i = options.findIndex((m) => m.id === currentId);
  const meal = options[(i + 1) % options.length];
  return { mealId: meal.id, mult: portion(meal, targets(p).kcal * SLOT_SHARE[slot]) };
}

export function dayTotals(day: Record<MealSlot, PlannedMeal>) {
  const total = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const slot of SLOTS) {
    const meal = mealById(day[slot].mealId);
    if (!meal) continue;
    total.kcal += meal.kcal * day[slot].mult;
    total.protein += meal.protein * day[slot].mult;
    total.carbs += meal.carbs * day[slot].mult;
    total.fat += meal.fat * day[slot].mult;
  }
  return {
    kcal: Math.round(total.kcal),
    protein: Math.round(total.protein),
    carbs: Math.round(total.carbs),
    fat: Math.round(total.fat),
  };
}

/** One shopping list for the whole week. */
export function groceryList(plan: MealPlan): Ingredient[] {
  const sums = new Map<string, Ingredient>();
  for (const day of plan.days) {
    for (const slot of SLOTS) {
      const meal = mealById(day[slot].mealId);
      if (!meal) continue;
      for (const ing of meal.ingredients) {
        const key = `${ing.name}|${ing.unit}`;
        const prev = sums.get(key);
        const qty = ing.qty * day[slot].mult + (prev ? prev.qty : 0);
        sums.set(key, { name: ing.name, unit: ing.unit, qty });
      }
    }
  }
  return [...sums.values()]
    .map((i) => ({
      ...i,
      qty: i.unit === "g" || i.unit === "ml" ? Math.ceil(i.qty / 10) * 10 : Math.ceil(i.qty),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
