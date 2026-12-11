/* ==========================================================================
   NATURAL PHYSICS HANGING PULL-CORD (Downward Pull + Multi-Node String Wave)
   ========================================================================== */

(function () {
  const pullCordBtn = document.getElementById('pull-cord');
  if (!pullCordBtn) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rootEl = document.documentElement;
  const ANCHOR_X = 36;

  pullCordBtn.innerHTML = `
    <svg class="pull-cord__svg" viewBox="0 0 72 310" width="72" height="310" aria-hidden="true">
      <defs>
        <linearGradient id="cordBrass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#8b6b35" />
          <stop offset="45%" stop-color="#f2dc9b" />
          <stop offset="100%" stop-color="#6c5024" />
        </linearGradient>
        <radialGradient id="cordWalnut" cx="34%" cy="30%" r="72%">
          <stop offset="0%" stop-color="#b67243" />
          <stop offset="52%" stop-color="#6a3a1d" />
          <stop offset="100%" stop-color="#2c1408" />
        </radialGradient>
        <filter id="cordShadow" x="-40%" y="-20%" width="180%" height="160%">
          <feDropShadow dx="2" dy="5" stdDeviation="3" flood-color="#000000" flood-opacity="0.28" />
        </filter>
      </defs>

      <!-- Multi-node waving cord + beaded highlight strand -->
      <path id="cord-rope" d="M 36 0 L 36 202" fill="none" stroke="#9e9285" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />
      <path id="cord-beads" d="M 36 0 L 36 202" fill="none" stroke="#e4dcd3" stroke-width="3.2" stroke-dasharray="1.8 4.2" stroke-linecap="round" stroke-linejoin="round" />

      <!-- Sculpted Brass Collar + Walnut Teardrop Weight -->
      <g id="cord-weight" transform="translate(36, 202)" filter="url(#cordShadow)">
        <circle cx="0" cy="2" r="3" fill="none" stroke="url(#cordBrass)" stroke-width="1.6" />
        <rect x="-4.2" y="4" width="8.4" height="6" rx="2" fill="url(#cordBrass)" />
        <path
          d="M -3.5 10 C -8.5 16, -9.8 25, -8.5 31 C -6.8 38, 6.8 38, 8.5 31 C 9.8 25, 8.5 16, 3.5 10 Z"
          fill="url(#cordWalnut)"
        />
        <ellipse cx="-2.6" cy="21" rx="1.6" ry="5.5" fill="rgba(255,238,220,0.22)" transform="rotate(-10 -2.6 21)" />
      </g>
    </svg>
    <span class="pull-cord__hint" id="pull-cord-hint">Pull</span>
  `;

  const ropePath = document.getElementById('cord-rope');
  const beadsPath = document.getElementById('cord-beads');
  const weightGroup = document.getElementById('cord-weight');
  const hintEl = document.getElementById('pull-cord-hint');

  function applyTheme(theme) {
    rootEl.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('vaibhav-theme', theme);
    } catch (_) {}
    pullCordBtn.setAttribute('aria-checked', String(theme === 'dark'));
    if (hintEl) hintEl.textContent = theme === 'dark' ? 'Light' : 'Dark';
    if (window.PortfolioScene && window.PortfolioScene.setTheme) {
      window.PortfolioScene.setTheme(theme);
    }
  }

  try {
    const saved = localStorage.getItem('vaibhav-theme');
    if (saved === 'dark' || saved === 'light') {
      applyTheme(saved);
    } else {
      applyTheme(rootEl.getAttribute('data-theme') || 'light');
    }
  } catch (_) {}

  function toggleTheme() {
    const current = rootEl.getAttribute('data-theme') || 'light';
    applyTheme(current === 'light' ? 'dark' : 'light');
  }

  // Multi-node string wave + spring pendulum physics
  const getRestLength = () => (window.innerWidth <= 768 ? 118 : 202);
  const SEGMENTS = 14;

  let angle = 0;
  let angVel = 0;
  let stretch = 0;
  let stretchVel = 0;

  // Transverse pluck wave along the string
  let waveAmp = 0;
  let wavePhase = 0;

  // Click-pull state (go down -> switch click -> spring rebound + string wave)
  let autoPulling = false;
  let autoPullTimer = 0;

  let dragging = false;
  let dragStartY = 0;
  let dragStartX = 0;
  let lastTime = performance.now();

  function excitePluckWave(side) {
    waveAmp = 12.5 * (side || 1);
    wavePhase = 0;
    angVel += (side || 1) * 2.4;
  }

  function startNaturalClickPull(side) {
    if (prefersReducedMotion) {
      toggleTheme();
      return;
    }
    if (autoPulling) return;

    autoPulling = true;
    autoPullTimer = 0;
    // Slight initial nudge as fingers pull down
    angVel += (side || 1) * 0.45;
  }

  pullCordBtn.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse' || dragging || autoPulling) return;
    const rect = pullCordBtn.getBoundingClientRect();
    const side = e.clientX < rect.left + rect.width * 0.5 ? 1 : -1;
    angVel += side * 1.1;
    waveAmp += side * 4.5;
  });

  pullCordBtn.addEventListener('pointerdown', (e) => {
    dragging = true;
    autoPulling = false;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    pullCordBtn.setPointerCapture(e.pointerId);
  });

  pullCordBtn.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dy = Math.max(-8, e.clientY - dragStartY);
    const dx = e.clientX - dragStartX;
    stretch = Math.min(72, dy * 0.9);
    angle = Math.max(-0.38, Math.min(0.38, dx * 0.0055));
    stretchVel = 0;
    angVel = 0;
  });

  pullCordBtn.addEventListener('pointerup', (e) => {
    if (!dragging) return;
    dragging = false;

    const dy = e.clientY - dragStartY;
    const dist = Math.hypot(e.clientX - dragStartX, dy);
    const side = e.clientX >= dragStartX ? 1 : -1;

    if (dist < 8) {
      // Quick click: smoothly pull down first, click theme at bottom, then release with string wave!
      startNaturalClickPull(side);
    } else if (dy >= 16) {
      // Drag-and-release pull: snap back with wave & toggle theme
      stretchVel = -460;
      excitePluckWave(side);
      toggleTheme();
    } else {
      stretchVel = -220;
      excitePluckWave(side * 0.5);
    }
  });

  pullCordBtn.addEventListener('pointercancel', () => {
    dragging = false;
  });

  pullCordBtn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      startNaturalClickPull(1);
    }
  });

  function buildSmoothPath(pts, offsetX, offsetY) {
    let d = `M ${(pts[0][0] + offsetX).toFixed(1)} ${(pts[0][1] + offsetY).toFixed(1)}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = ((pts[i][0] + pts[i + 1][0]) * 0.5 + offsetX).toFixed(1);
      const my = ((pts[i][1] + pts[i + 1][1]) * 0.5 + offsetY).toFixed(1);
      d += ` Q ${(pts[i][0] + offsetX).toFixed(1)} ${(pts[i][1] + offsetY).toFixed(1)} ${mx} ${my}`;
    }
    const last = pts[pts.length - 1];
    d += ` L ${(last[0] + offsetX).toFixed(1)} ${(last[1] + offsetY).toFixed(1)}`;
    return d;
  }

  function stepPhysics(now) {
    requestAnimationFrame(stepPhysics);
    const dt = Math.min((now - lastTime) / 1000, 0.035);
    lastTime = now;

    const restLen = getRestLength();

    if (autoPulling) {
      autoPullTimer += dt;
      // Smoothly go down for 170ms -> click toggle at bottom -> release with rebound & wave
      const t = Math.min(autoPullTimer / 0.17, 1);
      const easePull = 1 - Math.pow(1 - t, 3);
      stretch = easePull * 52;
      angle *= 0.9;

      if (autoPullTimer >= 0.17) {
        autoPulling = false;
        stretchVel = -540;
        excitePluckWave(Math.random() > 0.5 ? 1 : -1);
        toggleTheme();
      }
    } else if (!dragging) {
      // Gentle natural breeze sway + damped pendulum spring
      const breeze = prefersReducedMotion
        ? 0
        : Math.sin(now * 0.0014) * 0.015 + Math.sin(now * 0.0023) * 0.008;
      const angAcc = -28 * (angle - breeze) - 3.1 * angVel;
      angVel += angAcc * dt;
      angle += angVel * dt;

      // Vertical spring rebound
      const stretchAcc = -240 * stretch - 9.5 * stretchVel;
      stretchVel += stretchAcc * dt;
      stretch += stretchVel * dt;

      // Traveling string wave decay
      wavePhase += dt * 19;
      waveAmp *= Math.exp(-3.1 * dt);
      if (Math.abs(waveAmp) < 0.05) waveAmp = 0;
    }

    const totalLen = Math.max(70, restLen + stretch);
    const endX = ANCHOR_X + Math.sin(angle) * totalLen;
    const endY = Math.cos(angle) * totalLen;

    // Sample 14 points along the string with realistic standing + traveling wave envelope
    const pts = [];
    for (let i = 0; i <= SEGMENTS; i++) {
      const s = i / SEGMENTS; // 0 at top anchor -> 1 at wooden weight
      const baseX = ANCHOR_X + (endX - ANCHOR_X) * s;
      const baseY = endY * s;

      // Envelope is 0 at anchor (s=0) and 0 at weight (s=1), peaking in the middle
      const envelope = Math.sin(Math.PI * s);
      // Combine 1st & 2nd harmonic string wave + subtle pendulum lag
      const ripple =
        envelope *
        (waveAmp * Math.sin(s * Math.PI * 2.2 - wavePhase) - angVel * 2.4 * (1 - s));

      pts.push([baseX + ripple, baseY]);
    }

    const d = buildSmoothPath(pts, 0, 0);

    ropePath.setAttribute('d', d);
    beadsPath.setAttribute('d', d);

    const deg = (-angle * 180) / Math.PI - waveAmp * 0.45 * Math.cos(wavePhase);
    weightGroup.setAttribute(
      'transform',
      `translate(${endX.toFixed(1)}, ${endY.toFixed(1)}) rotate(${deg.toFixed(2)})`
    );
  }

  requestAnimationFrame(stepPhysics);
})();
