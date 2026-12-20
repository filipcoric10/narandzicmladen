/* Mladen Narandžić · interactions
   Content is fully visible without JS; animations only start once GSAP loads. */
(function () {
  const t0 = document.documentElement.lang.startsWith("sr")
    ? { copied: "Mejl adresa je kopirana", kickOff: "Početak" }
    : { copied: "Email address copied", kickOff: "Kick-off" };

  // ---------- No single word on the last line: bind the last two words ----------
  document.querySelectorAll("main p, main li, main dd, main h2, main h3, .hero-meta span, footer p").forEach((el) => {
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

  // ---------- Hero intro ----------
  // Starts only when the font, the photo and the page itself are ready (1.5 s at most), so nothing loads mid-animation.
  // While it plays, a busy moment slows the motion down for a frame instead of making it skip ahead.
  const photo = document.querySelector(".hero-photo");
  const quiet = (p) => Promise.resolve(p).catch(() => {});
  const loaded = new Promise((r) => document.readyState === "complete" ? r() : window.addEventListener("load", r, { once: true }));
  Promise.race([
    Promise.all([quiet(document.fonts.load('800 100px "Archivo"', "MLADENRŽIĆ")), quiet(photo.decode()), loaded]),
    new Promise((r) => setTimeout(r, 1500))
  ]).then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))).then(() => {
    // the fallback in <head> has already shown the hero: leave it, do not hide it again
    const intro = root.classList.contains("intro");
    root.classList.remove("intro");
    gsap.ticker.lagSmoothing(intro ? 50 : 0, 17);
    if (intro) {
    const lines = gsap.utils.toArray(".hero-line");
    let chars = [];
    if (window.SplitText) {
      lines.forEach((line) => {
        const split = new SplitText(line, { type: "chars", charsClass: "char" });
        split.chars.forEach((c) => {
          const mask = document.createElement("span");
          mask.className = "char-mask";
          c.parentNode.insertBefore(mask, c);
          mask.appendChild(c);
        });
        chars.push(split.chars);
      });
    }

    const pitch = gsap.utils.toArray(".hero-pitch .draw").filter((el) => el.closest("svg").getClientRects().length);
    pitch.forEach((el) => {
      const len = el.getTotalLength();
      gsap.set(el, { strokeDasharray: len, strokeDashoffset: len });
    });

    const tl = gsap.timeline({ paused: true, defaults: { ease: "expo.out" }, onComplete: () => gsap.ticker.lagSmoothing(0) });
    tl.to(pitch, { strokeDashoffset: 0, duration: 1.6, ease: "power2.inOut", stagger: 0.15 }, 0)
      .from(".hero-pitch .spot", { scale: 0, transformOrigin: "50% 50%", duration: 0.5 }, 0.9);
    chars.forEach((set, i) => {
      tl.from(set, { yPercent: 110, duration: 1.1, stagger: 0.045,
        onComplete: () => lines[i].classList.add("is-revealed") }, 0.15 + i * 0.25);
    });
    // Photo rises softly. It moves on y; the scroll effect below uses yPercent,
    // so the two never fight over the same value (that made the photo jump on the first scroll).
    const photoIn = gsap.timeline({ paused: true, delay: 0.25 })
      .fromTo(photo, { y: 64, scale: 0.965, transformOrigin: "50% 100%" }, { y: 0, scale: 1, duration: 2, ease: "power3.out" }, 0)
      .fromTo(photo, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.3, ease: "sine.out" }, 0);
    tl.from(".hero-foot > *, .hero-scroll", { y: 20, autoAlpha: 0, duration: 0.9, stagger: 0.1 }, 1.0)
      .from(".nav", { y: -20, autoAlpha: 0, duration: 0.8, clearProps: "transform" }, 0.9);
    // everything is set up and painted in its first position; start on a clean frame
    requestAnimationFrame(() => requestAnimationFrame(() => { tl.play(); photoIn.play(); }));
    }

    // Phone: a short attacking move plays on loop across the half-pitch
    mm.add("(max-width: 860px)", () => {
      const svg = document.querySelector(".hero-pitch--mobile");
      if (!svg) return;
      const ball = svg.querySelector(".ball");
      const lines = gsap.utils.toArray(svg.querySelectorAll(".passes line"));
      const pts = [[60, 232], [150, 182], [290, 202], [214, 98]];
      const figures = svg.querySelectorAll(".mates circle, .opp circle");
      const collapse = () => lines.forEach((l, i) => gsap.set(l, { attr: { x2: pts[i][0], y2: pts[i][1] } }));

      // ball and players appear together
      collapse();
      gsap.set(ball, { x: pts[0][0], y: pts[0][1], autoAlpha: 0 });
      if (intro) gsap.from(figures, { scale: 0, transformOrigin: "50% 50%", duration: 0.5, stagger: 0.06, ease: "back.out(2)", delay: 1.2 });
      gsap.to(ball, { autoAlpha: 1, duration: 0.4, delay: 1.2 });

      // each pass: the ball travels and its dashed line grows behind it; all lines stay until the move ends
      const loop = gsap.timeline({ repeat: -1, repeatDelay: 0.8, delay: 2.2 });
      loop.add(() => {}).set(lines, { autoAlpha: 1 });
      for (let i = 1; i < pts.length; i++) {
        loop.to(ball, { x: pts[i][0], y: pts[i][1], duration: 0.7, ease: "power2.inOut" }, ">0.35")
            .to(lines[i - 1], { attr: { x2: pts[i][0], y2: pts[i][1] }, duration: 0.7, ease: "power2.inOut" }, "<");
      }
      loop.to([lines, ball], { autoAlpha: 0, duration: 0.5 }, "+=1.4")
          .add(collapse)
          .set(ball, { x: pts[0][0], y: pts[0][1] })
          .to(ball, { autoAlpha: 1, duration: 0.3 });
      // opponents shift across as the ball travels
      const opp = gsap.to(svg.querySelectorAll(".opp circle"), {
        x: 14, duration: 2.2, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: 0.15
      });
      return () => { loop.kill(); opp.kill(); };
    });

    // Scroll: name lines drift apart, photo sinks slower than the page
    mm.add("(min-width: 861px)", () => {
      const st = { trigger: ".hero", start: "top top", end: "bottom top", scrub: true };
      gsap.to(".hero-line--back", { xPercent: -14, scrollTrigger: st });
      gsap.to(".hero-line--front", { xPercent: 14, scrollTrigger: st });
      gsap.fromTo(".hero-photo", { yPercent: 0 }, { yPercent: 10, ease: "none", immediateRender: false, scrollTrigger: st });
      gsap.to(".hero-pitch", { scale: 1.15, transformOrigin: "50% 62%", scrollTrigger: st });
    });
  });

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
