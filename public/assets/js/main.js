const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

document.body.classList.add("is-loading");
$("#year").textContent = new Date().getFullYear();

/* ---------- Hero 3D ---------- */
// Loaded dynamically so the rest of the page still works if WebGL / Three.js fails.
const heroReady = import("./hero.js?v=3")
  .then((m) => m.initHero($(".hero__canvas"), { reduceMotion }))
  .catch((e) => {
    console.warn("3D scene unavailable:", e);
    document.body.classList.add("no-webgl");
  });

/* ---------- Loader ---------- */
const finishLoading = () => {
  document.body.classList.remove("is-loading");
  requestAnimationFrame(() => document.body.classList.add("is-ready"));
};
Promise.race([
  Promise.all([document.fonts?.ready ?? Promise.resolve(), heroReady]),
  new Promise((r) => setTimeout(r, 2500)),
]).then(finishLoading, finishLoading);

/* ---------- Nav: scrolled state, progress, active link ---------- */
const nav = $(".nav");
const bar = $(".progress span");
const onScroll = () => {
  const y = scrollY;
  nav.classList.toggle("is-scrolled", y > 20);
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
};
addEventListener("scroll", onScroll, { passive: true });
onScroll();

const links = $$(".nav__links a");
const sectionObs = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === `#${e.target.id}`));
    });
  },
  { rootMargin: "-45% 0px -50% 0px" }
);
["work", "process", "skills", "about", "contact"].forEach((id) => sectionObs.observe(document.getElementById(id)));

/* ---------- Mobile menu ---------- */
const toggle = $(".nav__toggle");
const menu = $("#mobile-menu");
const setMenu = (open) => {
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  menu.hidden = !open;
  document.body.style.overflow = open ? "hidden" : "";
};
toggle.addEventListener("click", () => setMenu(menu.hidden));
$$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
addEventListener("keydown", (e) => e.key === "Escape" && !menu.hidden && setMenu(false));

/* ---------- Reveal + counters + steps ---------- */
const countUp = (el) => {
  const target = +el.dataset.count;
  if (reduceMotion) return (el.textContent = target.toLocaleString());
  const t0 = performance.now();
  const dur = 1600;
  const tick = (t) => {
    const p = Math.min(1, (t - t0) / dur);
    el.textContent = Math.round(target * (1 - Math.pow(1 - p, 4))).toLocaleString();
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
const revealObs = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const siblings = $$(".reveal", el.parentElement);
      const delay = Math.min(siblings.indexOf(el), 6) * 80;
      setTimeout(() => el.classList.add("is-in"), delay);
      const num = $(".stat__num", el);
      if (num) countUp(num);
      revealObs.unobserve(el);
    });
  },
  { rootMargin: "0px 0px -8% 0px" }
);
$$(".reveal").forEach((el) => revealObs.observe(el));

/* ---------- 3D tilt cards ---------- */
if (finePointer && !reduceMotion) {
  $$("[data-tilt]").forEach((card) => {
    let raf = 0;
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      const k = card.classList.contains("card--feature") ? 5 : 9;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        card.style.transition = "border-color .3s, transform .1s linear";
        card.style.transform = `rotateY(${x * k}deg) rotateX(${-y * k}deg) translateZ(0)`;
      });
    });
    card.addEventListener("pointerleave", () => {
      cancelAnimationFrame(raf);
      card.style.transition = "";
      card.style.transform = "";
    });
  });

  /* magnetic buttons */
  $$(".magnetic").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2;
      const y = e.clientY - r.top - r.height / 2;
      el.style.transform = `translate(${x * 0.18}px, ${y * 0.3}px)`;
    });
    el.addEventListener("pointerleave", () => (el.style.transform = ""));
  });

  /* cursor */
  const cur = $(".cursor");
  let cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
  addEventListener("pointermove", (e) => {
    tx = e.clientX; ty = e.clientY;
    cur.classList.add("is-on");
  }, { passive: true });
  document.addEventListener("pointerleave", () => cur.classList.remove("is-on"));
  const loop = () => {
    cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2;
    cur.style.transform = `translate(${cx}px, ${cy}px)`;
    requestAnimationFrame(loop);
  };
  loop();
  document.addEventListener("pointerover", (e) => {
    cur.classList.toggle("is-hover", !!e.target.closest("a, button, [data-tilt]"));
  });
}

