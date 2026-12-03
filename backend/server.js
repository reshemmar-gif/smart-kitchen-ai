const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Allow the frontend (or any client) to call this API
app.use((req, res, next) => {
  res.set({
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// Recipe "database" (static sample data, no DB needed)
const recipes = JSON.parse(
  fs.readFileSync(path.join(__dirname, "recipes.json"), "utf8")
);

// Treat common plural / alternate names as the same ingredient
const ALIASES = {
  eggs: "egg", tomatoes: "tomato", onions: "onion", potatoes: "potato",
  carrots: "carrot", dal: "lentils", chilli: "green chilli", chickpea: "chickpeas",
};
const clean = (s) => {
  const v = String(s).toLowerCase().trim();
  return ALIASES[v] || v;
};

// Accepts "egg" or { name: "egg", days: 2 } (days = days until it expires)
function parseIngredients(list) {
  return list
    .map((i) => (typeof i === "string" ? { name: i, days: 30 } : i))
    .filter((i) => i && i.name && String(i.name).trim())
    .map((i) => ({
      name: clean(i.name),
      days: Number.isFinite(Number(i.days)) ? Math.max(0, Number(i.days)) : 30,
    }));
}

// Health check (used by Docker and the CI/CD pipeline)
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", recipes: recipes.length, uptime: process.uptime() });
});

app.get("/api/recipes", (req, res) => res.json(recipes));

app.post("/api/recipes", (req, res) => {
  const body = req.body || {};
  if (!Array.isArray(body.ingredients) || body.ingredients.length === 0) {
    return res
      .status(400)
      .json({ error: "Send a non-empty 'ingredients' array." });
  }

  const have = parseIngredients(body.ingredients);
  const daysByName = Object.fromEntries(have.map((i) => [i.name, i.days]));

  const results = recipes
    .map((r) => {
      const matched = r.ingredients.filter((i) => i in daysByName);
      const missing = r.ingredients.filter((i) => !(i in daysByName));
      const matchPercent = Math.round((matched.length / r.ingredients.length) * 100);
      const expiring = matched.filter((i) => daysByName[i] <= 3);

      // Rank: ingredient match first, then expiry rescue, then recipe quality
      const rank =
        matchPercent * 0.5 +
        Math.min(expiring.length * 10, 20) +
        r.wasteScore * 0.15 +
        r.sustainabilityScore * 0.15;

      // Explainable AI: why was this recipe suggested?
      const reasons = [
        `Uses ${matched.length} of your ${have.length} ingredients`,
      ];
      if (expiring.length)
        reasons.push(`Uses ingredients expiring soon: ${expiring.join(", ")}`);
      if (r.protein === "High") reasons.push("High-protein meal");
      reasons.push(
        missing.length
          ? `Needs ${missing.length} more: ${missing.join(", ")}`
          : "No extra shopping needed"
      );

      return { ...r, matched, missing, matchPercent, expiring, canCookNow: missing.length === 0, reasons, rank: Math.round(rank) };
    })
    .filter((r) => r.matchPercent >= 50)
    .sort((a, b) => b.rank - a.rank);

  res.json(results);
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Smart Kitchen AI backend running on port ${PORT}`);
});
