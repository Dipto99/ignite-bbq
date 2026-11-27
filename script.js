/* IGNITE BBQ — script.js
   Settings live in site-config.js and gallery-config.js. */
(function () {
  "use strict";

  const CONFIG = window.IGNITE_CONFIG || {};
  const GALLERY = Array.isArray(window.IGNITE_GALLERY) ? window.IGNITE_GALLERY : [];

  const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduceMotion = reduceMotionQuery.matches;

  // Rough "is this a low-power device" check, used to lighten effects.
  const lowPower =
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
    (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
    window.innerWidth < 700;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };

  /* ------------------------------------------------------------------
     1. APPLY SITE SETTINGS (contact details, event types)
     ------------------------------------------------------------------ */
  function applyConfig() {
    if (CONFIG.instagramUrl) {
      $$("[data-ig-link]").forEach((a) => (a.href = CONFIG.instagramUrl));
    }
    if (CONFIG.instagramHandle) {
      $$("[data-ig-text]").forEach((el) => (el.textContent = CONFIG.instagramHandle));
    }
    if (CONFIG.email) {
      $$("[data-email-link]").forEach((a) => (a.href = "mailto:" + CONFIG.email));
      $$("[data-email-text]").forEach((el) => (el.textContent = CONFIG.email));
    }

    const phone = (CONFIG.phone || "").trim();
    if (phone) {
      const tel = "tel:" + phone.replace(/[^\d+]/g, "");
      $$("[data-phone-link]").forEach((a) => (a.href = tel));
      $$("[data-phone-text]").forEach((el) => (el.textContent = phone));
      $$("[data-phone-only]").forEach((el) => (el.hidden = false));
    }

    const types = Array.isArray(CONFIG.eventTypes) ? CONFIG.eventTypes : null;
    if (types && types.length) {
      const list = $("#eventTypeList");
      if (list) {
        list.innerHTML = "";
        types.forEach((t, i) => {
          const li = document.createElement("li");
          li.innerHTML =
            '<span class="et-num"></span><span class="et-name"></span><span class="et-blurb"></span>';
          li.querySelector(".et-num").textContent = String(i + 1).padStart(2, "0");
          li.querySelector(".et-name").textContent = t.name || t;
          li.querySelector(".et-blurb").textContent = t.blurb || "";
          list.appendChild(li);
        });
      }
      const select = $("#bkType");
      if (select) {
        select.innerHTML = '<option value="">Choose one</option>';
        types.concat([{ name: "Something else" }]).forEach((t) => {
          const o = document.createElement("option");
          o.textContent = t.name || t;
          select.appendChild(o);
        });
      }
    }

    const year = $("#year");
    if (year) year.textContent = new Date().getFullYear();
  }

  /* ------------------------------------------------------------------
     2. INTRO ("Click to ignite" + burn transition, kept from v1)
     ------------------------------------------------------------------ */
  function runBurnTransition(startX, startY, revealAction) {
    const s = {
      duration: 2200,
      burnColor: "215, 67, 15",
      hotColor: "255, 145, 55",
      ashColor: "4, 2, 1",
    };
    let canvas = document.getElementById("burnCanvas");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "burnCanvas";
      document.body.appendChild(canvas);
    }
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const maxRadius = Math.hypot(width, height);
    canvas.classList.add("active");
    revealAction();
    const started = performance.now();

    function noise(angle, t) {
      return (
        Math.sin(angle * 3.5 + t * 0.0022) * 34 +
        Math.sin(angle * 7.8 + t * 0.0035) * 18 +
        Math.sin(angle * 14.2 + t * 0.0045) * 9
      );
    }
    function shape(radius, t) {
      ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const a = (Math.PI * 2 * i) / 160;
        const r = Math.max(0, radius + noise(a, t));
        const x = startX + Math.cos(a) * r;
        const y = startY + Math.sin(a) * r;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.closePath();
    }
    function frame(now) {
      const t = now - started;
      const p = Math.min(t / s.duration, 1);
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const radius = e * maxRadius;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = `rgba(${s.ashColor}, ${Math.max(0, 1 - p * 1.35)})`;
      ctx.fillRect(0, 0, width, height);
      ctx.lineWidth = 70;
      ctx.strokeStyle = `rgba(13, 7, 4, ${0.82 * (1 - p * 0.45)})`;
      shape(radius - 36, t);
      ctx.stroke();
      ctx.lineWidth = 48;
      ctx.strokeStyle = `rgba(${s.burnColor}, ${0.28 * (1 - p * 0.35)})`;
      shape(radius - 16, t);
      ctx.stroke();
      ctx.lineWidth = 20;
      ctx.strokeStyle = `rgba(${s.hotColor}, ${0.74 * (1 - p * 0.45)})`;
      shape(radius, t);
      ctx.stroke();
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      shape(radius - 48, t);
      ctx.fill();
      ctx.restore();
      if (p < 1) requestAnimationFrame(frame);
      else {
        ctx.clearRect(0, 0, width, height);
        canvas.classList.remove("active");
      }
    }
    requestAnimationFrame(frame);
  }

  function setupIntro() {
    const intro = $("#intro");
    if (!intro) return;
    const params = new URLSearchParams(location.search);
    let seen = false;
    try {
      seen = sessionStorage.getItem("igniteIntroSeen") === "true";
    } catch (e) {}

    if (seen || reduceMotion || params.get("skipIntro") === "true" || location.hash) {
      intro.remove();
      return;
    }

    document.body.classList.add("intro-open");
    intro.focus({ preventScroll: true });

    const close = (x, y, animate) => {
      try {
        sessionStorage.setItem("igniteIntroSeen", "true");
      } catch (e) {}
      const done = () => {
        intro.remove();
        document.body.classList.remove("intro-open");
      };
      if (animate) runBurnTransition(x, y, done);
      else done();
    };

    intro.addEventListener("click", (e) => {
      if (e.target.closest(".intro-skip")) return close(0, 0, false);
      close(e.clientX, e.clientY, true);
    });
    intro.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
        e.preventDefault();
        close(innerWidth / 2, innerHeight / 2, e.key !== "Escape");
      }
    });
  }

  /* ------------------------------------------------------------------
     3. HEADER + MOBILE NAV
     ------------------------------------------------------------------ */
  function setupNav() {
    const header = $("#siteHeader");
    const burger = $("#burgerBtn");
    const nav = $("#mainNav");

    const onScroll = () => header && header.classList.toggle("is-scrolled", scrollY > 40);
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const setOpen = (open) => {
      if (!burger || !nav) return;
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      nav.classList.toggle("is-open", open);
      document.body.classList.toggle("nav-open", open);
    };

    if (burger) burger.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
    if (nav) nav.addEventListener("click", (e) => e.target.closest("a") && setOpen(false));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav && nav.classList.contains("is-open")) {
        setOpen(false);
        burger.focus();
      }
    });
  }

  /* ------------------------------------------------------------------
     4. HERO RIB STAGE
     Scroll-driven, layered canvas scene. Smoke at the back, falling and
     tumbling pieces (wings, ribs, chillies, herbs, sauce) on two depth layers
     around the rack, salt, spice and embers, then flames at the end.
     Everything is a function of scroll position, so scrolling up reverses it.
     If a rendered frame sequence is set in site-config.js it plays instead.
     ------------------------------------------------------------------ */
  function setupRibStage() {
    const stage = $(".rib-stage");
    const canvas = $("#ribCanvas");
    if (!stage || !canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    const copies = $$(".stage-copy", stage);
    const bar = $("#stageProgress");

    const mobileStart = window.innerWidth < 760;
    const small = window.innerWidth < 900;
    const FRAME_RATIO = 525 / 1240;
    let rafId = 0;
    let visible = true;
    let lastT = 0;

    // ---- assets ------------------------------------------------------
    const P = "images/hero/pieces/";
    const sprites = {};
    ["wing-a", "wing-b", "wing-c", "rib-d", "rib-1", "rib-2", "rib-3", "rib-4", "rib-5",
     "chilli-a", "chilli-b", "rosemary", "drop-a", "drop-b", "drizzle"]
      .forEach((n) => (sprites[n] = loadImg(P + n + ".webp", n)));

    // The rack from your reference image: a whole rack and an exploded
    // rack (ribs, sauce, spice) that cross-fade as you scroll.
    const rackW = small ? 760 : 1240;
    const rackWhole = loadImg(`images/hero/rack-whole-${rackW}.webp`);
    const rackExploded = loadImg(`images/hero/rack-exploded-${rackW}.webp`);

    const blurred = {};
    function loadImg(src, key) {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (key && !lowPower) blurred[key] = makeBlurred(img, 5);
        kick();
      };
      img.src = src;
      return img;
    }
    // Pre-blurred copy for depth of field (made once, not every frame)
    function makeBlurred(img, r) {
      try {
        const c = document.createElement("canvas");
        c.width = img.naturalWidth + r * 4;
        c.height = img.naturalHeight + r * 4;
        const x = c.getContext("2d");
        if (!("filter" in x)) return null;
        x.filter = `blur(${r}px)`;
        x.drawImage(img, r * 2, r * 2);
        if (x.filter === "none") return null;
        return c;
      } catch (e) {
        return null;
      }
    }
    const ready = (img) => img && img.complete && img.naturalWidth > 0;

    // ---- the cast: pieces that fall and tumble with scroll ----------
    // x: horizontal position (0-1), y0: start height in screen heights,
    // z: depth (smaller = further away, slower, darker, blurred),
    // spin: rotation over the whole scroll, kind: base size group.
    const CAST = [
      { s: "wing-a",   x: 0.88, y0: 0.62,  z: 1.0,  rot: -0.5, spin: 1.4,  kind: "meat" },
      { s: "rib-1",    x: 0.1,  y0: 0.3,   z: 0.95, rot: 0.4,  spin: -1.2, kind: "meat" },
      { s: "chilli-a", x: 0.8,  y0: 0.26,  z: 0.85, rot: 0.6,  spin: 3.2,  kind: "chilli" },
      { s: "wing-b",   x: 0.3,  y0: -0.55, z: 0.7,  rot: 0.9,  spin: -1.8, kind: "meat" },
      { s: "rib-3",    x: 0.66, y0: -0.4,  z: 1.15, rot: -0.3, spin: 1.6,  kind: "meat" },
      { s: "chilli-b", x: 0.2,  y0: -0.2,  z: 1.05, rot: -0.8, spin: -3.6, kind: "chilli" },
      { s: "rosemary", x: 0.55, y0: -0.75, z: 0.8,  rot: 0.2,  spin: 1.0,  kind: "herb" },
      { s: "wing-c",   x: 0.9,  y0: -0.95, z: 0.75, rot: 0.3,  spin: 2.1,  kind: "meat" },
      { s: "rib-d",    x: 0.08, y0: -1.15, z: 1.25, rot: 0.5,  spin: -1.5, kind: "meat" },
      { s: "drop-b",   x: 0.42, y0: -0.3,  z: 0.9,  rot: 0,    spin: 0.6,  kind: "drop" },
      { s: "rib-4",    x: 0.38, y0: -1.5,  z: 0.6,  rot: -0.6, spin: 1.3,  kind: "meat" },
      { s: "chilli-a", x: 0.6,  y0: -1.3,  z: 0.65, rot: 2.2,  spin: -2.6, kind: "chilli" },
      { s: "rib-5",    x: 0.75, y0: -1.75, z: 1.0,  rot: 0.8,  spin: -1.1, kind: "meat" },
      { s: "drizzle",  x: 0.25, y0: -1.6,  z: 1.1,  rot: -0.4, spin: 0.8,  kind: "drizzle" },
      { s: "rib-2",    x: 0.18, y0: -2.0,  z: 0.85, rot: 0.2,  spin: 1.7,  kind: "meat" },
      { s: "drop-a",   x: 0.82, y0: -2.1,  z: 1.2,  rot: 0,    spin: 0.5,  kind: "drop" },
    ];
    // a second, mirrored wave keeps the scene full on larger screens
    const WAVE2 = CAST.filter((c, i) => i % 2 === 0).map((c, i) => ({
      ...c, x: 1 - c.x + (i % 2 ? 0.05 : -0.05), y0: c.y0 - 1.05, z: clamp(c.z * (i % 2 ? 0.8 : 1.1), 0.55, 1.3), spin: -c.spin, rot: c.rot + 1.3,
    }));
    // On phones the rack spans the full width, so pieces that would start on
    // top of it are moved into the clear space above and beside it, and a few
    // phone-only accents keep the screen full.
    const PHONE_MOVES = { 1: { x: 0.72, y0: 0.13, z: 0.62 } };
    const PHONE_EXTRA = [
      { s: "rosemary", x: 0.24, y0: 0.14, z: 0.7,  rot: 1.2, spin: -1.1, kind: "herb" },
      { s: "drop-b",   x: 0.2,  y0: 0.5,  z: 0.95, rot: 0,   spin: 0.6,  kind: "drop" },
      { s: "chilli-b", x: 0.88, y0: 0.45, z: 0.85, rot: 2.4, spin: 2.2,  kind: "chilli" },
    ];
    const base = mobileStart ? CAST.map((c, i) => ({ ...c, ...(PHONE_MOVES[i] || {}) })) : CAST;
    const cast = (lowPower ? base.filter((c, i) => i % 3 !== 2)
      : mobileStart ? base : base.concat(WAVE2))
      .concat(mobileStart ? PHONE_EXTRA : [])
      .slice()
      .sort((a, b) => a.z - b.z);
    const SIZE = { meat: 0.3, chilli: 0.17, herb: 0.2, drop: 0.07, drizzle: 0.2 };

    // ---- particles ---------------------------------------------------
    const rand = mulberry32(26);
    const emberSprite = makeEmberSprite();
    const smokeSprite = makeSmokeSprite();
    const N_EMB = lowPower ? 18 : 36;
    const N_SALT = lowPower ? 22 : 46;
    const embers = Array.from({ length: N_EMB }, () => ({ x: rand(), y: rand(), v: 0.4 + rand() * 0.9, r: 2 + rand() * 4, f: rand() * 6.28 }));
    const salt = Array.from({ length: N_SALT }, () => ({
      x: rand(), y0: rand() * 2.4 - 1.4, z: 0.5 + rand() * 0.9, r: 1 + rand() * 2.2,
      spice: rand() < 0.35, rot: rand() * 6.28,
    }));
    const smokes = Array.from({ length: lowPower ? 4 : 7 }, () => ({ x: rand(), y: 0.2 + rand() * 0.9, s: 0.35 + rand() * 0.35, d: rand() * 6.28, z: 0.3 + rand() * 0.4 }));

    // ---- layout + scroll (measured once, not every frame) ------------
    let W = 0, H = 0, dpr = 1, stageTop = 0, stageRange = 1, mobile = false;
    function measure() {
      const r = stage.getBoundingClientRect();
      stageTop = r.top + window.scrollY;
      stageRange = Math.max(1, stage.offsetHeight - (canvas.clientHeight || window.innerHeight));
    }
    function resize() {
      const nd = Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : mobileStart ? 1.5 : 2);
      const nw = canvas.clientWidth, nh = canvas.clientHeight;
      // Phones fire "resize" when the address bar slides in and out. The
      // stage uses a fixed (svh) height, so skip the rebuild when nothing
      // actually changed: rebuilding clears the canvas and causes a flash.
      if (nw !== W || nh !== H || nd !== dpr) {
        dpr = nd;
        W = nw;
        H = nh;
        mobile = W < 760;
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.imageSmoothingQuality = "high";
      }
      measure();
      kick();
    }
    let target = 0, current = 0, firstFrame = true;
    const readTarget = () => (reduceMotion ? 0 : clamp((window.scrollY - stageTop) / stageRange));

    // ---- copy phases -------------------------------------------------
    const phaseRanges = [[0, 0.2], [0.34, 0.68], [0.8, 1.01]];
    let activePhase = 0;
    function updateCopy(p) {
      let idx = -1;
      phaseRanges.forEach((r, i) => p >= r[0] && p < r[1] && (idx = i));
      if (idx === activePhase) return;
      activePhase = idx;
      copies.forEach((c) => {
        const on = Number(c.dataset.phase) === idx;
        c.classList.toggle("is-active", on);
        c.setAttribute("aria-hidden", on ? "false" : "true");
        $$("a, button", c).forEach((el) => (on ? el.removeAttribute("tabindex") : el.setAttribute("tabindex", "-1")));
      });
    }

    // ---- draw ----------------------------------------------------------
    function draw(t) {
      const p = current;
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      // the rack explodes early in the scroll and stays exploded to the end
      const ex = smooth(0.14, 0.42, p);
      const fire = smooth(0.62, 0.95, p);
      const unit = mobile ? Math.min(W * 1.25, H * 0.62) : Math.min(H, W * 0.62);

      // Glow + smoke are soft, so they're drawn on a quarter-size canvas
      // and scaled up: same look, a fraction of the work per frame.
      drawBackdrop(t, p, ex, fire);
      // smoke off the rack rides on the soft backdrop layer: it rises from
      // behind the meat and adds no extra full-screen work
      if (rackG) drawRackSmoke(bctx, bg.width / W, t, rackG);
      ctx.drawImage(bg, 0, 0, W, H);

      drawCast(t, p, unit, false);
      drawSalt(p, unit, false);
      drawRack(t, p, ex, fire);
      drawCast(t, p, unit, true);

      drawFire(t, fire);
      drawSalt(p, unit, true);
      drawEmbers(t, 0.35 + ex * 0.3 + fire * 0.6);
      if (bar) bar.style.transform = `scaleX(${p})`;
    }

    // The rack floats in the middle of the scene: whole, then exploded into
    // ribs and sauce mid-scroll, then whole again over the fire.
    let rackG = null; // last drawn rack position, used by the smoke layer
    function drawRack(t, p, ex, fire) {
      const img = ready(rackWhole) ? rackWhole : ready(rackExploded) ? rackExploded : null;
      if (!img) return;
      const ar = img.naturalHeight / img.naturalWidth;
      const baseW = mobile ? W * 1.12 : Math.min(W * 0.62, H * 1.3);
      const rw = baseW * (1 + ex * (mobile ? 0.08 : 0.32));
      const rh = rw * ar;
      const bob = reduceMotion ? 0 : Math.sin(t * 0.0011) * H * 0.006;
      const cx = W * (mobile ? 0.5 : 0.5 + (1 - ex) * 0.02 * (1 - fire));
      const cy = H * (mobile ? 0.34 : 0.4) - fire * H * 0.04 + bob;
      const rot = (-0.04 + p * 0.05) * (1 - ex * 0.6);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      if (ready(rackWhole) && ex < 0.995) {
        ctx.globalAlpha = 1 - ex;
        ctx.drawImage(rackWhole, -rw / 2, -rh / 2, rw, rh);
      }
      if (ready(rackExploded) && ex > 0.005) {
        ctx.globalAlpha = ex;
        ctx.drawImage(rackExploded, -rw / 2, -rh / 2, rw, rh);
      }
      ctx.restore();
      ctx.globalAlpha = 1;
      rackG = { cx, cy, rw, rh, rot, amount: 1 - ex * 0.45 };
    }


    // ---- smoke rising off the rack ------------------------------------
    // Soft, wispy puffs (a noise texture made once) rise from the top of the
    // rack, swell, curl sideways and fade, like heat coming off fresh meat.
    // Each puff's state is worked out from time alone, so nothing builds up
    // and it costs a couple of dozen image draws per frame.
    let wispSprite = null;
    function makeWispSprite() {
      const S = 128, c = document.createElement("canvas");
      c.width = c.height = S;
      const x = c.getContext("2d"), img = x.createImageData(S, S), d = img.data;
      const r = mulberry32(41), tab = new Float32Array(32 * 32);
      for (let i = 0; i < tab.length; i++) tab[i] = r();
      const n2 = (u, v) => {
        const xi = Math.floor(u), yi = Math.floor(v);
        let fx = u - xi, fy = v - yi;
        fx = fx * fx * (3 - 2 * fx);
        fy = fy * fy * (3 - 2 * fy);
        const a = tab[(yi & 31) * 32 + (xi & 31)], b = tab[(yi & 31) * 32 + ((xi + 1) & 31)];
        const cc = tab[((yi + 1) & 31) * 32 + (xi & 31)], dd = tab[((yi + 1) & 31) * 32 + ((xi + 1) & 31)];
        return a + (b - a) * fx + (cc - a + (a - b + dd - cc) * fx) * fy;
      };
      for (let y = 0; y < S; y++) {
        for (let xx = 0; xx < S; xx++) {
          const u = xx / S, v = y / S;
          const dx = (u - 0.5) * 2, dy = (v - 0.5) * 2;
          const rr = Math.sqrt(dx * dx * 2.2 + dy * dy * 0.7);
          const fall = Math.max(0, 1 - rr);
          const w = n2(u * 4 + 3, v * 4) - 0.5;
          const f = n2(u * 5 + w * 2.5, v * 5) * 0.55 + n2(u * 11 + 7, v * 11 + w * 3) * 0.3 + n2(u * 23, v * 23) * 0.15;
          const a = fall * fall * (0.35 + 0.65 * f * f) * 0.85;
          const o = (y * S + xx) * 4;
          d[o] = 226; d[o + 1] = 216; d[o + 2] = 206;
          d[o + 3] = Math.min(255, a * 255);
        }
      }
      x.putImageData(img, 0, 0);
      return c;
    }
    const N_WISP = lowPower ? 14 : 26;
    const wisps = Array.from({ length: N_WISP }, (_, i) => ({
      x0: -0.36 + (i / N_WISP) * 0.72 + (rand() - 0.5) * 0.05, // along the rack (share of its width)
      ph: rand(), sp: 0.11 + rand() * 0.07, sway: 0.5 + rand() * 0.8, sz: 0.7 + rand() * 0.6,
      rot: rand() * 6.28, spin: (rand() - 0.5) * 1.4, f: rand() * 6.28,
    }));
    function drawRackSmoke(c, q, t, g) {
      if (g.amount < 0.02) return;
      if (!wispSprite) wispSprite = makeWispSprite();
      const { cx, cy, rw, rh, rot, amount } = g;
      const secs = reduceMotion ? 4 : t * 0.001;
      const rise = rh * 0.8;
      c.save();
      c.setTransform(q, 0, 0, q, cx * q, cy * q);
      c.rotate(rot);
      for (const w of wisps) {
        const age = (secs * w.sp + w.ph) % 1; // 0 = just left the meat, 1 = gone
        const a = amount * 0.6 * Math.sin(Math.PI * Math.pow(age, 0.4)) * (1 - age * 0.5);
        if (a < 0.01) continue;
        // rise, then curl sideways and drift with a light breeze
        const x = w.x0 * rw + Math.sin(age * 4.2 + w.f) * rw * 0.025 * w.sway * age + age * age * rw * 0.06;
        const y = rh * (0.02 - ((w.x0 + 0.38) / 0.76) * 0.2) - age * rise;
        const s = rw * 0.12 * w.sz * (0.35 + age * 1.5);
        c.save();
        c.translate(x, y);
        c.rotate(w.rot + age * w.spin);
        c.scale(1, 1.6 + age * 0.4);
        c.globalAlpha = a;
        c.drawImage(wispSprite, -s / 2, -s / 2, s, s);
        c.restore();
      }
      c.restore();
      c.globalAlpha = 1;
    }

    function drawCast(t, p, unit, near) {
      // Total fall over the scroll: closer pieces travel further (parallax).
      const FALL = 2.9;
      for (let i = 0; i < cast.length; i++) {
        const c = cast[i];
        if (near !== c.z >= 1) continue;
        const img = sprites[c.s];
        if (!ready(img)) continue;
        const depth = 0.55 + c.z * 0.45;
        const y = (c.y0 + p * FALL * depth) * H + (reduceMotion ? 0 : Math.sin(t * 0.0009 + i) * 8 * c.z);
        const size = SIZE[c.kind] * unit * c.z;
        const scale = size / Math.max(img.naturalWidth, img.naturalHeight);
        const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
        if (y < -h || y > H + h) continue;
        const x = (mobile ? 0.5 + (c.x - 0.5) * 0.92 : c.x) * W;
        const ang = c.rot + p * c.spin * Math.PI + (reduceMotion ? 0 : Math.sin(t * 0.0006 + i * 1.7) * 0.06);
        const far = c.z < 0.8, veryNear = c.z > 1.18;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        ctx.globalAlpha = far ? 0.55 + c.z * 0.3 : 1;
        const b = (far || veryNear) && blurred[c.s];
        if (b) {
          const k = scale;
          ctx.drawImage(b, -w / 2 - 10 * k, -h / 2 - 10 * k, b.width * k, b.height * k);
        } else {
          ctx.drawImage(img, -w / 2, -h / 2, w, h);
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    function drawSalt(p, unit, near) {
      for (const s of salt) {
        if (near !== s.z > 1) continue;
        const y = ((s.y0 + p * 1.6 * s.z) % 1.4 + 1.4) % 1.4 - 0.2;
        const x = s.x * W, yy = y * H, r = s.r * s.z * (unit / 700) * 2;
        ctx.save();
        ctx.translate(x, yy);
        ctx.rotate(s.rot + p * 4);
        ctx.globalAlpha = 0.5 + s.z * 0.35;
        ctx.fillStyle = s.spice ? "#c2410c" : "#f3ece4";
        if (s.spice) ctx.fillRect(-r * 1.4, -r * 0.6, r * 2.8, r * 1.2);
        else {
          ctx.beginPath();
          ctx.moveTo(0, -r); ctx.lineTo(r, 0); ctx.lineTo(0, r); ctx.lineTo(-r, 0);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    // Fire: a real-time flame field. Layered, domain-warped noise is
    // evaluated on a small buffer (about 1/5 of the screen, bottom half
    // only), coloured through a black-body palette (deep red, orange,
    // gold, pale yellow) and scaled up with smoothing, so it reads as
    // rolling, out-of-focus flame rather than drawn shapes. Phones and
    // low-power devices use a smaller buffer refreshed at ~30fps.
    const fc = document.createElement("canvas");
    const fctx = fc.getContext("2d");
    const NOISE = 128;
    const noiseTab = (() => {
      const r = mulberry32(91), a = new Float32Array(NOISE * NOISE);
      for (let i = 0; i < a.length; i++) a[i] = r();
      return a;
    })();
    function vnoise(x, y) {
      const xi = Math.floor(x), yi = Math.floor(y);
      let fx = x - xi, fy = y - yi;
      fx = fx * fx * (3 - 2 * fx);
      fy = fy * fy * (3 - 2 * fy);
      const x0 = xi & (NOISE - 1), y0 = yi & (NOISE - 1);
      const x1 = (x0 + 1) & (NOISE - 1), y1 = (y0 + 1) & (NOISE - 1);
      const a = noiseTab[y0 * NOISE + x0], b = noiseTab[y0 * NOISE + x1];
      const c = noiseTab[y1 * NOISE + x0], d = noiseTab[y1 * NOISE + x1];
      return a + (b - a) * fx + (c - a + (a - b + d - c) * fx) * fy;
    }
    const firePal = (() => {
      const stops = [
        [0.0, 0, 0, 0], [0.2, 30, 3, 0], [0.4, 120, 20, 2], [0.58, 210, 66, 8],
        [0.75, 250, 132, 30], [0.9, 255, 196, 96], [1.0, 255, 236, 190],
      ];
      const lut = new Uint8ClampedArray(256 * 3);
      for (let i = 0; i < 256; i++) {
        const v = i / 255;
        let k = 1;
        while (k < stops.length - 1 && stops[k][0] < v) k++;
        const s0 = stops[k - 1], s1 = stops[k], f = (v - s0[0]) / (s1[0] - s0[0] || 1);
        for (let c = 0; c < 3; c++) lut[i * 3 + c] = s0[c + 1] + (s1[c + 1] - s0[c + 1]) * f;
      }
      return lut;
    })();
    let fireImg = null, fireLast = -1e9, colGain = new Float32Array(0), topFade = new Float32Array(0);
    function renderFireField(t, fire, fw, fh) {
      if (!fireImg || fireImg.width !== fw || fireImg.height !== fh) fireImg = fctx.createImageData(fw, fh);
      const d = fireImg.data;
      if (colGain.length !== fw) {
        colGain = new Float32Array(fw);
        for (let x = 0; x < fw; x++) {
          const c = Math.abs(x / (fw - 1) - 0.5) * 2; // 0 centre, 1 edges
          colGain[x] = 0.62 + 0.38 * Math.min(1, c * 1.4);
        }
      }
      if (topFade.length !== fh) {
        topFade = new Float32Array(fh);
        for (let y = 0; y < fh; y++) {
          const u = Math.min(1, y / (fh * 0.45)); // fades to nothing at the buffer top
          topFade[y] = u * u * (3 - 2 * u);
        }
      }
      const tt = reduceMotion ? 0 : t * 0.001;
      const reach = 0.42 + 0.38 * fire; // share of the buffer the flames climb
      const sx = 11 / fw, sy = 3.2 / fh; // tall noise cells so tongues stretch upward
      for (let y = 0; y < fh; y++) {
        const fall = (fh - 1 - y) / fh / reach; // 0 at the bottom edge
        const ny = y * sy;
        let o = y * fw * 4;
        for (let x = 0; x < fw; x++, o += 4) {
          if (fall > 1.2) { d[o] = d[o + 1] = d[o + 2] = 0; d[o + 3] = 255; continue; }
          const nx = x * sx;
          // domain warp makes the tongues curl and lick upward
          const wx = vnoise(nx * 0.8 + 13.1, ny * 0.8 + tt * 0.9) - 0.5;
          const n1 = vnoise(nx + wx * 1.6, ny + tt * 1.7);
          const n2 = vnoise(nx * 2.3 + 40 + wx, ny * 2.3 + tt * 3.1);
          let heat = (n1 * 0.68 + n2 * 0.32) * 1.5 - fall * 1.1 + 0.04;
          heat = heat < 0 ? 0 : heat > 1 ? 1 : heat;
          // calmer behind the centred headline and buttons, fuller at the sides
          const pi = ((heat * fire * colGain[x] * topFade[y]) * 255) | 0;
          d[o] = firePal[pi * 3];
          d[o + 1] = firePal[pi * 3 + 1];
          d[o + 2] = firePal[pi * 3 + 2];
          d[o + 3] = 255;
        }
      }
      fctx.putImageData(fireImg, 0, 0);
    }
    function drawFire(t, fire) {
      if (fire < 0.01) return;
      const div = mobile || lowPower ? 7 : 5;
      const fw = Math.max(60, Math.round(W / div)), fh = Math.max(40, Math.round(H * 0.5 / div));
      if (fc.width !== fw || fc.height !== fh) {
        fc.width = fw;
        fc.height = fh;
        fireLast = -1e9;
      }
      const minGap = mobile || lowPower ? 32 : 0;
      if (t - fireLast >= minGap) {
        renderFireField(t, fire, fw, fh);
        fireLast = t;
      }
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(fc, 0, H * 0.5, W, H * 0.5);
      ctx.restore();
    }

    function drawEmbers(t, heat) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const n = Math.round(embers.length * clamp(heat, 0.3, 1));
      const rise = reduceMotion ? 0 : t * 0.00005;
      for (let i = 0; i < n; i++) {
        const e = embers[i];
        const y = 1 - (((e.y + rise * e.v + current * 0.6 * e.v) % 1) + 1) % 1;
        const x = e.x + Math.sin(t * 0.0008 + e.f) * 0.01;
        const r = e.r * (0.8 + heat * 0.6);
        ctx.globalAlpha = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 0.008 + e.f));
        ctx.drawImage(emberSprite, x * W - r, y * H - r, r * 2, r * 2);
      }
      ctx.restore();
    }

    const bg = document.createElement("canvas");
    const bctx = bg.getContext("2d");
    function drawBackdrop(t, p, ex, fire) {
      const bw = Math.max(64, Math.round(W / 4)), bh = Math.max(64, Math.round(H / 4));
      if (bg.width !== bw || bg.height !== bh) {
        bg.width = bw;
        bg.height = bh;
      }
      bctx.globalAlpha = 1;
      bctx.fillStyle = "#000";
      bctx.fillRect(0, 0, bw, bh);
      const gl = bctx.createRadialGradient(bw / 2, bh * (0.45 + fire * 0.3), 0, bw / 2, bh * 0.6, Math.max(bw, bh) * 0.75);
      gl.addColorStop(0, `rgba(170, 60, 14, ${0.14 + ex * 0.1 + fire * 0.22})`);
      gl.addColorStop(1, "rgba(0,0,0,0)");
      bctx.fillStyle = gl;
      bctx.fillRect(0, 0, bw, bh);
      drawSmoke(bctx, bw, bh, t, p, 0.3 + ex * 0.25 + fire * 0.25);
    }

    function drawSmoke(ctx, W, H, t, p, amount) {
      ctx.save();
      ctx.globalAlpha = amount * 0.55;
      for (const s of smokes) {
        // smoke sits behind everything and drifts slowly: deepest parallax layer
        const y = ((s.y - p * 0.5 * s.z - t * 0.000012) % 1.5 + 1.5) % 1.5 - 0.3;
        const sz = s.s * Math.max(W, H);
        ctx.drawImage(smokeSprite, (s.x + Math.sin(t * 0.0002 + s.d) * 0.05) * W - sz / 2, y * H - sz / 2, sz, sz);
      }
      ctx.restore();
    }

    // ---- render loop ------------------------------------------------
    function loop(now) {
      rafId = 0;
      const dt = Math.min(64, now - (lastT || now));
      lastT = now;
      target = readTarget();
      if (firstFrame) {
        current = target;
        firstFrame = false;
      }
      // frame-rate independent easing: smooth on 60Hz and 120Hz screens
      const k = 1 - Math.exp(-dt / (lowPower ? 70 : 110));
      current += (target - current) * k;
      if (Math.abs(target - current) < 0.0004) current = target;
      updateCopy(current);
      draw(now);
      // a kick() during draw may already have queued the next frame: never
      // queue a second one, or render loops would stack up
      if (!rafId && visible && !document.hidden && !reduceMotion) rafId = requestAnimationFrame(loop);
    }
    function kick() {
      if (!rafId) rafId = requestAnimationFrame(loop);
    }

    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible) {
        lastT = 0;
        kick();
      }
    }, { rootMargin: "100px" }).observe(stage);
    addEventListener("scroll", kick, { passive: true });
    let rt;
    addEventListener("resize", () => {
      clearTimeout(rt);
      rt = setTimeout(resize, 120);
    });
    addEventListener("load", measure);
    document.addEventListener("visibilitychange", () => {
      lastT = 0;
      kick();
    });
    if (reduceMotionQuery.addEventListener) {
      reduceMotionQuery.addEventListener("change", (e) => {
        reduceMotion = e.matches;
        document.documentElement.classList.toggle("reduce-motion", reduceMotion);
        resize();
      });
    }
    resize();
  }

  function makeEmberSprite() {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255, 214, 140, 1)");
    g.addColorStop(0.18, "rgba(255, 140, 40, 0.8)");
    g.addColorStop(0.5, "rgba(255, 80, 10, 0.18)");
    g.addColorStop(1, "rgba(255, 60, 0, 0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return c;
  }

  function makeSmokeSprite() {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const x = c.getContext("2d");
    const r = mulberry32(7);
    for (let i = 0; i < 16; i++) {
      const px = 128 + (r() - 0.5) * 90;
      const py = 128 + (r() - 0.5) * 90;
      const rad = 40 + r() * 60;
      const g = x.createRadialGradient(px, py, 0, px, py, rad);
      g.addColorStop(0, "rgba(170,150,135,0.10)");
      g.addColorStop(1, "rgba(170,150,135,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, 256, 256);
    }
    return c;
  }

  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ------------------------------------------------------------------
     5. SCROLL REVEALS
     ------------------------------------------------------------------ */
  function setupReveals() {
    const els = $$(".reveal");
    if (reduceMotion || !("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("is-visible");
            io.unobserve(en.target);
          }
        });
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.12 }
    );
    els.forEach((el) => io.observe(el));
  }

  /* ------------------------------------------------------------------
     6. SIGNATURE SHOWCASE (tabs: hover, click, arrow keys)
     ------------------------------------------------------------------ */
  function setupSignature() {
    const tabs = $$(".sig-item");
    const imgs = $$(".sig-img");
    if (!tabs.length) return;
    const select = (i, focus) => {
      tabs.forEach((t, k) => {
        const on = k === i;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        if (on && focus) t.focus();
      });
      imgs.forEach((im, k) => im.classList.toggle("is-active", k === i));
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(i));
      t.addEventListener("mouseenter", () => matchMedia("(hover: hover)").matches && select(i));
      t.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowRight") {
          e.preventDefault();
          select((i + 1) % tabs.length, true);
        } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
          e.preventDefault();
          select((i - 1 + tabs.length) % tabs.length, true);
        }
      });
    });
  }

  /* ------------------------------------------------------------------
     7. BOOKING FORM
     Sends to the Netlify function /.netlify/functions/book-event.
     Success is only shown when the server confirms it saved the inquiry.
     ------------------------------------------------------------------ */
  function setupBookingForm() {
    const form = $("#bookingForm");
    if (!form) return;
    const status = $("#bookStatus");
    const submit = $("#bookSubmit");
    const label = submit && $(".btn-label", submit);

    const dateInput = $("#bkDate");
    if (dateInput) dateInput.min = new Date().toISOString().slice(0, 10);

    const rules = {
      bkName: (v) => (v.trim().length >= 2 ? "" : "Please enter your name."),
      bkEmail: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Please enter a valid email address."),
      bkPhone: (v) => (v.replace(/\D/g, "").length >= 7 ? "" : "Please enter a phone number we can reach you on."),
      bkType: (v) => (v ? "" : "Please choose an event type."),
      bkDate: (v) => {
        if (!v) return "Please choose the event date.";
        const today = new Date().toISOString().slice(0, 10);
        return v < today ? "That date has already passed." : "";
      },
      bkGuests: (v) => {
        const n = Number(v);
        return Number.isInteger(n) && n >= 1 ? "" : "Please enter an estimated number of guests.";
      },
      bkLocation: (v) => (v.trim().length >= 2 ? "" : "Please tell us where the event is."),
    };

    const validateField = (id) => {
      const el = document.getElementById(id);
      const msg = rules[id](el.value);
      const err = document.getElementById(id + "-err");
      el.setAttribute("aria-invalid", msg ? "true" : "false");
      el.closest(".field").classList.toggle("has-error", !!msg);
      if (err) err.textContent = msg;
      return !msg;
    };

    Object.keys(rules).forEach((id) => {
      const el = document.getElementById(id);
      el.addEventListener("blur", () => el.value && validateField(id));
      el.addEventListener("input", () => el.getAttribute("aria-invalid") === "true" && validateField(id));
    });

    const setStatus = (type, html) => {
      status.className = "form-status field--full is-" + type;
      status.innerHTML = html;
    };

    const setLoading = (on) => {
      submit.disabled = on;
      submit.classList.toggle("is-loading", on);
      if (label) label.textContent = on ? "Sending…" : "Send Booking Inquiry";
      form.setAttribute("aria-busy", String(on));
    };

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const ids = Object.keys(rules);
      const results = ids.map(validateField);
      const firstBad = ids[results.indexOf(false)];
      if (firstBad) {
        setStatus("error", "Please fix the highlighted fields.");
        document.getElementById(firstBad).focus();
        return;
      }

      const data = Object.fromEntries(new FormData(form).entries());
      setLoading(true);
      setStatus("pending", "Sending your inquiry…");

      try {
        const res = await fetch("/.netlify/functions/book-event", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        let body = {};
        try {
          body = await res.json();
        } catch (err) {
          throw new Error("no-backend");
        }
        if (!res.ok || !body.ok) {
          throw new Error(body.error || "server");
        }
        form.reset();
        $$(".field", form).forEach((f) => f.classList.remove("has-error"));
        setStatus(
          "success",
          "<strong>Inquiry received. Thank you!</strong> We'll get back to you at " +
            escapeHtml(data.email) +
            " soon." +
            (body.reference ? " Your reference: <strong>" + escapeHtml(body.reference) + "</strong>." : "")
        );
        status.focus();
      } catch (err) {
        const email = CONFIG.bookingEmail || CONFIG.email || "ignitebbq.sf@gmail.com";
        const mailto =
          "mailto:" +
          email +
          "?subject=" +
          encodeURIComponent("Event booking inquiry: " + (data.eventType || "")) +
          "&body=" +
          encodeURIComponent(
            [
              "Name: " + data.name,
              "Email: " + data.email,
              "Phone: " + data.phone,
              "Event type: " + data.eventType,
              "Event date: " + data.eventDate,
              "Location: " + data.location,
              "Estimated guests: " + data.guestCount,
              "",
              data.details || "",
            ].join("\n")
          );
        const reason =
          err.message && !["no-backend", "server", "Failed to fetch"].includes(err.message)
            ? escapeHtml(err.message)
            : "We couldn't send your inquiry right now.";
        setStatus(
          "error",
          reason +
            ' Your details are still in the form. You can try again, or <a href="' +
            mailto +
            '">send them to us by email</a> instead.'
        );
        status.focus();
      } finally {
        setLoading(false);
      }
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  /* ------------------------------------------------------------------
     8. CURATED GALLERY + LIGHTBOX
     ------------------------------------------------------------------ */
  function setupGallery() {
    const grid = $("#galleryGrid");
    if (!grid || !GALLERY.length) return;
    const igProfile = CONFIG.instagramUrl || "https://www.instagram.com/ignitebbq.26/";
    const items = GALLERY.filter((g) => g && g.src);

    grid.innerHTML = "";
    items.forEach((item, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const tall = item.width && item.height && item.height > item.width * 1.15;
      btn.className = "g-item reveal reveal--image" + (item.featured ? " is-featured" : tall ? " is-tall" : "");
      btn.style.setProperty("--d", (i % 3) * 90 + "ms");
      btn.setAttribute("aria-label", "Open photo: " + (item.caption || item.alt || "gallery image"));

      const img = document.createElement("img");
      img.src = item.src;
      if (item.srcset) {
        img.srcset = item.srcset;
        img.sizes = item.featured ? "(max-width: 700px) 100vw, 66vw" : "(max-width: 700px) 100vw, 33vw";
      }
      if (item.width && item.height) {
        img.width = item.width;
        img.height = item.height;
      }
      img.alt = item.alt || "";
      img.loading = "lazy";
      img.decoding = "async";
      btn.appendChild(img);

      if (item.caption) {
        const cap = document.createElement("span");
        cap.className = "g-cap";
        cap.textContent = item.caption;
        btn.appendChild(cap);
      }
      btn.addEventListener("click", () => openLightbox(i, btn));
      grid.appendChild(btn);
    });
    setupReveals();

    // ---- lightbox ----
    const lb = $("#lightbox");
    const lbImg = $("#lbImg");
    const lbCap = $("#lbCaption");
    const lbLink = $("#lbLink");
    const lbCount = $("#lbCount");
    let current = 0;
    let opener = null;

    function show(i) {
      current = (i + items.length) % items.length;
      const it = items[current];
      lbImg.src = it.src;
      lbImg.alt = it.alt || "";
      lbCap.textContent = it.caption || "";
      lbLink.href = it.instagram || igProfile;
      lbLink.textContent = it.instagram ? "View this post on Instagram →" : "See more on Instagram →";
      lbCount.textContent = current + 1 + " / " + items.length;
    }
    function openLightbox(i, from) {
      opener = from;
      show(i);
      lb.hidden = false;
      document.body.classList.add("lb-open");
      requestAnimationFrame(() => lb.classList.add("is-open"));
      $("#lbClose").focus();
    }
    function close() {
      lb.classList.remove("is-open");
      document.body.classList.remove("lb-open");
      setTimeout(() => (lb.hidden = true), reduceMotion ? 0 : 250);
      if (opener) opener.focus();
    }
    $("#lbClose").addEventListener("click", close);
    $("#lbPrev").addEventListener("click", () => show(current - 1));
    $("#lbNext").addEventListener("click", () => show(current + 1));
    lb.addEventListener("click", (e) => e.target === lb && close());
    document.addEventListener("keydown", (e) => {
      if (lb.hidden) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") show(current + 1);
      else if (e.key === "ArrowLeft") show(current - 1);
      else if (e.key === "Tab") {
        // keep focus inside the dialog
        const f = $$("button, a[href]", lb);
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
    // swipe
    let sx = 0, sy = 0;
    lb.addEventListener("touchstart", (e) => {
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
    }, { passive: true });
    lb.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(current + (dx < 0 ? 1 : -1));
      else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) close();
    }, { passive: true });
  }

  /* ------------------------------------------------------------------
     9. MOBILE FLOATING CONTACT BUTTON
     ------------------------------------------------------------------ */
  function setupFab() {
    const btn = $("#fabBtn");
    const menu = $("#fabMenu");
    const fab = $("#fab");
    if (!btn || !menu) return;
    const set = (open) => {
      btn.setAttribute("aria-expanded", String(open));
      menu.hidden = !open;
      fab.classList.toggle("is-open", open);
    };
    btn.addEventListener("click", () => set(menu.hidden));
    menu.addEventListener("click", (e) => e.target.closest("a") && set(false));
    document.addEventListener("click", (e) => !fab.contains(e.target) && set(false));
    document.addEventListener("keydown", (e) => e.key === "Escape" && !menu.hidden && (set(false), btn.focus()));

    // Hide the button while the contact or booking form is on screen
    const targets = ["#contact", "#bookingForm"].map((s) => $(s)).filter(Boolean);
    const onScreen = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => (en.isIntersecting ? onScreen.add(en.target) : onScreen.delete(en.target)));
      fab.classList.toggle("is-hidden", onScreen.size > 0 || scrollY < innerHeight * 0.6);
    });
    targets.forEach((t) => io.observe(t));
    addEventListener("scroll", () => fab.classList.toggle("is-hidden", onScreen.size > 0 || scrollY < innerHeight * 0.6), { passive: true });
    fab.classList.add("is-hidden");
  }

  /* ------------------------------------------------------------------
     10. EVENTS WE'VE DONE (sliding logo strip from site-config.js)
     ------------------------------------------------------------------ */
  function setupEvents() {
    const track = $("#logoTrack");
    const list = Array.isArray(CONFIG.pastEvents) ? CONFIG.pastEvents : null;
    if (!track || !list || !list.length) return;

    const makeTile = (ev) => {
      const li = document.createElement("li");
      li.className = "logo-tile" + (ev.logo && ev.fit === "cover" ? " logo-tile--cover" : "");
      if (ev.logo) {
        const img = document.createElement("img");
        img.src = ev.logo;
        img.alt = ev.name;
        img.loading = "lazy";
        img.decoding = "async";
        li.appendChild(img);
      } else {
        const t = document.createElement("span");
        t.className = "logo-text";
        t.textContent = ev.name;
        li.appendChild(t);
      }
      if (ev.note) {
        const n = document.createElement("span");
        n.className = "logo-note";
        n.textContent = ev.note;
        li.appendChild(n);
      }
      return li;
    };

    track.innerHTML = "";
    list.forEach((ev) => track.appendChild(makeTile(ev)));

    // Second copy makes the loop seamless; screen readers skip it.
    if (!reduceMotion) {
      list.forEach((ev) => {
        const li = makeTile(ev);
        li.setAttribute("aria-hidden", "true");
        const img = li.querySelector("img");
        if (img) img.alt = "";
        track.appendChild(li);
      });
      track.classList.add("is-animated");
      track.style.setProperty("--marquee-duration", Math.max(20, list.length * 7) + "s");
    }
  }

  /* ------------------------------------------------------------------ */
  if (reduceMotion) document.documentElement.classList.add("reduce-motion");
  if (lowPower) document.documentElement.classList.add("low-power");
  applyConfig();
  setupIntro();
  setupNav();
  setupRibStage();
  setupReveals();
  setupSignature();
  setupBookingForm();
  setupGallery();
  setupFab();
  setupEvents();
})();
