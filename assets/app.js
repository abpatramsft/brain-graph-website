/* ============================================================
   Brain Graph Framework — interactions + orbital visualization
   Vanilla JS, no dependencies. GitHub Pages friendly.
   ============================================================ */
(() => {
  "use strict";

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Year ---------- */
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Sticky header shadow ---------- */
  const header = document.getElementById("siteHeader");
  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 12);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Mobile menu ---------- */
  const toggle = document.getElementById("menuToggle");
  const mobileNav = document.getElementById("mobileNav");
  if (toggle && mobileNav) {
    toggle.addEventListener("click", () => {
      const open = mobileNav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    mobileNav.querySelectorAll("a").forEach((a) =>
      a.addEventListener("click", () => {
        mobileNav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      })
    );
  }

  /* ---------- Reveal on scroll ---------- */
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !prefersReduced) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("in"));
  }

  /* ---------- Hero word rotator ---------- */
  const rotator = document.getElementById("rotator");
  if (rotator && !prefersReduced) {
    const words = ["agents", "databases", "documents", "APIs", "enterprise"];
    let i = 0;
    setInterval(() => {
      i = (i + 1) % words.length;
      rotator.innerHTML = `<span class="rotator-word">${words[i]}</span>`;
    }, 2200);
  }

  /* ---------- Knowledge-unification flow particles ---------- */
  (function flowParticles() {
    const layer = document.getElementById("flowParticles");
    if (!layer) return;
    const paths = Array.from(
      document.querySelectorAll(".flowviz .flow-in, .flowviz .flow-out")
    );
    if (!paths.length) return;

    const NS = "http://www.w3.org/2000/svg";
    const PER = 3; // particles per connector
    const dots = [];
    paths.forEach((p) => {
      const color = p.getAttribute("data-c") || "#9a9aa2";
      for (let k = 0; k < PER; k++) {
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("r", "3.2");
        c.setAttribute("fill", color);
        layer.appendChild(c);
        dots.push({
          c,
          p,
          t: k / PER + Math.random() * 0.04,
          spd: 0.0016 + Math.random() * 0.0006,
        });
      }
    });

    const place = (d) => {
      const len = d.p.getTotalLength();
      if (!len) {
        d.c.setAttribute("opacity", "0"); // hidden when viz is collapsed (mobile)
        return;
      }
      const pt = d.p.getPointAtLength(d.t * len);
      d.c.setAttribute("cx", pt.x.toFixed(2));
      d.c.setAttribute("cy", pt.y.toFixed(2));
      // fade in/out near the ends for a clean look
      const edge = Math.min(1, Math.min(d.t, 1 - d.t) * 6);
      d.c.setAttribute("opacity", (0.35 + 0.55 * edge).toFixed(2));
    };

    if (prefersReduced) {
      dots.forEach((d) => {
        d.t = 0.5;
        place(d);
      });
      return;
    }

    const frame = () => {
      for (const d of dots) {
        d.t += d.spd;
        if (d.t > 1) d.t -= 1;
        place(d);
      }
      requestAnimationFrame(frame);
    };
    frame();
  })();

  /* ---------- Embedded "unify flow" viz (integrations section) ---------- */
  (function okfUnifyFlow() {
    const fig = document.querySelector(".okf-flow");
    if (!fig) return;
    const layer = fig.querySelector(".okf-particles");
    if (!layer) return;

    const NS = "http://www.w3.org/2000/svg";
    const COLORS = { "var(--azure)": "#2f6bed", "var(--cyan)": "#1499c0", "var(--brand)": "#5546e6" };
    const dots = [];
    fig.querySelectorAll(".pflow").forEach((p) => {
      const raw = p.getAttribute("data-c");
      const color = COLORS[raw] || raw;
      const n = +(p.getAttribute("data-n") || 3);
      const r = +(p.getAttribute("data-r") || 3);
      const spd = +(p.getAttribute("data-spd") || 0.0016);
      for (let k = 0; k < n; k++) {
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("r", r);
        c.setAttribute("fill", color);
        layer.appendChild(c);
        dots.push({ c, p, t: k / n + Math.random() * 0.03, spd: spd + Math.random() * 0.0004 });
      }
    });

    const place = (d) => {
      const len = d.p.getTotalLength();
      if (!len) { d.c.setAttribute("opacity", "0"); return; }
      const pt = d.p.getPointAtLength(d.t * len);
      d.c.setAttribute("cx", pt.x.toFixed(2));
      d.c.setAttribute("cy", pt.y.toFixed(2));
      const edge = Math.min(1, Math.min(d.t, 1 - d.t) * 6);
      d.c.setAttribute("opacity", (0.3 + 0.6 * edge).toFixed(2));
    };

    if (prefersReduced) {
      dots.forEach((d) => { d.t = 0.5; place(d); });
      return;
    }
    const frame = () => {
      for (const d of dots) { d.t += d.spd; if (d.t > 1) d.t -= 1; place(d); }
      requestAnimationFrame(frame);
    };
    frame();
  })();

  /* ============================================================
     ORBITAL PHASE-SPACE VISUALIZATION
     A field of dotted elliptical "basins" around colored
     attractor nodes, with a warm core and flowing comet
     particles — evoking a knowledge graph as an orbital system.
     ============================================================ */
  function OrbitalField(canvas, opts = {}) {
    const ctx = canvas.getContext("2d", { alpha: true });
    const dark = !!opts.dark;
    let W = 0, H = 0, DPR = 1, cx = 0, cy = 0, scale = 1;
    let raf = 0, t = 0, running = true;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

    // Attractor nodes — angle (around center) and distance (fraction of radius)
    const ATTR = [
      { color: [244, 112, 58],  ang: Math.PI * 0.86, dist: 0.62, rings: 13, spin:  0.06, elong: 2.6 }, // orange — left
      { color: [63, 110, 240],  ang: Math.PI * 0.04, dist: 0.66, rings: 13, spin: -0.05, elong: 2.7 }, // blue — right
      { color: [139, 92, 246],  ang: -Math.PI * 0.62, dist: 0.66, rings: 10, spin:  0.07, elong: 2.3 }, // purple — top right
      { color: [236, 77, 107],  ang: Math.PI * 0.42, dist: 0.60, rings: 11, spin: -0.06, elong: 2.4 }, // pink — bottom
      { color: [88, 92, 200],   ang: -Math.PI * 0.86, dist: 0.40, rings: 7,  spin:  0.05, elong: 2.0 }, // indigo — upper left (subtle)
    ];

    // Comet particles travel along an attractor's outer ring toward the core
    const comets = [];
    function seedComets() {
      comets.length = 0;
      const n = opts.minimal ? 3 : 5;
      for (let i = 0; i < n; i++) {
        const a = ATTR[i % ATTR.length];
        comets.push({ a, p: Math.random(), speed: 0.0006 + Math.random() * 0.0009, ring: 0.5 + Math.random() * 0.4 });
      }
    }

    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      W = Math.max(1, rect.width);
      H = Math.max(1, rect.height);
      canvas.width = Math.floor(W * DPR);
      canvas.height = Math.floor(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      cx = W * 0.5;
      cy = H * (opts.minimal ? 0.5 : 0.52);
      scale = Math.min(W, H * 1.5) * 0.5;
    }

    function dot(x, y, r, col, a) {
      if (a <= 0.01) return;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${a})`;
      ctx.fill();
    }

    // Draw a basin of nested, elongated dotted ellipses around a focus.
    function drawBasin(att, time) {
      const fx = cx + Math.cos(att.ang) * att.dist * scale;
      const fy = cy + Math.sin(att.ang) * att.dist * scale;
      // orientation: long axis points back toward the core
      const phi = Math.atan2(cy - fy, cx - fx);
      const baseAlpha = dark ? 0.6 : 0.78;

      for (let r = 1; r <= att.rings; r++) {
        const k = r / att.rings;                  // 0..1 outward
        const rx = (0.045 + k * 0.34) * scale * att.elong;
        const ry = (0.045 + k * 0.34) * scale;
        const ringAlpha = (1 - k) * baseAlpha;
        const dots = Math.floor(26 + k * 60);
        const spin = time * att.spin + r * 0.14;

        for (let i = 0; i < dots; i++) {
          const th = (i / dots) * Math.PI * 2;
          // local ellipse point
          let ex = Math.cos(th) * rx;
          let ey = Math.sin(th) * ry;
          // rotate by phi (+ slow spin)
          const ca = Math.cos(phi + spin), sa = Math.sin(phi + spin);
          const px = fx + ex * ca - ey * sa;
          const py = fy + ex * sa + ey * ca;
          // density/brightness: brighter on the core-facing sweep
          const face = 0.5 + 0.5 * Math.cos(th - 0.6);
          const a = ringAlpha * (0.22 + 0.78 * face);
          const size = 0.85 + face * 0.95;
          dot(px, py, size, att.color, a);
        }
      }

      // focus node + halo
      const glow = ctx.createRadialGradient(fx, fy, 0, fx, fy, 26);
      glow.addColorStop(0, `rgba(${att.color[0]},${att.color[1]},${att.color[2]},0.5)`);
      glow.addColorStop(1, `rgba(${att.color[0]},${att.color[1]},${att.color[2]},0)`);
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(fx, fy, 26, 0, Math.PI * 2); ctx.fill();
      dot(fx, fy, 4.2, att.color, 0.95);
      dot(fx, fy, 1.6, [255, 255, 255], dark ? 0.9 : 0.85);

      return { fx, fy, phi };
    }

    // concentric warm rings around the center core
    function drawCore(time) {
      const rings = opts.minimal ? 5 : 7;
      for (let r = 1; r <= rings; r++) {
        const k = r / rings;
        const rx = (0.05 + k * 0.26) * scale * 1.7;
        const ry = (0.05 + k * 0.26) * scale * 0.92;
        const dots = Math.floor(40 + k * 70);
        const a = (1 - k) * (dark ? 0.34 : 0.42);
        const spin = -time * 0.04 + r * 0.2;
        for (let i = 0; i < dots; i++) {
          const th = (i / dots) * Math.PI * 2;
          let ex = Math.cos(th) * rx;
          let ey = Math.sin(th) * ry;
          const ca = Math.cos(spin), sa = Math.sin(spin);
          const px = cx + ex * ca - ey * sa;
          const py = cy + ex * sa + ey * ca;
          const col = dark ? [245, 170, 110] : [245, 158, 66];
          dot(px, py, 0.9, col, a);
        }
      }
      // warm central glow
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, scale * 0.3);
      g.addColorStop(0, "rgba(245,158,66,0.30)");
      g.addColorStop(0.4, "rgba(244,112,58,0.10)");
      g.addColorStop(1, "rgba(244,112,58,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, scale * 0.32, 0, Math.PI * 2); ctx.fill();
      dot(cx, cy, 3, [255, 220, 170], 0.95);
      dot(cx, cy, 1.3, [255, 255, 255], 0.9);
    }

    function drawComets(time) {
      comets.forEach((c) => {
        c.p += c.speed;
        if (c.p > 1) c.p -= 1;
        const fx = cx + Math.cos(c.a.ang) * c.a.dist * scale;
        const fy = cy + Math.sin(c.a.ang) * c.a.dist * scale;
        const phi = Math.atan2(cy - fy, cx - fx);
        const rx = (0.045 + c.ring * 0.34) * scale * c.a.elong;
        const ry = (0.045 + c.ring * 0.34) * scale;
        const trail = 16;
        for (let s = 0; s < trail; s++) {
          const th = (c.p - s * 0.012) * Math.PI * 2;
          let ex = Math.cos(th) * rx;
          let ey = Math.sin(th) * ry;
          const ca = Math.cos(phi + time * c.a.spin), sa = Math.sin(phi + time * c.a.spin);
          const px = fx + ex * ca - ey * sa;
          const py = fy + ex * sa + ey * ca;
          const a = (1 - s / trail) * 0.5;
          dot(px, py, (1 - s / trail) * 1.8 + 0.3, c.a.color, a);
        }
      });
    }

    function frame() {
      if (!running) return;
      t += 1;
      const time = t * 0.01;
      ctx.clearRect(0, 0, W, H);

      // subtle parallax follow
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      ctx.save();
      ctx.translate(mouse.x, mouse.y);

      drawCore(time);
      for (const att of ATTR) drawBasin(att, time);
      if (!prefersReduced) drawComets(time);

      ctx.restore();
      raf = requestAnimationFrame(frame);
    }

    function onMouse(e) {
      const rect = canvas.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      mouse.tx = nx * 22;
      mouse.ty = ny * 16;
    }

    // Pause when offscreen to save battery
    const vis = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          running = en.isIntersecting;
          if (running && !raf) { raf = requestAnimationFrame(frame); }
          if (!running) { cancelAnimationFrame(raf); raf = 0; }
        });
      },
      { threshold: 0 }
    );

    resize();
    seedComets();
    window.addEventListener("resize", debounce(() => { resize(); seedComets(); }, 150));
    if (!opts.minimal) window.addEventListener("mousemove", onMouse, { passive: true });
    vis.observe(canvas);

    if (prefersReduced) {
      // draw a single static frame
      const time = 8;
      ctx.clearRect(0, 0, W, H);
      drawCore(time);
      for (const att of ATTR) drawBasin(att, time);
    } else {
      raf = requestAnimationFrame(frame);
    }
  }

  function debounce(fn, ms) {
    let id;
    return (...a) => { clearTimeout(id); id = setTimeout(() => fn(...a), ms); };
  }

  /* ---------- Boot visualizations ---------- */
  const heroCanvas = document.getElementById("viz");
  if (heroCanvas) OrbitalField(heroCanvas, { dark: false });

  const miniCanvas = document.getElementById("vizMini");
  if (miniCanvas) OrbitalField(miniCanvas, { dark: true, minimal: true });
})();
