/**
 * Syneria V2 (×100) — Mini-calculateur de condensation (page /froid/)
 * Logique physique pure exportée pour Node + échelle visuelle thermique SVG dans le navigateur.
 */

const STRICT_FRENCH_NUMBER_RE = /^[+-]?(?:\d+(?:[ \u00A0\u202F]\d{3})*|\d+)(?:[.,]\d+)?$/;

export function parseFrenchNumber(raw) {
  if (raw === null || raw === undefined) return NaN;
  const trimmed = String(raw).trim();
  if (trimmed === "") return NaN;
  if (!STRICT_FRENCH_NUMBER_RE.test(trimmed)) return NaN;
  const normalized = trimmed.replace(/[ \u00A0\u202F]/g, "").replace(",", ".");
  const val = Number(normalized);
  return Number.isFinite(val) ? val : NaN;
}

export function formatFr(value, decimals = 0) {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  }).format(value);
}

function round1(x) {
  return Math.round(x * 10) / 10;
}

export function analyzeCondensationReadings({
  condenserType = "dry-air",
  comparableLoad = true,
  outdoorA,
  condensationA,
  outdoorB,
  condensationB
}) {
  if (condenserType === "other") {
    return {
      status: "info",
      headline: "Architecture hors condenseur à air sec.",
      detail:
        "Sur un condenseur évaporatif, à eau ou sur boucle d’eau glacée, la référence thermique dépend de la température humide ou de la boucle hydraulique. L’étude demande le schéma hydraulique et les courbes constructeurs.",
      checks: [
        "Type exact de condenseur et fluide frigorigène utilisé",
        "Température de boucle d’eau ou température humide extérieure",
        "Consignes de régulation des pompes, ventilateurs et vannes"
      ]
    };
  }

  if (condenserType === "unknown") {
    return {
      status: "info",
      headline: "Identifiez d’abord le type de condenseur.",
      detail:
        "Avant d’interpréter deux relevés, vérifiez si le rejet de chaleur s’effectue par air sec (batterie ventilée extérieure) et quel fluide circule dans la centrale.",
      checks: [
        "Plaque signalétique du groupe et du condenseur",
        "Nature du fluide frigorigène (CO₂, R-449A, NH₃, R-134a…)",
        "Existence d’une récupération de chaleur active sur le circuit"
      ]
    };
  }

  if (
    !Number.isFinite(outdoorA) ||
    !Number.isFinite(condensationA) ||
    !Number.isFinite(outdoorB) ||
    !Number.isFinite(condensationB)
  ) {
    return {
      status: "error",
      headline: "Renseignez quatre températures valides pour comparer vos deux relevés.",
      detail: "Utilisez la température de saturation correspondant à la haute pression lue sur le régulateur."
    };
  }

  if (
    outdoorA < -35 || outdoorA > 55 ||
    outdoorB < -35 || outdoorB > 55 ||
    condensationA < 0 || condensationA > 85 ||
    condensationB < 0 || condensationB > 85
  ) {
    return {
      status: "error",
      headline: "Valeurs hors plage physique habituelle.",
      detail: "Air extérieur attendu entre -35 °C et 55 °C. Température de condensation entre 0 °C et 85 °C."
    };
  }

  const pts = [
    { outdoor: round1(outdoorA), condensation: round1(condensationA) },
    { outdoor: round1(outdoorB), condensation: round1(condensationB) }
  ].sort((x, y) => x.outdoor - y.outdoor);

  const cool = pts[0];
  const warm = pts[1];

  if (cool.condensation <= cool.outdoor || warm.condensation <= warm.outdoor) {
    return {
      status: "error",
      headline: "Vérifiez vos relevés : la condensation doit rester supérieure à l’air extérieur.",
      detail: "Sur un condenseur à air sec en fonctionnement normal, la température de saturation de condensation dépasse toujours l’air ambiant."
    };
  }

  const deltaOutdoor = round1(warm.outdoor - cool.outdoor);
  if (Math.abs(deltaOutdoor) < 5) {
    return {
      status: "warning",
      headline: "Les deux températures extérieures sont trop proches (écart inférieur à 5 °C).",
      detail: "Choisissez deux relevés pris dans des conditions météo distinctes (idéalement 8 à 10 °C d’écart minimum) à charge comparable."
    };
  }

  const approachCool = round1(cool.condensation - cool.outdoor);
  const approachWarm = round1(warm.condensation - warm.outdoor);
  const deltaCondensation = round1(warm.condensation - cool.condensation);
  const variationApproach = round1(approachCool - approachWarm);
  const summary = `L’air extérieur varie de ${formatFr(deltaOutdoor, 1)} °C. La condensation varie de ${formatFr(deltaCondensation, 1)} °C.`;

  if (!comparableLoad) {
    return {
      status: "descriptive",
      cool,
      warm,
      approachCool,
      approachWarm,
      headline: summary,
      detail: `Lecture descriptive uniquement : écart de ${formatFr(approachCool, 1)} K par temps frais contre ${formatFr(approachWarm, 1)} K par temps chaud. Les charges n’étant pas comparables, refaites deux mesures à régime similaire hors dégivrage.`
    };
  }

  if (variationApproach >= 4) {
    return {
      status: "signal",
      cool,
      warm,
      approachCool,
      approachWarm,
      headline: summary,
      detail: `Sur le relevé le plus frais (${formatFr(cool.outdoor, 1)} °C), l’écart air/condensation atteint ${formatFr(approachCool, 1)} K contre ${formatFr(approachWarm, 1)} K sur le relevé le plus chaud (${formatFr(warm.outdoor, 1)} °C).`,
      nextStep: "Cette différence justifie de vérifier la consigne minimale de condensation, la régulation des ventilateurs et les limites des détendeurs."
    };
  }

  if (variationApproach <= -4) {
    return {
      status: "descriptive",
      cool,
      warm,
      approachCool,
      approachWarm,
      headline: summary,
      detail: `L’écart air/condensation augmente nettement par temps chaud (${formatFr(approachWarm, 1)} K contre ${formatFr(approachCool, 1)} K par temps frais). Ce profil peut traduire un condenseur encrassé ou sous-dimensionné, des ventilateurs limités ou une charge différente.`,
      nextStep: "Vérifiez l’encrassement du condenseur, le régime des ventilateurs et la comparabilité de la charge entre les deux relevés."
    };
  }

  return {
    status: "stable",
    cool,
    warm,
    approachCool,
    approachWarm,
    headline: summary,
    detail: `L’écart air/condensation reste proche entre les deux relevés (${formatFr(approachCool, 1)} K puis ${formatFr(approachWarm, 1)} K).`,
    nextStep: "Vérifiez le niveau absolu de cet écart (encrassement du condenseur, régulation des ventilateurs) et les autres postes du site."
  };
}

