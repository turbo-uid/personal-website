/* global $, window, document */
(function () {
  const PAGES = 4;
  const BUILD = '20260428-46';
  const stage = document.getElementById('stage');
  const pages = Array.from(document.querySelectorAll('.page'));
  const dots = Array.from(document.querySelectorAll('.pager-dot'));

  const langToggle = document.getElementById('langToggle');
  const toTop = document.getElementById('toTop');
  const ctaNext = document.getElementById('ctaNext');

  let index = 0;
  let scrollRaf = 0;

  function setViewportVh() {
    const h = window.visualViewport?.height || window.innerHeight || 1;
    document.documentElement.style.setProperty('--vh', `${h * 0.01}px`);
  }

  function clamp(n, a, b) {
    return Math.max(a, Math.min(b, n));
  }

  function setActiveStyles() {
    pages.forEach((p, i) => {
      p.classList.toggle('is-active', i === index);
    });
    dots.forEach((d, i) => {
      d.classList.toggle('is-active', i === index);
      d.setAttribute('aria-current', i === index ? 'true' : 'false');
    });
  }

  function setIndex(nextIndex, opts) {
    const target = clamp(nextIndex, 0, PAGES - 1);
    if (target === index && !opts?.force) return;
    index = target;
    const h = stage.clientHeight || window.innerHeight || 1;
    const top = target * h;
    stage.scrollTo({ top, behavior: opts?.behavior || 'smooth' });
    setActiveStyles();

    const id = pages[target]?.id;
    if (opts?.updateHash && id) {
      window.location.hash = `#${id}`;
    }
  }

  function updateIndexFromScroll() {
    const h = stage.clientHeight || window.innerHeight || 1;
    const raw = stage.scrollTop / h;
    const next = clamp(Math.round(raw), 0, PAGES - 1);
    if (next !== index) {
      index = next;
      setActiveStyles();
      const id = pages[next]?.id;
      if (id) history.replaceState(null, '', `#${id}`);
    }
  }

  function detectInitialPage() {
    const hash = (window.location.hash || '').replace('#', '').trim();
    if (!hash) return 0;
    const found = pages.findIndex((p) => p.id === hash);
    return found >= 0 ? found : 0;
  }

  function setMeta(content) {
    document.title = content?.meta?.title || document.title;
    const desc = content?.meta?.description;
    if (desc) {
      const el = document.querySelector('meta[name="description"]');
      if (el) el.setAttribute('content', desc);
    }
    const ogTitle = content?.meta?.ogTitle;
    if (ogTitle) {
      const el = document.querySelector('meta[property="og:title"]');
      if (el) el.setAttribute('content', ogTitle);
    }
    const ogDesc = content?.meta?.ogDescription;
    if (ogDesc) {
      const el = document.querySelector('meta[property="og:description"]');
      if (el) el.setAttribute('content', ogDesc);
    }
  }

  function applyI18n(content, lang) {
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    document.documentElement.setAttribute('data-lang', lang);

    const map = {
      heroTitle: content.hero?.title,
      scrollHintText: content.hero?.scrollHint,
      navWork: content.hero?.navWork,
      navContact: content.hero?.navContact,
      ctaNext: content.hero?.ctaNext,
      ctaProduct: content.hero?.ctaProduct,
      workTitle: content.work?.title,
      productTitle: content.work?.productTitle,
      productDesc: content.work?.productDesc,
      contentTitle: content.work?.contentTitle,
      contentDesc: content.work?.contentDesc,
      stackTitle: content.work?.stackTitle,
      stackText: content.work?.stackText,
      mottoLine1: content.motto?.line1,
      mottoLine2: content.motto?.line2,
      mottoLine3: content.motto?.line3,
      contactTitle: content.contact?.title,
      contactDesc: content.contact?.desc,
      wxCardLabel: content.contact?.wxCardLabel,
      mpCardLabel: content.contact?.mpCardLabel,
      footerTitle: content.contact?.footerTitle,
      footerSub: content.contact?.footerSub,
      langToggleText: content.ui?.langToggle,
      toTopText: content.ui?.toTop
    };

    Object.keys(map).forEach((id) => {
      const value = map[id];
      if (value == null) return;
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = value;
    });

    // Keep icon buttons accessible without overwriting SVG
    if (content.ui?.langToggle && langToggle) {
      langToggle.setAttribute('aria-label', content.ui.langToggle);
      langToggle.setAttribute('title', content.ui.langToggle);
    }
    if (content.ui?.toTop && toTop) {
      toTop.setAttribute('aria-label', content.ui.toTop);
      toTop.setAttribute('title', content.ui.toTop);
    }

    // Hero tags
    const tags = content.hero?.tags;
    const tagsEl = document.getElementById('heroTags');
    if (tagsEl) {
      tagsEl.innerHTML = '';
      if (Array.isArray(tags)) {
        tags.forEach((t, i) => {
          const span = document.createElement('span');
          span.className = `badge badge-v${i % 7}`;
          span.textContent = t;
          tagsEl.appendChild(span);
        });
      }
    }

    setMeta(content);
  }

  function buildTagClouds() {
    const clouds = Array.from(document.querySelectorAll('.page-cloud, .motto-cloud'));
    if (clouds.length === 0) return;

    clouds.forEach((cloud) => {
      const raw = (cloud.getAttribute('data-tags') || '').trim();
      const baseTags = raw ? raw.split(',').map((s) => s.trim()).filter(Boolean) : [];
      if (baseTags.length === 0) return;

      cloud.innerHTML = '';

      // Fill background with repeated tags (lightweight + deterministic).
      const targetCount = Math.max(160, baseTags.length * 22);
      for (let i = 0; i < targetCount; i += 1) {
        const t = baseTags[i % baseTags.length];
        const span = document.createElement('span');
        span.className = 'motto-tag';
        span.textContent = t;
        cloud.appendChild(span);
      }
    });
  }

  function getStoredLang() {
    try {
      const v = window.localStorage.getItem('lang');
      if (v === 'en' || v === 'zh-CN') return v;
    } catch (_) {}
    return null;
  }

  function storeLang(lang) {
    try {
      window.localStorage.setItem('lang', lang);
    } catch (_) {}
  }

  function autoLang() {
    const stored = getStoredLang();
    if (stored) return stored;
    const nav = (navigator.language || '').toLowerCase();
    return nav.startsWith('zh') ? 'zh-CN' : 'en';
  }

  function loadLang(lang) {
    const fileBase = lang === 'en' ? '/data/content.en.json' : '/data/content.zh-CN.json';
    const file = `${fileBase}?v=${encodeURIComponent(BUILD)}`;
    return $.getJSON(file).then((content) => {
      applyI18n(content, lang === 'en' ? 'en' : 'zh-CN');
      storeLang(lang === 'en' ? 'en' : 'zh-CN');
    });
  }

  function bindEvents() {
    stage.addEventListener(
      'scroll',
      () => {
        if (scrollRaf) return;
        scrollRaf = window.requestAnimationFrame(() => {
          scrollRaf = 0;
          updateIndexFromScroll();
        });
      },
      { passive: true }
    );

    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        setIndex(index + 1, { updateHash: true, behavior: 'smooth' });
      }
      if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        setIndex(index - 1, { updateHash: true, behavior: 'smooth' });
      }
      if (e.key === 'Home') {
        e.preventDefault();
        setIndex(0, { updateHash: true, behavior: 'smooth' });
      }
      if (e.key === 'End') {
        e.preventDefault();
        setIndex(PAGES - 1, { updateHash: true, behavior: 'smooth' });
      }
    });

    window.addEventListener('resize', () => {
      // keep the current section aligned after viewport change
      const h = stage.clientHeight || window.innerHeight || 1;
      stage.scrollTo({ top: index * h, behavior: 'auto' });
    });

    window.visualViewport?.addEventListener('resize', () => {
      setViewportVh();
      const h = stage.clientHeight || window.innerHeight || 1;
      stage.scrollTo({ top: index * h, behavior: 'auto' });
    });

    dots.forEach((d) => {
      d.addEventListener('click', () => {
        const t = Number(d.getAttribute('data-target') || '0');
        setIndex(t, { updateHash: true, behavior: 'smooth' });
      });
    });

    langToggle?.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-lang') || 'zh-CN';
      const next = current === 'en' ? 'zh-CN' : 'en';
      loadLang(next === 'en' ? 'en' : 'zh-CN');
    });

    toTop?.addEventListener('click', () => {
      setIndex(0, { updateHash: true, behavior: 'smooth' });
    });

    ctaNext?.addEventListener('click', () => setIndex(index + 1, { updateHash: true, behavior: 'smooth' }));

    // internal anchor (hash) behavior: map to page index
    document.addEventListener('click', (e) => {
      const a = e.target?.closest?.('a[href^="#"]');
      if (!a) return;
      const hash = (a.getAttribute('href') || '').replace('#', '');
      const t = pages.findIndex((p) => p.id === hash);
      if (t < 0) return;
      e.preventDefault();
      setIndex(t, { updateHash: true, behavior: 'smooth' });
    });

    window.addEventListener('hashchange', () => {
      const t = detectInitialPage();
      if (t === index) return;
      setIndex(t, { updateHash: false, behavior: 'auto' });
    });
  }

  function init() {
    setViewportVh();
    bindEvents();
    index = clamp(detectInitialPage(), 0, PAGES - 1);
    {
      const h = stage.clientHeight || window.innerHeight || 1;
      stage.scrollTo({ top: index * h, behavior: 'auto' });
    }
    setActiveStyles();
    updateIndexFromScroll();

    buildTagClouds();

    const lang = autoLang();
    loadLang(lang === 'en' ? 'en' : 'zh-CN');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
