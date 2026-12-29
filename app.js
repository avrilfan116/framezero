(() => {
  const cfg = window.SITE_CONFIG;
  if (!cfg) return;

  function tgLink(message) {
    const base = `https://t.me/${cfg.telegramUsername}`;
    return message ? `${base}?text=${encodeURIComponent(message)}` : base;
  }

  // 1. Bind brand name, hero texts, and Telegram CTA URLs
  document.title = `${cfg.brandName} — Киношный AI Видеопродакшн | Портфолио`;
  document.querySelectorAll('[data-bind="brandName"]').forEach(el => (el.textContent = cfg.brandName));
  document.querySelectorAll('[data-bind="brandTagline"]').forEach(el => (el.textContent = cfg.brandTagline));
  document.querySelectorAll('[data-bind="cityOrLabel"]').forEach(el => (el.textContent = cfg.cityOrLabel));

  document.getElementById("hero-l1").textContent = cfg.hero.titleLine1;
  document.getElementById("hero-accent").textContent = cfg.hero.titleAccent;
  document.getElementById("hero-l2").textContent = cfg.hero.titleLine2;
  document.getElementById("hero-subtitle").textContent = cfg.hero.subtitle;
  document.getElementById("hero-cta-1").textContent = cfg.hero.primaryCta;
  document.getElementById("hero-cta-2").textContent = cfg.hero.secondaryCta;

  const defaultMsg = "Здравствуйте! Посмотрел(а) ваше портфолио AI-видео, хочу обсудить ролик.";
  document.querySelectorAll(".js-tg-cta").forEach(a => a.setAttribute("href", tgLink(defaultMsg)));

  const copyLabel = document.getElementById("copy-tg-label");
  if (copyLabel) copyLabel.textContent = `Скопировать @${cfg.telegramUsername}`;
  document.getElementById("copy-tg-btn")?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(`@${cfg.telegramUsername}`);
      copyLabel.textContent = `Скопировано: @${cfg.telegramUsername}`;
      setTimeout(() => (copyLabel.textContent = `Скопировать @${cfg.telegramUsername}`), 2200);
    } catch {
      window.open(tgLink(defaultMsg), "_blank", "noopener");
    }
  });

  // Hero specs strip
  const specsEl = document.getElementById("hero-specs");
  specsEl.innerHTML = cfg.hero.specs
    .map(s => `<div class="spec-item"><span class="spec-val">${s.value}</span><span class="spec-lbl">${s.label}</span></div>`)
    .join("");

  // 2. Render Portfolio Grids (AI 16:9 Wide + AI 9:16 Vertical + Non-AI Montage Shorts 3x2)
  const wideGrid = document.getElementById("work-grid-wide");
  const vertGrid = document.getElementById("work-grid-vertical");
  const montageBlock = document.getElementById("montage-block");
  const montageGrid = document.getElementById("work-grid-montage");
  let activeFilter = "all";
  let visibleProjects = [...cfg.projects];

  function createPlaySvg() {
    return `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v14l11-7-11-7z"/></svg>`;
  }

  function attachHoverPreview(card, previewSrc) {
    const vid = card.querySelector("video");
    if (!vid) return;
    let loaded = false;

    const startPreview = () => {
      if (!loaded) {
        vid.src = previewSrc;
        loaded = true;
      }
      vid.play().then(() => card.classList.add("is-playing")).catch(() => {});
    };

    const stopPreview = () => {
      card.classList.remove("is-playing");
      vid.pause();
      try { vid.currentTime = 0; } catch {}
    };

    card.addEventListener("mouseenter", startPreview);
    card.addEventListener("mouseleave", stopPreview);
    card.addEventListener("focusin", startPreview);
    card.addEventListener("focusout", stopPreview);
  }

  const allCountEl = document.getElementById("all-count");
  const aiCountEl = document.getElementById("ai-count");
  const montageCountEl = document.getElementById("montage-count");
  if (allCountEl) allCountEl.textContent = String(cfg.projects.length);
  if (aiCountEl) aiCountEl.textContent = String(cfg.projects.filter(p => !p.isMontage).length);
  if (montageCountEl) montageCountEl.textContent = String(cfg.projects.filter(p => p.isMontage).length);

  function renderProjects(filter) {
    activeFilter = filter;
    visibleProjects =
      filter === "all"
        ? cfg.projects
        : filter === "ai"
          ? cfg.projects.filter(p => !p.isMontage)
          : filter === "montage"
            ? cfg.projects.filter(p => p.isMontage)
            : filter === "reels"
              ? cfg.projects.filter(p => !p.isMontage && (p.category === "reels" || p.orientation === "vertical"))
              : cfg.projects.filter(p => p.category === filter);

    wideGrid.innerHTML = "";
    vertGrid.innerHTML = "";
    if (montageGrid) montageGrid.innerHTML = "";

    const wideCount = visibleProjects.filter(p => !p.isMontage && p.orientation === "landscape").length;
    const montageItems = visibleProjects.filter(p => p.isMontage);
    if (montageBlock) {
      montageBlock.hidden = montageItems.length === 0;
      montageBlock.classList.toggle("is-standalone", filter === "montage");
    }
    let wideSeen = 0;

    visibleProjects.forEach((p, idx) => {
      const card = document.createElement("article");
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `Смотреть ролик ${p.title}`);

      if (p.isMontage && montageGrid) {
        card.className = "work-card work-card-montage";
        card.innerHTML = `
          <div class="card-media is-reels">
            <img src="${p.poster}" alt="${p.title}" loading="lazy" />
            <video muted loop playsinline preload="none"></video>
            <div class="media-badges">
              <span class="pill-dark">${p.aspectLabel}</span>
              <span class="pill-dark">${p.duration}</span>
            </div>
            <div class="play-orb" aria-hidden="true">${createPlaySvg()}</div>
          </div>
          <div class="card-body">
            <div>
              <span class="card-cat card-cat-montage">${p.categoryLabel}</span>
              <h3 class="card-title" style="margin-top:6px">${p.title}</h3>
              <p class="card-summary" style="margin-top:8px">${p.summary}</p>
            </div>
            <div class="tag-row">${p.tags.map(t => `<span class="tag">${t}</span>`).join("")}</div>
          </div>
        `;
        montageGrid.appendChild(card);
      } else if (p.orientation === "landscape") {
        const isFeatured = wideSeen === 0 && wideCount % 2 === 1;
        wideSeen++;
        card.className = isFeatured ? "work-card work-card-wide-featured" : "work-card";
        card.innerHTML = `
          <div class="card-media is-wide">
            <img src="${p.poster}" alt="${p.title}" loading="lazy" />
            <video muted loop playsinline preload="none"></video>
            <div class="media-badges">
              <span class="pill-dark">${p.aspectLabel}</span>
              <span class="pill-dark">${p.duration}</span>
            </div>
            <div class="play-orb" aria-hidden="true">${createPlaySvg()}</div>
          </div>
          <div class="card-body">
            <div>
              <span class="card-cat">${p.categoryLabel}</span>
              <h3 class="card-title" style="margin-top:8px">${p.title}</h3>
              <p class="card-summary" style="margin-top:10px">${p.summary}</p>
              ${isFeatured && p.highlights ? `<ul class="vert-points">${p.highlights.map(h => `<li>${h}</li>`).join("")}</ul>` : ""}
            </div>
            <div>
              <div class="tag-row">${p.tags.map(t => `<span class="tag">${t}</span>`).join("")}</div>
              ${isFeatured ? `<span class="card-foot-action">Смотреть ролик со звуком →</span>` : ""}
            </div>
          </div>
        `;
        wideGrid.appendChild(card);
      } else {
        card.className = "work-card work-card-vert";
        card.innerHTML = `
          <div class="card-media">
            <img src="${p.poster}" alt="${p.title}" loading="lazy" />
            <video muted loop playsinline preload="none"></video>
            <div class="media-badges">
              <span class="pill-dark">${p.aspectLabel}</span>
              <span class="pill-dark">${p.duration}</span>
            </div>
            <div class="play-orb" aria-hidden="true">${createPlaySvg()}</div>
          </div>
          <div class="card-body">
            <div>
              <span class="card-cat">${p.categoryLabel}</span>
              <h3 class="card-title" style="margin-top:8px">${p.title}</h3>
              <p class="card-summary" style="margin-top:10px">${p.summary}</p>
              <ul class="vert-points">${(p.highlights || []).map(h => `<li>${h}</li>`).join("")}</ul>
            </div>
            <div>
              <div class="tag-row">${p.tags.map(t => `<span class="tag">${t}</span>`).join("")}</div>
              <span class="card-foot-action">Смотреть ролик со звуком →</span>
            </div>
          </div>
        `;
        vertGrid.appendChild(card);
      }

      attachHoverPreview(card, p.previewVideo);
      card.addEventListener("click", () => openLightbox(idx));
      card.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openLightbox(idx);
        }
      });
    });
  }

  document.querySelectorAll(".filter-pill").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-pill").forEach(b => {
        b.classList.remove("is-active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("is-active");
      btn.setAttribute("aria-selected", "true");
      renderProjects(btn.dataset.filter);
    });
  });

  renderProjects("all");

  // 3. Render Pricing Cards
  const pricingGrid = document.getElementById("pricing-grid");
  pricingGrid.innerHTML = cfg.pricing
    .map(p => `
      <article class="price-card reveal ${p.featured ? "is-featured" : ""}">
        <div class="price-top">
          <h3 class="price-name">${p.name}</h3>
          <span class="price-badge">${p.badge}</span>
        </div>
        <div class="price-val-wrap">
          <span class="price-val">${p.price}</span>
          <span class="price-term">${p.term}</span>
        </div>
        <p class="price-desc">${p.description}</p>
        <ul class="price-list">${p.features.map(f => `<li>${f}</li>`).join("")}</ul>
        <a href="${tgLink(p.tgMessage)}" class="btn ${p.featured ? "btn-primary" : "btn-glass"} btn-lg" target="_blank" rel="noopener">
          ${p.ctaText}
        </a>
      </article>
    `)
    .join("");

  // 4. Render FAQ Accordion
  const faqList = document.getElementById("faq-list");
  faqList.innerHTML = cfg.faqs
    .map((f, i) => `
      <div class="faq-item reveal ${i === 0 ? "is-open" : ""}">
        <button class="faq-btn" type="button" aria-expanded="${i === 0}">
          <span>${f.q}</span>
          <span class="faq-plus" aria-hidden="true">+</span>
        </button>
        <div class="faq-ans" style="${i === 0 ? "max-height:240px" : ""}">
          <p>${f.a}</p>
        </div>
      </div>
    `)
    .join("");

  faqList.querySelectorAll(".faq-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      const ans = item.querySelector(".faq-ans");
      const opening = !item.classList.contains("is-open");
      item.classList.toggle("is-open", opening);
      btn.setAttribute("aria-expanded", String(opening));
      ans.style.maxHeight = opening ? `${ans.scrollHeight + 24}px` : "0px";
    });
  });

  // 5. Fullscreen Cinema Lightbox Player
  const lb = document.getElementById("lightbox");
  const lbVideo = document.getElementById("lb-video");
  const lbStage = document.getElementById("lb-stage");
  const lbTitle = document.getElementById("lb-title");
  const lbBadge = document.getElementById("lb-badge");
  const lbSummary = document.getElementById("lb-summary");
  const lbTags = document.getElementById("lb-tags");
  const lbOrderBtn = document.getElementById("lb-order-btn");
  let currentIdx = 0;

  function showLightboxProject(index) {
    currentIdx = (index + visibleProjects.length) % visibleProjects.length;
    const p = visibleProjects[currentIdx];
    lbTitle.textContent = p.title;
    lbBadge.textContent = `${p.aspectLabel} · ${p.duration}`;
    lbSummary.textContent = p.summary;
    lbTags.innerHTML = p.tags.map(t => `<span class="tag">${t}</span>`).join("");
    lbStage.classList.toggle("is-vertical", p.orientation === "vertical");
    lbOrderBtn.setAttribute(
      "href",
      tgLink(`Здравствуйте! Понравился кейс «${p.title}» из портфолио. Хочу обсудить похожий ролик!`)
    );

    lbVideo.pause();
    lbVideo.poster = p.poster;
    lbVideo.src = p.fullVideo;
    lbVideo.currentTime = 0;
    lbVideo.play().catch(() => {});
  }

  function openLightbox(index) {
    showLightboxProject(index);
    lb.classList.add("is-open");
    lb.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
  }

  function closeLightbox() {
    lb.classList.remove("is-open");
    lb.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    lbVideo.pause();
    lbVideo.removeAttribute("src");
    lbVideo.load();
  }

  document.getElementById("lb-close").addEventListener("click", closeLightbox);
  document.getElementById("lb-backdrop").addEventListener("click", closeLightbox);
  document.getElementById("lb-prev").addEventListener("click", () => showLightboxProject(currentIdx - 1));
  document.getElementById("lb-next").addEventListener("click", () => showLightboxProject(currentIdx + 1));

  document.addEventListener("keydown", e => {
    if (!lb.classList.contains("is-open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") showLightboxProject(currentIdx - 1);
    if (e.key === "ArrowRight") showLightboxProject(currentIdx + 1);
  });

  // 6. Header scroll state + mobile menu + smooth scroll reveal
  const header = document.getElementById("site-header");
  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 36);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const burger = document.getElementById("burger-btn");
  const drawer = document.getElementById("mobile-drawer");
  burger.addEventListener("click", () => {
    const open = drawer.hidden;
    drawer.hidden = !open;
    burger.setAttribute("aria-expanded", String(open));
  });
  drawer.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
    drawer.hidden = true;
    burger.setAttribute("aria-expanded", "false");
  }));

  const revealAllInTarget = hash => {
    if (!hash || !hash.startsWith("#")) return;
    const sec = document.querySelector(hash);
    sec?.querySelectorAll(".reveal").forEach(el => el.classList.add("is-visible"));
  };
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener("click", () => revealAllInTarget(a.getAttribute("href")));
  });

  const io = new IntersectionObserver(
    entries => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.add("is-visible");
          io.unobserve(en.target);
        }
      });
    },
    { threshold: 0.01, rootMargin: "0px 0px 140px 0px" }
  );
  document.querySelectorAll(".reveal").forEach(el => io.observe(el));
})();
