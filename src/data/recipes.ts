import {rankByExpiry} from "../utils/expiry.ts";
import type { Recipe, Preferences } from "../types/kitchen.ts";
type Entry = [
  string,
  string,
  string,
  string,
  number,
  number,
  [string, string][],
  string[],
  string,
  string,
];
const entries: Entry[] = [
  [
    "spinach-pasta",
    "Garden spinach pasta",
    "Italian",
    "pasta",
    10,
    15,
    [
      ["Pasta", "160 g"],
      ["Spinach", "1 bunch"],
      ["Garlic", "2 cloves"],
      ["Olive oil", "1 tbsp"],
      ["Lemon", "0.5 piece"],
    ],
    [
      "Bring a pot of water to a boil. Cook the pasta according to the packet and reserve a mug of cooking water.",
      "Slice the garlic and soften it in olive oil over low heat. Add chopped spinach and stir until wilted.",
      "Toss in the pasta, a splash of pasta water and the lemon juice. Stir until glossy and serve.",
    ],
    "A bright, garlicky tangle of pasta with tender greens and a squeeze of lemon.",
    "Finely chop the spinach stems and sauté them with the garlic.",
  ],
  [
    "tomato-dal",
    "Tomato & red lentil dal",
    "Indian",
    "dal",
    5,
    25,
    [
      ["Tomato", "2 pieces"],
      ["Red lentils", "150 g"],
      ["Cumin", "1 tsp"],
      ["Olive oil", "1 tbsp"],
    ],
    [
      "Rinse the lentils. Dice the tomatoes.",
      "Warm the oil, toast the cumin until fragrant and add the tomatoes. Cook until softened.",
      "Add the lentils and 500 ml water for two servings, scaling water with servings. Simmer until tender, stirring and adding water as needed.",
    ],
    "Soft red lentils simmered with ripe tomatoes and fragrant toasted cumin.",
    "Grate soft tomatoes directly into the pan to keep their juices.",
  ],
  [
    "garden-rice",
    "Garden vegetable fried rice",
    "Chinese",
    "rice",
    10,
    25,
    [
      ["Rice", "140 g"],
      ["Carrot", "2 pieces"],
      ["Spring onion", "2 stalks"],
      ["Garlic", "2 cloves"],
      ["Olive oil", "1 tbsp"],
    ],
    [
      "Cook the rice according to the packet. Meanwhile dice the carrots and slice the spring onions.",
      "Heat the oil in a wide pan. Sauté chopped garlic, carrot and the white parts of the onions until tender.",
      "Add cooked rice and stir over high heat until evenly mixed. Fold in the onion greens to finish.",
    ],
    "Fragrant rice tossed with crisp vegetables, garlic and spring onion greens.",
    "Use both the white stems and green tops of the spring onions.",
  ],
  [
    "bengali-dal",
    "Bengali masoor dal",
    "Bengali",
    "dal",
    5,
    25,
    [
      ["Red lentils", "150 g"],
      ["Tomato", "1 piece"],
      ["Cumin", "1 tsp"],
      ["Olive oil", "1 tbsp"],
    ],
    [
      "Rinse lentils, cover generously with water and simmer until tender.",
      "Toast cumin in oil. Add diced tomato and cook until soft.",
      "Stir the tomato mixture into the lentils and simmer together for five minutes.",
    ],
    "A light everyday lentil dal finished with a fragrant cumin tempering.",
    "Use the whole tomato, including its seeds and juices.",
  ],
  [
    "carrot-soup",
    "Carrot & garlic soup",
    "Continental",
    "",
    10,
    20,
    [
      ["Carrot", "4 pieces"],
      ["Garlic", "2 cloves"],
      ["Olive oil", "1 tbsp"],
    ],
    [
      "Scrub and slice the carrots and garlic.",
      "Sauté in oil for five minutes, then add enough water to cover. Simmer until tender.",
      "Blend carefully until smooth, adjusting the consistency with warm water.",
    ],
    "Silky carrot soup with mellow garlic and olive oil.",
    "Scrub carrots well and leave the skins on.",
  ],
];
export const catalog: Recipe[] = entries.map(
  (
    [id, title, cuisine, image, prep, cook, parts, steps, description, tip],
    i,
  ) => ({
    id,
    title,
    description,
    cuisine,
    image: image ? "/images/" + image + ".jpg" : undefined,
    prep,
    cook,
    servings: 2,
    diet: "Vegan",
    difficulty: "Easy",
    ingredients: parts.map(([name, amount]) => ({
      name,
      amount,
      missing: false,
    })),
    steps,
    nutrition: [
      "380 kcal · 12 g protein",
      "340 kcal · 19 g protein",
      "340 kcal · 7 g protein",
      "330 kcal · 18 g protein",
      "120 kcal · 2 g protein",
    ][i],
    nutrients: [
      { calories: 380, protein: 12, carbohydrates: 60, fat: 11, fiber: 6 },
      { calories: 340, protein: 19, carbohydrates: 48, fat: 8, fiber: 10 },
      { calories: 340, protein: 7, carbohydrates: 58, fat: 9, fiber: 4 },
      { calories: 330, protein: 18, carbohydrates: 47, fat: 8, fiber: 9 },
      { calories: 120, protein: 2, carbohydrates: 17, fat: 5, fiber: 5 },
    ][i],
    language: "English",
    tip,
    equipment: {cookware: image==="pasta"?["Large pot", "Frying pan"]:image==="rice"?["Saucepan", "Wok or large frying pan"]:["Saucepan"],utensils:["Knife", "Chopping board", "Stirring spoon", ...(image==="pasta"?["Colander"]:image===""?["Blender"]:[])],serving:[image==="pasta"||image==="rice"?"Dinner plates":"Serving bowls", "Serving spoon"]},
    source: "Kitchen collection",
  }),
);
export function matched(p: Preferences): Recipe[] {
  const available = new Map(
    p.pantry
      .filter((i) => !i.expiry || i.expiry >= p.today)
      .map((i) => [i.name.toLowerCase(), i.expiry]),
  );
  p.extra.forEach((n) => available.set(n.toLowerCase(), ""));
  const expired = new Set(
    p.pantry
      .filter((i) => i.expiry && i.expiry < p.today)
      .map((i) => i.name.toLowerCase()),
  );
  const score = (r: Recipe) =>
    r.ingredients.reduce((s, i) => {
      const date = available.get(i.name.toLowerCase());
      return (
        s +
        (date === undefined
          ? 0
          : date
            ? 2 + 1 / (1 + (Date.parse(date) - Date.parse(p.today)) / 86400000)
            : 1)
      );
    }, 0);
  const candidates=catalog
    .filter(
      (r) =>
        (p.cuisine === "Any cuisine" || p.cuisine === r.cuisine) &&
        ["Any diet", "Vegan", "Vegetarian"].includes(p.diet) &&
        (p.difficulty === "Any difficulty" || p.difficulty === r.difficulty) &&
        r.prep + r.cook <= p.minutes &&
        !r.ingredients.some(
          (i) =>
            expired.has(i.name.toLowerCase()) &&
            !available.has(i.name.toLowerCase()),
        ) &&
        score(r) > 0,
    )
    .filter(
      (r) =>
        p.allowMissing !== false ||
        r.ingredients.every((i) => available.has(i.name.toLowerCase())),
    )
    .sort((a, b) => score(b) - score(a))
    .map((r) => ({
      ...r,
      servings: p.servings,
      ingredients: r.ingredients.map((i) => ({
        ...i,
        amount: i.amount.replace(/^[\d.]+/, (n) =>
          String(Math.round(((Number(n) * p.servings) / 2) * 100) / 100),
        ),
        missing: !available.has(i.name.toLowerCase()),
      })),
    }));
  return rankByExpiry(candidates,p.pantry,p.today).slice(0,3);
}
