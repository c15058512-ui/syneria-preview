/**
 * Syneria V2 (×100) — Signature visuelle « Flux clair » (Canvas 2D optimisé GPU)
 * Géométrie et gradient précalculés au resize · Zéro Math.pow/exp par frame
 * ~30fps fluides · Pause hors viewport et onglet inactif · Respect prefers-reduced-motion
 */

function initFluxCanvas(canvas) {
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  const mode = canvas.dataset.flux || "hero"; // "hero" | "compact"
  const container = canvas.parentElement;
  if (!container) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const FRAME_MS = 32; // ~31fps ultra-fluide pour une onde lente

  let w = 0;
  let h = 0;
  let dpr = 1;
  let samples = 44;
  let grad = null;
  let xs = null;
  let us = null;
  let centerYs = null;
  let spreadFactors = null;
  let lines = [];

  let isVisible = true;
  let isTabVisible = !document.hidden;
  let rafId = null;
  let lastDraw = 0;

  const pointer = { x: 0.54, y: 0.48, tx: 0.54, ty: 0.48, active: 0, targetActive: 0 };

  function buildGeometry() {
    const isDesktop = w >= 860;
    samples = isDesktop ? 44 : 26;
    const count = mode === "compact" ? (isDesktop ? 32 : 18) : isDesktop ? 48 : 24;

    grad = ctx.createLinearGradient(0, h * 0.88, w, h * 0.12);
    grad.addColorStop(0.0, "rgba(184, 115, 56, 0.96)");
    grad.addColorStop(0.26, "rgba(207, 150, 88, 0.88)");
    grad.addColorStop(0.5, "rgba(68, 144, 158, 0.82)");
    grad.addColorStop(0.76, "rgba(29, 95, 138, 0.86)");
    grad.addColorStop(1.0, "rgba(38, 122, 95, 0.95)");

    const waistU = isDesktop ? 0.48 : 0.5;
    const startY = h * (mode === "compact" ? 0.84 : 0.56);
    const waistY = h * (mode === "compact" ? 0.74 : 0.36);
    const endY = h * 0.08;
    const baseSpread = h * (mode === "compact" ? 0.24 : 0.3);
    const rightFanScale = mode === "compact" ? 1.02 : 0.96;
    const leftOpenScale = mode === "compact" ? 0.34 : 0.48;

    const len = samples + 1;
    xs = new Float32Array(len);
    us = new Float32Array(len);
    centerYs = new Float32Array(len);
    spreadFactors = new Float32Array(len);

    for (let s = 0; s < len; s++) {
      const u = s / samples;
      us[s] = u;
      xs[s] = -24 + u * (w + 48);

      if (u <= waistU) {
        const p = u / waistU;
        centerYs[s] = startY + (waistY - startY) * (p * p * (3 - 2 * p));
      } else {
        const p = (u - waistU) / (1 - waistU);
        centerYs[s] = waistY + (endY - waistY) * Math.pow(p, 1.5);
      }

      const distWaist = (u - waistU) / 0.25;
      const rightFan = u > waistU ? Math.pow((u - waistU) / (1 - waistU), 1.32) * rightFanScale : 0;
      const leftOpen = u < waistU ? Math.pow((waistU - u) / waistU, 1.25) * leftOpenScale : 0;
      spreadFactors[s] = 0.19 + 0.56 * (1 - Math.exp(-distWaist * distWaist)) + rightFan + leftOpen;
    }

    const arr = new Array(count);
    for (let i = 0; i < count; i++) {
      const n = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      const invAbs = 1 - Math.abs(n);
      const amp = (mode === "compact" ? 3.5 : 5.4) + (i % 5) * 1.65;
      const offsetY = new Float32Array(len);
      const ampAt = new Float32Array(len);
      for (let s = 0; s < len; s++) {
        offsetY[s] = centerYs[s] + n * baseSpread * spreadFactors[s];
        ampAt[s] = amp * (0.38 + 0.62 * spreadFactors[s]);
      }
      arr[i] = {
        n,
        phase: (i * 0.38) % (Math.PI * 2),
        speed: 0.22 + (i % 7) * 0.032,
        amp,
        width: mode === "compact" ? 0.85 + invAbs * 0.7 : 1.0 + invAbs * 1.05,
        alpha: mode === "compact" ? 0.2 + invAbs * 0.3 : 0.26 + invAbs * 0.52,
        offsetY,
        ampAt
      };
    }
    lines = arr;
  }

  function resize() {
    const rect = container.getBoundingClientRect();
    w = Math.max(320, Math.round(rect.width));
    h = Math.max(220, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildGeometry();
  }

  resize();

  let resizeTimer = null;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      resize();
      if (reducedMotion || !isVisible) render(1.5);
    }, 100);
  }, { passive: true });

  if (!reducedMotion && finePointer) {
    container.addEventListener("pointermove", (e) => {
      const r = container.getBoundingClientRect();
      pointer.tx = (e.clientX - r.left) / r.width;
      pointer.ty = (e.clientY - r.top) / r.height;
      pointer.targetActive = 1;
    }, { passive: true });
    container.addEventListener("pointerleave", () => {
      pointer.targetActive = 0;
    }, { passive: true });
  }

  function render(tSec) {
    ctx.clearRect(0, 0, w, h);
    if (!grad || lines.length === 0) return;

    pointer.x += (pointer.tx - pointer.x) * 0.08;
    pointer.y += (pointer.ty - pointer.y) * 0.08;
    pointer.active += (pointer.targetActive - pointer.active) * 0.08;
    const usePointer = pointer.active > 0.008;
    const pyPx = pointer.y * h;

    ctx.strokeStyle = grad;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const len = samples + 1;
    for (let i = 0; i < lines.length; i++) {
      const L = lines[i];
      const basePhase = L.phase - tSec * L.speed;
      const cosPhase = tSec * L.speed * 0.52 - L.phase;
      ctx.beginPath();

      for (let s = 0; s < len; s++) {
        const u = us[s];
        let y =
          L.offsetY[s] +
          Math.sin(u * 4.5 + basePhase) * L.ampAt[s] +
          Math.cos(u * 2.4 + cosPhase) * (L.amp * 0.25);

        if (usePointer) {
          const dx = u - pointer.x;
          const dy = y / h - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 0.22) {
            const influence = (1 - d2 / 0.22) * (1 - d2 / 0.22) * pointer.active;
            y += (pyPx - y) * 0.085 * influence;
          }
        }

        if (s === 0) ctx.moveTo(xs[s], y);
        else ctx.lineTo(xs[s], y);
      }

      ctx.globalAlpha = L.alpha;
      ctx.lineWidth = L.width;
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
  }

  if (reducedMotion) {
    render(1.5);
    return;
  }

  const start = performance.now();
  function scheduleLoop() {
    if (rafId !== null || !isVisible || !isTabVisible) return;
    rafId = window.requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function tick(now) {
    rafId = null;
    if (!isVisible || !isTabVisible) return;
    if (now - lastDraw >= FRAME_MS) {
      lastDraw = now;
      render((now - start) / 1000);
    }
    rafId = window.requestAnimationFrame(tick);
  }

  // Premier rendu immédiat
  render(0);
  scheduleLoop();

  document.addEventListener("visibilitychange", () => {
    isTabVisible = !document.hidden;
    if (isTabVisible && isVisible) scheduleLoop();
    else stopLoop();
  });

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible && isTabVisible) scheduleLoop();
        else stopLoop();
      },
      { threshold: 0.01 }
    );
    io.observe(container);
  }
}

document.querySelectorAll("canvas[data-flux]").forEach(initFluxCanvas);
