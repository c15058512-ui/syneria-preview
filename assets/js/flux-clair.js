/**
 * Syneria V2 (×100) — Signature visuelle « Flux clair » (zéro boucle rAF, 100% GPU)
 * Rendu Canvas unique au chargement/resize + calque de soie animé via CSS transform: translate3d()
 * Zéro clearRect / redraw au repos ou au scroll · Respect strict prefers-reduced-motion
 */

function drawStreamlines(ctx, w, h, mode, { count, phaseOffset, alphaBoost, widthScale }) {
  const isDesktop = w >= 860;
  const samples = isDesktop ? 56 : 30;

  const grad = ctx.createLinearGradient(0, h * 0.88, w, h * 0.12);
  grad.addColorStop(0.0, "rgba(184, 115, 56, 0.96)");
  grad.addColorStop(0.26, "rgba(207, 150, 88, 0.88)");
  grad.addColorStop(0.5, "rgba(68, 144, 158, 0.82)");
  grad.addColorStop(0.76, "rgba(29, 95, 138, 0.86)");
  grad.addColorStop(1.0, "rgba(38, 122, 95, 0.95)");

  const waistU = isDesktop ? 0.48 : 0.5;
  const startY = h * (mode === "compact" ? 0.84 : 0.56);
  const waistY = h * (mode === "compact" ? 0.74 : 0.36);
  const endY = h * 0.08;
  const baseSpread = h * (mode === "compact" ? 0.24 : 0.31);
  const rightFanScale = mode === "compact" ? 1.02 : 0.98;
  const leftOpenScale = mode === "compact" ? 0.34 : 0.5;

  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = grad;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (let i = 0; i < count; i++) {
    const n = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
    const invAbs = 1 - Math.abs(n);
    const phase = ((i * 0.38) + phaseOffset) % (Math.PI * 2);
    const amp = (mode === "compact" ? 3.8 : 6.0) + (i % 5) * 1.7;

    ctx.beginPath();
    for (let s = 0; s <= samples; s++) {
      const u = s / samples;
      const x = -28 + u * (w + 56);

      let centerY;
      if (u <= waistU) {
        const p = u / waistU;
        centerY = startY + (waistY - startY) * (p * p * (3 - 2 * p));
      } else {
        const p = (u - waistU) / (1 - waistU);
        centerY = waistY + (endY - waistY) * Math.pow(p, 1.5);
      }

      const distWaist = (u - waistU) / 0.25;
      const rightFan = u > waistU ? Math.pow((u - waistU) / (1 - waistU), 1.32) * rightFanScale : 0;
      const leftOpen = u < waistU ? Math.pow((waistU - u) / waistU, 1.25) * leftOpenScale : 0;
      const spreadFactor = 0.19 + 0.56 * (1 - Math.exp(-distWaist * distWaist)) + rightFan + leftOpen;

      const wave =
        Math.sin(u * 4.5 + phase) * amp * (0.38 + 0.62 * spreadFactor) +
        Math.cos(u * 2.4 - phase * 0.8) * (amp * 0.26);

      const y = centerY + n * baseSpread * spreadFactor + wave;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }

    ctx.globalAlpha = Math.min(1, (mode === "compact" ? 0.2 + invAbs * 0.3 : 0.26 + invAbs * 0.48) * alphaBoost);
    ctx.lineWidth = (mode === "compact" ? 0.85 + invAbs * 0.65 : 0.95 + invAbs * 0.95) * widthScale;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function initFluxCanvas(canvas) {
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  const mode = canvas.dataset.flux || "hero"; // "hero" | "compact"
  const container = canvas.parentElement;
  if (!container) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  // Calque jumeau animé uniquement sur le compositeur GPU (transform + opacity)
  let driftCanvas = container.querySelector("canvas.flux-canvas--drift");
  if (!driftCanvas && !reducedMotion) {
    driftCanvas = document.createElement("canvas");
    driftCanvas.className = "flux-canvas flux-canvas--drift";
    driftCanvas.setAttribute("aria-hidden", "true");
    canvas.after(driftCanvas);
  }
  const driftCtx = driftCanvas ? driftCanvas.getContext("2d", { alpha: true }) : null;

  function renderOnce() {
    const rect = container.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(220, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const isDesktop = w >= 860;

    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawStreamlines(ctx, w, h, mode, {
      count: mode === "compact" ? (isDesktop ? 36 : 20) : (isDesktop ? 56 : 26),
      phaseOffset: 0.4,
      alphaBoost: 1,
      widthScale: 1
    });

    if (driftCanvas && driftCtx) {
      driftCanvas.width = Math.round(w * dpr);
      driftCanvas.height = Math.round(h * dpr);
      driftCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawStreamlines(driftCtx, w, h, mode, {
        count: isDesktop ? 22 : 12,
        phaseOffset: 2.1,
        alphaBoost: 0.72,
        widthScale: 1.15
      });
    }
  }

  renderOnce();

  let resizeTimer = null;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(renderOnce, 140);
  }, { passive: true });

  // Parallaxe GPU ultra-légère uniquement quand la souris bouge (aucune boucle au repos)
  if (!reducedMotion && finePointer) {
    let moveRaf = null;
    let nx = 0;
    let ny = 0;
    container.addEventListener("pointermove", (e) => {
      const r = container.getBoundingClientRect();
      nx = ((e.clientX - r.left) / r.width - 0.5) * 18;
      ny = ((e.clientY - r.top) / r.height - 0.5) * 12;
      if (moveRaf === null) {
        moveRaf = window.requestAnimationFrame(() => {
          moveRaf = null;
          canvas.style.transform = `translate3d(${nx.toFixed(1)}px, ${ny.toFixed(1)}px, 0)`;
        });
      }
    }, { passive: true });
    container.addEventListener("pointerleave", () => {
      canvas.style.transform = "translate3d(0, 0, 0)";
    }, { passive: true });
  }
}

document.querySelectorAll("canvas[data-flux]").forEach(initFluxCanvas);
