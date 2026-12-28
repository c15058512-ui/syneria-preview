/**
 * Syneria V2 (×100) — Contrôleur d'interactions accessibles
 * Header & scroll thread · Hero Sankey · Directory Master-Detail · Chaîne & Hub-and-Spoke
 * Explorateur Décret Tertiaire · Schéma froid · Auto-contrôle · Formulaire Contact à puces
 */

function initHeaderScroll() {
  const header = document.querySelector(".site-header");
  const progress = document.querySelector(".scroll-progress");
  if (!header && !progress) return;

  let maxScroll = 1;
  function measure() {
    maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  }

  let ticking = false;
  function update() {
    ticking = false;
    const y = window.scrollY || 0;
    header?.classList.toggle("is-scrolled", y > 16);
    header?.classList.toggle("is-past-hero", y > 260);
    if (progress) {
      const ratio = Math.max(0, Math.min(1, y / maxScroll));
      progress.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }
  }

  measure();
  window.addEventListener("load", () => { measure(); update(); }, { passive: true });
  let resizeTimer = null;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => { measure(); update(); }, 120);
  }, { passive: true });
  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
}

// Empêche toute collision entre la navigation et le CTA ou tout débordement à droite
function initHeaderFit() {
  const headers = Array.from(document.querySelectorAll(".site-header"));
  if (headers.length === 0) return;

  headers.forEach((header) => {
    const inner = header.querySelector(".header-inner");
    const brand = inner?.querySelector(".brand");
    const nav = inner?.querySelector(".desktop-nav");
    const actions = inner?.querySelector(".header-actions");
    if (!inner || !brand || !nav || !actions) return;

    const isPreviewStage = Boolean(header.closest(".syneria-stage"));
    const minGap = isPreviewStage ? 8 : 16;
    const tightGap = isPreviewStage ? 6 : 14;

    function fits(reqGap) {
      const navStyle = window.getComputedStyle(nav);
      if (navStyle.display === "none") return true;
      const innerRect = inner.getBoundingClientRect();
      const innerStyle = window.getComputedStyle(inner);
      const padL = parseFloat(innerStyle.paddingLeft) || 0;
      const padR = parseFloat(innerStyle.paddingRight) || 0;
      const rightLimit = innerRect.right - padR;
      const brandRect = brand.getBoundingClientRect();
      const navRect = nav.getBoundingClientRect();
      const navItems = Array.from(nav.children);
      const lastNavRight = navItems.length
        ? Math.max(navRect.right, navItems[navItems.length - 1].getBoundingClientRect().right)
        : navRect.right;
      const actionsRect = actions.getBoundingClientRect();
      const brandToNav = navRect.left - brandRect.right;
      const navToCta = actionsRect.left - lastNavRight;
      const rightOverflow = actionsRect.right - rightLimit;
      return brandToNav >= reqGap && navToCta >= reqGap && rightOverflow <= 1;
    }

    function check() {
      header.classList.remove("is-tight-nav", "is-compact-nav");
      if (window.getComputedStyle(nav).display === "none") return;
      if (fits(minGap)) return;
      header.classList.add("is-tight-nav");
      if (fits(tightGap)) return;
      header.classList.remove("is-tight-nav");
      header.classList.add("is-compact-nav");
    }

    check();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(check);
    }
    window.addEventListener("load", check, { passive: true });
    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(() => check());
      ro.observe(inner);
    } else {
      let t = null;
      window.addEventListener("resize", () => {
        window.clearTimeout(t);
        t = window.setTimeout(check, 80);
      }, { passive: true });
    }
  });
}

// Active uniquement les calques animés GPU visibles à l'écran et quand l'onglet est actif
function initAnimScopes() {
  const scopes = Array.from(
    document.querySelectorAll(".hero-flux, .hero-lens, [data-chain], .schematic-card, .dc-stage-card, .ind-schematic-card")
  );
  if (scopes.length === 0) return;

  scopes.forEach((el) => el.classList.add("is-in-view"));
  if (!("IntersectionObserver" in window)) return;

  const visibleSet = new Set(scopes);
  function sync() {
    const activeTab = !document.hidden;
    scopes.forEach((el) => {
      el.classList.toggle("is-in-view", activeTab && visibleSet.has(el));
    });
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) visibleSet.add(entry.target);
        else visibleSet.delete(entry.target);
      });
      sync();
    },
    { threshold: 0.01 }
  );
  scopes.forEach((el) => io.observe(el));
  document.addEventListener("visibilitychange", sync);
}

function initDesktopDropdowns() {
  const items = Array.from(document.querySelectorAll("[data-dropdown]"));
  if (items.length === 0) return;

  function closeAll(except = null) {
    items.forEach((item) => {
      if (item === except) return;
      const btn = item.querySelector("[data-dropdown-trigger]");
      const panel = item.querySelector("[data-dropdown-panel]");
      btn?.setAttribute("aria-expanded", "false");
      if (panel) panel.hidden = true;
    });
  }

  items.forEach((item) => {
    const btn = item.querySelector("[data-dropdown-trigger]");
    const panel = item.querySelector("[data-dropdown-panel]");
    if (!btn || !panel) return;
    let closeTimer = null;

    const open = () => {
      window.clearTimeout(closeTimer);
      closeAll(item);
      btn.setAttribute("aria-expanded", "true");
      panel.hidden = false;
    };

    const scheduleClose = () => {
      window.clearTimeout(closeTimer);
      closeTimer = window.setTimeout(() => {
        btn.setAttribute("aria-expanded", "false");
        panel.hidden = true;
      }, 140);
    };

    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (btn.getAttribute("aria-expanded") === "true") {
        btn.setAttribute("aria-expanded", "false");
        panel.hidden = true;
      } else {
        open();
      }
    });

    item.addEventListener("mouseenter", open);
    item.addEventListener("mouseleave", scheduleClose);
    item.addEventListener("focusout", (e) => {
      if (!item.contains(e.relatedTarget)) {
        btn.setAttribute("aria-expanded", "false");
        panel.hidden = true;
      }
    });
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest("[data-dropdown]")) closeAll();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAll();
  });
}

