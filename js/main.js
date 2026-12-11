/* Mladen Narandžić · interactions
   Content is fully visible without JS; animations only start once GSAP loads. */
(function () {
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

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !window.gsap || !window.ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger, window.SplitText);

  // ---------- Lenis smooth scroll ----------
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 4) });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);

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
  document.fonts.ready.then(() => {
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

    const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
    tl.to(pitch, { strokeDashoffset: 0, duration: 1.6, ease: "power2.inOut", stagger: 0.15 }, 0)
      .from(".hero-pitch .spot", { scale: 0, transformOrigin: "50% 50%", duration: 0.5 }, 0.9);
    chars.forEach((set, i) => {
      tl.from(set, { yPercent: 110, duration: 1.1, stagger: 0.045,
        onComplete: () => lines[i].classList.add("is-revealed") }, 0.15 + i * 0.25);
    });
    tl.from(".hero-photo", { yPercent: 12, autoAlpha: 0, duration: 1.4 }, 0.35)
      .from(".hero-foot > *, .hero-scroll", { y: 20, autoAlpha: 0, duration: 0.9, stagger: 0.1 }, 1.0)
      .from(".nav", { y: -20, autoAlpha: 0, duration: 0.8, clearProps: "transform" }, 0.9);

    // Phone: a short attacking move plays on loop across the half-pitch
    mm.add("(max-width: 860px)", () => {
      const svg = document.querySelector(".hero-pitch--mobile");
      if (!svg) return;
      const pass = svg.querySelector(".pass"), ball = svg.querySelector(".ball");
      const pts = [[60, 300], [150, 236], [290, 262], [214, 128]];
      const len = pass.getTotalLength();
      gsap.set(pass, { strokeDasharray: `6 7`, attr: { "stroke-dashoffset": 0 } });
      gsap.from(svg.querySelectorAll(".mates circle, .opp circle"), {
        scale: 0, transformOrigin: "50% 50%", duration: 0.5, stagger: 0.06, ease: "back.out(2)", delay: 1.2
      });
      // reveal the pass line with a mask-like clip that follows the ball
      const clipId = "passClip";
      const ns = "http://www.w3.org/2000/svg";
      const defs = document.createElementNS(ns, "defs");
      const mask = document.createElementNS(ns, "mask"); mask.id = clipId;
      const mpath = document.createElementNS(ns, "path");
      mpath.setAttribute("d", pass.getAttribute("d"));
      mpath.setAttribute("fill", "none"); mpath.setAttribute("stroke", "#fff"); mpath.setAttribute("stroke-width", "8");
      mpath.style.strokeDasharray = len; mpath.style.strokeDashoffset = len;
      mask.appendChild(mpath); defs.appendChild(mask); svg.prepend(defs);
      pass.setAttribute("mask", `url(#${clipId})`);

      const loop = gsap.timeline({ repeat: -1, repeatDelay: 1.2, delay: 1.8 });
      loop.set(ball, { attr: { cx: pts[0][0], cy: pts[0][1] } }).set(mpath, { strokeDashoffset: len });
      let acc = 0;
      for (let i = 1; i < pts.length; i++) {
        const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        acc += seg;
        loop.to(ball, { attr: { cx: pts[i][0], cy: pts[i][1] }, duration: 0.7, ease: "power2.inOut" }, ">0.35")
            .to(mpath, { strokeDashoffset: len - acc, duration: 0.7, ease: "power2.inOut" }, "<");
      }
      loop.to([pass, ball], { opacity: 0, duration: 0.5 }, "+=1.4")
          .set([pass, ball], { opacity: 1 });
      // opponents shift across as the ball travels
      const opp = gsap.to(svg.querySelectorAll(".opp circle"), {
        x: 14, duration: 2.2, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: 0.15
      });
      return () => { loop.kill(); opp.kill(); pass.removeAttribute("mask"); defs.remove(); };
    });

    // Scroll: name lines drift apart, photo sinks slower than the page
    mm.add("(min-width: 861px)", () => {
      const st = { trigger: ".hero", start: "top top", end: "bottom top", scrub: true };
      gsap.to(".hero-line--back", { xPercent: -14, scrollTrigger: st });
      gsap.to(".hero-line--front", { xPercent: 14, scrollTrigger: st });
      gsap.to(".hero-photo", { yPercent: 10, scrollTrigger: st });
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

  // ---------- Credentials rows, contact ----------
  gsap.from(".cred-row", {
    y: 20, autoAlpha: 0, duration: 0.7, stagger: 0.08, ease: "power3.out",
    scrollTrigger: { trigger: ".cred-table", start: "top 85%" }
  });
  gsap.from(".contact > *", {
    y: 30, autoAlpha: 0, duration: 1, stagger: 0.12, ease: "power3.out",
    scrollTrigger: { trigger: ".contact", start: "top 75%" }
  });
})();
