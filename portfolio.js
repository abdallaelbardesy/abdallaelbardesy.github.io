const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const root = document.documentElement;
const arabic = root.lang.startsWith("ar");
const rtl = root.dir === "rtl";
const text = (en, ar) => (arabic ? ar : en);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const arrow =
  '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M9 7h8v8"/></svg>';

/* ---------- navigation ---------- */
const menu = $("#menu");
const links = $("#links");
function toggleMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  links.classList.toggle("open", open);
}
menu.onclick = () => toggleMenu(!links.classList.contains("open"));
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && links.classList.contains("open")) {
    toggleMenu(false);
    menu.focus();
  }
});
const sections = Array.from(links.children, (link) => [link, $(link.hash)]).filter(([, s]) => s);
let active;
function updateNav() {
  const current = sections
    .filter(([, s]) => s.getBoundingClientRect().top <= innerHeight * 0.4)
    .pop()?.[0];
  if (active === current) return;
  active?.removeAttribute("aria-current");
  active = current;
  active?.setAttribute("aria-current", "location");
}
updateNav();
addEventListener("scroll", updateNav, { passive: true });
addEventListener("resize", updateNav);

/* ---------- signature: written stroke by stroke ---------- */
const signature = $(".signature");
let signatureReady = fetch(new URL("./signature.svg", import.meta.url))
  .then((r) => r.text())
  .then((svg) => {
    signature.innerHTML = svg;
    $("svg", signature).removeAttribute("fill");
    return $$("path", signature);
  })
  .catch(() => []);
function writeSignature() {
  signatureReady.then((paths) => {
    if (reduce) return;
    const boxes = paths.map((p) => ({ p, b: p.getBBox() })).sort((a, b) => a.b.x - b.b.x);
    const total = boxes.reduce((sum, { b }) => sum + Math.max(b.width, 1), 0);
    let delay = 0;
    for (const { p, b } of boxes) {
      const share = Math.max(b.width, 1) / total;
      const duration = Math.max(0.08, 1.6 * share);
      p.setAttribute("pathLength", "1");
      p.style.transition = `stroke-dashoffset ${duration}s linear ${delay}s, fill .6s ease ${1.75}s`;
      delay += duration;
    }
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        for (const p of paths) {
          p.style.strokeDashoffset = "0";
          p.style.fill = "currentColor";
        }
      }),
    );
  });
}

/* ---------- loader: AE draws, fills, then flies into the nav ---------- */
const loader = $(".loader");
if (root.classList.contains("is-loading") && loader) {
  const count = $(".loader-count", loader);
  const line = $(".loader-line", loader);
  const started = performance.now();
  let loaded = document.readyState === "complete";
  addEventListener("load", () => (loaded = true), { once: true });
  let shown = 0;
  const tick = (now) => {
    const t = clamp((now - started) / 2100);
    const goal = loaded ? 1 - Math.pow(1 - t, 3) : Math.min(0.9, 1 - Math.pow(1 - t, 3));
    shown += (goal - shown) * 0.2;
    count.textContent = String(Math.round(shown * 100)).padStart(3, "0");
    line.style.setProperty("--p", shown.toFixed(3));
    if (t < 1 || !loaded || shown < 0.995) return requestAnimationFrame(tick);
    count.textContent = "100";
    line.style.setProperty("--p", 1);
    setTimeout(exit, 180);
  };
  requestAnimationFrame(tick);
  function exit() {
    const mark = $(".loader-mark", loader);
    const target = $(".brand-mark").getBoundingClientRect();
    const from = mark.getBoundingClientRect();
    loader.classList.add("exit");
    mark.style.transform = `translate(${target.left - from.left}px, ${target.top - from.top}px) scale(${target.width / from.width})`;
    setTimeout(() => {
      root.classList.remove("is-loading");
      setTimeout(writeSignature, 1100);
    }, 260);
    setTimeout(() => loader.remove(), 1350);
  }
} else {
  loader?.remove();
  if (!reduce) writeSignature();
}

