/* ==========================================================================
   DEDICATED DOOR DETAIL PAGE CONTROLLER (door.html)
   Loads topic data for Coding, Psychology, STEM, or Projects & 3D
   ========================================================================== */

(function () {
  const DOORS_DATA = {
    coding: {
      tag: 'DOOR 01 · SYSTEMS & CODE',
      title: 'Coding & Tech',
      accent: 'navy',
      lead:
        'From clean semantic markup and modern CSS architecture to JavaScript interactivity, Python utilities, and Three.js 3D scenes—building fast interfaces from the ground up.',
      cards: [
        {
          kicker: '01 / FRONTEND CRAFT',
          heading: 'HTML5, CSS3 & Responsive UI',
          body: 'Structuring accessible pages, custom CSS layouts (Flexbox, Grid, View Transitions), and fluid typography that adapt smoothly across desktop and mobile.',
        },
        {
          kicker: '02 / INTERACTIVITY',
          heading: 'JavaScript & Motion Systems',
          body: 'Writing modular vanilla JS for scroll choreography, pointer-driven micro-interactions, state management, and zero-dependency performance.',
        },
        {
          kicker: '03 / 3D & SPATIAL WEB',
          heading: 'Three.js & WebGL Experiments',
          body: 'Building real-time geometry, morphing particle lattices, and scroll-synchronized camera movement running cleanly at 60fps.',
        },
        {
          kicker: '04 / TOOLING & PYTHON',
          heading: 'Python & AI Developer Workflows',
          body: 'Using Python for logic practice, data structures, and lightweight study utilities alongside modern AI tools for rapid experimentation.',
        },
      ],
      tags: ['HTML5', 'CSS3', 'JavaScript', 'Python', 'Three.js', 'GSAP ScrollTrigger', 'AI Tools'],
      milestone:
        'Mastering Data Structures & Algorithms while building expressive interactive web prototypes.',
      nextTopic: 'psychology',
      nextLabel: 'Next Door: Psychology & Strategy',
    },
    psychology: {
      tag: 'DOOR 02 · HUMAN COGNITION',
      title: 'Psychology & Strategy',
      accent: 'plum',
      lead:
        'Exploring how attention, memory, cognitive biases, and mental models shape human decisions—and applying those insights to learning and design.',
      cards: [
        {
          kicker: '01 / COGNITIVE SCIENCE',
          heading: 'Biases & Mental Models',
          body: 'Studying framing, anchoring, confirmation bias, and first-principles thinking to spot blind spots and reason more clearly.',
        },
        {
          kicker: '02 / HABITS & FOCUS',
          heading: 'Attention & Habit Architecture',
          body: 'Designing cue-routine-reward loops and distraction-resistant study blocks based on how willpower and cognitive load actually work.',
        },
        {
          kicker: '03 / UX PSYCHOLOGY',
          heading: 'Behavior-Driven Interface Design',
          body: 'Connecting cognitive fluency, visual hierarchy, and progressive disclosure so software feels intuitive instead of overwhelming.',
        },
        {
          kicker: '04 / STRATEGY',
          heading: 'Calm Decision-Making',
          body: 'Using probabilistic thinking, second-order consequences, and reflection logs to stay composed under exam or project pressure.',
        },
      ],
      tags: ['Human Behavior', 'Cognitive Biases', 'Decision Science', 'Habit Loops', 'UX Psychology'],
      milestone:
        'Reading behavioral psychology & strategy books and documenting practical mental models in the Mindspace.',
      nextTopic: 'stem',
      nextLabel: 'Next Door: Physics & Math',
    },
    stem: {
      tag: 'DOOR 03 · CORE FOUNDATIONS',
      title: 'Physics & Mathematics',
      accent: 'sage',
      lead:
        'Grounding creative engineering in rigorous quantitative reasoning, physical intuition, and disciplined daily problem solving.',
      cards: [
        {
          kicker: '01 / PHYSICS',
          heading: 'First-Principles Intuition',
          body: 'Visualizing mechanics, waves, fields, and energy conservation conceptually before jumping into equations.',
        },
        {
          kicker: '02 / MATHEMATICS',
          heading: 'Analytical & Spatial Reasoning',
          body: 'Practicing algebra, calculus, vectors, and coordinate geometry—the exact math powering 3D graphics and algorithms.',
        },
        {
          kicker: '03 / STUDY SYSTEM',
          heading: 'Active Recall & Error Logs',
          body: 'Tracking tricky problems systematically, reviewing spaced intervals, and testing understanding under timed conditions.',
        },
        {
          kicker: '04 / SYNTHESIS',
          heading: 'Bridging Theory & Code',
          body: 'Turning mathematical formulas and physical motion (easing curves, lerp, 3D projection) directly into live code.',
        },
      ],
      tags: ['Physics', 'Mathematics', 'Vectors & 3D Math', 'First Principles', 'Active Recall'],
      milestone:
        'Preparing consistently for entrance exams with daily quantitative problem sets and concept reviews.',
      nextTopic: 'projects',
      nextLabel: 'Next Door: Projects & 3D Lab',
    },
    projects: {
      tag: 'DOOR 04 · EXPERIMENTS LAB',
      title: 'Projects & 3D Lab',
      accent: 'sienna',
      lead:
        'Turning curiosity into working builds—from cognitive bias reference tools and study trackers to scroll-morphing 3D WebGL scenes.',
      cards: [
        {
          kicker: 'EXPERIMENT 01',
          heading: 'Cognitive Bias Field Guide',
          body: 'An interactive mental-model card deck pairing psychological biases with real-world software and everyday decision examples.',
        },
        {
          kicker: 'EXPERIMENT 02',
          heading: 'DeepWork Study Tracker',
          body: 'A Python & web companion combining Pomodoro focus blocks, attention-decay notes, and spaced-repetition reminders.',
        },
        {
          kicker: 'EXPERIMENT 03',
          heading: 'Algorithm & Logic Visualizer',
          body: 'A step-by-step interactive sandbox created while learning sorting, recursion trees, and path finding from scratch.',
        },
        {
          kicker: 'EXPERIMENT 04',
          heading: 'Neural-to-Grid 3D Canvas',
          body: 'A 216-node Three.js topology morphing organically from a neural network into a cubic code matrix as you scroll.',
        },
      ],
      tags: ['Three.js', 'Vanilla JS', 'Python', 'UI Craft', 'Scroll Choreography'],
      milestone:
        'Shipping interactive experiments publicly and refining motion, clarity, and mobile responsiveness.',
      nextTopic: 'coding',
      nextLabel: 'Next Door: Coding & Tech',
    },
  };

  // Theme & pull-cord physics handled by pull-cord.js

  // Live Clock
  const liveTimeEl = document.getElementById('live-time');
  const liveDateEl = document.getElementById('live-date');
  function updateClock() {
    const now = new Date();
    let hours = now.getHours();
    const mins = String(now.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'pm' : 'am';
    hours = hours % 12 || 12;
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];
    if (liveTimeEl) liveTimeEl.textContent = `${hours}:${mins}${ampm}`;
    if (liveDateEl) liveDateEl.textContent = `${now.getDate()} ${months[now.getMonth()]}, ${now.getFullYear()}`;
  }
  updateClock();
  setInterval(updateClock, 15000);

  // Populate Selected Door Content
  const params = new URLSearchParams(window.location.search);
  const topic = DOORS_DATA[params.get('topic')] ? params.get('topic') : 'coding';
  const data = DOORS_DATA[topic];

  document.title = `${data.title} — Vaibhav Shivade`;
  document.getElementById('door-hero')?.setAttribute('data-accent', data.accent);
  document.getElementById('door-tag').textContent = data.tag;
  document.getElementById('door-title').textContent = data.title;
  document.getElementById('door-lead').textContent = data.lead;
  document.getElementById('door-milestone').textContent = data.milestone;

  const cardsEl = document.getElementById('door-cards');
  cardsEl.innerHTML = '';
  data.cards.forEach((c, idx) => {
    const article = document.createElement('article');
    article.className = 'door-card surface-card';
    article.style.animationDelay = `${idx * 70}ms`;
    article.innerHTML = `
      <span class="mono muted">${c.kicker}</span>
      <h3>${c.heading}</h3>
      <p>${c.body}</p>
    `;
    cardsEl.appendChild(article);
  });

  const tagsEl = document.getElementById('door-tags');
  tagsEl.innerHTML = '';
  data.tags.forEach((t) => {
    const li = document.createElement('li');
    li.textContent = t;
    tagsEl.appendChild(li);
  });

  const nextBtn = document.getElementById('door-next-btn');
  const nextLabel = document.getElementById('door-next-label');
  if (nextBtn) nextBtn.href = `door.html?topic=${data.nextTopic}`;
  if (nextLabel) nextLabel.textContent = data.nextLabel;

  document.querySelectorAll('.door-tab').forEach((tab) => {
    tab.classList.toggle('is-active', tab.dataset.topic === topic);
  });

  // Reveal page smoothly
  requestAnimationFrame(() => {
    document.body.classList.remove('is-entering');
  });

  // Keep text non-selectable
  document.addEventListener('selectstart', (e) => e.preventDefault());
  document.addEventListener('copy', (e) => e.preventDefault());
  document.addEventListener('dragstart', (e) => e.preventDefault());
})();