/* ---------- Skill sphere (CSS 3D, no WebGL) ---------- */
(() => {
  const host = $("#sphere");
  const words = [
    ["React", 1], ["Next.js", 1], ["Astro", 0], ["TypeScript", 1], ["JavaScript", 0], ["Python", 0],
    ["C++", 0], ["Tailwind", 0], ["Supabase", 1], ["PostgreSQL", 0], ["REST APIs", 0], ["Auth", 0],
    ["Cloudflare", 1], ["Workers", 0], ["Pages", 0], ["Vercel", 0], ["DNS · SSL", 0], ["Git", 0],
    ["Cursor", 0], ["Claude", 1], ["Antigravity", 0], ["Prompting", 1], ["Code review", 0], ["Three.js", 1],
    ["Solana", 0], ["TON", 0], ["Ethereum", 0], ["HTML5", 0], ["CSS3", 0], ["Telegram API", 0],
  ];
  const n = words.length;
  const pts = words.map(([w, serif], i) => {
    const span = document.createElement("span");
    span.textContent = w;
    if (serif) span.className = "serif";
    host.appendChild(span);
    const phi = Math.acos(1 - (2 * (i + 0.5)) / n);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    return { el: span, x: Math.cos(theta) * Math.sin(phi), y: Math.sin(theta) * Math.sin(phi), z: Math.cos(phi) };
  });

  let ax = 0.003, ay = 0.005, dragging = false, lx = 0, ly = 0, visible = false;
  let rx = 0, ry = 0;
  const render = () => {
    const R = host.clientWidth * 0.4;
    const cX = Math.cos(rx), sX = Math.sin(rx), cY = Math.cos(ry), sY = Math.sin(ry);
    for (const p of pts) {
      const x1 = p.x * cY + p.z * sY;
      const z1 = -p.x * sY + p.z * cY;
      const y2 = p.y * cX - z1 * sX;
      const z2 = p.y * sX + z1 * cX;
      const s = (z2 + 2) / 3;
      p.el.style.transform = `translate(-50%, -50%) translate3d(${x1 * R}px, ${y2 * R}px, 0) scale(${0.6 + s * 0.5})`;
      p.el.style.opacity = (0.15 + s * 0.85).toFixed(2);
      p.el.style.zIndex = Math.round(s * 100);
      p.el.style.color = z2 > 0.4 ? "var(--ink)" : "";
    }
  };
  const loop = () => {
    if (visible) {
      if (!dragging) { ax *= 0.98; ay *= 0.98; ax += 0.00004; ay += 0.00008; }
      rx += ax; ry += ay;
      render();
    }
    requestAnimationFrame(loop);
  };
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(host);
  host.addEventListener("pointerdown", (e) => { dragging = true; lx = e.clientX; ly = e.clientY; host.setPointerCapture(e.pointerId); });
  host.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    ay = (e.clientX - lx) * 0.0009; ax = -(e.clientY - ly) * 0.0009;
    lx = e.clientX; ly = e.clientY;
  });
  const stop = () => (dragging = false);
  host.addEventListener("pointerup", stop);
  host.addEventListener("pointercancel", stop);
  render();
  if (reduceMotion) { ax = ay = 0; render(); } else loop();
})();

/* ---------- Copy email ---------- */
const toast = $(".toast");
const showToast = (msg) => {
  toast.textContent = msg;
  toast.classList.add("is-on");
  clearTimeout(showToast.t);
  showToast.t = setTimeout(() => toast.classList.remove("is-on"), 2200);
};
$(".contact__email").addEventListener("click", async (e) => {
  const email = e.currentTarget.dataset.email;
  try {
    await navigator.clipboard.writeText(email);
    showToast("Email copied — talk soon!");
  } catch {
    location.href = `mailto:${email}`;
  }
});
