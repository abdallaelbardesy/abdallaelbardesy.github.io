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
      dpr = Math.min(devicePixelRatio || 1, 1.75);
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
      place(draw());
      if (!settled && visible) raf = requestAnimationFrame(frame);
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
    place(draw());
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
  const icons = {
    pause: '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M7 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 7 5.5Z"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M6 18 18 6"/></svg>',
  };
  const panel = document.createElement("div");
  panel.className = "tour-panel";
  panel.setAttribute("role", "region");
  panel.setAttribute("aria-label", text("Auto tour", "الجولة التلقائية"));
  panel.innerHTML = `<div class="tour-progress"><i></i></div>
    <div class="tour-row">
      <span class="tour-live" aria-hidden="true"></span>
      <span class="tour-text" aria-live="polite"></span>
      <button type="button" class="tour-toggle"></button>
      <button type="button" class="tour-stop" aria-label="${text("End tour", "إنهاء الجولة")}">${icons.close}</button>
    </div>`;
  document.body.append(panel);
  const tourText = $(".tour-text", panel);
  const toggle = $(".tour-toggle", panel);
  const bar = $(".tour-progress i", panel);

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

  let points = [],
    index = 0,
    running = false,
    paused = false,
    token = 0;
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

  function render() {
    const point = points[index];
    tourText.innerHTML = point
      ? `<b>${String(index + 1).padStart(2, "0")}/${points.length}</b>${point.label}`
      : "";
    bar.style.transform = `scaleX(${points.length ? (index + 1) / points.length : 0})`;
    toggle.innerHTML = paused ? icons.play : icons.pause;
    toggle.setAttribute(
      "aria-label",
      paused ? text("Resume tour", "كمّل الجولة") : text("Pause tour", "وقّف الجولة مؤقتًا"),
    );
    panel.classList.toggle("paused", paused);
  }
  async function run() {
    const my = ++token;
    render();
    while (index < points.length) {
      const point = points[index];
      const distance = Math.abs(point.y - scrollY);
      const travel = point.travel ?? clamp(distance * 0.9, 900, 2600);
      if (distance > 2 && !(await glide(point.y, travel, my))) return;
      render();
      if (!(await wait(point.dwell, my))) return;
      index++;
    }
    stop();
  }
  function start() {
    toggleMenu(false);
    points = waypoints();
    index = 0;
    paused = false;
    running = true;
    root.style.scrollBehavior = "auto";
    root.classList.add("touring");
    tourBtn.setAttribute("aria-pressed", "true");
    $("svg", tourBtn).innerHTML = '<rect x="6.5" y="6.5" width="11" height="11" rx="2"/>';
    $("span", tourBtn).textContent = text("Stop tour", "إيقاف الجولة");
    run();
  }
  function pause() {
    if (!running || paused) return;
    paused = true;
    token++;
    render();
  }
  function resume() {
    if (!running || !paused) return;
    paused = false;
    points = waypoints();
    // continue from the nearest stop at or after the current scroll position
    const at = points.findIndex((p) => p.y >= scrollY - 4);
    index = at < 0 ? points.length - 1 : at;
    run();
  }
  function stop() {
    token++;
    running = false;
    paused = false;
    root.style.scrollBehavior = "";
    root.classList.remove("touring");
    tourBtn.setAttribute("aria-pressed", "false");
    $("svg", tourBtn).innerHTML = playPath;
    $("span", tourBtn).textContent = text("Auto tour", "جولة تلقائية");
  }
  tourBtn.setAttribute("aria-pressed", "false");
  tourBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    running ? stop() : start();
  });
  toggle.onclick = () => (paused ? resume() : pause());
  $(".tour-stop", panel).onclick = stop;
  // Any manual scrolling hands control back to the visitor.
  addEventListener("wheel", pause, { passive: true });
  addEventListener("touchstart", (e) => !panel.contains(e.target) && pause(), { passive: true });
  addEventListener("keydown", (e) => {
    if (!running) return;
    if (e.key === "Escape") stop();
    else if (
      ["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(e.key) &&
      !panel.contains(e.target)
    )
      pause();
  });
}
