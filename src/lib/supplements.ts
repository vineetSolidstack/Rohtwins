export interface QuizAnswers {
  goal: "muscle" | "fatloss" | "general";
  under18: boolean;
  medical: boolean; // health condition, regular medication, pregnant or breastfeeding
  diet: "nonveg" | "veg" | "vegan";
  proteinGap: boolean; // struggles to eat enough protein from food
  caffeineOk: boolean;
  lowSun: boolean;
  eatsFish: boolean;
}

export interface Recommendation {
  name: string;
  why: string;
  how: string;
  evidence: "Strong" | "Good" | "Situational";
}

export interface QuizResult {
  blocked?: string;
  items: Recommendation[];
  skip: string[];
}

// Only supplements with solid research behind them. Amounts are the ranges
// commonly used in studies, not personal medical advice.
export function recommend(a: QuizAnswers): QuizResult {
  if (a.under18) {
    return {
      blocked:
        "Under 18, supplements are not the place to start. Regular meals, enough protein from food, sleep and consistent training do the work. Ask a doctor or your parents before taking anything.",
      items: [],
      skip: [],
    };
  }
  if (a.medical) {
    return {
      blocked:
        "Because of a health condition, medication, pregnancy or breastfeeding, check with your doctor or pharmacist before taking any supplement. Some interact with medicines.",
      items: [],
      skip: [],
    };
  }

  const items: Recommendation[] = [];

  if (a.proteinGap) {
    items.push({
      name: a.diet === "vegan" ? "Plant protein powder (pea or soy)" : "Whey protein powder",
      why: "You said you struggle to reach your protein target from food. A powder is just a convenient food, nothing more.",
      how: "1 scoop (20 to 30 g protein) once or twice a day, whenever it suits you.",
      evidence: "Strong",
    });
  }

  if (a.goal !== "general") {
    items.push({
      name: "Creatine monohydrate",
      why:
        a.goal === "muscle"
          ? "The most studied sports supplement. Helps you get a little more strength and muscle from the same training."
          : "Helps you keep strength and muscle while eating less.",
      how: "3 to 5 g every day, any time. No loading or cycling needed. Drink enough water.",
      evidence: "Strong",
    });
  }

  if (a.caffeineOk) {
    items.push({
      name: "Caffeine (coffee counts)",
      why: "Improves training performance and focus for most people.",
      how: "About 100 to 200 mg, 30 to 60 minutes before training. Avoid within 8 hours of bedtime.",
      evidence: "Strong",
    });
  }

  if (a.lowSun) {
    items.push({
      name: "Vitamin D",
      why: "Low sun exposure often means low vitamin D, which matters for bones and muscle function.",
      how: "Get a blood test first if you can. A common daily amount is 1,000 to 2,000 IU.",
      evidence: "Situational",
    });
  }

  if (a.diet === "vegan" || a.diet === "veg") {
    items.push({
      name: "Vitamin B12",
      why:
        a.diet === "vegan"
          ? "B12 is not found in plant foods, so vegans need a supplement or fortified foods."
          : "Vegetarian diets can run low on B12 if you eat little dairy or eggs.",
      how: "Follow the label of a standard B12 supplement, or use fortified foods daily.",
      evidence: a.diet === "vegan" ? "Strong" : "Situational",
    });
  }

  if (!a.eatsFish) {
    items.push({
      name: a.diet === "nonveg" ? "Omega-3 (fish oil)" : "Omega-3 (algae oil)",
      why: "You rarely eat oily fish, the main food source of EPA and DHA. This is for general health, not muscle gain.",
      how: "Around 250 to 500 mg combined EPA and DHA a day, with a meal.",
      evidence: "Good",
    });
  }

  return {
    items,
    skip: [
      "BCAAs: no benefit if you already eat enough protein.",
      "Testosterone boosters: the research does not support them.",
      "Fat burners: tiny effect at best, and some are risky.",
    ],
  };
}
