// Liquid Glass – einfach einbauen: class="glass" oder id="glass..."
(() => {
  // --- Physik: Höhenprofil des Randes (konvexes Squircle) und Versatz eines senkrechten Lichtstrahls ---
  const lgH = (t) =>
    Math.pow(1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 4), 0.25);
  const LG_PROF = (() => {
    const N = 160,
      out = new Float32Array(N + 1),
      eta = 1 / 1.5,
      TH = 0.9;
    let mx = 0;
    for (let i = 0; i <= N; i++) {
      const t = Math.min(0.998, Math.max(0.002, i / N)),
        e = 0.002,
        sl = ((lgH(t + e) - lgH(t - e)) / (2 * e)) * TH;
      const nl = Math.hypot(sl, 1),
        cx = -sl / nl,
        cy = 1 / nl,
        ci = cy,
        k = 1 - eta * eta * (1 - ci * ci);
      if (k <= 0) {
        out[i] = 0;
        continue;
      }
      const ct = Math.sqrt(k),
        tx = (eta * ci - ct) * cx,
        ty = -eta + (eta * ci - ct) * cy,
        depth = lgH(t) * TH + 0.1,
        off = ty < 0 ? (tx / -ty) * depth : 0;
      out[i] = off;
      if (Math.abs(off) > mx) mx = Math.abs(off);
    }
    for (let i = 0; i <= N; i++) out[i] = mx ? out[i] / mx : 0;
    return out;
  })();

  // Randbreite: kleine Knöpfe schmal, große Fenster breiter (in CSS-Pixeln)
  const lgBezel = (w, h) =>
    Math.round(Math.max(7, Math.min(30, Math.min(w, h) * 0.34)));
  // Karten berechnen: Verschiebung (R=x, G=y, 128 = keine) und Höhe (Alpha) für eine abgerundete Fläche w×h
  function lgMaps(w, h, rad, B) {
    const W = Math.max(2, Math.round(w)),
      H = Math.max(2, Math.round(h)),
      hw = W / 2,
      hh = H / 2,
      N = LG_PROF.length - 1;
    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const cx = cv.getContext("2d"),
      di = cx.createImageData(W, H),
      D = di.data;
    const cv2 = document.createElement("canvas");
    cv2.width = W;
    cv2.height = H;
    const cx2 = cv2.getContext("2d"),
      hi = cx2.createImageData(W, H),
      E = hi.data;
    const rmax = Math.max(...rad),
      inner = B + rmax + 1;
    for (let j = 0; j < H; j++) {
      const y = j + 0.5 - hh,
        ay = Math.abs(y);
      for (let i = 0; i < W; i++) {
        const o = (j * W + i) * 4,
          x = i + 0.5 - hw,
          ax = Math.abs(x);
        E[o] = E[o + 1] = E[o + 2] = 255;
        // tief innen: flach, keine Brechung
        if (
          (hw - ax >= inner || hh - ay >= inner) &&
          hw - ax >= B + 1 &&
          hh - ay >= B + 1
        ) {
          D[o] = D[o + 1] = D[o + 2] = 128;
          D[o + 3] = 255;
          E[o + 3] = 255;
          continue;
        }
        const r = x < 0 ? (y < 0 ? rad[0] : rad[3]) : y < 0 ? rad[1] : rad[2],
          qx = ax - (hw - r),
          qy = ay - (hh - r);
        let sd, nx, ny;
        if (qx > 0 && qy > 0) {
          const l = Math.hypot(qx, qy);
          sd = l - r;
          nx = qx / l;
          ny = qy / l;
        } else if (qx > qy) {
          sd = qx - r;
          nx = 1;
          ny = 0;
        } else {
          sd = qy - r;
          nx = 0;
          ny = 1;
        }
        if (x < 0) nx = -nx;
        if (y < 0) ny = -ny;
        const din = -sd;
        if (din <= 0) {
          D[o] = D[o + 1] = D[o + 2] = 128;
          D[o + 3] = 255;
          E[o + 3] = 0;
          continue;
        }
        if (din >= B) {
          D[o] = D[o + 1] = D[o + 2] = 128;
          D[o + 3] = 255;
          E[o + 3] = 255;
          continue;
        }
        const t = din / B,
          m = LG_PROF[Math.round(t * N)];
        D[o] = Math.round(128 - 127 * nx * m);
        D[o + 1] = Math.round(128 - 127 * ny * m);
        D[o + 2] = 128;
        D[o + 3] = 255;
        E[o + 3] = Math.round(255 * lgH(t));
      }
    }
    cx.putImageData(di, 0, 0);
    cx2.putImageData(hi, 0, 0);
    return [cv.toDataURL("image/png"), cv2.toDataURL("image/png")];
  }

  // --- ab hier: Glas an Elemente hängen ---
  const SEL =
    '.glass:not([data-glass-no-bounce]), [id^="glass"]:not([data-glass-no-bounce])';
  const REFRAKTION = 60; // Stärke der Lichtbrechung (größer = stärker)
  const NS = "http://www.w3.org/2000/svg";
  // Brechung geht nur in Chrome/Edge. Safari bekommt Milchglas mit Glanz.
  const CHROME =
    /Chrom(e|ium)\//.test(navigator.userAgent) &&
    !/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent);
  const svg = document.createElementNS(NS, "svg");
  svg.style.cssText = "position:absolute;width:0;height:0";
  document.body.appendChild(svg);
  let nr = 0;

  function fit(el) {
    const w = el.offsetWidth,
      h = el.offsetHeight;
    if (!CHROME || w < 10 || h < 10) return;
    const cs = getComputedStyle(el);
    const rad = ["TopLeft", "TopRight", "BottomRight", "BottomLeft"].map(
      (k) => {
        const v = cs["border" + k + "Radius"],
          p = parseFloat(v) || 0;
        return Math.min(
          v.includes("%") ? (p / 100) * Math.min(w, h) : p,
          w / 2,
          h / 2,
        );
      },
    );
    const [map] = lgMaps(w, h, rad, lgBezel(w, h));
    const f = document.createElementNS(NS, "filter");
    f.id = "glassfilter" + ++nr;
    for (const [k, v] of Object.entries({
      x: 0,
      y: 0,
      width: w,
      height: h,
      filterUnits: "userSpaceOnUse",
      "color-interpolation-filters": "sRGB",
    }))
      f.setAttribute(k, v);
    f.innerHTML = `<feImage href="${map}" width="${w}" height="${h}" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${REFRAKTION}" xChannelSelector="R" yChannelSelector="G"/>`;
    svg.appendChild(f);
    if (el.glassFilter) el.glassFilter.remove();
    el.glassFilter = f;
    el.style.setProperty("--lg-f", `url(#${f.id})`);
  }

  const ro = new ResizeObserver((list) => list.forEach((e) => fit(e.target)));
  function scan() {
    document.querySelectorAll(SEL).forEach((el) => {
      if (el.classList.contains("lgx")) return;
      el.classList.add("lgx");
      ro.observe(el);
    });
  }
  scan();
  // neue Elemente werden auch erkannt
  new MutationObserver(scan).observe(document.body, {
    childList: true,
    subtree: true,
  });
})();
// damit :active auch am iPhone klappt
document.addEventListener("touchstart", () => {}, { passive: true });

