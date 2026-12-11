/* ==========================================================================
   SCROLL ENGINE: LENIS + GSAP + STORY ODOMETER + BACK-TO-TOP RING + 3D SYNC
   ========================================================================== */

(function () {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const header = document.getElementById('site-header');
  const totop = document.getElementById('totop');
  const totopArc = document.getElementById('totop-arc');
  const doorsHeading = document.getElementById('doors-heading');

  const navSections = Array.from(document.querySelectorAll('section[id], div.sfw[id]'));
  const navLinks = Array.from(document.querySelectorAll('.hdr__link[data-nav]'));
  const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));

  // Story Timeline Elements
  const storySection = document.getElementById('story');
  const storyAmb = document.getElementById('story-amb');
  const storyWhen = document.getElementById('story-when');
  const storyCount = document.getElementById('story-count');
  const storyRw = document.getElementById('story-rw');
  const storyBarFill = document.getElementById('story-bar-fill');
  const storyTail = document.getElementById('story-tail');
  const chapters = Array.from(document.querySelectorAll('.ch[data-ch]'));
  const digitEls = [0, 1, 2, 3].map((i) => document.getElementById(`dg-${i}`));

  let currentYear = '2026';
  let currentChapter = 0;
  let lenisInstance = null;
  let smoothY = window.scrollY || 0;
  let lastY = smoothY;
  let gsapActive = false;

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, min, max) {
    return Math.min(Math.max(v, min), max);
  }

  // Roll Odometer Year Digits with Stagger
  function setOdometerYear(nextYear) {
    if (!nextYear || nextYear === currentYear) return;
    currentYear = nextYear;
    for (let i = 0; i < 4; i++) {
      const el = digitEls[i];
      if (!el) continue;
      const nextChar = nextYear[i] || '0';
      if (el.textContent === nextChar) continue;
      setTimeout(() => {
        el.classList.add('is-rolling');
        setTimeout(() => {
          el.textContent = nextChar;
          el.classList.remove('is-rolling');
        }, 180);
      }, i * 40);
    }
  }

  // 1. Reveal Animations + Doors Paint Wipe
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          if (el === doorsHeading) {
            el.classList.add('is-visible');
            observer.unobserve(el);
            return;
          }
          if (gsapActive) return;
          const delay = Number(el.dataset.delay || 0);
          setTimeout(() => el.classList.add('is-visible'), delay);
          observer.unobserve(el);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );

    revealEls.forEach((el) => revealObserver.observe(el));
    if (doorsHeading) revealObserver.observe(doorsHeading);
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
    if (doorsHeading) doorsHeading.classList.add('is-visible');
  }

  // 2. Smooth Anchor Navigation
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const id = anchor.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();

      if (lenisInstance) {
        lenisInstance.scrollTo(target, { duration: 1.15 });
      } else {
        const top = target.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      }
    });
  });

  // 3. Progressive Load for Lenis & GSAP ScrollTrigger
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  async function initLenisAndGSAP() {
    if (prefersReducedMotion) return;
    try {
      await Promise.all([
        loadScript('https://cdn.jsdelivr.net/npm/lenis@1.1.20/dist/lenis.min.js'),
        loadScript('https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js'),
      ]);
      await loadScript('https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js');

      if (window.Lenis) {
        lenisInstance = new window.Lenis({
          duration: 1.15,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
        });
        if (window.ScrollTrigger) {
          lenisInstance.on('scroll', window.ScrollTrigger.update);
        }
        const raf = (time) => {
          lenisInstance.raf(time);
          requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);
      }

      if (window.gsap && window.ScrollTrigger) {
        window.gsap.registerPlugin(window.ScrollTrigger);
        gsapActive = true;
        revealEls.forEach((el) => {
          if (el.classList.contains('is-visible')) return;
          const delaySec = Number(el.dataset.delay || 0) / 1000;
          window.gsap.to(el, {
            opacity: 1,
            y: 0,
            duration: 0.85,
            delay: delaySec,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 90%',
              once: true,
              onEnter: () => el.classList.add('is-visible'),
            },
          });
        });
      }
    } catch (_) {
      // Built-in smooth scroll & IntersectionObserver already active.
    }
  }

  initLenisAndGSAP();

  // 4. Unified 60fps Sync Loop
  function updateScrollFrame() {
    requestAnimationFrame(updateScrollFrame);

    const targetY = window.scrollY || window.pageYOffset || 0;
    smoothY = lenisInstance
      ? targetY
      : lerp(smoothY, targetY, prefersReducedMotion ? 1 : 0.14);

    const velocity = targetY - lastY;
    lastY = targetY;

    const maxScroll = Math.max(
      document.documentElement.scrollHeight - window.innerHeight,
      1
    );
    const progress = clamp(smoothY / maxScroll, 0, 1);

    // Sticky Header Collapse (.stuck)
    if (header) {
      header.classList.toggle('stuck', smoothY > 90);
    }

    // Back-to-Top Ring Progress
    if (totop && totopArc) {
      totop.classList.toggle('is-visible', smoothY > 280);
      totopArc.style.strokeDashoffset = (132 * (1 - progress)).toFixed(2);
    }

    // Drive Background 3D Neural->Code Scene
    if (window.PortfolioScene) {
      window.PortfolioScene.setScroll(progress, velocity);
    }

    // Story Section Sticky Odometer, Rail & Ambient Color Wash
    if (storySection && chapters.length) {
      const rect = storySection.getBoundingClientRect();
      const totalSpan = Math.max(rect.height - window.innerHeight, 1);
      const storyProgress = clamp(-rect.top / totalSpan, 0, 1);

      if (storyBarFill) {
        storyBarFill.style.transform = `scaleX(${storyProgress.toFixed(4)})`;
      }
      if (storyTail) {
        storyTail.style.height = `${(storyProgress * 100).toFixed(2)}%`;
      }
      if (storyRw) {
        storyRw.style.transform = `rotate(${(-720 * storyProgress).toFixed(1)}deg)`;
      }

      const midY = window.innerHeight * 0.5;
      let bestIdx = 0;
      let bestDist = Infinity;
      chapters.forEach((ch, idx) => {
        const cr = ch.getBoundingClientRect();
        const cMid = cr.top + cr.height * 0.5;
        const d = Math.abs(cMid - midY);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = idx;
        }
      });

      if (bestIdx !== currentChapter || !chapters[bestIdx].classList.contains('on')) {
        currentChapter = bestIdx;
        chapters.forEach((ch, idx) => ch.classList.toggle('on', idx === bestIdx));

        const activeCh = chapters[bestIdx];
        if (storyAmb) storyAmb.setAttribute('data-ch', String(bestIdx));
        if (storyWhen) storyWhen.textContent = activeCh.dataset.when || '';
        if (storyCount) storyCount.textContent = `0${bestIdx + 1} / 0${chapters.length}`;
        storySection.classList.toggle('is-now', bestIdx === 0);
        setOdometerYear(activeCh.dataset.year || '2026');
      }
    }

    // Active Nav Link
    const probeY = window.innerHeight * 0.4;
    let activeSection = navSections[0];
    for (const sec of navSections) {
      const r = sec.getBoundingClientRect();
      if (r.top <= probeY && r.bottom >= probeY) {
        activeSection = sec;
        break;
      }
    }

    if (activeSection) {
      const id = activeSection.id;
      navLinks.forEach((link) => {
        link.classList.toggle('is-active', link.dataset.nav === id);
      });
    }
  }

  requestAnimationFrame(updateScrollFrame);
})();
