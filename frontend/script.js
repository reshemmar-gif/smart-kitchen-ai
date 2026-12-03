const API_URL = "/api/recipes"; // nginx forwards /api to the backend container

const input = document.getElementById("ingredients");
const results = document.getElementById("results");
const statusEl = document.getElementById("status");

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// "egg:2, onion" -> [{name:"egg", days:2}, {name:"onion"}]
function parseInput(text) {
  return text.split(",").map((part) => {
    const [name, days] = part.split(":");
    const item = { name: (name || "").trim() };
    if (days !== undefined && days.trim() !== "") item.days = Number(days);
    return item;
  }).filter((i) => i.name);
}

function bar(label, value) {
  const tone = value >= 80 ? "good" : value >= 60 ? "ok" : "low";
  return `<div class="score"><div class="score-top"><span>${label}</span><b>${value}%</b></div>
    <div class="bar"><i class="${tone}" style="width:${value}%"></i></div></div>`;
}

function card(r, i) {
  const tags = [
    ...r.matched.map((m) => `<span class="tag${r.expiring.includes(m) ? " urgent" : ""}">${esc(m)}${r.expiring.includes(m) ? " ⏳" : ""}</span>`),
    ...r.missing.map((m) => `<span class="tag missing">need: ${esc(m)}</span>`),
  ].join("");
  return `<article class="recipe">
    <div class="recipe-head">
      <div>
        <h3>${esc(r.name)}${i === 0 ? ' <span class="best">Best match</span>' : ""}</h3>
        <p class="recipe-meta">${r.calories} kcal · ${esc(r.protein)} protein · ${r.matchPercent}% of ingredients${r.canCookNow ? " · Ready to cook" : ""}</p>
      </div>
    </div>
    <div class="tags">${tags}</div>
    <div class="scores">${bar("Waste reduction", r.wasteScore)}${bar("Sustainability", r.sustainabilityScore)}${bar("Ingredient match", r.matchPercent)}</div>
    <div class="why"><h4>Recommended because</h4><ul>${r.reasons.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
  </article>`;
}

async function searchRecipes() {
  const ingredients = parseInput(input.value);
  if (!ingredients.length) {
    statusEl.textContent = "Enter at least one ingredient.";
    return;
  }
  statusEl.textContent = "Finding recipes...";
  results.innerHTML = "";
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ingredients }),
    });
    if (!res.ok) throw new Error((await res.json()).error || "Server error " + res.status);
    const data = await res.json();
    if (!data.length) {
      statusEl.textContent = "";
      results.innerHTML = '<div class="empty">No recipes match yet. Try adding more ingredients.</div>';
      return;
    }
    statusEl.textContent = `${data.length} recipe${data.length > 1 ? "s" : ""} found`;
    results.innerHTML = data.map(card).join("");
  } catch (err) {
    statusEl.textContent = "";
    results.innerHTML = `<div class="empty">Could not reach the server. ${esc(err.message)}</div>`;
  }
}

document.getElementById("findBtn").addEventListener("click", searchRecipes);
input.addEventListener("keydown", (e) => { if (e.key === "Enter") searchRecipes(); });