function initMobileDrawer() {
  const openBtn = document.querySelector("[data-menu-open]");
  const drawer = document.querySelector("[data-mobile-drawer]");
  const closeBtn = drawer?.querySelector("[data-menu-close]");
  if (!openBtn || !drawer) return;

  function setOpen(next) {
    drawer.hidden = !next;
    drawer.setAttribute("aria-hidden", next ? "false" : "true");
    openBtn.setAttribute("aria-expanded", next ? "true" : "false");
    document.body.style.overflow = next ? "hidden" : "";
    if (next) closeBtn?.focus();
    else openBtn.focus();
  }

  openBtn.addEventListener("click", () => setOpen(true));
  closeBtn?.addEventListener("click", () => setOpen(false));
  drawer.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      drawer.hidden = true;
      drawer.setAttribute("aria-hidden", "true");
      openBtn.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
    });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !drawer.hidden) setOpen(false);
  });
}

function initReveals() {
  const targets = document.querySelectorAll("[data-reveal]");
  if (targets.length === 0) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || !("IntersectionObserver" in window)) {
    targets.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  targets.forEach((el) => io.observe(el));
}

// Diagramme 1 : Hero Écosystème isométrique 2.5D (3 pôles interactifs)
function initHeroFlow() {
  const lens = document.querySelector("[data-hero-flow]");
  if (!lens) return;

  const btns = Array.from(lens.querySelectorAll("[data-flow-btn]"));
  const zones = Array.from(lens.querySelectorAll("[data-iso-zone]"));
  const caption = lens.querySelector("[data-flow-caption]");
  const captions = {
    initial: "Vue initiale : une partie de la chaleur issue du froid et des procédés se dissipe sans récupération coordonnée.",
    syneria: "Trajectoire Syneria : pression flottante, récupération de chaleur et pilotage transforment les rejets en énergie utile."
  };
  const zoneCaptions = {
    industrie: "Site industriel et froid : baisse de la pression de condensation et captation de la chaleur fatale sans gêner la production.",
    syneria: "Module Syneria : coordination technique, financière et pilotage des intervenants depuis un interlocuteur unique.",
    tertiaire: "Bâtiment tertiaire : eau chaude préchauffée, régulation des équipements et suivi annuel vers l’échéance 2030."
  };

  function setActiveZone(zoneKey = "") {
    lens.dataset.activeZone = zoneKey;
    zones.forEach((z) => {
      const on = z.dataset.isoZone === zoneKey;
      z.classList.toggle("is-zone-active", on);
      z.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (caption) {
      caption.textContent = zoneKey && zoneCaptions[zoneKey]
        ? zoneCaptions[zoneKey]
        : captions[lens.dataset.flowMode || "syneria"];
    }
  }

  function setMode(mode) {
    lens.dataset.flowMode = mode;
    btns.forEach((b) => {
      const active = b.dataset.flowBtn === mode;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", active ? "true" : "false");
    });
    setActiveZone("");
  }

  btns.forEach((b) => b.addEventListener("click", () => setMode(b.dataset.flowBtn)));

  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  zones.forEach((z) => {
    const key = z.dataset.isoZone;
    if (canHover) {
      z.addEventListener("mouseenter", () => setActiveZone(key));
      z.addEventListener("mouseleave", () => setActiveZone(""));
    }
    z.addEventListener("click", () => setActiveZone(lens.dataset.activeZone === key ? "" : key));
    z.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setActiveZone(lens.dataset.activeZone === key ? "" : key);
      }
    });
  });

  setMode(lens.dataset.flowMode || "syneria");

  // Les 4 étapes du socle descendent vers la chaîne et activent l'étape
  lens.querySelectorAll("[data-jump-chain]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = btn.dataset.jumpChain;
      const chainSection = document.getElementById("chaine");
      chainSection?.scrollIntoView({ behavior: "smooth", block: "start" });
      const targetStep = document.querySelector(`[data-chain-step="${idx}"]`);
      targetStep?.click();
    });
  });
}