function buildThermalScaleSvg(cool, warm, approachCool, approachWarm) {
  const minT = Math.min(-10, Math.floor((cool.outdoor - 5) / 10) * 10);
  const maxT = Math.max(60, Math.ceil((warm.condensation + 5) / 10) * 10);
  const span = Math.max(20, maxT - minT);
  const left = 112;
  const right = 500;
  const w = right - left;
  const toX = (t) => Math.round((left + ((t - minT) / span) * w) * 10) / 10;

  const ticks = [];
  for (let t = minT; t <= maxT; t += 10) {
    ticks.push(`<line x1="${toX(t)}" y1="22" x2="${toX(t)}" y2="96" stroke="#e4ebf1" stroke-width="1"/>
      <text x="${toX(t)}" y="112" text-anchor="middle" fill="#64798a" font-size="10" font-family="Inter, sans-serif">${t} °C</text>`);
  }

  const cX1 = toX(cool.outdoor);
  const cX2 = toX(cool.condensation);
  const wX1 = toX(warm.outdoor);
  const wX2 = toX(warm.condensation);

  return `<div class="thermal-scale">
    <svg viewBox="0 0 540 124" fill="none" role="img" aria-label="Échelle visuelle des écarts air extérieur vers condensation">
      ${ticks.join("")}
      <text x="6" y="46" fill="#1c3d5a" font-size="11.5" font-weight="600" font-family="Inter, sans-serif">Relevé frais</text>
      <rect x="${cX1}" y="35" width="${Math.max(4, cX2 - cX1)}" height="14" rx="7" fill="#1d5f8a" opacity="0.22"/>
      <line x1="${cX1}" y1="42" x2="${cX2}" y2="42" stroke="#1d5f8a" stroke-width="2.5"/>
      <circle cx="${cX1}" cy="42" r="4.5" fill="#1d5f8a"/>
      <circle cx="${cX2}" cy="42" r="4.5" fill="#b87338"/>
      <text x="${(cX1 + cX2) / 2}" y="30" text-anchor="middle" fill="#1c3d5a" font-size="10.5" font-weight="700" font-family="Inter, sans-serif">Δ ${formatFr(approachCool, 1)} K</text>

      <text x="6" y="82" fill="#1c3d5a" font-size="11.5" font-weight="600" font-family="Inter, sans-serif">Relevé chaud</text>
      <rect x="${wX1}" y="71" width="${Math.max(4, wX2 - wX1)}" height="14" rx="7" fill="#267a5f" opacity="0.22"/>
      <line x1="${wX1}" y1="78" x2="${wX2}" y2="78" stroke="#267a5f" stroke-width="2.5"/>
      <circle cx="${wX1}" cy="78" r="4.5" fill="#267a5f"/>
      <circle cx="${wX2}" cy="78" r="4.5" fill="#b87338"/>
      <text x="${(wX1 + wX2) / 2}" y="66" text-anchor="middle" fill="#1c3d5a" font-size="10.5" font-weight="700" font-family="Inter, sans-serif">Δ ${formatFr(approachWarm, 1)} K</text>
    </svg>
  </div>`;
}