// Wassertropfen-Bewegung
(() => {
  let el = null,
    x = 0,
    y = 0;
  const ruhig = matchMedia("(prefers-reduced-motion: reduce)");
  const licht = (e) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty("--fx", e.clientX - r.left + "px");
    el.style.setProperty("--fy", e.clientY - r.top + "px");
  };
  addEventListener("pointerdown", (e) => {
    el = e.target.closest(".lgx");
    if (!el) return;
    x = e.clientX;
    y = e.clientY;
    licht(e);
    el.classList.add("druck");
    if (!ruhig.matches) el.style.scale = "1.06 .94";
  });
  addEventListener("pointermove", (e) => {
    if (!el) return;
    licht(e);
    if (ruhig.matches) return;
    const dx = Math.max(-80, Math.min(80, e.clientX - x)),
      dy = Math.max(-80, Math.min(80, e.clientY - y));
    el.style.translate = `${dx * 0.25}px ${dy * 0.25}px`;
    const s = ((Math.abs(dx) - Math.abs(dy)) / 80) * 0.14; // in Zieh-Richtung länger
    el.style.scale = `${1.04 + s} ${1.04 - s}`;
  });
  const los = () => {
    if (!el) return;
    el.classList.remove("druck");
    el.style.scale = "";
    el.style.translate = "";
    el = null;
  };
  addEventListener("pointerup", los);
  addEventListener("pointercancel", los);
})();
