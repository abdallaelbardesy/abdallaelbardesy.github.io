const $ = (selector) => document.querySelector(selector);
const arabic = document.documentElement.lang.startsWith("ar");
const text = (en, ar) => (arabic ? ar : en);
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
const sections = Array.from(links.children, (link) => [link, $(link.hash)]);
let active;
function updateNav() {
  const current = sections
    .filter(([, section]) => section.getBoundingClientRect().top <= innerHeight * 0.4)
    .pop()?.[0];
  if (active === current) return;
  active?.removeAttribute("aria-current");
  active = current;
  active?.setAttribute("aria-current", "location");
}
updateNav();
window.addEventListener("scroll", updateNav, { passive: true });
window.addEventListener("resize", updateNav);
const art = $(".art");
if (matchMedia("(hover:hover) and (prefers-reduced-motion:no-preference)").matches) {
  $(".hero").onpointermove = (e) => {
    art.style.setProperty("--x", `${(e.clientX / innerWidth - 0.5) * 18}px`);
    art.style.setProperty("--y", `${(e.clientY / innerHeight - 0.5) * 13}px`);
  };
}

const stories = text(
  [
    "Leading HR at iHub and iClub, I saw how easily someone’s work could go unnoticed. My first systems helped our teams track contributions and welcome new members.",
    "At Ain Shams, a missed name on a paper roll could cost a student credit. I built a QR check-in system so students can scan in and professors can see attendance over time.",
    "I founded Science IDES to help students prove what they can do. More than 1,300 learners have joined SCi Edu, where weekly assessments turn lessons into practice.",
    "For two years, I’ve used n8n and AI to connect the steps teams used to do by hand. A new lead can trigger a CRM update, a follow-up and a report.",
    "Today I run Science IDES in Cairo while studying sociology. I’m looking for people who want to build better tools for learning or automate the work that slows their teams down.",
  ],
  [
    "وأنا مسؤول عن الموارد البشرية في iHub وiClub، لاحظت إن مجهود ناس كتير ممكن يضيع وسط التفاصيل. بدأت أبني أنظمة تتابع مساهمات الفريق وتسهّل انضمام الأعضاء الجدد.",
    "في آداب عين شمس، اسم واحد يقع من كشف الحضور كان ممكن يظلم طالب. بنيت نظام حضور بالـ QR، الطالب بيسجّل في ثواني والدكتور بيتابع الحضور على مدار الترم.",
    "أسست Science IDES عشان الطالب يقدر يثبت اللي اتعلّمه. أكتر من ١٣٠٠ متعلّم انضموا لمنصة SCi Edu اللي بتحوّل الدروس لتطبيق عملي بتقييمات أسبوعية.",
    "بقالي سنتين بربط خطوات الشغل المتكررة باستخدام n8n والذكاء الاصطناعي. تسجيل عميل جديد مثلًا ممكن يحدّث بياناته ويبدأ المتابعة ويجهّز تقرير تلقائيًا.",
    "النهارده بدير Science IDES في القاهرة وبدرس علم الاجتماع. بدوّر على شركاء مهتمين بتطوير أدوات للتعليم أو أتمتة المهام اللي بتاخد من فرقهم وقت كبير.",
  ],
);
const chapters = [...document.querySelectorAll(".chapter")];
const dialog = document.createElement("dialog");
dialog.className = "tour";
dialog.setAttribute("aria-labelledby", "story-title");
dialog.innerHTML = `
  <header><strong>${text("My Story", "قصتي")}</strong><button autofocus class="close" aria-label="${text("Close", "إغلاق")}"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M6 18 18 6"/></svg></button></header>
  <div class="steps"></div>
  <div class="page" aria-live="polite" aria-atomic="true">
    <div class="chapter-label"></div><h2 id="story-title"></h2><p></p>
  </div>
  <a class="details">${text("Read full chapter", "اقرأ الفصل كاملًا")}</a>
  <footer><button class="btn btn-ghost prev">${text("Back", "السابق")}</button><button class="btn btn-primary next"></button></footer>`;
document.body.append(dialog);
let index = 0;
const steps = chapters.map((chapter, i) => {
  const step = document.createElement("button");
  step.textContent = `0${i + 1}`;
  step.title = chapter.querySelector("h2").textContent;
  step.onclick = () => show(i);
  $(".steps").append(step);
  return step;
});
const page = $(".tour .page");
const next = $(".tour .next");
const prev = $(".tour .prev");
function show(i) {
  if (!chapters[i]) return;
  index = i;
  steps.forEach((step, n) => step.setAttribute("aria-current", n === index ? "step" : "false"));
  page.classList.remove("enter");
  $(".chapter-label").textContent = chapters[i].querySelector(".ch-head .eyebrow").textContent;
  $("#story-title").textContent = chapters[i].querySelector("h2").textContent;
  $(".tour p").textContent = stories[i];
  $(".tour .details").href = `#${chapters[i].id}`;
  prev.disabled = i === 0;
  next.textContent =
    i === chapters.length - 1
      ? text("Let’s talk", "تواصل معي")
      : text("Next chapter", "الفصل التالي");
  dialog.scrollTop = 0;
  requestAnimationFrame(() => page.classList.add("enter"));
}
for (const link of document.querySelectorAll('[data-tour],#links a[href="#ch1"]')) {
  link.onclick = (e) => {
    e.preventDefault();
    show(0);
    dialog.showModal();
  };
}
$(".tour .close").onclick = $(".tour .details").onclick = () => dialog.close();
prev.onclick = () => show(index - 1);
next.onclick = () => {
  if (index < chapters.length - 1) return show(index + 1);
  dialog.close();
  location.hash = "contact";
};
dialog.onkeydown = (e) => {
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    show(index + ((e.key === "ArrowLeft") === arabic ? 1 : -1));
  }
};
let start;
dialog.ontouchstart = (e) => {
  start = e.touches[0];
};
dialog.ontouchend = (e) => {
  if (!start) return;
  const dx = start.clientX - e.changedTouches[0].clientX;
  const dy = start.clientY - e.changedTouches[0].clientY;
  if (Math.abs(dx) > Math.max(50, Math.abs(dy))) show(index + Math.sign(dx) * (arabic ? -1 : 1));
  start = null;
};
chapters.forEach((chapter, i) => {
  const node = chapter.querySelector(".node");
  node.setAttribute("aria-label", text("Play chapter ", "شاهد الفصل ") + (i + 1));
  node.onclick = () => {
    show(i);
    dialog.showModal();
  };
});
