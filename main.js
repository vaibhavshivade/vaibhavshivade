/* ==========================================================================
   MAIN INTERACTIONS: PRELOADER, PORTRAIT CUTOUT, PULL-CORD, DOORS, NOTEPAD,
   3D HOLOGRAPHIC ABILITY CARD, PILLARS, MODALS, SELECTION LOCK
   ========================================================================== */

(function () {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Preloader Curtain (000 -> 100 counter)
  const preloader = document.getElementById('preloader');
  const preloaderBar = document.getElementById('preloader-progress');
  const preloaderPercent = document.getElementById('preloader-percent');
  const heroPortrait = document.getElementById('hero-portrait');
  const heroPortraitColor = document.getElementById('hero-portrait-color');
  const figWrap = document.getElementById('fig-wrap');

  let preloaderStarted = false;
  function runPreloader() {
    if (preloaderStarted) return;
    preloaderStarted = true;

    if (!preloader) {
      document.body.classList.remove('is-loading');
      if (heroPortrait) heroPortrait.classList.add('is-ready');
      if (heroPortraitColor) heroPortraitColor.classList.add('is-ready');
      return;
    }

    const finish = () => {
      preloader.classList.add('is-done');
      document.body.classList.remove('is-loading');
      if (heroPortrait) {
        setTimeout(() => {
          heroPortrait.classList.add('is-ready');
          if (heroPortraitColor) heroPortraitColor.classList.add('is-ready');
        }, 160);
      }
    };

    let pct = 0;
    const interval = setInterval(() => {
      pct = Math.min(pct + Math.floor(Math.random() * 16) + 12, 100);
      if (preloaderBar) preloaderBar.style.width = `${pct}%`;
      if (preloaderPercent) preloaderPercent.textContent = String(pct).padStart(3, '0');

      if (pct >= 100) {
        clearInterval(interval);
        setTimeout(finish, 240);
      }
    }, 45);

    setTimeout(() => {
      clearInterval(interval);
      if (preloaderPercent) preloaderPercent.textContent = '100';
      if (preloaderBar) preloaderBar.style.width = '100%';
      finish();
    }, 1500);
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', runPreloader);
  } else {
    runPreloader();
  }

  // 2. Seamless Studio-Background Cutout for Vaibhav's Portrait (portrait.jpg)
  // Samples actual corner studio RGB and flood-fills with collar protection so zero background box remains.
  function processPortraitCutout() {
    if (!heroPortrait) return;
    const cardPortrait = document.getElementById('card-portrait');

    const img = new Image();
    img.src = heroPortrait.getAttribute('src') || 'portrait.jpg';
    img.onload = () => {
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (!w || !h) return;

        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;
        const total = w * h;
        const visited = new Uint8Array(total);
        const bgMask = new Uint8Array(total);

        // Sample average studio background RGB from top-left and top-right corners
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let samples = 0;
        for (let y = 2; y < 18; y++) {
          for (let x = 2; x < 18; x++) {
            const p1 = (y * w + x) * 4;
            const p2 = (y * w + (w - 1 - x)) * 4;
            sumR += data[p1] + data[p2];
            sumG += data[p1 + 1] + data[p2 + 1];
            sumB += data[p1 + 2] + data[p2 + 2];
            samples += 2;
          }
        }
        const refR = sumR / samples;
        const refG = sumG / samples;
        const refB = sumB / samples;

        const isStudioBg = (idx4) => {
          const r = data[idx4];
          const g = data[idx4 + 1];
          const b = data[idx4 + 2];
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const dist = Math.hypot(r - refR, g - refG, b - refB);
          return min > 165 && max - min < 26 && dist < 64;
        };

        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const pushIfBg = (x, y) => {
          if (x < 0 || x >= w || y < 0 || y >= h) return;
          // Protect torso, suit, and full shirt collar below the chin
          if (y > h * 0.49 && x > w * 0.27 && x < w * 0.73) return;
          const pos = y * w + x;
          if (visited[pos]) return;
          visited[pos] = 1;
          if (isStudioBg(pos * 4)) {
            bgMask[pos] = 1;
            queue[tail++] = pos;
          }
        };

        // Seed along all top and upper side edges
        for (let x = 0; x < w; x++) {
          pushIfBg(x, 0);
          pushIfBg(x, 1);
          pushIfBg(x, 2);
        }
        for (let y = 0; y < h * 0.8; y++) {
          const yi = y | 0;
          pushIfBg(0, yi);
          pushIfBg(1, yi);
          pushIfBg(w - 1, yi);
          pushIfBg(w - 2, yi);
        }

        while (head < tail) {
          const pos = queue[head++];
          const x = pos % w;
          const y = (pos / w) | 0;
          if (x > 0) pushIfBg(x - 1, y);
          if (x + 1 < w) pushIfBg(x + 1, y);
          if (y > 0) pushIfBg(x, y - 1);
          if (y + 1 < h) pushIfBg(x, y + 1);
        }

        // Remove background cleanly (zero RGB+A) and feather hair edges smoothly
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const pos = y * w + x;
            const idx4 = pos * 4;
            if (bgMask[pos]) {
              data[idx4] = 0;
              data[idx4 + 1] = 0;
              data[idx4 + 2] = 0;
              data[idx4 + 3] = 0;
            } else {
              let bgNeighbors = 0;
              if (x > 0 && bgMask[pos - 1]) bgNeighbors++;
              if (x + 1 < w && bgMask[pos + 1]) bgNeighbors++;
              if (y > 0 && bgMask[pos - w]) bgNeighbors++;
              if (y + 1 < h && bgMask[pos + w]) bgNeighbors++;
              if (bgNeighbors > 0) {
                data[idx4 + 3] = Math.max(55, 255 - bgNeighbors * 60);
                data[idx4] = Math.min(data[idx4], 135);
                data[idx4 + 1] = Math.min(data[idx4 + 1], 135);
                data[idx4 + 2] = Math.min(data[idx4 + 2], 135);
              }
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
        const cutoutUrl = c.toDataURL('image/png');
        heroPortrait.src = cutoutUrl;
        heroPortrait.classList.remove('is-blend-fallback');
        if (heroPortraitColor) {
          heroPortraitColor.src = cutoutUrl;
          heroPortraitColor.classList.remove('is-blend-fallback');
        }
        if (cardPortrait) cardPortrait.src = cutoutUrl;
      } catch (_) {
        heroPortrait.classList.add('is-blend-fallback');
        if (heroPortraitColor) heroPortraitColor.classList.add('is-blend-fallback');
      }
    };
  }

  processPortraitCutout();

  // 2b. Cursor Radial Color Reveal on Hero Portrait (B&W -> Real Color inside cursor radius)
  if (figWrap && heroPortraitColor && !prefersReducedMotion) {
    let targetCx = 50;
    let targetCy = 50;
    let curCx = 50;
    let curCy = 50;
    let hoveringPortrait = false;
    let rafRunning = false;

    const tickColorMask = () => {
      curCx += (targetCx - curCx) * 0.24;
      curCy += (targetCy - curCy) * 0.24;
      heroPortraitColor.style.setProperty('--cx', `${curCx.toFixed(1)}%`);
      heroPortraitColor.style.setProperty('--cy', `${curCy.toFixed(1)}%`);

      if (hoveringPortrait || Math.abs(targetCx - curCx) > 0.2 || Math.abs(targetCy - curCy) > 0.2) {
        requestAnimationFrame(tickColorMask);
      } else {
        rafRunning = false;
      }
    };

    figWrap.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      hoveringPortrait = true;
      figWrap.classList.add('is-color-hover');
      if (!rafRunning) {
        rafRunning = true;
        requestAnimationFrame(tickColorMask);
      }
    });

    figWrap.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const rect = heroPortraitColor.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetCx = ((e.clientX - rect.left) / rect.width) * 100;
      targetCy = ((e.clientY - rect.top) / rect.height) * 100;
      if (!rafRunning) {
        rafRunning = true;
        requestAnimationFrame(tickColorMask);
      }
    });

    figWrap.addEventListener('pointerleave', () => {
      hoveringPortrait = false;
      figWrap.classList.remove('is-color-hover');
    });
  }

  // 3. Live Local Time & Date Pill
  const liveTimeEl = document.getElementById('live-time');
  const liveDateEl = document.getElementById('live-date');
  const footerTimeEl = document.getElementById('footer-time');
  const menuTimeEl = document.getElementById('menu-time');

  function updateClock() {
    const now = new Date();
    let hours = now.getHours();
    const mins = String(now.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'pm' : 'am';
    hours = hours % 12 || 12;
    const timeStr = `${hours}:${mins}${ampm}`;

    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];
    const dateStr = `${now.getDate()} ${months[now.getMonth()]}, ${now.getFullYear()}`;

    if (liveTimeEl) liveTimeEl.textContent = timeStr;
    if (liveDateEl) liveDateEl.textContent = dateStr;
    if (footerTimeEl) footerTimeEl.textContent = `Local time · ${timeStr}`;
    if (menuTimeEl) menuTimeEl.textContent = `LOCAL TIME · ${timeStr.toUpperCase()}`;
  }

  updateClock();
  setInterval(updateClock, 15000);

  // 4. Theme handled cleanly by pull-cord.js across index.html & door.html

  // 5. Spiral Flip-Pad Role Rotator
  const notepad = document.getElementById('notepad');
  const notepadRole = document.getElementById('notepad-role');
  const notepadPage = document.getElementById('notepad-page');

  const ROLES = [
    'Creative Coder',
    'Psychology Explorer',
    '3D Web Builder',
    'STEM Student',
    'Problem Solver',
  ];
  let roleIndex = 0;

  function flipNotepad() {
    if (!notepad || !notepadRole || !notepadPage) return;
    roleIndex = (roleIndex + 1) % ROLES.length;

    notepad.classList.add('is-flipping');
    setTimeout(() => {
      notepadRole.textContent = ROLES[roleIndex];
      notepadPage.textContent = `0${roleIndex + 1} / 0${ROLES.length}`;
      notepad.classList.remove('is-flipping');
    }, 180);
  }

  if (notepad) {
    notepad.addEventListener('click', flipNotepad);
    notepad.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        flipNotepad();
      }
    });
    if (!prefersReducedMotion) {
      setInterval(flipNotepad, 3000);
    }
  }

  // 6. Pointer Tracking for Background 3D Scene
  window.addEventListener('pointermove', (e) => {
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = (e.clientY / window.innerHeight) * 2 - 1;
    if (window.PortfolioScene) {
      window.PortfolioScene.setPointer(nx, ny);
    }
  });

  // 7. Interactive Architectural Doors (#doors-row) -> Smooth Swing & Portal Navigation
  const doorsRow = document.getElementById('doors-row');
  const doorPortal = document.getElementById('door-portal');
  const doorUnits = Array.from(document.querySelectorAll('.unit[data-door]'));

  function focusDoor(targetUnit) {
    if (!doorsRow) return;
    doorsRow.classList.toggle('has-focus', Boolean(targetUnit));
    doorUnits.forEach((u) => u.classList.toggle('on', u === targetUnit));
  }

  if (doorsRow) {
    doorsRow.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse') focusDoor(null);
    });
  }

  doorUnits.forEach((unit) => {
    unit.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') focusDoor(unit);
    });
    unit.addEventListener('focus', () => focusDoor(unit));
    unit.addEventListener('blur', () => focusDoor(null));
    unit.addEventListener('click', (e) => {
      // Allow Ctrl/Cmd/Shift-click to open natively in a new tab
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();

      const href = unit.getAttribute('href') || `door.html?topic=${unit.dataset.door || 'coding'}`;
      if (prefersReducedMotion) {
        window.location.href = href;
        return;
      }

      focusDoor(unit);
      unit.classList.add('is-entering-door');
      if (doorPortal) {
        setTimeout(() => doorPortal.classList.add('is-active'), 160);
      }
      setTimeout(() => {
        window.location.href = href;
      }, 480);
    });
  });

  // 8. Smooth Half-Open Pillar Expansion in "What I Know"
  const bentoGrid = document.getElementById('bento-grid');
  const pillars = Array.from(document.querySelectorAll('[data-pillar]'));

  function setExpandedPillar(activeCard) {
    if (!bentoGrid) return;
    bentoGrid.classList.toggle('has-active', Boolean(activeCard));
    pillars.forEach((p) => {
      const isMatch = p === activeCard;
      p.classList.toggle('is-expanded', isMatch);
      const panel = p.querySelector('.bento-card__expand');
      if (panel) panel.setAttribute('aria-hidden', String(!isMatch));
    });
  }

  if (bentoGrid) {
    bentoGrid.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse') setExpandedPillar(null);
    });
  }

  pillars.forEach((pillar) => {
    pillar.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') setExpandedPillar(pillar);
    });
    pillar.addEventListener('focus', () => setExpandedPillar(pillar));
    pillar.addEventListener('blur', () => setExpandedPillar(null));
    pillar.addEventListener('click', () => {
      if (window.matchMedia('(pointer: coarse), (max-width: 960px)').matches) {
        const already = pillar.classList.contains('is-expanded');
        setExpandedPillar(already ? null : pillar);
      }
    });
  });

  // 9. Full-Screen Menu Dialog
  const menuToggle = document.getElementById('menu-toggle');
  const menuClose = document.getElementById('menu-close');
  const mobileNav = document.getElementById('mobile-nav');

  function setMenuOpen(open) {
    if (!mobileNav) return;
    mobileNav.classList.toggle('is-open', open);
    mobileNav.setAttribute('aria-hidden', String(!open));
    if (menuToggle) menuToggle.setAttribute('aria-expanded', String(open));
  }

  if (menuToggle) menuToggle.addEventListener('click', () => setMenuOpen(true));
  if (menuClose) menuClose.addEventListener('click', () => setMenuOpen(false));
  if (mobileNav) {
    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false));
    });
  }

  // 10. 3D Holographic "My ability card" (Tilt + Drag + Double-Click Flip)
  const abilityTrigger = document.getElementById('ability-trigger');
  const abilityModal = document.getElementById('ability-modal');
  const abilityCard = document.getElementById('ability-card');

  let cardFlipped = false;
  let dragActive = false;
  let startX = 0;
  let startY = 0;
  let rotX = 0;
  let rotY = 0;

  function renderCardTransform() {
    if (!abilityCard) return;
    const flipAngle = cardFlipped ? 180 : 0;
    abilityCard.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${(rotY + flipAngle).toFixed(2)}deg)`;
  }

  function setAbilityModal(open) {
    if (!abilityModal) return;
    abilityModal.classList.toggle('is-open', open);
    abilityModal.setAttribute('aria-hidden', String(!open));
    if (!open) {
      cardFlipped = false;
      rotX = 0;
      rotY = 0;
      renderCardTransform();
    }
  }

  if (abilityTrigger) abilityTrigger.addEventListener('click', () => setAbilityModal(true));
  if (heroPortrait) heroPortrait.addEventListener('click', () => setAbilityModal(true));

  document.querySelectorAll('[data-close-ability]').forEach((el) => {
    el.addEventListener('click', () => setAbilityModal(false));
  });

  if (abilityCard && !prefersReducedMotion) {
    abilityCard.addEventListener('pointerdown', (e) => {
      dragActive = true;
      startX = e.clientX;
      startY = e.clientY;
    });

    window.addEventListener('pointerup', () => {
      dragActive = false;
    });

    abilityCard.addEventListener('pointermove', (e) => {
      const rect = abilityCard.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;

      abilityCard.style.setProperty('--hx', `${(nx * 100).toFixed(1)}%`);
      abilityCard.style.setProperty('--hy', `${(ny * 100).toFixed(1)}%`);

      if (dragActive) {
        rotY += (e.clientX - startX) * 0.35;
        rotX -= (e.clientY - startY) * 0.35;
        startX = e.clientX;
        startY = e.clientY;
      } else {
        rotX = (0.5 - ny) * 14;
        rotY = (nx - 0.5) * 14;
      }
      renderCardTransform();
    });

    abilityCard.addEventListener('pointerleave', () => {
      if (dragActive) return;
      rotX = 0;
      rotY = 0;
      renderCardTransform();
    });

    abilityCard.addEventListener('dblclick', () => {
      cardFlipped = !cardFlipped;
      renderCardTransform();
    });
  }

  // 11. Project Detail Modal
  const CASE_STUDIES = {
    'bias-explorer': {
      category: 'PSYCHOLOGY × WEB · EXPERIMENT 01',
      role: 'RESEARCH & FRONTEND',
      title: 'Cognitive Bias Field Guide',
      summary:
        'An interactive mental-model deck designed to make cognitive biases easy to recognize in everyday study, coding, and decision-making.',
      challenge:
        'How can abstract psychology concepts like anchoring, framing, and confirmation bias be remembered quickly rather than buried in dense notes?',
      outcome:
        'Built filterable interactive cards with real-world engineering examples and spaced-review prompts using clean Vanilla JavaScript.',
      tags: ['JavaScript', 'Cognitive Science', 'Interactive UI'],
    },
    'focus-engine': {
      category: 'PRODUCTIVITY · EXPERIMENT 02',
      role: 'PYTHON & BEHAVIORAL DESIGN',
      title: 'DeepWork Study Tracker',
      summary:
        'A personal study companion pairing structured Pomodoro blocks with attention-decay reflection logs.',
      challenge:
        'Standard timers count minutes without measuring mental fatigue or helping students spot when focus drops.',
      outcome:
        'Designed a lightweight Python CLI + web log prototype tracking session quality, distraction triggers, and optimal review spacing.',
      tags: ['Python', 'Behavioral Design', 'Spaced Recall'],
    },
    'algo-sandbox': {
      category: 'ALGORITHMS · EXPERIMENT 03',
      role: 'STUDENT BUILD',
      title: 'Algorithm & Logic Visualizer',
      summary:
        'A visual sandbox created while learning sorting algorithms, recursion trees, and graph traversal step by step.',
      challenge:
        'Tracing loops and recursive stacks purely on paper makes edge cases hard to intuit at first.',
      outcome:
        'Implemented interactive step controls and color-coded node comparisons to build clear mental models of time complexity.',
      tags: ['HTML / CSS / JS', 'Data Structures', 'Visual Math'],
    },
    'mind-lattice': {
      category: '3D WEBGL · EXPERIMENT 04',
      role: 'CREATIVE CODING',
      title: 'Neural-to-Grid 3D Canvas',
      summary:
        'A real-time WebGL experiment morphing a bilateral neural network into a structured cubic code matrix as the user scrolls.',
      challenge:
        'Keep 216 dynamic nodes and synaptic connections morphing smoothly at 60fps across both desktop and mobile viewports.',
      outcome:
        'Used pre-allocated typed Float32Arrays, Three.js BufferGeometry updates, and Lenis + GSAP ScrollTrigger choreography.',
      tags: ['Three.js', 'GSAP ScrollTrigger', 'Lenis'],
    },
  };

  const projectModal = document.getElementById('project-modal');
  const modalCategory = document.getElementById('modal-category');
  const modalRole = document.getElementById('modal-role');
  const modalTitle = document.getElementById('modal-title');
  const modalSummary = document.getElementById('modal-summary');
  const modalChallenge = document.getElementById('modal-challenge');
  const modalOutcome = document.getElementById('modal-outcome');
  const modalTags = document.getElementById('modal-tags');

  function openProjectModal(key) {
    const data = CASE_STUDIES[key];
    if (!data || !projectModal) return;

    modalCategory.textContent = data.category;
    modalRole.textContent = data.role;
    modalTitle.textContent = data.title;
    modalSummary.textContent = data.summary;
    modalChallenge.textContent = data.challenge;
    modalOutcome.textContent = data.outcome;

    modalTags.innerHTML = '';
    data.tags.forEach((tag) => {
      const li = document.createElement('li');
      li.textContent = tag;
      modalTags.appendChild(li);
    });

    projectModal.classList.add('is-open');
    projectModal.setAttribute('aria-hidden', 'false');
  }

  function closeProjectModal() {
    if (!projectModal) return;
    projectModal.classList.remove('is-open');
    projectModal.setAttribute('aria-hidden', 'true');
  }

  document.querySelectorAll('[data-project]').forEach((card) => {
    card.addEventListener('click', () => openProjectModal(card.dataset.project));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openProjectModal(card.dataset.project);
      }
    });
  });

  document.querySelectorAll('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', closeProjectModal);
  });

  // 12. Connect Hub Modal (Gmail, GitHub, Telegram, Instagram)
  const connectModal = document.getElementById('connect-modal');
  const copyGmailBtn = document.getElementById('copy-gmail-btn');

  function setConnectModal(open) {
    if (!connectModal) return;
    connectModal.classList.toggle('is-open', open);
    connectModal.setAttribute('aria-hidden', String(!open));
  }

  document.querySelectorAll('[data-open-connect]').forEach((el) => {
    el.addEventListener('click', () => {
      setMenuOpen(false);
      setConnectModal(true);
    });
  });

  document.querySelectorAll('[data-close-connect]').forEach((el) => {
    el.addEventListener('click', () => setConnectModal(false));
  });

  if (copyGmailBtn) {
    copyGmailBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText('vaibhavshivade1143@gmail.com');
        copyGmailBtn.textContent = 'COPIED ✓';
      } catch (_) {
        copyGmailBtn.textContent = 'READY';
      }
      setTimeout(() => {
        copyGmailBtn.textContent = 'COPY ADDRESS';
      }, 2200);
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeProjectModal();
      setAbilityModal(false);
      setMenuOpen(false);
      setConnectModal(false);
    }
  });

  // 12. Prevent Text Selection & Copying on Click/Drag
  document.addEventListener('selectstart', (e) => e.preventDefault());
  document.addEventListener('copy', (e) => e.preventDefault());
  document.addEventListener('dragstart', (e) => e.preventDefault());
  document.addEventListener('selectionchange', () => {
    const sel = window.getSelection && window.getSelection();
    if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
      sel.removeAllRanges();
    }
  });
})();
