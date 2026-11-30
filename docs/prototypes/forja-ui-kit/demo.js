const byId = id => document.getElementById(id);
const locale = byId("locale");
const materials = byId("materials");
const mode = byId("state");
const upgrade = byId("upgrade");
const levels = [
  { production: 123, influence: 0, cost: 150, duration: 15 },
  { production: 211, influence: 17, cost: 240, duration: 25 },
  { production: 299, influence: 34, cost: 390, duration: 40 },
  { production: 387, influence: 51 },
];
let level = 0;
let pending = false;
let message = "";

function display() {
  const language = locale.value;
  const copy = FORGE_MESSAGES[language];
  const format = new Intl.NumberFormat(language);
  const current = levels[level];
  const next = levels[level + 1];
  const affordable = materials.valueAsNumber >= current.cost;
  const loading = pending || mode.value === "loading";
  const blocked = !next || !affordable || mode.value === "disabled";

  document.documentElement.lang = language;
  document.title = copy.screen;
  document.querySelectorAll("[data-copy]").forEach(element => element.textContent = copy[element.dataset.copy]);
  document.querySelectorAll("[data-label]").forEach(element => element.setAttribute("aria-label", copy[element.dataset.label]));
  document.querySelectorAll("[data-alt]").forEach(element => element.alt = copy[element.dataset.alt]);
  byId("level").textContent = format.format(level);
  for (const key of ["production", "influence"]) {
    const metric = byId(key);
    metric.querySelector('[data-value="current"]').textContent = format.format(current[key]);
    const forecast = metric.querySelector('[data-value="next"]');
    forecast.hidden = !next;
    forecast.textContent = next ? `→ ${format.format(next[key])}` : "";
  }
  byId("cost").textContent = next ? format.format(current.cost) : "—";
  byId("duration").textContent = next ? copy.minutes.replace("{value}", format.format(current.duration)) : "—";
  byId("action-text").textContent = loading ? copy.loading
    : next ? copy.upgradeTo.replace("{value}", format.format(level + 1)) : copy.upgrade;
  byId("feedback").textContent = copy[message] ?? (!next ? copy.complete : affordable ? "" : copy.insufficient);
  upgrade.dataset.state = loading ? "loading" : blocked ? "disabled" : mode.value === "pressed" ? "pressed" : "normal";
  upgrade.disabled = loading || blocked;
  upgrade.setAttribute("aria-busy", String(loading));
  materials.disabled = mode.disabled = byId("reset").disabled = pending;
}

locale.addEventListener("change", display);
mode.addEventListener("change", display);
materials.addEventListener("input", () => { message = ""; display(); });
byId("reset").addEventListener("click", () => {
  level = 0;
  materials.value = "600";
  mode.value = "live";
  message = "";
  display();
});
byId("back").addEventListener("click", () => {
  message = "exit";
  display();
  locale.focus();
});
upgrade.addEventListener("click", () => {
  if (mode.value !== "live" || pending) return;
  const current = levels[level];
  pending = true;
  message = "";
  display();
  setTimeout(() => {
    level++;
    materials.value = String(materials.valueAsNumber - current.cost);
    pending = false;
    message = "done";
    display();
  }, 650);
});
display();
