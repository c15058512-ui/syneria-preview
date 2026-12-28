/**
 * Syneria V2 (×100) — Signature visuelle « Flux clair » (Canvas 2D double passe)
 * 96 filaments laminaires desktop / 44 mobile · Cuivre → Ambre → Minéral → Bleu → Vert
 * Onde lumineuse lente · Pause hors viewport · Respect strict prefers-reduced-motion
 */

function initFluxCanvas(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const mode = canvas.dataset.flux || "hero"; // "hero" | "compact"
  const container = canvas.parentElement;
  if (!container) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  let w = 0;
  let h = 0;
  let dpr = 1;
  let lines = [];
  let isVisible = true;
  let rafId = null;

  const pointer = { x: 0.54, y: 0.58, tx: 0.54, ty: 0.58, active: 0, targetActive: 0 };

  function buildLines() {
    const isDesktop = w >= 860;
    const count = mode === "compact" ? (isDesktop ? 56 : 28) : isDesktop ? 96 : 44;
    const arr = [];
    for (let i = 0; i < count; i++) {
      const n = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      arr.push({
        n,
        phase: (i * 0.34) % (Math.PI * 2),
        speed: 0.2 + (i % 7) * 0.034,
        amp: (mode === "compact" ? 3.5 : 5.8) + (i % 5) * 1.8,
        width: mode === "compact" ? 0.8 + (1 - Math.abs(n)) * 0.72 : 0.95 + (1 - Math.abs(n)) * 0.95,
        alpha: mode === "compact" ? 0.2 + (1 - Math.abs(n)) * 0.32 : 0.28 + (1 - Math.abs(n)) * 0.56,
        glow: i % 8 === 0 && Math.abs(n) < 0.72
      });
    }
    return arr;
  }

  function resize() {
    const rect = container.getBoundingClientRect();
    w = Math.max(320, Math.round(rect.width));
    h = Math.max(220, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lines = buildLines();
  }

  resize();

  window.addEventListener("resize", () => {
    resize();
    if (reducedMotion) render(1.5);
  });

  if (!reducedMotion && finePointer) {
    container.addEventListener("pointermove", (e) => {
      const r = container.getBoundingClientRect();
      pointer.tx = (e.clientX - r.left) / r.width;
      pointer.ty = (e.clientY - r.top) / r.height;
      pointer.targetActive = 1;
    });
    container.addEventListener("pointerleave", () => {
      pointer.targetActive = 0;
    });
  }

  function render(tSec) {
    ctx.clearRect(0, 0, w, h);

    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;
    pointer.active += (pointer.targetActive - pointer.active) * 0.04;

    const samples = w >= 860 ? 86 : 48;
    const isDesktop = w >= 860;

    // Gradient thermique clair Identité 1
    const grad = ctx.createLinearGradient(0, h * 0.88, w, h * 0.12);
    grad.addColorStop(0.0, "rgba(184, 115, 56, 0.96)");
    grad.addColorStop(0.26, "rgba(207, 150, 88, 0.88)");
    grad.addColorStop(0.5, "rgba(68, 144, 158, 0.82)");
    grad.addColorStop(0.76, "rgba(29, 95, 138, 0.86)");
    grad.addColorStop(1.0, "rgba(38, 122, 95, 0.95)");

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const waistU = isDesktop ? 0.48 : 0.5;
    const startY = h * (mode === "compact" ? 0.84 : 0.56);
    const waistY = h * (mode === "compact" ? 0.74 : 0.36);
    const endY = h * (mode === "compact" ? 0.08 : 0.08);
    const baseSpread = h * (mode === "compact" ? 0.24 : 0.3);

    // Onde douce qui traverse le faisceau
    const wavePos = ((tSec * 0.14) % 1.4) - 0.2;

    for (let i = 0; i < lines.length; i++) {
      const L = lines[i];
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
        const rightFan = u > waistU ? Math.pow((u - waistU) / (1 - waistU), 1.32) * (mode === "compact" ? 1.02 : 0.96) : 0;
        const leftOpen = u < waistU ? Math.pow((waistU - u) / waistU, 1.25) * (mode === "compact" ? 0.34 : 0.48) : 0;
        const spreadFactor = 0.19 + 0.56 * (1 - Math.exp(-distWaist * distWaist)) + rightFan + leftOpen;

        const wave =
          Math.sin(u * 4.5 - tSec * L.speed + L.phase) * L.amp * (0.38 + 0.62 * spreadFactor) +
          Math.cos(u * 2.4 + tSec * L.speed * 0.52 - L.phase) * (L.amp * 0.26);

        let y = centerY + L.n * baseSpread * spreadFactor + wave;

        if (pointer.active > 0.01) {
          const dx = u - pointer.x;
          const dy = y / h - pointer.y;
          const d2 = dx * dx + dy * dy;
          const influence = Math.exp(-d2 * 16) * pointer.active;
          y += (pointer.y * h - y) * 0.09 * influence;
          y -= Math.sin(dx * 6) * 8 * influence * L.n;
        }

        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      // Passe atmosphérique douce sur quelques filaments conducteurs
      if (L.glow) {
        ctx.strokeStyle = grad;
        ctx.globalAlpha = L.alpha * (mode === "compact" ? 0.2 : 0.26);
        ctx.lineWidth = L.width * 5.2;
        ctx.stroke();
      }

      // Passe principale fine & nette
      ctx.strokeStyle = grad;
      ctx.globalAlpha = L.alpha;
      ctx.lineWidth = L.width;
      ctx.stroke();
    }

    // Lueur douce itinérante derrière le bloc optique
    if (mode === "hero") {
      const gx = w * Math.max(0.16, Math.min(0.92, wavePos));
      const gy = h * (0.46 - Math.max(0, wavePos) * 0.34);
      const glow = ctx.createRadialGradient(gx, gy, 8, gx, gy, Math.min(w * 0.26, 260));
      glow.addColorStop(0, "rgba(38, 122, 95, 0.13)");
      glow.addColorStop(0.45, "rgba(29, 95, 138, 0.06)");
      glow.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.globalAlpha = 1;
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.globalAlpha = 1;
  }

  if (reducedMotion) {
    render(1.5);
    return;
  }

  const start = performance.now();
  function tick(now) {
    if (isVisible) render((now - start) / 1000);
    rafId = window.requestAnimationFrame(tick);
  }
  rafId = window.requestAnimationFrame(tick);

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    io.observe(container);
  }
}

document.querySelectorAll("canvas[data-flux]").forEach(initFluxCanvas);