// Master-Detail Directory (8 profils + navigation mobile fluide)
function initDirectory() {
  const dirs = Array.from(document.querySelectorAll("[data-directory]"));
  const mobileQuery = window.matchMedia("(max-width: 899px)");

  dirs.forEach((shell) => {
    const indexEl = shell.querySelector(".directory-index");
    const stageEl = shell.querySelector(".directory-stage");
    const rows = Array.from(shell.querySelectorAll("[data-dir-target]"));
    const panels = Array.from(shell.querySelectorAll("[data-dir-panel]"));

    function activate(id, { scrollMobile = false } = {}) {
      rows.forEach((r) => {
        const active = r.dataset.dirTarget === id;
        r.classList.toggle("is-active", active);
        r.setAttribute("aria-selected", active ? "true" : "false");
      });
      panels.forEach((p) => {
        p.hidden = p.dataset.dirPanel !== id;
      });
      if (scrollMobile && mobileQuery.matches) {
        const activeRow = rows.find((r) => r.dataset.dirTarget === id);
        activeRow?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      }
    }

    rows.forEach((row, idx) => {
      row.addEventListener("click", () => activate(row.dataset.dirTarget, { scrollMobile: true }));
      row.addEventListener("mouseenter", () => {
        if (!mobileQuery.matches) activate(row.dataset.dirTarget);
      });
      row.addEventListener("focus", () => activate(row.dataset.dirTarget));
      row.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          const next = rows[(idx + 1) % rows.length];
          next.focus();
          activate(next.dataset.dirTarget);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          const prev = rows[(idx - 1 + rows.length) % rows.length];
          prev.focus();
          activate(prev.dataset.dirTarget);
        }
      });
    });

    shell.querySelectorAll("[data-dir-back]").forEach((btn) => {
      btn.addEventListener("click", () => {
        indexEl?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  });
}

// Diagramme 2 : Chaîne interactive 4 étapes (progression auto 01 -> 04 + pause intuitive)
function initChain() {
  const STEP_MS = 3800;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sections = Array.from(document.querySelectorAll("[data-chain]"));

  sections.forEach((section) => {
    const steps = Array.from(section.querySelectorAll("[data-chain-step]"));
    const zone = section.querySelector("[data-chain-zone]") || section;
    const fill = section.querySelector("[data-chain-fill]");
    const readout = section.querySelector("[data-chain-readout]");
    const readoutLabel = section.querySelector("[data-chain-readout-label]");
    const hub = section.querySelector("[data-hub-diagram]");
    const autoplayBtn = section.querySelector("[data-chain-autoplay]");
    const modeLabel = section.querySelector("[data-chain-mode-label]");

    if (steps.length === 0) return;

    let currentIdx = 0;
    let isVisible = true;
    let isHovering = false;
    let isFocused = false;
    let isLocked = reducedMotion;
    let timerId = null;
    let resumeTimerId = null;

    function clearTimers() {
      window.clearTimeout(timerId);
      window.clearTimeout(resumeTimerId);
      timerId = null;
      resumeTimerId = null;
    }

    function canRunAuto() {
      return !reducedMotion && !isLocked && isVisible && !isHovering && !isFocused;
    }

    function updateControls() {
      const autoActive = !reducedMotion && !isLocked;
      const pausedByUser = autoActive && (isHovering || isFocused);
      const pausedAnimation = pausedByUser || (autoActive && !isVisible);
      section.classList.toggle("is-autoplaying", autoActive);
      section.classList.toggle("is-paused-hover", pausedAnimation);

      if (autoplayBtn) {
        autoplayBtn.setAttribute("aria-pressed", autoActive && !pausedByUser ? "true" : "false");
      }
      if (modeLabel) {
        if (reducedMotion) {
          modeLabel.textContent = "Sélection manuelle 01 → 04";
        } else if (isLocked) {
          modeLabel.textContent = "En pause · Reprendre";
        } else if (pausedByUser) {
          modeLabel.textContent = "En pause · Lecture libre";
        } else {
          modeLabel.textContent = "Progression auto 01 → 04";
        }
      }
    }

    const hubNodes = hub ? Array.from(hub.querySelectorAll("[data-hub-node]")) : [];

    function clearPartnerHighlight() {
      steps.forEach((s) => s.classList.remove("is-partner-match"));
    }

    function highlightPartner(partnerId) {
      const matchingSteps = steps.filter((s) =>
        (s.dataset.partners || "").split(",").filter(Boolean).includes(partnerId)
      );
      const firstIdx = matchingSteps.length > 0 ? steps.indexOf(matchingSteps[0]) : currentIdx;
      const partnerNode = hub?.querySelector(`[data-hub-node="${partnerId}"]`);
      const partnerName = partnerNode?.getAttribute("aria-label") || partnerId;

      clearPartnerHighlight();
      matchingSteps.forEach((s) => s.classList.add("is-partner-match"));
      currentIdx = firstIdx;

      steps.forEach((s, i) => {
        const active = i === firstIdx;
        s.classList.toggle("is-active", active);
        s.classList.toggle("is-passed", i < firstIdx);
        s.setAttribute("aria-pressed", active ? "true" : "false");
      });

      if (hub) {
        hub.querySelectorAll("[data-hub-id]").forEach((el) => {
          el.classList.toggle("is-lit", el.dataset.hubId === partnerId);
        });
      }
      if (fill) fill.style.width = `${Math.min(100, (firstIdx + 1) * 25)}%`;
      if (readoutLabel) readoutLabel.textContent = `Partenaire — ${partnerName}`;
      if (readout) {
        const phaseLabels = matchingSteps
          .map((s) => `${s.querySelector(".chain-num")?.textContent || ""} ${s.dataset.stepName || ""}`.trim())
          .join(" · ");
        readout.textContent = phaseLabels
          ? `Mobilisé sur : ${phaseLabels}. Vous conservez un interlocuteur unique.`
          : "Mobilisé selon les besoins spécifiques de votre site.";
      }
    }

    function selectStep(idx, { animateAuto = false } = {}) {
      clearPartnerHighlight();
      const safeIdx = ((idx % steps.length) + steps.length) % steps.length;
      currentIdx = safeIdx;
      const btn = steps[safeIdx];
      const activePartners = (btn.dataset.partners || "").split(",").filter(Boolean);

      steps.forEach((s, i) => {
        const active = i === safeIdx;
        const passed = i < safeIdx;
        s.classList.toggle("is-active", active);
        s.classList.toggle("is-passed", passed);
        s.setAttribute("aria-pressed", active ? "true" : "false");

        const bar = s.querySelector(".chain-step-fill");
        if (bar && active && animateAuto) {
          bar.style.animation = "none";
          void bar.offsetWidth;
          bar.style.animation = "";
        }
      });

      if (fill) {
        fill.style.width = `${Math.min(100, (safeIdx + 1) * 25)}%`;
      }
      if (readout && btn.dataset.deliverable) {
        readout.textContent = btn.dataset.deliverable;
      }
      if (readoutLabel && btn.dataset.stepName) {
        readoutLabel.textContent = `Livrable — ${btn.dataset.stepName}`;
      }
      if (hub) {
        hub.querySelectorAll("[data-hub-id]").forEach((el) => {
          const isLit = activePartners.includes(el.dataset.hubId);
          el.classList.toggle("is-lit", isLit);
        });
      }
    }

    function scheduleNext() {
      window.clearTimeout(timerId);
      timerId = null;
      updateControls();
      if (!canRunAuto()) return;
      timerId = window.setTimeout(() => {
        if (!canRunAuto()) return;
        selectStep((currentIdx + 1) % steps.length, { animateAuto: true });
        scheduleNext();
      }, STEP_MS);
    }

    function pauseForHover() {
      isHovering = true;
      window.clearTimeout(timerId);
      window.clearTimeout(resumeTimerId);
      timerId = null;
      resumeTimerId = null;
      updateControls();
    }

    function resumeAfterHover() {
      isHovering = false;
      updateControls();
      if (isLocked || reducedMotion || !isVisible || isFocused) return;
      window.clearTimeout(resumeTimerId);
      resumeTimerId = window.setTimeout(() => {
        if (canRunAuto()) {
          selectStep(currentIdx, { animateAuto: true });
          scheduleNext();
        }
      }, 800);
    }

    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (canHover) {
      zone.addEventListener("mouseenter", pauseForHover);
      zone.addEventListener("mouseleave", resumeAfterHover);
    }
    zone.addEventListener("focusin", () => {
      isFocused = true;
      window.clearTimeout(timerId);
      timerId = null;
      updateControls();
    });
    zone.addEventListener("focusout", (e) => {
      if (!zone.contains(e.relatedTarget)) {
        isFocused = false;
        resumeAfterHover();
      }
    });

    steps.forEach((btn, i) => {
      if (canHover) {
        btn.addEventListener("mouseenter", () => {
          pauseForHover();
          selectStep(i, { animateAuto: false });
        });
      }
      btn.addEventListener("pointerdown", (e) => {
        if (e.pointerType !== "mouse") {
          isLocked = true;
          clearTimers();
          selectStep(i, { animateAuto: false });
          updateControls();
        }
      });
      btn.addEventListener("click", () => {
        isLocked = true;
        clearTimers();
        selectStep(i, { animateAuto: false });
        updateControls();
      });
      btn.addEventListener("focus", () => {
        isFocused = true;
        clearTimers();
        selectStep(i, { animateAuto: false });
        updateControls();
      });
    });

    hubNodes.forEach((node) => {
      const pid = node.dataset.hubNode;
      if (canHover) {
        node.addEventListener("mouseenter", () => {
          pauseForHover();
          highlightPartner(pid);
        });
      }
      node.addEventListener("click", () => {
        isLocked = true;
        clearTimers();
        highlightPartner(pid);
        updateControls();
      });
      node.addEventListener("focus", () => {
        isFocused = true;
        clearTimers();
        highlightPartner(pid);
        updateControls();
      });
      node.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          isLocked = true;
          clearTimers();
          highlightPartner(pid);
          updateControls();
        }
      });
    });

    if (autoplayBtn) {
      autoplayBtn.addEventListener("click", () => {
        if (reducedMotion) return;
        isLocked = !isLocked;
        if (isLocked) {
          clearTimers();
          updateControls();
        } else {
          isHovering = false;
          isFocused = false;
          selectStep(currentIdx, { animateAuto: true });
          scheduleNext();
        }
      });
    }

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          isVisible = entries[0]?.isIntersecting ?? true;
          if (isVisible && canRunAuto()) {
            selectStep(currentIdx, { animateAuto: true });
            scheduleNext();
          } else {
            window.clearTimeout(timerId);
            timerId = null;
            updateControls();
          }
        },
        { threshold: 0.18 }
      );
      io.observe(section);
    }

    selectStep(0, { animateAuto: !reducedMotion });
    scheduleNext();
  });
}

