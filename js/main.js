/* ==========================================================================
   ENIEBI FOUNDATION — main.js
   Progressive enhancement: everything degrades gracefully if a CDN fails.
   Modules: smooth scroll · nav · progress · reveals · counters ·
            hero headline · orbit draw · parallax
   ========================================================================== */
(() => {
  "use strict";

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGSAP = typeof gsap !== "undefined";
  const hasST   = hasGSAP && typeof ScrollTrigger !== "undefined";
  const hasLenis = typeof Lenis !== "undefined";
  const hasSplit = typeof SplitType !== "undefined";

  document.documentElement.classList.add("motion-ready");
  if (hasST) gsap.registerPlugin(ScrollTrigger);

  /* ————— Smooth scroll (Lenis) ————— */
  let lenis = null;
  if (hasLenis && !prefersReduced) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    if (hasST) lenis.on("scroll", ScrollTrigger.update);
  }

  // Anchor links respect Lenis + fixed nav offset
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (id.length < 2) return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      closeMenu();
      if (lenis) lenis.scrollTo(target, { offset: -80 });
      else target.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth" });
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    });
  });

  /* ————— Scroll progress ribbon ————— */
  const bar = document.getElementById("progressBar");
  const updateProgress = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  };
  addEventListener("scroll", updateProgress, { passive: true });
  updateProgress();

  /* ————— Nav: hide on scroll down, mobile menu ————— */
  const nav = document.getElementById("nav");
  const toggle = document.getElementById("navToggle");
  let lastY = 0;

  addEventListener("scroll", () => {
    const y = scrollY;
    nav.classList.toggle("nav--hidden", y > 140 && y > lastY && !nav.classList.contains("nav--open"));
    lastY = y;
  }, { passive: true });

  const closeMenu = () => {
    nav.classList.remove("nav--open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open menu");
  };
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("nav--open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });

  /* ————— Reveals (IntersectionObserver — zero-dependency) ————— */
  const staggerGroups = new Map();
  document.querySelectorAll("[data-stagger]").forEach((el) => {
    const parent = el.parentElement;
    const idx = (staggerGroups.get(parent) || 0);
    staggerGroups.set(parent, idx + 1);
    el.style.setProperty("--d", `${Math.min(idx * 0.09, 0.5)}s`);
  });

  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -40px" });
  document.querySelectorAll("[data-reveal], [data-stagger]").forEach((el) => io.observe(el));

  /* ————— Impact counters ————— */
  const easeOut = (t) => 1 - Math.pow(1 - t, 4);
  const runCounter = (el) => {
    const end = +el.dataset.count;
    const suffix = el.dataset.suffix || "";
    if (prefersReduced) { el.textContent = end.toLocaleString() + suffix; return; }
    const dur = 1600;
    let start = null;
    const step = (ts) => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / dur, 1);
      el.textContent = Math.round(easeOut(p) * end).toLocaleString() + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const cio = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { runCounter(en.target); cio.unobserve(en.target); }
    });
  }, { threshold: 0.6 });
  document.querySelectorAll(".count").forEach((el) => cio.observe(el));

  /* ————— Hero headline: split reveal ————— */
  const title = document.getElementById("heroTitle");
  if (title && hasGSAP && hasSplit && !prefersReduced) {
    const split = new SplitType(title, { types: "words" });
    gsap.set(title, { opacity: 1 });
    gsap.from(split.words, {
      yPercent: 110, opacity: 0, rotate: 2,
      duration: 1.1, ease: "power4.out",
      stagger: 0.07, delay: 0.25,
      onComplete: () => split.revert()
    });
    gsap.from(".hero__media img", { scale: 1.12, duration: 2.4, ease: "power2.out" });
  }

  /* ————— Orbit: draw the crest's arc, dot travels it ————— */
  const path = document.getElementById("orbitPath");
  const dot = document.getElementById("orbitDot");
  if (path && dot) {
    const len = path.getTotalLength();
    path.style.strokeDasharray = len;
    if (hasGSAP && !prefersReduced) {
      path.style.strokeDashoffset = len;
      gsap.to(path, { strokeDashoffset: 0, duration: 2.2, ease: "power2.inOut", delay: 0.5 });
    }
    // Dot follows the path (works with or without GSAP)
    let t0 = null;
    const D = 2200, DELAY = prefersReduced ? 0 : 500;
    const place = (p) => {
      const pt = path.getPointAtLength(p * len);
      dot.setAttribute("cx", pt.x); dot.setAttribute("cy", pt.y);
    };
    const animateDot = (ts) => {
      if (!t0) t0 = ts;
      const p = prefersReduced ? 1 : Math.min((ts - t0) / D, 1);
      place(p);
      if (p < 1) requestAnimationFrame(animateDot);
    };
    setTimeout(() => requestAnimationFrame(animateDot), DELAY);
  }

  /* ————— Gallery: dynamic filter tabs ————— */
  const filtersBox = document.getElementById("galleryFilters");
  const gitems = [...document.querySelectorAll(".gitem")];
  if (filtersBox && gitems.length) {
    const cats = ["All", ...new Set(gitems.map((g) => g.dataset.category))];
    cats.forEach((cat, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip" + (i === 0 ? " is-active" : "");
      b.textContent = cat;
      b.setAttribute("aria-pressed", String(i === 0));
      b.addEventListener("click", () => {
        filtersBox.querySelectorAll(".chip").forEach((c) => {
          c.classList.toggle("is-active", c === b);
          c.setAttribute("aria-pressed", String(c === b));
        });
        gitems.forEach((g) => {
          const show = cat === "All" || g.dataset.category === cat;
          g.classList.toggle("is-hidden", !show);
          if (show && !prefersReduced && hasGSAP) {
            gsap.fromTo(g, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out", clearProps: "opacity,transform" });
          }
        });
      });
      filtersBox.appendChild(b);
    });
  }

  /* ————— Donate: amounts, live impact, WhatsApp handoff ————— */
  const FORM_COST = 7700; // approx. cost of one JAMB form sponsorship
  const WHATSAPP = "2349053073320";
  const amountBtns = [...document.querySelectorAll(".amount")];
  const customInput = document.getElementById("customAmount");
  const impactText = document.getElementById("impactText");
  const donateBtn = document.getElementById("donateBtn");

  const impactFor = (n) => {
    if (!n || n < 500) return "Every naira moves a student closer to the exam hall.";
    const forms = Math.floor(n / FORM_COST);
    if (forms >= 2) return `Covers ${forms} free JAMB forms — ${forms} university dreams kept alive`;
    if (forms === 1) return "Covers 1 free JAMB form + prep materials for an Alabini student";
    return "Funds learning materials and mentorship sessions for a student";
  };

  const setDonation = (n) => {
    if (impactText) impactText.textContent = impactFor(n);
    if (donateBtn) {
      const msg = `Hello Eniebi Foundation! I would like to donate ₦${Number(n || 0).toLocaleString()} to sponsor students. Please send me the account details.`;
      donateBtn.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;
    }
  };

  amountBtns.forEach((b) => {
    b.addEventListener("click", () => {
      amountBtns.forEach((x) => {
        x.classList.toggle("is-active", x === b);
        x.setAttribute("aria-pressed", String(x === b));
      });
      if (customInput) customInput.value = "";
      setDonation(+b.dataset.amount);
    });
  });
  if (customInput) {
    customInput.addEventListener("input", () => {
      amountBtns.forEach((x) => { x.classList.remove("is-active"); x.setAttribute("aria-pressed", "false"); });
      setDonation(+customInput.value);
    });
  }
  setDonation(10000); // default selection

  /* ————— Partner form → pre-filled email ————— */
  const partnerForm = document.getElementById("partnerForm");
  if (partnerForm) {
    partnerForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("pName").value.trim();
      const email = document.getElementById("pEmail").value.trim();
      const role = document.getElementById("pRole").value;
      const msg = document.getElementById("pMsg").value.trim();
      if (!name || !email) { partnerForm.reportValidity(); return; }
      const subject = `Partnership application — ${name}`;
      const body = `Name: ${name}\nEmail: ${email}\nJoining as: ${role}\n\nMessage:\n${msg || "(none)"}`;
      location.href = `mailto:info@eniebifoundation.org?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  }

  /* ————— Newsletter (front-end confirmation) ————— */
  const newsForm = document.getElementById("newsletterForm");
  if (newsForm) {
    newsForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("newsEmail");
      const note = document.getElementById("newsNote");
      if (!input.checkValidity()) { newsForm.reportValidity(); return; }
      note.textContent = "✓ You're on the list — welcome to the movement!";
      input.value = "";
    });
  }

  /* ————— Lightbox for gallery photos ————— */
  const lbTargets = [...document.querySelectorAll(".gitem:not(.gitem--placeholder) img")];
  if (lbTargets.length) {
    const lb = document.createElement("div");
    lb.className = "lightbox";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "Photo viewer");
    lb.innerHTML = `
      <button class="lightbox__close" aria-label="Close photo viewer">✕</button>
      <figure style="margin:0">
        <img alt="">
        <figcaption class="lightbox__caption"></figcaption>
      </figure>`;
    document.body.appendChild(lb);
    const lbImg = lb.querySelector("img");
    const lbCap = lb.querySelector(".lightbox__caption");
    const lbClose = lb.querySelector(".lightbox__close");
    let lastFocus = null;

    const open = (img) => {
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt;
      const cap = img.closest(".gitem")?.querySelector("figcaption strong");
      lbCap.textContent = cap ? cap.textContent : "";
      lastFocus = document.activeElement;
      lb.classList.add("is-open");
      lbClose.focus();
      if (lenis) lenis.stop();
    };
    const close = () => {
      lb.classList.remove("is-open");
      if (lenis) lenis.start();
      if (lastFocus) lastFocus.focus();
    };

    lbTargets.forEach((img) => {
      const fig = img.closest(".gitem") || img;
      fig.addEventListener("click", () => open(img));
      fig.setAttribute("tabindex", "0");
      fig.setAttribute("role", "button");
      fig.setAttribute("aria-label", `View photo: ${img.alt}`);
      fig.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(img); }
      });
    });
    lbClose.addEventListener("click", close);
    lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
    addEventListener("keydown", (e) => { if (e.key === "Escape" && lb.classList.contains("is-open")) close(); });
  }

  /* ————— WhatsApp fab: entrance after short scroll ————— */
  const waFab = document.getElementById("waFab");
  if (waFab) {
    const revealFab = () => {
      if (scrollY > 280) {
        waFab.classList.add("is-visible");
        removeEventListener("scroll", revealFab);
      }
    };
    addEventListener("scroll", revealFab, { passive: true });
    revealFab();
    // Short pages: show after a moment even without scrolling
    setTimeout(() => waFab.classList.add("is-visible"), 3500);
  }

  /* ————— Parallax on mission photo ————— */
  if (hasST && !prefersReduced) {
    document.querySelectorAll("[data-parallax] img").forEach((img) => {
      gsap.fromTo(img, { y: -24 }, {
        y: 24, ease: "none",
        scrollTrigger: { trigger: img, start: "top bottom", end: "bottom top", scrub: 0.6 }
      });
    });
  }
})();
