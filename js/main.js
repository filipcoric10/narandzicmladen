/* Mladen Narandžić · interactions
   Content is fully visible without JS; animations only start once GSAP loads. */
(function () {
  const t0 = document.documentElement.lang.startsWith("sr")
    ? { copied: "Mejl adresa je kopirana", kickOff: "Početak" }
    : { copied: "Email address copied", kickOff: "Kick-off" };

  // ---------- No single word on the last line: bind the last two words ----------
  document.querySelectorAll("main p, main li, main dd, main h2, main h3, .hero-title, .hero-sub, .report-notes li, footer p").forEach((el) => {
    if (el.matches("[data-reveal-words]")) return;
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = []; let n;
    while ((n = tw.nextNode())) if (n.data.trim()) nodes.push(n);
    const last = nodes[nodes.length - 1];
    if (!last) return;
    const words = el.textContent.trim().split(/\s+/);
    if (words.length < 3) return;
    if (/\S\s+\S+\s*$/.test(last.data)) last.data = last.data.replace(/\s+(\S+\s*)$/, "\u00a0$1");
  });

  // ---------- Contact form: sent in the background, the answer shows under the button ----------
  const form = document.querySelector(".contact-form");
  if (form) {
    const sr = document.documentElement.lang.startsWith("sr");
    const msg = sr
      ? { missing: "Popunite ime, mejl i poruku.", email: "Proverite mejl adresu.", sending: "Šaljem…", ok: "Hvala! Poruka je poslata, Mladen će vam se javiti.", fail: "Poruka nije poslata. Pišite direktno na mladen@narandzic.com." }
      : { missing: "Please fill in your name, email and message.", email: "Please check the email address.", sending: "Sending…", ok: "Thank you! Your message has been sent and Mladen will get back to you.", fail: "The message was not sent. Please write directly to mladen@narandzic.com." };
    const status = form.querySelector(".cf-status");
    const btn = form.querySelector(".cf-send");
    const say = (text, err) => { status.textContent = text; status.classList.toggle("is-error", !!err); };
    form.addEventListener("input", (e) => { if (e.target.getAttribute("aria-invalid")) e.target.removeAttribute("aria-invalid"); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const bad = [...form.querySelectorAll("[required]")].filter((f) => !f.value.trim() || (f.type === "email" && !f.checkValidity()));
      form.querySelectorAll("[aria-invalid]").forEach((f) => f.removeAttribute("aria-invalid"));
      if (bad.length) {
        bad.forEach((f) => f.setAttribute("aria-invalid", "true"));
        bad[0].focus();
        const onlyEmail = bad.length === 1 && bad[0].type === "email" && bad[0].value.trim();
        say(onlyEmail ? msg.email : msg.missing, true);
        return;
      }
      if (form.elements._honey.value) return;
      const data = Object.fromEntries(new FormData(form));
      delete data._honey;
      data._subject = (sr ? "Upit sa sajta: " : "Website enquiry: ") + data.name + (data.club ? ", " + data.club : "");
      data._template = "table";
      data._replyto = data.email;
      btn.disabled = true;
      say(msg.sending);
      fetch("https://formsubmit.co/ajax/mladen@narandzic.com", {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data)
      })
        .then((r) => r.json().then((j) => { if (!r.ok || String(j.success) !== "true") throw new Error(j.message || r.status); }))
        .then(() => { form.reset(); say(msg.ok); })
        .catch(() => say(msg.fail, true))
        .finally(() => { btn.disabled = false; });
    });
  }

  const nav = document.querySelector(".nav");
  const toggle = document.querySelector(".nav-toggle");
  const links = document.getElementById("nav-links");

  // ---------- Mobile menu ----------
  function setMenu(open) {
    toggle.setAttribute("aria-expanded", String(open));
    links.classList.toggle("is-open", open);
    document.body.style.overflow = open ? "hidden" : "";
  }
  toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
  links.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

  // ---------- Language switch: open the other version at the section being read ----------
  document.querySelectorAll(".lang a:not([aria-current])").forEach((a) => {
    const base = a.getAttribute("href");
    a.addEventListener("click", () => {
      const read = [...document.querySelectorAll("main > section[id]")].filter((s) => s.getBoundingClientRect().top < window.innerHeight / 2).pop();
      a.setAttribute("href", base + (read ? "#" + read.id : ""));
    });
  });

  // ---------- Nav background after scrolling ----------
  const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ---------- Lightbox for analysis frames ----------
  const dlg = document.querySelector(".lightbox");
  if (dlg && dlg.showModal) {
    const dImg = dlg.querySelector("img"), dVid = dlg.querySelector("video"), dCap = dlg.querySelector(".lightbox-cap");
    document.querySelectorAll(".shot-open").forEach((btn) => {
      btn.addEventListener("click", () => {
        const img = btn.querySelector("img"), src = btn.dataset.video;
        dImg.hidden = !!src; dVid.hidden = !src;
        if (src) { dVid.src = src; dVid.play().catch(() => {}); }
        else { dImg.src = img.currentSrc || img.src; dImg.alt = img.alt; }
        dCap.textContent = btn.closest(".shot").querySelector(".shot-cap").textContent;
        dlg.showModal();
      });
    });
    dlg.addEventListener("close", () => { dVid.pause(); dVid.removeAttribute("src"); dVid.load(); });
    dlg.querySelector(".lightbox-close").addEventListener("click", () => dlg.close());
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  }

  // ---------- Inline highlights video: plays only while on screen ----------
  const reelVid = document.querySelector(".shot--video video");
  if (reelVid && "IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { reelVid.preload = "auto"; reelVid.play().catch(() => {}); }
      else reelVid.pause();
    }, { threshold: 0.35 }).observe(reelVid);
  }

  // ---------- Contact: copy button, footer clock ----------
  const copyBtn = document.querySelector(".contact-copy");
  if (copyBtn) {
    if (!navigator.clipboard) copyBtn.hidden = true;
    const status = document.querySelector(".contact-status");
    let timer;
    copyBtn.addEventListener("click", () => {
      navigator.clipboard.writeText(copyBtn.dataset.copy).then(() => {
        copyBtn.classList.add("is-done"); status.textContent = t0.copied;
        clearTimeout(timer);
        timer = setTimeout(() => { copyBtn.classList.remove("is-done"); status.textContent = ""; }, 2000);
      }).catch(() => {});
    });
  }
  const clock = document.querySelector(".footer-clock");
  if (clock) {
    const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Belgrade" });
    const tick = () => { clock.querySelector("time").textContent = fmt.format(new Date()); };
    tick(); clock.hidden = false;
    setInterval(tick, 10000);
  }

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  if (reduce || !window.gsap || !window.ScrollTrigger) { root.classList.remove("intro"); return; }

  gsap.registerPlugin(ScrollTrigger, window.SplitText);

  // ---------- Lenis smooth scroll ----------
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 4) });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));

    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener("click", (e) => {
        const id = a.getAttribute("href");
        const target = id === "#top" ? 0 : document.querySelector(id);
        if (target === null) return;
        e.preventDefault();
        lenis.scrollTo(target, { offset: id === "#top" ? 0 : -70 });
      });
    });
  }

  const mm = gsap.matchMedia();

  // ---------- Hero intro: "portfolio zoom" ----------
  // Small analysis frames (pitch, heat map, pass network, shot map...) pop up around the screen,
  // line up in a grid, and the middle frame, the heat map, zooms in until the hero takes over.
  // Plays once per visit; with reduced motion or on a repeat visit the hero simply appears.
  const F = "#0b4a35", D = "#083827", C = "#efe7d6", O = "#ff5a10";
  const pitch = (bg, ln) => `<rect width="160" height="100" fill="${bg}"/><g fill="none" stroke="${ln}" stroke-width="1.2" opacity=".55"><rect x="6" y="6" width="148" height="88"/><line x1="80" y1="6" x2="80" y2="94"/><circle cx="80" cy="50" r="13"/><rect x="6" y="28" width="22" height="44"/><rect x="132" y="28" width="22" height="44"/></g>`;
  // heat map spots: x, y, radius, colour, opacity from the centre out (gradients, not a blur filter, so the zoom stays smooth)
  const heat = [
      [100, 34, 36, O, [0.741, 0.709, 0.605, 0.435, 0.247, 0.106, 0.033, 0.007, 0]],
      [118, 44, 32, O, [0.462, 0.43, 0.342, 0.226, 0.121, 0.051, 0.016, 0.004, 0]],
      [70, 64, 34, C, [0.389, 0.367, 0.302, 0.207, 0.114, 0.048, 0.015, 0.003, 0]],
      [44, 40, 30, C, [0.192, 0.177, 0.137, 0.088, 0.046, 0.019, 0.006, 0.002, 0]]
  ];
  const tiles = [
    // pass network
    `${pitch(F, C)}<g fill="none" stroke="${C}" stroke-width="1.6" opacity=".8"><path d="M30 50L56 28L56 72L30 50M56 28L92 40L56 72M92 40L92 66L56 72M92 40L120 30M92 66L122 72"/></g><g fill="${C}"><circle cx="30" cy="50" r="4"/><circle cx="56" cy="28" r="5"/><circle cx="56" cy="72" r="4"/><circle cx="92" cy="40" r="6"/><circle cx="92" cy="66" r="4"/><circle cx="120" cy="30" r="4"/><circle cx="122" cy="72" r="4"/></g>`,
    // formation 4-3-3
    `${pitch(F, C)}<g fill="${C}">${[[20,50],[42,20],[42,40],[42,60],[42,80],[70,32],[66,50],[70,68],[104,22],[110,50],[104,78]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4.5"/>`).join("")}</g><g fill="none" stroke="${C}" stroke-width="1.6">${[[132,34],[132,66],[140,50]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4"/>`).join("")}</g>`,
    // stats bars
    `<rect width="160" height="100" fill="${C}"/><g font-family="Archivo, sans-serif" font-weight="700" font-size="7" fill="${F}"><text x="12" y="20">BUILD-UP</text><text x="12" y="44">HIGH PRESS</text><text x="12" y="68">TRANSITIONS</text></g><g fill="${F}"><rect x="12" y="24" width="96" height="7" rx="2"/><rect x="12" y="48" width="64" height="7" rx="2"/><rect x="12" y="72" width="118" height="7" rx="2"/></g><rect x="108" y="24" width="40" height="7" rx="2" fill="${F}" opacity=".25"/><rect x="76" y="48" width="72" height="7" rx="2" fill="${F}" opacity=".25"/>`,
    // the hero, in small: copy on the left, three report sheets and Mladen on the right
    `<rect width="160" height="100" fill="${F}"/><rect x="12" y="30" width="50" height="7" fill="${C}"/><rect x="12" y="40" width="42" height="7" fill="${C}"/><rect x="12" y="50" width="46" height="7" fill="${O}"/><rect x="12" y="64" width="54" height="3" fill="${C}" opacity=".6"/><rect x="12" y="72" width="24" height="7" rx="2" fill="${O}"/><g fill="${C}"><rect x="78" y="14" width="34" height="46" rx="2" transform="rotate(-8 95 37)"/><rect x="100" y="10" width="34" height="46" rx="2"/><rect x="122" y="14" width="34" height="46" rx="2" transform="rotate(8 139 37)"/></g><path d="M104 100c0-18 6-26 14-26s14 8 14 26z" fill="${D}"/><circle cx="118" cy="64" r="9" fill="#d9b8a0"/>`,
    // heat map: the middle frame, the one that zooms in
    `<defs>${heat.map(([, , , c, st], i) => `<radialGradient id="pzh${i}">${st.map((o, k) => `<stop offset="${k / 8}" stop-color="${c}" stop-opacity="${o}"/>`).join("")}</radialGradient>`).join("")}</defs>${pitch(D, C)}${heat.map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#pzh${i})"/>`).join("")}`,
    // shot map
    `${pitch(D, C)}<g fill="${O}">${[[128,40],[136,52],[124,60],[140,46],[118,48]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i%2?3:4.5}"/>`).join("")}</g><g fill="none" stroke="${C}" stroke-width="1.4">${[[112,30],[110,70],[130,72]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.5"/>`).join("")}</g>`,
    // match timeline
    `<rect width="160" height="100" fill="${D}"/>${[22,40,58,76].map((y,r)=>`<rect x="12" y="${y}" width="136" height="9" rx="2" fill="${F}"/>` + [18,52,90,120].map((x,i)=>`<rect x="${x + r*6}" y="${y}" width="${8 + ((r+i)%3)*5}" height="9" rx="1" fill="${(r+i)%2?C:O}" opacity="${(r+i)%2?.85:1}"/>`).join("")).join("")}<line x1="96" y1="16" x2="96" y2="90" stroke="${C}" stroke-width="1.4"/>`,
    // corner routine
    `${pitch(F, C)}<g fill="none" stroke="${O}" stroke-width="2" stroke-linecap="round"><path d="M152 8Q130 20 136 46"/><path d="M120 34L132 42" stroke="${C}"/><path d="M118 60Q126 54 134 50" stroke="${C}"/></g><g fill="${C}"><circle cx="120" cy="34" r="3.5"/><circle cx="118" cy="60" r="3.5"/><circle cx="138" cy="50" r="3"/></g>`,
    // pressing zone
    `${pitch(C, F)}<rect x="96" y="10" width="44" height="34" rx="3" fill="${O}" opacity=".25"/><g fill="${F}">${[[104,22],[126,30],[110,60],[86,40]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4"/>`).join("")}</g><g fill="none" stroke="${F}" stroke-width="1.6"><circle cx="118" cy="22" r="4"/><circle cx="132" cy="48" r="4"/></g><path d="M86 40Q100 30 112 24" fill="none" stroke="${O}" stroke-width="2"/>`
  ];

  // the dossier fans out and its bars and arrows draw on a CSS loop; nothing to run here
  const runHeroLoop = () => {};

  const heroIn = () => gsap.timeline({ defaults: { ease: "power3.out" } })
    .from(".nav", { y: -20, autoAlpha: 0, duration: 0.7, clearProps: "transform" }, 0)
    .from(".hero-title span", { yPercent: 40, autoAlpha: 0, duration: 0.9, stagger: 0.12 }, 0.05)
    .from(".hero-sub, .hero-cta, .hero-list", { y: 22, autoAlpha: 0, duration: 0.8, stagger: 0.08 }, 0.25)
    .from(".dossier .dz", { y: 80, autoAlpha: 0, duration: 1, stagger: 0.12, ease: "expo.out" }, 0.15)
    .from(".profile", { y: 90, autoAlpha: 0, duration: 1.1, ease: "expo.out" }, 0.45);

  const quiet = (p) => Promise.resolve(p).catch(() => {});
  const fontReady = quiet(document.fonts.load('800 80px "Archivo"', "KNOW"));
  const firstVisit = (() => { try { const seen = sessionStorage.getItem("pz"); sessionStorage.setItem("pz", "1"); return !seen; } catch (e) { return true; } })();
  const intro = root.classList.contains("intro");
  if (!intro) { runHeroLoop(); }
  else if (!firstVisit) {
    Promise.race([fontReady, new Promise((r) => setTimeout(r, 1200))]).then(() => { root.classList.remove("intro"); heroIn(); });
  } else playZoom();
  function playZoom() {
    const pz = document.createElement("div");
    pz.className = "pz";
    pz.setAttribute("aria-hidden", "true");
    pz.innerHTML = `<div class="pz-grid">${tiles.map((t) => `<div class="pz-tile"><svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice">${t}</svg></div>`).join("")}</div>`;
    document.body.appendChild(pz);
    const grid = pz.querySelector(".pz-grid");
    const cells = gsap.utils.toArray(pz.querySelectorAll(".pz-tile"));
    const mid = cells[4];
    const vw = innerWidth, vh = innerHeight;
    cells.forEach((c, i) => gsap.set(c, {
      x: gsap.utils.random(-vw * 0.32, vw * 0.32), y: gsap.utils.random(-vh * 0.3, vh * 0.3),
      scale: gsap.utils.random(0.55, 0.85), autoAlpha: 0, zIndex: i === 4 ? 2 : 1, force3D: false
    }));
    const order = gsap.utils.shuffle(cells.filter((c) => c !== mid)).concat(mid);
    const pace = 1.6; // whole intro, tiles and zoom, ends in about 2.4 s
    const tl = gsap.timeline({ defaults: { force3D: false } }).timeScale(pace);
    tl.to(order, { autoAlpha: 1, duration: 0.12, stagger: 0.11, ease: "none" }, 0.15)
      .to(cells, { x: 0, y: 0, scale: 1, duration: 0.9, ease: "expo.inOut", stagger: 0.015 }, "+=0.2")
      .add(() => {
        // zoom so that the middle frame covers the whole screen
        const r = mid.getBoundingClientRect();
        const k = Math.max(innerWidth / r.width, innerHeight / r.height) * 1.02;
        const g = grid.getBoundingClientRect();
        const ox = r.left + r.width / 2 - g.left, oy = r.top + r.height / 2 - g.top;
        const dx = innerWidth / 2 - (r.left + r.width / 2), dy = innerHeight / 2 - (r.top + r.height / 2);
        gsap.set(grid, { transformOrigin: `${ox}px ${oy}px`, force3D: false });
        gsap.timeline({ defaults: { force3D: false } }).timeScale(pace)
          .to(grid, { x: dx, y: dy, scale: k, duration: 1.1, ease: "expo.inOut" })
          .add(() => { root.classList.remove("intro"); heroIn(); }, 0.75)
          .to(pz, { autoAlpha: 0, duration: 0.35, ease: "power1.out", onComplete: () => pz.remove() }, 0.85);
      }, "+=0.25");
  }

  // ---------- About: words light up while reading ----------
  const lead = document.querySelector("[data-reveal-words]");
  if (lead && window.SplitText) {
    const words = new SplitText(lead, { type: "words" }).words;
    // keep the last two words together so the final line never holds a single word
    if (words.length > 2) {
      const a = words[words.length - 2], b = words[words.length - 1];
      const keep = document.createElement("span");
      keep.style.whiteSpace = "nowrap";
      a.parentNode.insertBefore(keep, a);
      let n = a; while (n) { const next = n.nextSibling; keep.appendChild(n); if (n === b) break; n = next; }
    }
    gsap.fromTo(words, { opacity: 0.2 }, {
      opacity: 1, stagger: 0.1, ease: "none",
      scrollTrigger: { trigger: lead, start: "top 80%", end: "bottom 45%", scrub: true }
    });
  }
  gsap.from(".about-body p", {
    y: 24, autoAlpha: 0, duration: 0.9, stagger: 0.12, ease: "power3.out",
    scrollTrigger: { trigger: ".about-body", start: "top 85%" }
  });

  // ---------- Season strip: year slides in like a scoreboard ----------
  gsap.from(".season-year", {
    xPercent: -20, autoAlpha: 0, duration: 1.2, ease: "expo.out",
    scrollTrigger: { trigger: ".season", start: "top 75%" }
  });
  gsap.from(".season-text > *", {
    y: 24, autoAlpha: 0, duration: 0.9, stagger: 0.12, ease: "power3.out",
    scrollTrigger: { trigger: ".season", start: "top 70%" }
  });

  // ---------- Tactical board: players move in, then passing lanes draw ----------
  const arrows = gsap.utils.toArray(".board-arrows path");
  arrows.forEach((p) => {
    if (p.classList.contains("dashed")) return;
    const len = p.getTotalLength();
    gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
  });
  const boardTl = gsap.timeline({ scrollTrigger: { trigger: ".board", start: "top 75%" } });
  boardTl
    .from(".board-own circle", { x: -40, autoAlpha: 0, duration: 0.7, stagger: 0.06, ease: "power3.out" })
    .from(".board-opp circle", { x: 40, autoAlpha: 0, duration: 0.7, stagger: 0.06, ease: "power3.out" }, 0.1)
    .to(arrows.filter((p) => !p.classList.contains("dashed")), { strokeDashoffset: 0, duration: 0.9, stagger: 0.18, ease: "power2.inOut" }, 0.6)
    .from(".board-arrows .dashed", { autoAlpha: 0, duration: 0.5 }, 1.1);

  gsap.utils.toArray(".work-list li").forEach((li) => {
    gsap.from(li, {
      y: 30, autoAlpha: 0, duration: 0.9, ease: "power3.out",
      scrollTrigger: { trigger: li, start: "top 88%" }
    });
  });

  // ---------- Samples: pinned horizontal scroll on desktop ----------
  mm.add("(min-width: 1000px)", () => {
    const section = document.querySelector(".samples");
    const track = document.querySelector(".samples-track");
    section.classList.add("is-horizontal");
    const distance = () => track.scrollWidth - window.innerWidth;
    const scroller = gsap.to(track, {
      x: () => -distance(), ease: "none",
      scrollTrigger: {
        trigger: section, start: "top top", end: () => "+=" + distance(),
        pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1
      }
    });
    // each frame settles from a slight zoom and wipes in as it slides into view
    gsap.utils.toArray(".shot").forEach((shot) => {
      const img = shot.querySelector("img");
      gsap.fromTo(shot.querySelector(".shot-media"), { clipPath: "inset(0 0 0 30%)" }, {
        clipPath: "inset(0 0 0 0%)", ease: "none",
        scrollTrigger: { trigger: shot, containerAnimation: scroller, start: "left 95%", end: "left 55%", scrub: true }
      });
      if (img) gsap.fromTo(img, { scale: 1.18 }, {
        scale: 1, ease: "none",
        scrollTrigger: { trigger: shot, containerAnimation: scroller, start: "left right", end: "center center", scrub: true }
      });
      gsap.from(shot.querySelector(".shot-text"), {
        y: 20, autoAlpha: 0, duration: 0.6,
        scrollTrigger: { trigger: shot, containerAnimation: scroller, start: "left 70%", toggleActions: "play none none reverse" }
      });
    });
    return () => section.classList.remove("is-horizontal");
  });
  mm.add("(max-width: 999px)", () => {
    gsap.utils.toArray(".shot").forEach((shot) => {
      gsap.from(shot, { y: 40, autoAlpha: 0, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: shot, start: "top 88%" } });
    });
  });

  // ---------- Last section to footer: the section stays put, the footer slides up over it ----------
  const contact = document.querySelector(".contact"), last = document.querySelector(".career");
  if (contact) contact.classList.add("is-light");
  if (last) {
    last.classList.add("is-sticky");
    // a section taller than the screen sticks once its bottom edge is reached
    const setStick = () => last.style.setProperty("--stick", Math.min(0, window.innerHeight - last.offsetHeight) + "px");
    new ResizeObserver(setStick).observe(last);
    window.addEventListener("resize", setStick);
    setStick();
  }

  // ---------- Video coding panel: the match runs, events get tagged, counted and named ----------
  const coding = document.querySelector(".coding");
  if (coding) {
    const $ = (q) => coding.querySelector(q);
    const state = { m: 0 }, run = 10;
    const tags = gsap.utils.toArray(coding.querySelectorAll(".coding-track i")).map((el) => {
      const row = el.closest(".coding-row");
      const mark = el.classList.contains("mark");
      return { el, row, mark, at: +el.dataset.min, len: parseFloat(el.style.width) * 0.9, name: el.dataset.name || row.firstElementChild.textContent };
    }).sort((a, b) => a.at - b.at || a.mark - b.mark);
    const bars = tags.filter((t) => !t.mark).map((t) => t.el), marks = tags.filter((t) => t.mark).map((t) => t.el);
    const goals = (done, team) => done.filter((t) => t.el.matches(".goal." + team)).length;
    const counts = [...coding.querySelectorAll(".coding-row")].map((row) => ({ row, out: row.querySelector(".coding-count") }));
    const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };
    const draw = () => {
      const done = tags.filter((t) => t.at <= state.m), last = done[done.length - 1];
      put($(".coding-min"), Math.floor(state.m) + "'");
      put($(".coding-score"), goals(done, "own") + "–" + goals(done, "opp"));
      counts.forEach((c) => put(c.out, String(done.filter((t) => t.row === c.row).length)));
      put($(".coding-now-tag"), last ? last.at + "' " + last.name : t0.kickOff);
      put($(".coding-now-note"), last ? last.el.dataset.note : "");
    };
    const codingTl = gsap.timeline({ repeat: -1, repeatDelay: 0.3, paused: true });
    codingTl.set(bars, { scaleX: 0, autoAlpha: 1 }, 0).set(marks, { scale: 0, autoAlpha: 1 }, 0)
      .fromTo(coding.querySelector(".coding-playhead"), { left: "0%" }, { left: "100%", duration: run, ease: "none" }, 0)
      .fromTo(state, { m: 0 }, { m: 90, duration: run, ease: "none", onUpdate: draw }, 0);
    tags.forEach((t) => codingTl.to(t.el, t.mark
      ? { scale: 1, duration: 0.4, ease: "back.out(2.5)" }
      : { scaleX: 1, duration: (t.len / 90) * run, ease: "none" }, (t.at / 90) * run));
    codingTl.to(tags.map((t) => t.el), { autoAlpha: 0, duration: 0.5 }, run + 3);
    // wait at kick-off, start the moment the panel shows up, rewind once it is off screen
    const kickOff = () => { codingTl.pause(0); gsap.set(bars, { scaleX: 0 }); gsap.set(marks, { scale: 0 }); state.m = 0; draw(); };
    kickOff();
    new IntersectionObserver(([e]) => { if (e.isIntersecting) codingTl.play(); else kickOff(); }).observe(coding);
  }

  // ---------- Arriving with #section: the pinned samples add height, so land there once it is measured ----------
  if (location.hash.length > 1) {
    const land = () => {
      const target = document.getElementById(location.hash.slice(1));
      if (!target || target.matches(".hero")) return;
      ScrollTrigger.refresh();
      if (lenis) lenis.resize();
      const y = target.getBoundingClientRect().top + window.scrollY - 70;
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y);
    };
    if (document.readyState === "complete") land(); else window.addEventListener("load", land);
  }

  // ---------- Timeline line grows with scroll ----------
  const timeline = document.querySelector(".timeline");
  if (timeline) {
    gsap.fromTo(timeline, { "--progress": 0 }, {
      "--progress": 1, ease: "none",
      scrollTrigger: { trigger: timeline, start: "top 75%", end: "bottom 60%", scrub: true }
    });
    gsap.utils.toArray(".timeline-item").forEach((item) => {
      gsap.from(item, {
        y: 30, autoAlpha: 0, duration: 0.9, ease: "power3.out",
        scrollTrigger: { trigger: item, start: "top 82%" }
      });
    });
  }

  // ---------- Playing career: rows unfold one after another, like an accordion ----------
  // Each row hinges on its top edge. A folded row takes no height, so the rows below it
  // ride up and sit right under it; as it opens they slide down into place.
  const foldRows = gsap.utils.toArray(".fold-row");
  if (foldRows.length) {
    const angles = foldRows.map(() => ({ a: -88 }));
    const draw = () => {
      let shift = 0;
      foldRows.forEach((row, i) => {
        const open = Math.cos(angles[i].a * Math.PI / 180), h = row.offsetHeight;
        gsap.set(row, { y: shift, rotateX: angles[i].a, filter: `brightness(${0.5 + 0.5 * open})` });
        shift -= h * (1 - open);
      });
    };
    const fold = gsap.timeline({
      defaults: { ease: "power1.inOut", duration: 1 },
      onUpdate: draw,
      scrollTrigger: { trigger: ".career-fold", start: "top 80%", end: "bottom 70%", scrub: 0.6, onRefresh: draw }
    });
    angles.forEach((ang, i) => fold.to(ang, { a: 0 }, i * 0.7));
    draw();
  }

  // ---------- Testimonials: card rises, the frame gets drawn on, then the key words are marked ----------
  gsap.utils.toArray(".quote").forEach((q) => {
    const drawn = q.querySelector(".quote-frame-drawn");
    const tl = gsap.timeline({ scrollTrigger: { trigger: q, start: "top 72%" } });
    tl.from(q, { y: 40, autoAlpha: 0, duration: 0.9, ease: "power3.out" });
    if (drawn) {
      tl.fromTo(drawn, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 1.6, ease: "power2.inOut" }, 0.7)
        .fromTo(q.querySelector(".quote-frame-edge"), { left: "0%" }, { left: "100%", duration: 1.6, ease: "power2.inOut" }, 0.7);
    }
    const sk = q.querySelector(".quote-sketch");
    if (sk) {
      const $ = (s) => sk.querySelectorAll(s);
      const draw = (s, at, d) => { if ($(s).length) tl.from($(s), { strokeDashoffset: 1, autoAlpha: 0, duration: d, ease: "power2.inOut" }, at); };
      const show = (s, at) => { if ($(s).length) tl.from($(s), { autoAlpha: 0, duration: 0.4 }, at); };
      draw(".curve", 0.4, 1.3); show(".above", 1.2);
      tl.from($(".pop"), { scale: 0, transformOrigin: "50% 100%", duration: 0.5, stagger: 0.05, ease: "back.out(1.7)" }, sk.querySelector(".curve") ? 1.5 : 0.4);
      // the analysis builds up: back line, space behind it, the run, the pass
      draw(".chain", 1.1, 0.8); draw(".zone-edge", 1.7, 0.8); show(".zone:not(.above)", 2.2);
      draw(".run", 2.4, 0.7); show(".run-head", 3);
      draw(".pass", 2.9, 0.8); show(".pass-head", 3.6);
    }
    q.querySelectorAll(".pen").forEach((pen, i) => {
      const at = (drawn ? 1.9 : sk && sk.querySelector(".pass") ? 3.6 : 1.7) + i * 0.45, path = pen.querySelector("path");
      if (path) tl.from(path, { strokeDashoffset: 1, autoAlpha: 0, duration: 0.8, ease: "power2.inOut" }, at);
      else tl.from(pen, { backgroundSize: drawn ? "0% 3px" : "0% 2px", duration: 0.7, ease: "power2.inOut" }, at);
    });
  });

  // ---------- Credentials rows, contact ----------
  gsap.from(".cred-key", {
    y: 20, autoAlpha: 0, duration: 0.7, ease: "power3.out",
    scrollTrigger: { trigger: ".cred-key", start: "top 88%" }
  });
  gsap.from(".cred-row", {
    y: 20, autoAlpha: 0, duration: 0.7, stagger: 0.08, ease: "power3.out",
    scrollTrigger: { trigger: ".cred-table", start: "top 85%" }
  });
  gsap.from(".contact-main > *", {
    y: 30, autoAlpha: 0, duration: 1, stagger: 0.12, ease: "power3.out",
    scrollTrigger: { trigger: ".contact", start: "top 75%" }
  });
})();