function initCondensationCalculator() {
  const form = document.querySelector("[data-condensation-calc]");
  if (!form) return;

  const resultBox = form.querySelector("[data-calc-result]");
  const contactLink = form.querySelector("[data-calc-contact-link]");
  const contactBase = contactLink?.getAttribute("href")?.split("?")[0] || "/contact/";
  const presetBtns = Array.from(form.querySelectorAll("[data-calc-preset]"));

  const PRESETS = {
    fixed: { outdoorA: "8", condensationA: "35", outdoorB: "28", condensationB: "40" },
    floating: { outdoorA: "10", condensationA: "22", outdoorB: "25", condensationB: "37" },
    fouled: { outdoorA: "10", condensationA: "20", outdoorB: "25", condensationB: "45" }
  };

  function setActivePreset(key) {
    presetBtns.forEach((btn) => {
      const active = btn.dataset.calcPreset === key;
      btn.classList.toggle("is-selected", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function renderResult(res) {
    if (!resultBox) return;
    resultBox.hidden = false;
    resultBox.dataset.status = res.status;
    resultBox.innerHTML = "";

    const h = document.createElement("h4");
    h.textContent = res.headline;
    resultBox.appendChild(h);

    const p = document.createElement("p");
    p.textContent = res.detail;
    resultBox.appendChild(p);

    if (res.nextStep) {
      const p2 = document.createElement("p");
      p2.textContent = res.nextStep;
      resultBox.appendChild(p2);
    }

    if (Array.isArray(res.checks) && res.checks.length > 0) {
      const ul = document.createElement("ul");
      res.checks.forEach((txt) => {
        const li = document.createElement("li");
        li.textContent = txt;
        ul.appendChild(li);
      });
      resultBox.appendChild(ul);
    }

    if (res.cool && res.warm) {
      const wrap = document.createElement("div");
      wrap.innerHTML = buildThermalScaleSvg(res.cool, res.warm, res.approachCool, res.approachWarm);
      resultBox.appendChild(wrap.firstElementChild);

      if (contactLink) {
        const note = `Relevés froid : frais ${res.cool.outdoor}°C / cond. ${res.cool.condensation}°C (écart ${res.approachCool} K) ; chaud ${res.warm.outdoor}°C / cond. ${res.warm.condensation}°C (écart ${res.approachWarm} K).`;
        contactLink.href = `${contactBase}?profil=industriel&besoin=etude&note=${encodeURIComponent(note)}`;
      }
    }
  }

  function evaluate() {
    const res = analyzeCondensationReadings({
      condenserType: form.querySelector('[name="condenserType"]')?.value || "dry-air",
      comparableLoad: Boolean(form.querySelector('[name="comparableLoad"]')?.checked),
      outdoorA: parseFrenchNumber(form.querySelector('[name="outdoorA"]')?.value),
      condensationA: parseFrenchNumber(form.querySelector('[name="condensationA"]')?.value),
      outdoorB: parseFrenchNumber(form.querySelector('[name="outdoorB"]')?.value),
      condensationB: parseFrenchNumber(form.querySelector('[name="condensationB"]')?.value)
    });
    renderResult(res);
  }

  function applyPreset(key) {
    const data = PRESETS[key];
    if (!data) return;
    form.querySelector('[name="outdoorA"]').value = data.outdoorA;
    form.querySelector('[name="condensationA"]').value = data.condensationA;
    form.querySelector('[name="outdoorB"]').value = data.outdoorB;
    form.querySelector('[name="condensationB"]').value = data.condensationB;
    form.querySelector('[name="condenserType"]').value = "dry-air";
    form.querySelector('[name="comparableLoad"]').checked = true;
    setActivePreset(key);
    evaluate();
  }

  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => applyPreset(btn.dataset.calcPreset));
  });

  form.querySelectorAll("input, select").forEach((el) => {
    el.addEventListener("input", () => {
      if (el.type !== "checkbox" && el.tagName !== "SELECT") setActivePreset("");
      evaluate();
    });
    el.addEventListener("change", () => {
      if (el.type === "checkbox" || el.tagName === "SELECT") setActivePreset("");
      evaluate();
    });
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    evaluate();
  });

  // Affichage immédiat d'un cas fréquent dès l'ouverture de la page
  if (
    !form.querySelector('[name="outdoorA"]')?.value &&
    !form.querySelector('[name="condensationA"]')?.value
  ) {
    applyPreset("fixed");
  } else {
    evaluate();
  }
}

if (typeof document !== "undefined") {
  initCondensationCalculator();
}