/* ---------- hero: pointer depth + name opens on scroll ---------- */
const stage = $(".hero-stage");
if (!reduce) {
  let raf = 0;
  const fine = matchMedia("(hover:hover)").matches;
  const mouse = { x: 0, y: 0 };
  const update = () => {
    raf = 0;
    stage.style.setProperty("--p", clamp(scrollY / innerHeight).toFixed(3));
    stage.style.setProperty("--mx", mouse.x.toFixed(3));
    stage.style.setProperty("--my", mouse.y.toFixed(3));
  };
  const queue = () => (raf ||= requestAnimationFrame(update));
  addEventListener("scroll", queue, { passive: true });
  if (fine)
    stage.addEventListener("pointermove", (e) => {
      mouse.x = e.clientX / innerWidth - 0.5;
      mouse.y = e.clientY / innerHeight - 0.5;
      queue();
    });
}

/* ---------- old story stations scroll to their chapter ---------- */
for (const node of $$(".chapter .node")) {
  node.addEventListener("click", () =>
    node.parentElement.scrollIntoView({ behavior: "smooth", block: "start" }),
  );
}

/* ---------- avatar: an anime Abdalla who walks the road ---------- */
// One illustration per view, cut into layers with clip-paths so the limbs can move.
// Coordinates come from the 360x830 source frames in /avatar.
const AV_IMG = {
  back: new URL("./avatar/back.webp", import.meta.url).href,
  head: new URL("./avatar/turn-head.webp", import.meta.url).href,
  front: new URL("./avatar/front.webp", import.meta.url).href,
};
const AV_CLIP = {
  legL: "polygon(27.22% 51.08%,50.28% 51.08%,50.28% 100.00%,8.33% 100.00%,15.28% 84.34%,25.56% 60.24%)",
  legR: "polygon(72.78% 51.08%,49.72% 51.08%,49.72% 100.00%,91.67% 100.00%,84.72% 84.34%,74.44% 60.24%)",
  torso:
    "polygon(0.00% 15.42%,100.00% 15.42%,100.00% 16.87%,84.72% 17.83%,72.22% 18.31%,68.89% 25.90%,68.89% 33.73%,70.00% 36.14%,72.78% 42.17%,75.56% 48.19%,76.39% 53.01%,23.61% 53.01%,24.44% 48.19%,27.22% 42.17%,30.00% 36.14%,31.11% 33.73%,31.11% 25.90%,27.78% 18.31%,15.28% 17.83%,0.00% 16.87%)",
  armL: "polygon(15.28% 17.83%,27.78% 18.31%,31.11% 25.90%,31.11% 33.73%,30.00% 36.14%,27.22% 42.17%,24.44% 48.19%,23.61% 51.81%,25.56% 62.05%,2.78% 62.05%,7.78% 36.14%,11.67% 21.69%)",
  armR: "polygon(84.72% 17.83%,72.22% 18.31%,68.89% 25.90%,68.89% 33.73%,70.00% 36.14%,72.78% 42.17%,75.56% 48.19%,76.39% 51.81%,74.44% 62.05%,97.22% 62.05%,92.22% 36.14%,88.33% 21.69%)",
  head: "polygon(0.00% 0.00%,100.00% 0.00%,100.00% 16.14%,0.00% 16.14%)",
  front:
    "polygon(0.00% 0.00%,100.00% 0.00%,100.00% 100.00%,0.00% 100.00%,0.00% 36.14%,15.83% 35.66%,17.78% 25.90%,26.11% 18.07%,27.22% 9.64%,0.00% 9.64%)",
  wave: "polygon(1.67% 9.64%,27.22% 9.64%,26.11% 18.07%,17.78% 25.90%,15.83% 35.66%,1.67% 36.14%)",
};
function createAvatar(greeting, farewell) {
  const el = document.createElement("div");
  el.className = "jr-avatar";
  el.setAttribute("aria-hidden", "true");
  const layer = (cls, src, clip) =>
    `<img class="av-l ${cls}" src="${src}" alt="" draggable="false" decoding="async" style="clip-path:${clip}">`;
  el.innerHTML = `<div class="av-bubble"></div><div class="av-shadow"></div>
    <div class="av-turn"><div class="av-body">
      <div class="av-back">
        ${layer("av-leg-l", AV_IMG.back, AV_CLIP.legL)}${layer("av-leg-r", AV_IMG.back, AV_CLIP.legR)}
        ${layer("av-torso", AV_IMG.back, AV_CLIP.torso)}
        ${layer("av-arm-l", AV_IMG.back, AV_CLIP.armL)}${layer("av-arm-r", AV_IMG.back, AV_CLIP.armR)}
        <div class="av-head">
          ${layer("av-head-back", AV_IMG.back, AV_CLIP.head)}
          <img class="av-l av-head-turn av-head-r" src="${AV_IMG.head}" alt="" draggable="false">
          <img class="av-l av-head-turn av-head-l" src="${AV_IMG.head}" alt="" draggable="false">
        </div>
      </div>
      <div class="av-front">
        ${layer("", AV_IMG.front, AV_CLIP.front)}${layer("av-wave", AV_IMG.front, AV_CLIP.wave)}
      </div>
    </div></div>`;
  const q = (sel) => el.querySelector(sel);
  const parts = {
    bubble: q(".av-bubble"),
    turn: q(".av-turn"),
    body: q(".av-body"),
    back: q(".av-back"),
    front: q(".av-front"),
    legL: q(".av-leg-l"),
    legR: q(".av-leg-r"),
    armL: q(".av-arm-l"),
    armR: q(".av-arm-r"),
    head: q(".av-head"),
    headBack: q(".av-head-back"),
    headR: q(".av-head-r"),
    headL: q(".av-head-l"),
  };
  const st = { phase: 0, amp: 0, look: 0, f: 1 };
  function update({ x, y, h, dc, look, front, end, lean }) {
    st.amp += (clamp(Math.abs(dc) * 45) - st.amp) * 0.15;
    st.phase += Math.abs(dc) * Math.PI * 2 * 3.2;
    st.look += (look - st.look) * 0.1;
    st.f += ((front ? 1 : 0) - st.f) * 0.1;
    const w = h * 0.4337;
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
    el.style.transform = `translate3d(${(x - w / 2).toFixed(1)}px,${(y - h).toFixed(1)}px,0) rotate(${lean.toFixed(2)}deg)`;
    const s = Math.sin(st.phase),
      a = st.amp;
    // from behind, a stepping leg rises and foreshortens toward the hip
    const lift = (v) =>
      `translateY(${(-Math.max(0, v) * 6.5 * a).toFixed(2)}%) scaleY(${(1 - Math.max(0, v) * 0.1 * a).toFixed(3)})`;
    parts.legL.style.transform = lift(s);
    parts.legR.style.transform = lift(-s);
    parts.armL.style.transform = `rotate(${(s * 3.5 * a).toFixed(2)}deg) scaleY(${(1 - Math.max(0, -s) * 0.06 * a).toFixed(3)})`;
    parts.armR.style.transform = `rotate(${(s * 3.5 * a).toFixed(2)}deg) scaleY(${(1 - Math.max(0, s) * 0.06 * a).toFixed(3)})`;
    parts.body.style.transform = `translateY(${(-Math.abs(s) * 1.4 * a).toFixed(2)}%) rotate(${(s * 1.2 * a).toFixed(2)}deg)`;
    const L = st.look;
    parts.head.style.transform = `rotate(${(L * 3).toFixed(2)}deg)`;
    parts.headR.style.opacity = clamp(L * 2.4).toFixed(3);
    parts.headL.style.opacity = clamp(-L * 2.4).toFixed(3);
    parts.headBack.style.opacity = (1 - clamp(Math.abs(L) * 2.4)).toFixed(3);
    // turning around: squash horizontally and swap views halfway through
    parts.turn.style.transform = `scaleX(${Math.max(0.05, Math.abs(Math.cos(Math.PI * st.f))).toFixed(3)})`;
    const showFront = st.f >= 0.5;
    parts.front.style.display = showFront ? "" : "none";
    parts.back.style.display = showFront ? "none" : "";
    const say = st.f > 0.85 ? (end ? farewell : greeting) : "";
    if (say) parts.bubble.textContent = say;
    parts.bubble.classList.toggle("on", !!say);
    return (
      st.amp < 0.004 && Math.abs(look - st.look) < 0.004 && Math.abs((front ? 1 : 0) - st.f) < 0.004
    );
  }
  return { el, update };
}