// Diagramme 4 : Explorateur Décret Tertiaire & BACS — Courbe Spline SVG
function initDecretExplorer() {
  const explorers = Array.from(document.querySelectorAll("[data-decret-explorer]"));
  const X_PTS = [78, 212, 346, 480];
  const Y_BOTTOM = 196;
  const Y_SPAN = 148;
  const yForPct = (pct) => Number((Y_BOTTOM - (pct / 100) * Y_SPAN).toFixed(1));

  function buildSplinePath(pts) {
    if (pts.length === 0) return "";
    let d = `M ${pts[0].x},${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const dx = (p1.x - p0.x) * 0.45;
      d += ` C ${(p0.x + dx).toFixed(1)},${p0.y} ${(p1.x - dx).toFixed(1)},${p1.y} ${p1.x},${p1.y}`;
    }
    return d;
  }

  explorers.forEach((el) => {
    let config;
    try {
      config = JSON.parse(el.dataset.config || "{}");
    } catch {
      return;
    }

    let currentMode = "relatif";
    let currentMilestone = "2030";

    const modeBtns = Array.from(el.querySelectorAll("[data-decret-mode]"));
    const milestoneBtns = Array.from(el.querySelectorAll("[data-decret-milestone]"));
    const captionEl = el.querySelector("[data-decret-caption]");
    const takeawayEl = el.querySelector("[data-decret-takeaway]");

    const baseLine = el.querySelector("[data-spline-base]");
    const baseLabel = el.querySelector("[data-spline-base-label]");
    const gapPath = el.querySelector("[data-spline-gap]");
    const areaPath = el.querySelector("[data-spline-area]");
    const curvePath = el.querySelector("[data-spline-curve]");
    const crossV = el.querySelector("[data-crosshair-v]");
    const crossH = el.querySelector("[data-crosshair-h]");
    const pillGroup = el.querySelector("[data-spline-pill]");
    const pillText = el.querySelector("[data-spline-pill-text]");
    const nodeGroups = Array.from(el.querySelectorAll("[data-spline-node]"));
    const xLabels = Array.from(el.querySelectorAll("[data-spline-xlabel]"));
    const nodeValues = Array.from(el.querySelectorAll("[data-spline-val]"));

    function render() {
      const mData = config.modes?.[currentMode];
      const ms = config.milestones?.[currentMilestone];
      if (!mData || !ms || !mData.bars || mData.bars.length < 4) return;

      modeBtns.forEach((b) => {
        const active = b.dataset.decretMode === currentMode;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });

      milestoneBtns.forEach((b) => {
        const active = b.dataset.decretMilestone === currentMilestone;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });

      if (captionEl) captionEl.textContent = mData.caption;
      if (takeawayEl) takeawayEl.textContent = ms.text;

      const pts = mData.bars.map((bar, idx) => ({
        id: bar.id,
        label: bar.label,
        value: bar.value,
        x: X_PTS[idx],
        y: yForPct(bar.heightPct)
      }));

      const yBase = pts[0].y;
      const dLine = buildSplinePath(pts);
      const dArea = `${dLine} L ${pts[3].x},${Y_BOTTOM} L ${pts[0].x},${Y_BOTTOM} Z`;
      const dGap = `${dLine} L ${pts[3].x},${yBase} L ${pts[0].x},${yBase} Z`;

      if (curvePath) curvePath.setAttribute("d", dLine);
      if (areaPath) areaPath.setAttribute("d", dArea);
      if (gapPath) gapPath.setAttribute("d", dGap);
      if (baseLine) {
        baseLine.setAttribute("y1", String(yBase));
        baseLine.setAttribute("y2", String(yBase));
      }
      if (baseLabel) {
        baseLabel.setAttribute("y", String(yBase - 8));
      }

      const activeId = currentMilestone === "bacs" ? "2030" : currentMilestone;
      const activePt = pts.find((p) => p.id === activeId) || pts[1];

      nodeGroups.forEach((g, idx) => {
        const pt = pts[idx];
        const isActive = pt.id === activeId;
        const ring = g.querySelector(".node-ring");
        const core = g.querySelector(".node-core");
        const dot = g.querySelector(".node-dot");
        if (ring) {
          ring.setAttribute("cx", String(pt.x));
          ring.setAttribute("cy", String(pt.y));
          ring.setAttribute("r", isActive ? "12" : "7.5");
          ring.setAttribute("opacity", isActive ? "1" : "0.42");
          ring.setAttribute("stroke-width", isActive ? "1.8" : "1.1");
        }
        if (core) {
          core.setAttribute("cx", String(pt.x));
          core.setAttribute("cy", String(pt.y));
          core.setAttribute("r", isActive ? "6" : "4.5");
        }
        if (dot) {
          dot.setAttribute("cx", String(pt.x));
          dot.setAttribute("cy", String(pt.y));
        }
      });

      xLabels.forEach((t, idx) => {
        if (pts[idx]) t.textContent = pts[idx].label;
      });
      nodeValues.forEach((t, idx) => {
        const pt = pts[idx];
        if (!pt) return;
        t.textContent = pt.value;
        t.setAttribute("x", String(pt.x));
        t.setAttribute("y", String(Math.min(Y_BOTTOM - 10, pt.y + 24)));
        t.setAttribute("opacity", pt.id === activeId ? "0" : "0.9");
      });

      if (crossV) {
        crossV.setAttribute("x1", String(activePt.x));
        crossV.setAttribute("x2", String(activePt.x));
        crossV.setAttribute("y1", String(activePt.y));
        crossV.setAttribute("y2", String(Y_BOTTOM));
      }
      if (crossH) {
        crossH.setAttribute("x1", "54");
        crossH.setAttribute("x2", String(activePt.x));
        crossH.setAttribute("y1", String(activePt.y));
        crossH.setAttribute("y2", String(activePt.y));
      }

      if (pillGroup && pillText) {
        const label =
          currentMilestone === "bacs"
            ? "BACS · > 70 kW"
            : `${activePt.label} · ${activePt.value}`;
        pillText.textContent = label;
        const tx = Math.min(378, Math.max(58, activePt.x - 68));
        const ty = Math.max(10, activePt.y - 42);
        pillGroup.setAttribute("transform", `translate(${tx}, ${ty})`);
      }

      const splineSvg = el.querySelector(".decret-spline-svg");
      if (splineSvg) {
        splineSvg.dataset.bacsActive = currentMilestone === "bacs" ? "true" : "false";
      }
    }

    modeBtns.forEach((b) =>
      b.addEventListener("click", () => {
        currentMode = b.dataset.decretMode;
        render();
      })
    );
    milestoneBtns.forEach((b) =>
      b.addEventListener("click", () => {
        currentMilestone = b.dataset.decretMilestone;
        render();
      })
    );
    nodeGroups.forEach((g) => {
      const target = g.dataset.splineNode;
      if (!target || target === "ref") return;
      g.addEventListener("click", () => {
        currentMilestone = target;
        render();
      });
      g.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          currentMilestone = target;
          render();
        }
      });
    });

    render();
  });
}

// Diagramme 5 : Schéma frigorifique interactif (/froid/)
function initRefrigerationSchematic() {
  const wrapper = document.querySelector("[data-froid-schematic]");
  if (!wrapper) return;

  const nodes = wrapper.querySelectorAll("[data-sch-key]");
  const titleEl = wrapper.querySelector("[data-sch-title]");
  const textEl = wrapper.querySelector("[data-sch-text]");
  if (!titleEl || !textEl) return;

  const DETAILS = {
    condenseur: {
      title: "Condenseur — Haute pression flottante",
      text: "Lorsque l’air extérieur fraîchit, la pression de condensation peut descendre pour alléger le travail du compresseur tout au long de l’année."
    },
    recuperateur: {
      title: "Récupérateur de chaleur",
      text: "La chaleur normalement rejetée à l’extérieur est captée avant condensation pour préchauffer vos besoins d’eau chaude."
    },
    eau: {
      title: "Eau chaude préchauffée",
      text: "La valorisation thermique réduit directement la consommation des ballons ou chaudières utilisés pour le nettoyage ou les sanitaires."
    },
    compresseur: {
      title: "Compresseur — Premier poste électrique",
      text: "Sa puissance appelée dépend directement de l’écart entre la température d’évaporation et la température de condensation."
    },
    detendeur: {
      title: "Détendeur — Compatibilité à vérifier",
      text: "Une pression de condensation abaissée impose de vérifier avec votre frigoriste le bon fonctionnement et la plage de pression des détendeurs."
    },
    evaporateur: {
      title: "Évaporateur — Meubles et chambres froides",
      text: "Des portes sur les meubles ouverts limitent les entrées d’air chaud et stabilisent la demande de froid de la centrale."
    }
  };

  function select(key) {
    const d = DETAILS[key];
    if (!d) return;
    nodes.forEach((n) => n.classList.toggle("is-active", n.dataset.schKey === key));
    titleEl.textContent = d.title;
    textEl.textContent = d.text;
  }

  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  nodes.forEach((node) => {
    if (canHover) {
      node.addEventListener("mouseenter", () => select(node.dataset.schKey));
    }
    node.addEventListener("click", () => select(node.dataset.schKey));
    node.addEventListener("focus", () => select(node.dataset.schKey));
    node.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        select(node.dataset.schKey);
      }
    });
  });
}

function initTertiaireChecker() {
  const box = document.querySelector("[data-scope-checker]");
  if (!box) return;

  const surface = box.querySelector('[data-scope="surface"]');
  const bacs290 = box.querySelector('[data-scope="bacs290"]');
  const bacs70 = box.querySelector('[data-scope="bacs70"]');
  const output = box.querySelector("[data-scope-output]");
  if (!output) return;

  function update() {
    const notes = [];
    if (surface?.checked) {
      notes.push("Décret tertiaire applicable : réduction de 40 % d’ici 2030 (ou atteinte du seuil de votre activité), avec déclaration annuelle sur OPERAT.");
    }
    if (bacs290?.checked) {
      notes.push("Décret BACS : un système de pilotage est déjà requis pour les installations de plus de 290 kW.");
    } else if (bacs70?.checked) {
      notes.push("Décret BACS : prévoyez la mise en place d’un système de pilotage d’ici le 1er janvier 2030 pour les installations de plus de 70 kW.");
    }
    output.textContent =
      notes.length === 0
        ? "Cochez les caractéristiques de votre site pour afficher immédiatement les grandes échéances applicables."
        : notes.join(" ");
  }

  [surface, bacs290, bacs70].forEach((el) => el?.addEventListener("change", update));
  update();
}

// Formulaire Contact avec puces tactiles synchronisées
function initContactForm() {
  const form = document.querySelector("[data-contact-form]");
  if (!form) return;

  document.querySelectorAll("[data-scroll-contact]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const target = document.getElementById("formulaire-contact");
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
      window.setTimeout(() => form.querySelector('input[name="nom"]')?.focus({ preventScroll: true }), 300);
    });
  });

  function setChipValue(fieldName, value) {
    const hidden = form.querySelector(`input[name="${fieldName}"]`);
    const group = form.querySelector(`[data-chip-group="${fieldName}"]`);
    if (!hidden || !group) return;
    hidden.value = value;
    group.removeAttribute("aria-invalid");
    group.querySelectorAll(".chip-btn").forEach((btn) => {
      const selected = btn.dataset.chipValue === value;
      btn.classList.toggle("is-selected", selected);
      btn.setAttribute("aria-checked", selected ? "true" : "false");
    });
  }

  form.querySelectorAll("[data-chip-group]").forEach((group) => {
    const fieldName = group.dataset.chipGroup;
    group.querySelectorAll(".chip-btn").forEach((btn) => {
      btn.addEventListener("click", () => setChipValue(fieldName, btn.dataset.chipValue));
    });
  });

  const params = new URLSearchParams(window.location.search);
  const profilMap = {
    industriel: "Un industriel",
    tertiaire: "Un acteur du tertiaire",
    "logement-social": "Un acteur du logement social",
    syndic: "Un syndic de copropriété",
    collectivite: "Une collectivité",
    agricole: "Un acteur du monde agricole",
    transport: "Un acteur du transport",
    batiment: "Un professionnel du bâtiment"
  };
  const besoinMap = {
    conseil: "Conseil et stratégie",
    "decret-tertiaire": "Décret tertiaire",
    etude: "Étude",
    financement: "Financement",
    travaux: "Travaux",
    inconnu: "Je ne sais pas encore"
  };

  if (params.get("profil") && profilMap[params.get("profil")]) {
    setChipValue("profil", profilMap[params.get("profil")]);
  }
  if (params.get("besoin") && besoinMap[params.get("besoin")]) {
    setChipValue("besoin", besoinMap[params.get("besoin")]);
  }
  const messageField = form.querySelector('[name="message"]');
  if (messageField && params.get("note") && !messageField.value.trim()) {
    messageField.value = params.get("note");
  }
  const sourceField = form.querySelector('[name="source_page"]');
  if (sourceField) {
    sourceField.value = document.referrer || window.location.pathname + window.location.search;
  }

  const statusEl = form.querySelector("[data-form-status]");
  const submitBtn = form.querySelector('button[type="submit"]');
  const endpoint = form.dataset.endpoint || "/api/contact.php";

  function showStatus(state, text) {
    if (!statusEl) return;
    statusEl.dataset.state = state;
    statusEl.hidden = false;
    statusEl.textContent = text;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    form.querySelectorAll("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));

    const nom = form.querySelector('[name="nom"]');
    const societe = form.querySelector('[name="societe"]');
    const email = form.querySelector('[name="email"]');
    const profil = form.querySelector('input[name="profil"]');
    const ville = form.querySelector('[name="ville"]');
    const besoin = form.querySelector('input[name="besoin"]');

    const errors = [];
    if (!nom?.value.trim()) errors.push({ el: nom, msg: "Indiquez votre nom." });
    if (!societe?.value.trim()) errors.push({ el: societe, msg: "Indiquez votre société." });
    if (!email?.value.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
      errors.push({ el: email, msg: "Indiquez une adresse e-mail valide." });
    }
    if (!profil?.value) errors.push({ el: form.querySelector('[data-chip-group="profil"]'), msg: "Sélectionnez votre profil." });
    if (!ville?.value.trim()) errors.push({ el: ville, msg: "Indiquez votre ville." });
    if (!besoin?.value) errors.push({ el: form.querySelector('[data-chip-group="besoin"]'), msg: "Sélectionnez votre besoin." });

    if (errors.length > 0) {
      errors.forEach((item) => item.el?.setAttribute("aria-invalid", "true"));
      const firstFocusable = errors[0].el?.querySelector?.(".chip-btn") || errors[0].el;
      firstFocusable?.focus();
      showStatus("error", errors.map((item) => item.msg).join(" "));
      return;
    }

    const payload = Object.fromEntries(new FormData(form).entries());
    const originalLabel = submitBtn?.textContent || "Envoyer";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Envoi en cours…";
    }

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload)
      });
      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        showStatus(
          "preview",
          "Aperçu local : vos champs sont valides, mais le serveur PHP (/api/contact.php) n’est pas actif ici. Le formulaire transmettra les demandes automatiquement sur OVH."
        );
        return;
      }
      const data = await response.json();
      if (response.ok && data.ok) {
        form.reset();
        setChipValue("profil", "");
        setChipValue("besoin", "");
        showStatus("success", data.message || "Merci, votre demande est bien arrivée. Un ingénieur vous répond sous 48 h ouvrées.");
      } else {
        showStatus("error", data.error || "L’envoi n’a pas pu aboutir. Merci de vérifier vos informations.");
      }
    } catch {
      showStatus("preview", "Aperçu local : la connexion au serveur (/api/contact.php) n’est pas active ici. Le branchement serveur est prêt pour OVH.");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalLabel;
      }
    }
  });
}

// Schéma interactif Utilités Industrielles (/industrie/)
function initIndustrieSchematic() {
  const wrap = document.querySelector("[data-industrie-schematic]");
  if (!wrap) return;

  const nodes = Array.from(wrap.querySelectorAll("[data-ind-node]"));
  const cards = Array.from(document.querySelectorAll("[data-ind-topic]"));
  const titleEl = wrap.querySelector("[data-ind-title]");
  const textEl = wrap.querySelector("[data-ind-text]");

  const INFO = {
    froid: {
      title: "Froid de process — Premier levier électrique",
      text: "Optimisation des pressions de condensation et d’évaporation sans perturber la température de vos lignes."
    },
    chaleur: {
      title: "Chaleur fatale — Valoriser l’existant",
      text: "Captation des rejets thermiques issus des groupes froids, fours ou compresseurs pour préchauffer vos besoins utiles."
    },
    electrification: {
      title: "Électrification de la chaleur",
      text: "Étude des solutions de substitution aux énergies fossiles selon les températures requises par vos procédés."
    },
    air: {
      title: "Air comprimé et moteurs",
      text: "Suivi des pressions de service, détection des dérives hors production et ciblage des équipements les plus sollicités."
    },
    ateliers: {
      title: "Chauffage des ateliers",
      text: "Équilibre thermique des grands volumes, régulation horaire et confort durable des équipes en hiver."
    }
  };

  function select(key) {
    const info = INFO[key];
    if (!info) return;
    nodes.forEach((n) => n.classList.toggle("is-active", n.dataset.indNode === key));
    cards.forEach((c) => c.classList.toggle("is-highlighted", c.dataset.indTopic === key));
    if (titleEl) titleEl.textContent = info.title;
    if (textEl) textEl.textContent = info.text;
  }

  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  nodes.forEach((n) => {
    const key = n.dataset.indNode;
    if (canHover) {
      n.addEventListener("mouseenter", () => select(key));
    }
    n.addEventListener("click", () => select(key));
    n.addEventListener("focus", () => select(key));
    n.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        select(key);
      }
    });
  });

  cards.forEach((c) => {
    const key = c.dataset.indTopic;
    if (canHover) {
      c.addEventListener("mouseenter", () => select(key));
    }
    c.addEventListener("click", () => select(key));
  });
}

// Coupe interactive Confinement & Free cooling (/data-centers/)
function initDataCenterDiagram() {
  const box = document.querySelector("[data-dc-diagram]");
  if (!box) return;

  const btns = Array.from(box.querySelectorAll("[data-dc-btn]"));
  const caption = box.querySelector("[data-dc-caption]");
  const captions = {
    initial: "Sans confinement : mélange d’air froid et d’air chaud, sur-refroidissement des baies et rejet direct de la chaleur.",
    optimise: "Confinement et free cooling : séparation stricte des flux, appel d’air extérieur dès que possible et valorisation thermique."
  };

  function setMode(mode) {
    box.dataset.dcMode = mode;
    btns.forEach((b) => {
      const on = b.dataset.dcBtn === mode;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (caption && captions[mode]) caption.textContent = captions[mode];
  }

  btns.forEach((b) => b.addEventListener("click", () => setMode(b.dataset.dcBtn)));
  setMode(box.dataset.dcMode || "optimise");
}

// Filtre par usage (/chaleur-et-chauffage/)
function initHeatFilter() {
  const bar = document.querySelector("[data-heat-filter]");
  if (!bar) return;

  const btns = Array.from(bar.querySelectorAll("[data-heat-btn]"));
  const rows = Array.from(document.querySelectorAll("tr[data-heat-tags]"));
  const noteEl = document.querySelector("[data-heat-note]");
  const notes = {
    tous: "Cinq leviers étudiés selon la température utile, la proximité d’un réseau et vos contraintes d’exploitation.",
    tertiaire: "Bureaux, santé et hôtels : priorité au pilotage par zone, aux pompes à chaleur et à la récupération de chaleur.",
    logement: "Logements collectifs : arbitrage entre pompe à chaleur collective, raccordement réseau de chaleur et régulation.",
    industrie: "Ateliers et procédés : valorisation de la chaleur fatale, déstratification des grands volumes et électrification ciblée.",
    collectivite: "Équipements publics : raccordement réseau de chaleur, déstratification des gymnases et pilotage des écoles."
  };

  function apply(tag) {
    btns.forEach((b) => {
      const on = b.dataset.heatBtn === tag;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    rows.forEach((row) => {
      const tags = (row.dataset.heatTags || "").split(",").filter(Boolean);
      const match = tag === "tous" || tags.includes(tag);
      row.classList.toggle("is-match", tag !== "tous" && match);
      row.classList.toggle("is-dimmed", !match);
    });
    if (noteEl && notes[tag]) noteEl.textContent = notes[tag];
  }

  btns.forEach((b) => b.addEventListener("click", () => apply(b.dataset.heatBtn)));
  apply("tous");
}

initHeaderScroll();
initHeaderFit();
initAnimScopes();
initDesktopDropdowns();
initMobileDrawer();
initReveals();
initHeroFlow();
initDirectory();
initChain();
initDecretExplorer();
initRefrigerationSchematic();
initTertiaireChecker();
initIndustrieSchematic();
initDataCenterDiagram();
initHeatFilter();
initContactForm();
