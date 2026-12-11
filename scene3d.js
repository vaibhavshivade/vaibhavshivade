/* ==========================================================================
   SCROLL-DRIVEN 3D MORPH SCENE: NEURAL MIND (PSYCHOLOGY) -> CODE GRID (CODING)
   Uses Three.js when available, with an offline 3D-projected Canvas fallback.
   ========================================================================== */

(function () {
  const canvas = document.getElementById('webgl-canvas');
  if (!canvas) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    scroll: 0,
    targetScroll: 0,
    velocity: 0,
    pointerX: 0,
    pointerY: 0,
    smoothPointerX: 0,
    smoothPointerY: 0,
    time: 0,
    theme: document.documentElement.getAttribute('data-theme') || 'light',
  };

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, min, max) {
    return Math.min(Math.max(v, min), max);
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  // =========================================================================
  // PROCEDURAL TOPOLOGY: 216 NODES (6x6x6) WITH TWO MORPH STATES
  // =========================================================================
  const GRID_DIM = 6;
  const NODE_COUNT = GRID_DIM * GRID_DIM * GRID_DIM; // 216 nodes

  const neuralPositions = new Float32Array(NODE_COUNT * 3);
  const gridPositions = new Float32Array(NODE_COUNT * 3);
  const neuralEdges = [];
  const gridEdges = [];

  (function buildTopologies() {
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < NODE_COUNT; i++) {
      const i3 = i * 3;

      // State A: Organic Bilateral Neural Mind (two subtle cerebral lobes)
      const yNorm = 1 - (i / (NODE_COUNT - 1)) * 2;
      const rSlice = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
      const theta = goldenAngle * i;

      const lobeSign = i % 2 === 0 ? 1 : -1;
      const organicRipple = 1 + 0.16 * Math.sin(i * 0.7) * Math.cos(yNorm * 4.0);
      const radius = (0.72 + (i % 5) * 0.14) * organicRipple;

      neuralPositions[i3] = Math.cos(theta) * rSlice * radius * 0.92 + lobeSign * 0.28;
      neuralPositions[i3 + 1] = yNorm * radius * 0.86;
      neuralPositions[i3 + 2] = Math.sin(theta) * rSlice * radius * 1.08;

      // State B: Structured 6x6x6 Geometric Code Matrix (grouped into 2x2x2 sub-blocks)
      const gx = i % GRID_DIM;
      const gy = Math.floor(i / GRID_DIM) % GRID_DIM;
      const gz = Math.floor(i / (GRID_DIM * GRID_DIM));

      const blockGapX = gx >= 3 ? 0.22 : -0.22;
      const blockGapY = gy >= 3 ? 0.22 : -0.22;
      const blockGapZ = gz >= 3 ? 0.22 : -0.22;

      const spacing = 0.44;
      const half = (GRID_DIM - 1) * 0.5 * spacing;

      gridPositions[i3] = gx * spacing - half + blockGapX;
      gridPositions[i3 + 1] = gy * spacing - half + blockGapY;
      gridPositions[i3 + 2] = gz * spacing - half + blockGapZ;
    }

    // Build Neural Synaptic Edges (connect each node to its closest 2 neighbors)
    for (let i = 0; i < NODE_COUNT; i++) {
      const ax = neuralPositions[i * 3];
      const ay = neuralPositions[i * 3 + 1];
      const az = neuralPositions[i * 3 + 2];

      const neighbors = [];
      for (let j = i + 1; j < NODE_COUNT; j++) {
        const dx = ax - neuralPositions[j * 3];
        const dy = ay - neuralPositions[j * 3 + 1];
        const dz = az - neuralPositions[j * 3 + 2];
        const distSq = dx * dx + dy * dy + dz * dz;
        if (distSq < 0.56) {
          neighbors.push({ j, distSq });
        }
      }
      neighbors.sort((a, b) => a.distSq - b.distSq);
      for (let k = 0; k < Math.min(2, neighbors.length); k++) {
        neuralEdges.push([i, neighbors[k].j]);
      }
    }

    // Build Orthogonal Code Lattice Edges (adjacent cells in 6x6x6 grid)
    const idx = (x, y, z) => x + y * GRID_DIM + z * GRID_DIM * GRID_DIM;
    for (let z = 0; z < GRID_DIM; z++) {
      for (let y = 0; y < GRID_DIM; y++) {
        for (let x = 0; x < GRID_DIM; x++) {
          const a = idx(x, y, z);
          if (x + 1 < GRID_DIM) gridEdges.push([a, idx(x + 1, y, z)]);
          if (y + 1 < GRID_DIM) gridEdges.push([a, idx(x, y + 1, z)]);
          if (z + 1 < GRID_DIM) gridEdges.push([a, idx(x, y, z + 1)]);
        }
      }
    }
  })();

  // Chapter placement keyframes [0 .. 1]
  const KEYFRAMES = [
    { t: 0.0,  x: 1.55,  y: 0.05,  z: 0.0,  scale: 1.0,  camZ: 5.9 }, // Hero: Neural Mind
    { t: 0.22, x: -1.65, y: 0.0,   z: 0.2,  scale: 1.08, camZ: 5.7 }, // About: Synapse Shift
    { t: 0.48, x: 0.0,   y: 0.2,   z: -1.6, scale: 0.92, camZ: 6.4 }, // Matrix: Structuring
    { t: 0.72, x: 0.0,   y: 0.15,  z: -1.4, scale: 0.96, camZ: 6.2 }, // Projects: Code Lattice
    { t: 0.88, x: 1.45,  y: -0.1,  z: -0.4, scale: 0.98, camZ: 5.8 }, // Mindspace
    { t: 1.0,  x: 0.0,   y: 0.25,  z: -0.7, scale: 1.0,  camZ: 6.0 }, // Connect
  ];

  function samplePose(progress) {
    const p = clamp(progress, 0, 1);
    for (let i = 0; i < KEYFRAMES.length - 1; i++) {
      const a = KEYFRAMES[i];
      const b = KEYFRAMES[i + 1];
      if (p >= a.t && p <= b.t) {
        const local = (p - a.t) / (b.t - a.t || 1);
        const eased = local * local * (3 - 2 * local);
        return {
          x: lerp(a.x, b.x, eased),
          y: lerp(a.y, b.y, eased),
          z: lerp(a.z, b.z, eased),
          scale: lerp(a.scale, b.scale, eased),
          camZ: lerp(a.camZ, b.camZ, eased),
        };
      }
    }
    return KEYFRAMES[KEYFRAMES.length - 1];
  }

  function computeMorphedPoint(i, morph, time, out) {
    const i3 = i * 3;
    const nx = neuralPositions[i3];
    const ny = neuralPositions[i3 + 1];
    const nz = neuralPositions[i3 + 2];

    const gx = gridPositions[i3];
    const gy = gridPositions[i3 + 1];
    const gz = gridPositions[i3 + 2];

    // Mid-transition radial swirl impulse
    const swirl = Math.sin(morph * Math.PI);
    const angle = swirl * (0.85 + (i % 7) * 0.08);
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    let x = lerp(nx, gx, morph);
    let y = lerp(ny, gy, morph);
    let z = lerp(nz, gz, morph);

    // Subtle organic synaptic breathing when in Neural Mind state
    const breathe = (1 - morph) * 0.045 * Math.sin(time * 2.1 + i * 0.35);
    x *= 1 + breathe;
    y *= 1 + breathe;
    z *= 1 + breathe;

    const rx = x * cosA - z * sinA;
    const rz = x * sinA + z * cosA;

    out[0] = rx * (1 + swirl * 0.16);
    out[1] = y;
    out[2] = rz * (1 + swirl * 0.16);
  }

  // =========================================================================
  // THREE.JS WEBGL SCENE
  // =========================================================================
  function initThreeScene() {
    const THREE = window.THREE;
    if (!THREE) return false;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch (_) {
      return false;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(state.theme === 'dark' ? 0x1a1818 : 0xe8e4e0, 0.055);

    const camera = new THREE.PerspectiveCamera(
      46,
      window.innerWidth / window.innerHeight,
      0.1,
      50
    );
    camera.position.set(0, 0, 5.9);

    const rig = new THREE.Group();
    scene.add(rig);

    // 1. Morphed Nodes (Points)
    const nodePos = new Float32Array(NODE_COUNT * 3);
    const nodeColors = new Float32Array(NODE_COUNT * 3);
    const darkA = new THREE.Color(0xa78bfa);
    const darkB = new THREE.Color(0x22d3ee);
    const lightA = new THREE.Color(0x524b69);
    const lightB = new THREE.Color(0x27272a);
    const tmpColor = new THREE.Color();

    const nodeGeo = new THREE.BufferGeometry();
    nodeGeo.setAttribute('position', new THREE.BufferAttribute(nodePos, 3));
    nodeGeo.setAttribute('color', new THREE.BufferAttribute(nodeColors, 3));

    const nodeMat = new THREE.PointsMaterial({
      size: 0.085,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const nodePoints = new THREE.Points(nodeGeo, nodeMat);
    rig.add(nodePoints);

    // 2. Neural Synaptic Line Segments
    const neuralLinePos = new Float32Array(neuralEdges.length * 6);
    const neuralLineGeo = new THREE.BufferGeometry();
    neuralLineGeo.setAttribute('position', new THREE.BufferAttribute(neuralLinePos, 3));
    const neuralLineMat = new THREE.LineBasicMaterial({
      color: 0xa78bfa,
      transparent: true,
      opacity: 0.42,
    });
    const neuralLines = new THREE.LineSegments(neuralLineGeo, neuralLineMat);
    rig.add(neuralLines);

    // 3. Structured Code Grid Line Segments
    const gridLinePos = new Float32Array(gridEdges.length * 6);
    const gridLineGeo = new THREE.BufferGeometry();
    gridLineGeo.setAttribute('position', new THREE.BufferAttribute(gridLinePos, 3));
    const gridLineMat = new THREE.LineBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.05,
    });
    const gridLines = new THREE.LineSegments(gridLineGeo, gridLineMat);
    rig.add(gridLines);

    // 4. Outer Geometric Framing Shells
    const mindShell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.75, 1),
      new THREE.MeshBasicMaterial({
        color: 0xa78bfa,
        wireframe: true,
        transparent: true,
        opacity: 0.12,
      })
    );
    rig.add(mindShell);

    const codeShell = new THREE.Mesh(
      new THREE.BoxGeometry(2.75, 2.75, 2.75, 3, 3, 3),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        wireframe: true,
        transparent: true,
        opacity: 0.0,
      })
    );
    rig.add(codeShell);

    // 5. Ambient Particle Field
    const starCount = window.innerWidth < 768 ? 420 : 850;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 24;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 20;
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 18 - 4;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starPoints = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        color: 0xd4d4d8,
        size: 0.036,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      })
    );
    scene.add(starPoints);

    function onResize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    window.addEventListener('resize', onResize);

    const pt = [0, 0, 0];
    let lastTime = performance.now();

    function animate(now) {
      requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      state.time += prefersReducedMotion ? dt * 0.18 : dt;
      state.scroll = lerp(state.scroll, state.targetScroll, 0.085);
      state.smoothPointerX = lerp(state.smoothPointerX, state.pointerX, 0.06);
      state.smoothPointerY = lerp(state.smoothPointerY, state.pointerY, 0.06);
      state.velocity = lerp(state.velocity, 0, 0.08);

      // Scroll-driven Morph: 0 = Neural Mind (top), 1 = Code Blocks (bottom)
      const morph = smoothstep(0.08, 0.72, state.scroll);
      const isDark = state.theme === 'dark';

      scene.fog.color.setHex(isDark ? 0x1a1818 : 0xe8e4e0);
      neuralLineMat.color.setHex(isDark ? 0xa78bfa : 0x5c5574);
      gridLineMat.color.setHex(isDark ? 0x22d3ee : 0x2b2926);
      mindShell.material.color.setHex(isDark ? 0xa78bfa : 0x716a82);
      codeShell.material.color.setHex(isDark ? 0x22d3ee : 0x3b3834);
      starPoints.material.color.setHex(isDark ? 0xd4d4d8 : 0x78716c);

      // Update 216 Morphed Nodes + Vertex Colors
      for (let i = 0; i < NODE_COUNT; i++) {
        computeMorphedPoint(i, morph, state.time, pt);
        const i3 = i * 3;
        nodePos[i3] = pt[0];
        nodePos[i3 + 1] = pt[1];
        nodePos[i3 + 2] = pt[2];

        const colorBlend = clamp(morph + Math.sin(i * 0.4 + state.time) * 0.12, 0, 1);
        tmpColor.copy(isDark ? darkA : lightA).lerp(isDark ? darkB : lightB, colorBlend);
        nodeColors[i3] = tmpColor.r;
        nodeColors[i3 + 1] = tmpColor.g;
        nodeColors[i3 + 2] = tmpColor.b;
      }
      nodeGeo.attributes.position.needsUpdate = true;
      nodeGeo.attributes.color.needsUpdate = true;

      // Update Neural Synaptic Segments
      for (let e = 0; e < neuralEdges.length; e++) {
        const [a, b] = neuralEdges[e];
        const e6 = e * 6;
        neuralLinePos[e6] = nodePos[a * 3];
        neuralLinePos[e6 + 1] = nodePos[a * 3 + 1];
        neuralLinePos[e6 + 2] = nodePos[a * 3 + 2];
        neuralLinePos[e6 + 3] = nodePos[b * 3];
        neuralLinePos[e6 + 4] = nodePos[b * 3 + 1];
        neuralLinePos[e6 + 5] = nodePos[b * 3 + 2];
      }
      neuralLineGeo.attributes.position.needsUpdate = true;
      neuralLineMat.opacity = lerp(0.42, 0.04, morph);

      // Update Code Lattice Segments
      for (let e = 0; e < gridEdges.length; e++) {
        const [a, b] = gridEdges[e];
        const e6 = e * 6;
        gridLinePos[e6] = nodePos[a * 3];
        gridLinePos[e6 + 1] = nodePos[a * 3 + 1];
        gridLinePos[e6 + 2] = nodePos[a * 3 + 2];
        gridLinePos[e6 + 3] = nodePos[b * 3];
        gridLinePos[e6 + 4] = nodePos[b * 3 + 1];
        gridLinePos[e6 + 5] = nodePos[b * 3 + 2];
      }
      gridLineGeo.attributes.position.needsUpdate = true;
      gridLineMat.opacity = lerp(0.03, 0.34, morph);

      // Crossfade outer geometric shells
      mindShell.material.opacity = lerp(0.14, 0.0, morph);
      mindShell.rotation.y += dt * 0.14;
      codeShell.material.opacity = lerp(0.0, 0.11, morph);
      codeShell.rotation.y -= dt * 0.08;

      // Pose & Scroll Velocity Spin
      const pose = samplePose(state.scroll);
      const isMobile = window.innerWidth < 860;
      const mobileFactor = isMobile ? 0.25 : 1.0;

      rig.position.x = lerp(rig.position.x, pose.x * mobileFactor, 0.08);
      rig.position.y = lerp(
        rig.position.y,
        pose.y + Math.sin(state.time * 0.85) * 0.06,
        0.08
      );
      rig.position.z = lerp(rig.position.z, pose.z, 0.08);

      const targetScale = pose.scale * (isMobile ? 0.72 : 1.0);
      rig.scale.setScalar(lerp(rig.scale.x, targetScale, 0.08));

      const spinImpulse = clamp(Math.abs(state.velocity) * 0.002, 0, 0.035);
      rig.rotation.y += dt * 0.2 + spinImpulse;
      rig.rotation.x = state.scroll * Math.PI * 1.15 + state.smoothPointerY * 0.32;
      rig.rotation.z = state.smoothPointerX * 0.22;

      camera.position.x = state.smoothPointerX * 0.34;
      camera.position.y = -state.smoothPointerY * 0.24;
      camera.position.z = lerp(camera.position.z, pose.camZ + (isMobile ? 1.1 : 0), 0.08);
      camera.lookAt(0, 0, 0);

      starPoints.rotation.y = state.time * 0.014 + state.smoothPointerX * 0.06;
      starPoints.rotation.x = state.scroll * 0.35;

      renderer.render(scene, camera);
    }

    requestAnimationFrame(animate);
    return true;
  }

  // =========================================================================
  // OFFLINE 2D CANVAS 3D-PROJECTED MORPH FALLBACK
  // =========================================================================
  function initFallbackCanvas() {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    const projected = new Array(NODE_COUNT);
    const pt = [0, 0, 0];

    function rotate([x, y, z], ax, ay) {
      const cy = Math.cos(ay), sy = Math.sin(ay);
      const x1 = x * cy - z * sy;
      const z1 = x * sy + z * cy;
      const cx = Math.cos(ax), sx = Math.sin(ax);
      const y2 = y * cx - z1 * sx;
      const z2 = y * sx + z1 * cx;
      return [x1, y2, z2];
    }

    function draw() {
      requestAnimationFrame(draw);
      state.time += prefersReducedMotion ? 0.004 : 0.016;
      state.scroll = lerp(state.scroll, state.targetScroll, 0.08);
      state.smoothPointerX = lerp(state.smoothPointerX, state.pointerX, 0.06);
      state.smoothPointerY = lerp(state.smoothPointerY, state.pointerY, 0.06);

      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const morph = smoothstep(0.08, 0.72, state.scroll);
      const pose = samplePose(state.scroll);
      const cx = w * 0.5 + pose.x * (w < 860 ? 24 : 110) + state.smoothPointerX * 22;
      const cy = h * 0.5 - pose.y * 70 + state.smoothPointerY * 18;
      const scale = Math.min(w, h) * 0.2 * pose.scale;

      const ax = state.scroll * Math.PI * 1.15 + state.smoothPointerY * 0.35;
      const ay = state.time * 0.32 + state.scroll * Math.PI * 0.9;

      for (let i = 0; i < NODE_COUNT; i++) {
        computeMorphedPoint(i, morph, state.time, pt);
        const [rx, ry, rz] = rotate(pt, ax, ay);
        const p = 3.6 / (3.6 - rz);
        projected[i] = [cx + rx * scale * p, cy + ry * scale * p];
      }

      // Edges
      const isDark = state.theme === 'dark';
      const activeEdges = morph < 0.5 ? neuralEdges : gridEdges;
      ctx.strokeStyle = isDark
        ? (morph < 0.5 ? 'rgba(167, 139, 250, 0.24)' : 'rgba(34, 211, 238, 0.24)')
        : 'rgba(40, 36, 32, 0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let e = 0; e < activeEdges.length; e++) {
        const [a, b] = activeEdges[e];
        ctx.moveTo(projected[a][0], projected[a][1]);
        ctx.lineTo(projected[b][0], projected[b][1]);
      }
      ctx.stroke();

      // Nodes
      ctx.fillStyle = isDark
        ? (morph < 0.5 ? 'rgba(167, 139, 250, 0.75)' : 'rgba(34, 211, 238, 0.78)')
        : 'rgba(38, 35, 32, 0.48)';
      for (let i = 0; i < NODE_COUNT; i++) {
        ctx.fillRect(projected[i][0] - 1.5, projected[i][1] - 1.5, 3, 3);
      }
    }

    requestAnimationFrame(draw);
  }

  function bootScene() {
    if (window.THREE) {
      if (!initThreeScene()) initFallbackCanvas();
      return;
    }

    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      initFallbackCanvas();
    }, 1500);

    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js';
    script.async = true;
    script.onload = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (!initThreeScene()) initFallbackCanvas();
    };
    script.onerror = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      initFallbackCanvas();
    };
    document.head.appendChild(script);
  }

  bootScene();

  window.PortfolioScene = {
    setScroll(progress, velocity) {
      state.targetScroll = clamp(progress, 0, 1);
      state.velocity = velocity || 0;
    },
    setPointer(nx, ny) {
      state.pointerX = clamp(nx, -1, 1);
      state.pointerY = clamp(ny, -1, 1);
    },
    setTheme(theme) {
      state.theme = theme === 'dark' ? 'dark' : 'light';
    },
  };
})();