/* ---------- the road: scroll walks you past my chapters and work ---------- */
const journey = $("#journey");
const chapters = $$(".story .chapter");
const works = $$("#work > article");
const stops = [];
const chapterStop = (chapter, n) => ({
  kind: "chapter",
  label: $(".eyebrow", chapter)?.textContent.trim(),
  html: `<span class="jr-big">0${n}</span>
    <span class="jr-num"><b>0${n}</b>${$(".eyebrow", chapter)?.textContent.trim()}</span>
    <h3>${$("h2", chapter).innerHTML}</h3>
    <p>${$(".ch-lead", chapter)?.innerHTML || ""}</p>
    <a href="#${chapter.id}">${text("Read this chapter", "اقرأ الفصل")} ${arrow}</a>`,
});
const workStop = (work, n) => {
  const img = $("img", work);
  const title = $("h3", work).childNodes[0].textContent.trim();
  const link = $('a[href^="http"]', work);
  const tag = $(".case-tag, .card-tag", work)?.textContent.trim() || "";
  return {
    kind: "work",
    label: `${text("Project", "مشروع")} · ${title}`,
    html: `<div class="jr-media"><img src="${img.src}" alt="${img.alt}" loading="lazy" decoding="async"><span>${tag}</span></div>
      <span class="jr-num"><b>${String(n).padStart(2, "0")}</b>${text("Shipped", "مشروع منفّذ")}</span>
      <h3>${title}</h3>
      <p>${$("p", work).innerHTML}</p>
      ${link ? `<a href="${link.href}" target="_blank" rel="noopener">${text("Visit project", "افتح المشروع")} ${arrow}</a>` : ""}`,
  };
};
chapters.slice(0, 3).forEach((c, i) => stops.push(chapterStop(c, i + 1)));
works.forEach((w, i) => stops.push(workStop(w, i + 1)));
chapters.slice(3).forEach((c, i) => stops.push(chapterStop(c, i + 4)));

if (journey && stops.length) {
  const stopsEl = $(".jr-stops", journey);
  const dots = $(".jr-dots", journey);
  const label = $(".jr-label", journey);
  const N = stops.length;
  let goTo = (i) => cards[i].card.scrollIntoView({ behavior: "smooth", block: "center" });
  const cards = stops.map((stop, i) => {
    const card = document.createElement("article");
    card.className = `jr-card jr-${stop.kind}`;
    card.innerHTML = stop.html;
    stopsEl.append(card);
    const li = document.createElement("li");
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = stop.kind === "chapter" ? "ch" : "";
    dot.setAttribute("aria-label", stop.label);
    dot.title = stop.label;
    li.append(dot);
    dots.append(li);
    dot.onclick = () => goTo(i);
    card.addEventListener("focusin", () => goTo(i, "auto"));
    return { card, dot, w: 0, h: 0, side: (i % 2 ? 1 : -1) * (rtl ? -1 : 1) };
  });

  if (reduce) {
    journey.classList.add("jr-static");
  } else {
    const canvas = $(".jr-canvas", journey);
    const ctx = canvas.getContext("2d");
    const intro = $(".jr-intro", journey);
    const end = $(".jr-end", journey);
    const READ = 0.42; // distance at which the camera pauses in front of a stop
    let W = 0,
      H = 0,
      dpr = 1,
      mobile = false;
    let cam = 0,
      target = 0,
      raf = 0,
      visible = false,
      current = -1;
    const look = { x: 0, y: 0, tx: 0, ty: 0 };

    journey.style.height = `${(N + 1) * 85 + 100}vh`;

    const scrollable = () => journey.offsetHeight - innerHeight;
    goTo = (i, behavior = "smooth") => {
      const top =
        journey.getBoundingClientRect().top + scrollY + ((i + 1) / (N + 1)) * scrollable();
      scrollTo({ top, behavior });
    };
    // Eases between stations so the camera lingers in front of each stop.
    function camera() {
      const p = clamp(-journey.getBoundingClientRect().top / Math.max(1, scrollable()));
      const u = p * (N + 1);
      const k = Math.floor(u);
      const f = u - k;
      return k + f - (Math.sin(2 * Math.PI * f) / (2 * Math.PI)) * 0.82;
    }
    function measure() {
      dpr = Math.min(devicePixelRatio || 1, canvas.clientWidth < 760 ? 1.5 : 1.75);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      mobile = W < 760;
      for (const c of cards) {
        c.w = c.card.offsetWidth;
        c.h = c.card.offsetHeight;
      }
    }
    const bend = (z) => 0.34 * Math.sin((cam + z * 0.5) * 0.55 + 0.6) * z * z * 0.5;
    function view() {
      const cx = W / 2 - look.x * 26;
      const hz = H * 0.4 - look.y * 14;
      return { cx, hz, G: H * 0.5, Sx: mobile ? W * 0.36 : Math.min(W * 0.17, 330) };
    }
    function project(v, x, z) {
      const zv = z + 1;
      return { x: v.cx + ((x + bend(z)) * v.Sx) / zv, y: v.hz + v.G / zv, s: 1 / zv };
    }
    function quad(v, x0, x1, z0, z1) {
      const a = project(v, x0, z0),
        b = project(v, x1, z0),
        c = project(v, x1, z1),
        d = project(v, x0, z1);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.fill();
    }
    function draw() {
      const v = view();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      // horizon glow
      const glow = ctx.createLinearGradient(0, v.hz - 40, 0, v.hz + 60);
      glow.addColorStop(0, "#3d6dff00");
      glow.addColorStop(0.45, "#3d6dff40");
      glow.addColorStop(1, "#3d6dff00");
      ctx.fillStyle = glow;
      ctx.fillRect(0, v.hz - 40, W, 100);
      // road surface
      const zs = [];
      for (let zv = 0.7; zv < 40; zv *= 1.06) zs.push(zv - 1);
      const left = zs.map((z) => project(v, -1, z));
      const right = zs.map((z) => project(v, 1, z));
      const asphalt = ctx.createLinearGradient(0, H, 0, v.hz);
      asphalt.addColorStop(0, "#111a33");
      asphalt.addColorStop(1, "#070b16");
      ctx.fillStyle = asphalt;
      ctx.beginPath();
      left.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
      ctx.fill();
      // glowing edges
      const edge = ctx.createLinearGradient(0, H, 0, v.hz);
      edge.addColorStop(0, "#6f9bffee");
      edge.addColorStop(1, "#6f9bff00");
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2;
      for (const side of [left, right]) {
        ctx.beginPath();
        side.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.stroke();
      }
      // centre dashes
      for (let w = Math.floor((cam - 0.5) / 0.5) * 0.5; w < cam + 30; w += 0.5) {
        const z0 = w - cam;
        if (z0 + 0.22 < -0.3) continue;
        ctx.fillStyle = `rgba(214,224,255,${clamp(1 - z0 / 24) * 0.75})`;
        quad(v, -0.022, 0.022, z0, z0 + 0.22);
      }
      // checkpoints across the road, one per stop
      for (let i = 0; i < N; i++) {
        const z = i + 1 + READ - cam;
        if (z < -0.3 || z > 26) continue;
        const a = clamp(1 - z / 20);
        ctx.fillStyle = `rgba(91,140,255,${(i === current ? 0.55 : 0.22) * a})`;
        quad(v, -1, 1, z, z + 0.035);
      }
      // street lights
      for (let w = Math.floor(cam) + 0.5; w < cam + 22; w += 1) {
        const z = w - cam;
        if (z < -0.28) continue;
        for (const x of [-1.55, 1.55]) {
          const p = project(v, x, z);
          const top = p.y - 0.95 * v.G * p.s;
          const a = clamp(1 - z / 18);
          ctx.strokeStyle = `rgba(150,175,235,${0.35 * a})`;
          ctx.lineWidth = Math.max(1, 2.4 * p.s);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x, top);
          ctx.stroke();
          const r = 26 * p.s;
          const light = ctx.createRadialGradient(p.x, top, 0, p.x, top, r);
          light.addColorStop(0, `rgba(220,230,255,${a})`);
          light.addColorStop(0.15, `rgba(120,160,255,${0.6 * a})`);
          light.addColorStop(1, "rgba(61,109,255,0)");
          ctx.fillStyle = light;
          ctx.fillRect(p.x - r, top - r, r * 2, r * 2);
        }
      }
      return v;
    }
    function place(v) {
      let best = -1,
        bestD = 1;
      cards.forEach((c, i) => {
        const z = i + 1 + READ - cam;
        const fade = clamp((6 - z) / 1.6) * clamp((z + 0.18) / 0.38);
        if (fade <= 0.001) {
          if (c.card.style.opacity !== "0") {
            c.card.style.opacity = "0";
            c.card.style.visibility = "hidden";
          }
          return;
        }
        const anchorX = mobile ? c.side * 0.12 : c.side * 1.14;
        const p = project(v, anchorX, z);
        const s = p.s * (1 + READ);
        const lift = 0.1 * v.G * p.s;
        let x = mobile ? p.x - (c.w * s) / 2 : c.side < 0 ? p.x - c.w * s : p.x;
        if (mobile) x = clamp(x, 10, W - c.w * s - 10);
        const y = p.y - c.h * s - lift;
        // signpost legs
        ctx.strokeStyle = `rgba(120,160,255,${0.5 * fade})`;
        ctx.lineWidth = Math.max(1, 2 * p.s);
        for (const f of [0.2, 0.8]) {
          ctx.beginPath();
          ctx.moveTo(x + c.w * s * f, p.y);
          ctx.lineTo(x + c.w * s * f, p.y - lift);
          ctx.stroke();
        }
        c.card.style.visibility = "visible";
        c.card.style.opacity = fade.toFixed(3);
        c.card.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(4)})`;
        c.card.style.zIndex = String(1000 - Math.round(z * 100));
        c.card.style.pointerEvents = fade > 0.6 && z < 1 ? "auto" : "none";
        const d = Math.abs(z - READ);
        if (d < bestD) ((bestD = d), (best = i));
      });
      if (bestD > 0.6) best = -1;
      if (best !== current) {
        cards[current]?.card.classList.remove("is-current");
        current = best;
        cards[current]?.card.classList.add("is-current");
        const shown = current < 0 ? (cam < 1 ? -1 : N - 1) : current;
        cards.forEach((c, i) => {
          c.dot.toggleAttribute("aria-current", i === shown);
          if (i === shown) c.dot.setAttribute("aria-current", "step");
          c.dot.classList.toggle("done", i < shown);
        });
        label.innerHTML =
          shown < 0
            ? `<b>00/${N}</b>${text("Start walking", "ابدأ المشي")}`
            : `<b>${String(shown + 1).padStart(2, "0")}/${N}</b>${stops[shown].label}`;
      }
      intro.style.opacity = String(1 - clamp(cam / 0.55));
      intro.style.transform = `translateY(${(-cam * 60).toFixed(1)}px) scale(${(1 - cam * 0.08).toFixed(3)})`;
      const e = clamp((cam - (N + 0.45)) / 0.45);
      end.style.opacity = e.toFixed(3);
      end.style.transform = `scale(${(0.94 + e * 0.06).toFixed(3)})`;
      end.classList.toggle("on", e > 0.5);
    }
    const avatar = createAvatar(
      text("Hi! I’m Abdalla. Walk with me", "أهلًا! أنا عبد الله، تعالى نمشي سوا"),
      text("Thanks for walking with me!", "شكرًا إنك مشيت معايا!"),
    );
    stopsEl.append(avatar.el);
    let prevCam = cam;
    function walker(v) {
      const dc = cam - prevCam;
      prevCam = cam;
      const h = mobile ? Math.min(H * 0.24, 220) : Math.min(H * 0.37, 340);
      // stand on the road just above the progress bar
      const z = Math.max(-0.2, v.G / (H - (mobile ? 66 : 78) - v.hz) - 1);
      const p = project(v, 0, z);
      const ahead = project(v, 0, z + 0.6);
      const lean = clamp(((ahead.x - p.x) / v.Sx) * 10, -6, 6);
      const near = current >= 0 && Math.abs(current + 1 + READ - cam - READ) < 0.45;
      const end = cam > N + 0.55;
      avatar.el.style.zIndex = String(1000 - Math.round(z * 100));
      return avatar.update({
        x: p.x,
        y: p.y,
        h,
        dc,
        look: near ? cards[current].side : 0,
        front: cam < 0.3 || end,
        end,
        lean,
      });
    }
    function frame() {
      raf = 0;
      target = camera();
      cam += (target - cam) * 0.12;
      look.x += (look.tx - look.x) * 0.08;
      look.y += (look.ty - look.y) * 0.08;
      const settled =
        Math.abs(target - cam) < 0.0005 &&
        Math.abs(look.tx - look.x) < 0.001 &&
        Math.abs(look.ty - look.y) < 0.001;
      if (settled) cam = target;
      const v = draw();
      place(v);
      const still = walker(v);
      if (!(settled && still) && visible) raf = requestAnimationFrame(frame);
    }
    const kick = () => {
      if (visible && !raf) raf = requestAnimationFrame(frame);
    };
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        cam = camera();
        kick();
      }
    }).observe(journey);
    addEventListener("scroll", kick, { passive: true });
    addEventListener("resize", () => {
      measure();
      kick();
    });
    if (matchMedia("(hover:hover)").matches)
      journey.addEventListener("pointermove", (e) => {
        look.tx = e.clientX / innerWidth - 0.5;
        look.ty = e.clientY / innerHeight - 0.5;
        kick();
      });
    measure();
    cam = camera();
    prevCam = cam;
    const v0 = draw();
    place(v0);
    walker(v0);
    $$("img", stopsEl).forEach((img) =>
      img.addEventListener("load", () => (measure(), kick()), { once: true }),
    );
  }
}

/* ---------- /ar without its trailing slash falls back to the English page ---------- */
if (!arabic && /\/ar$/.test(location.pathname))
  location.replace(`${location.pathname}/index.html${location.hash}`);

/* ---------- auto tour: scrolls the visitor through the road and the page ---------- */
const tourBtn = $(".tour-btn");
const playPath = $(".tour-btn svg")?.innerHTML;
if (tourBtn) {
  const absTop = (el) => el.getBoundingClientRect().top + scrollY;
  function waypoints() {
    const list = [{ y: 0, dwell: 1600, label: text("Meet Abdalla", "تعرّف على عبد الله") }];
    if (journey) {
      if (journey.classList.contains("jr-static")) {
        $$(".jr-card", journey).forEach((card, i) =>
          list.push({ y: absTop(card) - innerHeight * 0.25, dwell: 3000, label: stops[i].label }),
        );
      } else {
        const top = absTop(journey);
        const span = journey.offsetHeight - innerHeight;
        const N = stops.length;
        for (let k = 0; k <= N + 1; k++) {
          list.push({
            y: top + (k / (N + 1)) * span,
            dwell: k === 0 ? 2400 : 3200,
            travel: k === 0 ? undefined : 2000,
            label:
              k === 0
                ? text("The road begins", "بداية الطريق")
                : k > N
                  ? text("End of the road", "نهاية الطريق")
                  : stops[k - 1].label,
          });
        }
      }
    }
    const names = {
      ch1: text("Chapter one in full", "الفصل الأول بالتفصيل"),
      work: text("Everything I shipped", "كل أعمالي"),
      ch4: text("The AI years", "سنين الأتمتة"),
      ch5: text("Where I am now", "أنا فين دلوقتي"),
      certifications: text("Certifications", "الشهادات"),
      about: text("About me", "عنّي"),
      contact: text("Let’s talk", "تواصل معي"),
    };
    for (const [id, label] of Object.entries(names)) {
      const el = document.getElementById(id);
      if (el) list.push({ y: absTop(el) - 96, dwell: id === "contact" ? 1200 : 3000, label });
    }
    const max = document.documentElement.scrollHeight - innerHeight;
    for (const w of list) w.y = clamp(w.y, 0, max);
    return list;
  }

  let points = [];
  let running = false;
  let token = 0;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const wait = (ms, my) =>
    new Promise((resolve) => {
      const start = performance.now();
      const step = (now) => {
        if (my !== token) return resolve(false);
        if (now - start >= ms) return resolve(true);
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  const glide = (to, duration, my) =>
    new Promise((resolve) => {
      const from = scrollY;
      const start = performance.now();
      const step = (now) => {
        if (my !== token) return resolve(false);
        const t = clamp((now - start) / duration);
        scrollTo(0, from + (to - from) * ease(t));
        if (t < 1) requestAnimationFrame(step);
        else resolve(true);
      };
      requestAnimationFrame(step);
    });

  async function run(my) {
    for (const point of points) {
      const distance = Math.abs(point.y - scrollY);
      const travel = point.travel ?? clamp(distance * 0.9, 900, 2600);
      if (distance > 2 && !(await glide(point.y, travel, my))) return;
      if (!(await wait(point.dwell, my))) return;
    }
    stop();
  }
  function start() {
    toggleMenu(false);
    points = waypoints();
    running = true;
    root.style.scrollBehavior = "auto";
    tourBtn.setAttribute("aria-pressed", "true");
    $("svg", tourBtn).innerHTML = '<rect x="6.5" y="6.5" width="11" height="11" rx="2"/>';
    $("span", tourBtn).textContent = text("Stop tour", "إيقاف الجولة");
    run(++token);
  }
  function stop() {
    if (!running) return;
    token++;
    running = false;
    root.style.scrollBehavior = "";
    tourBtn.setAttribute("aria-pressed", "false");
    $("svg", tourBtn).innerHTML = playPath;
    $("span", tourBtn).textContent = text("Auto tour", "جولة تلقائية");
  }
  tourBtn.setAttribute("aria-pressed", "false");
  tourBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    running ? stop() : start();
  });
  // Any manual movement hands control back to the visitor and ends the tour.
  addEventListener("wheel", stop, { passive: true });
  addEventListener("touchstart", stop, { passive: true });
  addEventListener("pointerdown", (e) => !tourBtn.contains(e.target) && stop());
  addEventListener("keydown", (e) => {
    if (
      running &&
      ["Escape", "ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(e.key)
    )
      stop();
  });
}
