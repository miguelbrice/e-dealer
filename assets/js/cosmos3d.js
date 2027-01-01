import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const _isReducedMotion =
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const _isSoftwareGl = (() => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
})();

/* Classic 7 Tetromino matrices (x, y, z) for 3D procedural sculpture */
const TETROMINO_SHAPES = {
  I: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0]],
  O: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0]],
  T: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [1, 1, 0]],
  S: [[1, 0, 0], [2, 0, 0], [0, 1, 0], [1, 1, 0]],
  Z: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [2, 1, 0]],
  J: [[0, 0, 0], [0, 1, 0], [1, 0, 0], [2, 0, 0]],
  L: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [2, 1, 0]],
};

const THEME_PALETTES = {
  dark: {
    blocks: {
      I: 0x22d3ee, // Cyan
      O: 0xf59e0b, // Gold / Amber
      T: 0xa78bfa, // Violet
      S: 0x34d399, // Emerald
      Z: 0xfb7185, // Rose / Coral
      J: 0x3b82f6, // Cobalt
      L: 0xfb923c, // Orange
    },
    bgBlocks: ['#22d3ee', '#f59e0b', '#a78bfa', '#34d399', '#fb7185', '#3b82f6', '#fb923c'],
    bgAlpha: 0.16,
    edgeColor: 0xe2e8f0,
    edgeOpacity: 0.42,
    gridMain: 0x38bdf8,
    gridSub: 0x1e293b,
    emissiveBoost: 0.24,
    hemiSky: 0x7dd3fc,
    hemiGround: 0x0b1020,
    keyColor: 0xfff7ed,
    rimColor: 0x818cf8,
  },
  light: {
    blocks: {
      I: 0x0284c7,
      O: 0xd97706,
      T: 0x6d28d9,
      S: 0x059669,
      Z: 0xe11d48,
      J: 0x1d4ed8,
      L: 0xea580c,
    },
    bgBlocks: ['#0284c7', '#d97706', '#6d28d9', '#059669', '#e11d48', '#1d4ed8', '#ea580c'],
    bgAlpha: 0.10,
    edgeColor: 0x0f172a,
    edgeOpacity: 0.28,
    gridMain: 0x1d4ed8,
    gridSub: 0xcbd5e1,
    emissiveBoost: 0.08,
    hemiSky: 0xe0f2fe,
    hemiGround: 0xcbd5e1,
    keyColor: 0xffffff,
    rimColor: 0x6366f1,
  },
};

function currentThemeKey() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

/* 1. Subtle Ambient Falling Tetromino Canvas (all pages) */
function initTetrisBackdrop() {
  const canvas = document.getElementById('cosmos-bg');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const shapeKeys = Object.keys(TETROMINO_SHAPES);
  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let pieces = [];
  let rafId = 0;
  let lastTime = performance.now();

  const createPiece = (randomY = false) => {
    const key = shapeKeys[Math.floor(Math.random() * shapeKeys.length)];
    const size = 14 + Math.floor(Math.random() * 10);
    return {
      key,
      shape: TETROMINO_SHAPES[key],
      colorIdx: shapeKeys.indexOf(key),
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -size * 4,
      speed: 7 + Math.random() * 10,
      rot: Math.floor(Math.random() * 4) * (Math.PI / 2),
      size,
      wobble: Math.random() * Math.PI * 2,
    };
  };

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(18, Math.max(10, Math.floor((width * height) / 95000)));
    pieces = Array.from({ length: count }, () => createPiece(true));
  };

  const drawFrame = (now) => {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    const palette = THEME_PALETTES[currentThemeKey()];

    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < pieces.length; i++) {
      const p = pieces[i];
      if (!_isReducedMotion) {
        p.y += p.speed * dt;
        if (p.y > height + p.size * 5) {
          pieces[i] = createPiece(false);
          continue;
        }
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = palette.bgAlpha;
      const color = palette.bgBlocks[p.colorIdx];
      ctx.fillStyle = color;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.25;

      for (const [bx, by] of p.shape) {
        const px = bx * p.size;
        const py = by * p.size;
        ctx.fillRect(px + 1, py + 1, p.size - 2, p.size - 2);
        ctx.globalAlpha = palette.bgAlpha * 1.9;
        ctx.strokeRect(px + 1, py + 1, p.size - 2, p.size - 2);
        ctx.globalAlpha = palette.bgAlpha;
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  };

  const loop = (now) => {
    drawFrame(now);
    if (!_isReducedMotion && !_isSoftwareGl) {
      rafId = window.requestAnimationFrame(loop);
    }
  };

  resize();
  drawFrame(performance.now());
  if (!_isReducedMotion && !_isSoftwareGl) {
    rafId = window.requestAnimationFrame(loop);
  }

  window.addEventListener('resize', () => {
    resize();
    drawFrame(performance.now());
  });
  window.addEventListener('themechange', () => drawFrame(performance.now()));
  window.addEventListener('pagehide', () => {
    if (rafId) window.cancelAnimationFrame(rafId);
  });
}

/* 2. Hero Interactive 3D Tetris Tower & Floating Tetromino Sculpture */
function initHeroTetris3D() {
  const stage = document.querySelector('[data-cosmos-stage]');
  const mount = document.querySelector('[data-cosmos-mount]');
  if (!stage || !mount) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !_isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    stage.classList.add('is-fallback');
    return;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(_isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 2.2, 10.6);
  camera.lookAt(0, 0.2, 0);

  // Studio environment map for crisp glossy/metallic tetromino facets
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  pmrem.dispose();

  // Warm / Cool 3-point lighting rig
  const hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x0b1020, 1.15);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.3);
  keyLight.position.set(6, 9, 7);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x818cf8, 1.25);
  rimLight.position.set(-7, 2, -6);
  scene.add(rimLight);

  const rootGroup = new THREE.Group();
  rootGroup.position.y = -0.3;
  scene.add(rootGroup);

  // Shared block geometry + crisp edge highlight geometry
  const cellSize = 0.66;
  const blockGeo = new THREE.BoxGeometry(cellSize * 0.94, cellSize * 0.94, cellSize * 0.94);
  const edgeGeo = new THREE.EdgesGeometry(blockGeo);

  // Material registry per tetromino type for instant theme switching
  const blockMaterials = {};
  const edgeMat = new THREE.LineBasicMaterial({
    color: THEME_PALETTES.dark.edgeColor,
    transparent: true,
    opacity: THEME_PALETTES.dark.edgeOpacity,
  });

  Object.keys(TETROMINO_SHAPES).forEach((type) => {
    blockMaterials[type] = new THREE.MeshStandardMaterial({
      color: THEME_PALETTES.dark.blocks[type],
      emissive: THEME_PALETTES.dark.blocks[type],
      emissiveIntensity: THEME_PALETTES.dark.emissiveBoost,
      metalness: 0.35,
      roughness: 0.24,
    });
  });

  function createCubeUnit(type) {
    const unit = new THREE.Group();
    const mesh = new THREE.Mesh(blockGeo, blockMaterials[type]);
    const outline = new THREE.LineSegments(edgeGeo, edgeMat);
    unit.add(mesh);
    unit.add(outline);
    return unit;
  }

  function createTetrominoGroup(type) {
    const group = new THREE.Group();
    const cells = TETROMINO_SHAPES[type];
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    cells.forEach(([x, y]) => {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    });
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;

    cells.forEach(([x, y, z]) => {
      const unit = createCubeUnit(type);
      unit.position.set((x - cx) * cellSize, (y - cy) * cellSize, z * cellSize);
      group.add(unit);
    });
    return group;
  }

  // Ground Tetris matrix grid platform
  const gridHelper = new THREE.GridHelper(6.6, 10, 0x38bdf8, 0x1e293b);
  gridHelper.position.y = -2.0;
  rootGroup.add(gridHelper);

  // Stacked core Tetris tower (composite interlocking pieces across X, Y, Z)
  const tower = new THREE.Group();
  rootGroup.add(tower);

  const stackLayout = [
    // Layer 0 (foundation)
    { type: 'I', pos: [-0.99, -1.65, 0], rot: [0, 0, 0] },
    { type: 'O', pos: [1.32, -1.32, 0.33], rot: [0, 0, 0] },
    { type: 'L', pos: [-1.32, -1.32, -0.66], rot: [0, 0, 0] },
    { type: 'J', pos: [0.33, -1.32, -0.66], rot: [0, Math.PI, 0] },
    // Layer 1 (mid interlocking structure)
    { type: 'T', pos: [-0.33, -0.66, 0.33], rot: [0, 0, 0] },
    { type: 'S', pos: [0.99, -0.33, -0.66], rot: [0, Math.PI / 2, 0] },
    { type: 'Z', pos: [-0.99, -0.33, -0.33], rot: [0, 0, 0] },
    // Layer 2 (rising crown)
    { type: 'O', pos: [0.0, 0.33, 0.0], rot: [0, 0, 0] },
    { type: 'L', pos: [-1.32, 0.66, 0.33], rot: [0, Math.PI / 2, 0] },
    { type: 'T', pos: [0.99, 0.99, 0.33], rot: [0, Math.PI, Math.PI] },
    // Layer 3 (vertical accent)
    { type: 'I', pos: [0.0, 1.98, 0.0], rot: [0, 0, Math.PI / 2] },
  ];

  stackLayout.forEach((cfg) => {
    const piece = createTetrominoGroup(cfg.type);
    piece.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    piece.rotation.set(cfg.rot[0], cfg.rot[1], cfg.rot[2]);
    tower.add(piece);
  });

  // Floating/falling animated tetromino pieces orbiting the tower
  const floatingSpecs = [
    { type: 'T', basePos: [-2.6, 1.8, 1.1], phase: 0.0, dropRange: 1.4, spin: 0.45 },
    { type: 'S', basePos: [2.7, 2.2, 0.4], phase: 1.7, dropRange: 1.6, spin: -0.38 },
    { type: 'Z', basePos: [2.5, 0.2, -1.5], phase: 3.1, dropRange: 1.1, spin: 0.32 },
    { type: 'L', basePos: [-2.4, -0.2, -1.6], phase: 4.5, dropRange: 1.2, spin: -0.42 },
    { type: 'J', basePos: [0.8, 3.0, 0.9], phase: 2.3, dropRange: 0.9, spin: 0.5 },
  ];

  const floatingPieces = floatingSpecs.map((spec) => {
    const grp = createTetrominoGroup(spec.type);
    grp.scale.setScalar(0.68);
    grp.position.set(spec.basePos[0], spec.basePos[1], spec.basePos[2]);
    rootGroup.add(grp);
    return { grp, spec };
  });

  function applySceneTheme(themeKey) {
    const p = THEME_PALETTES[themeKey] || THEME_PALETTES.dark;
    Object.keys(blockMaterials).forEach((type) => {
      blockMaterials[type].color.setHex(p.blocks[type]);
      blockMaterials[type].emissive.setHex(p.blocks[type]);
      blockMaterials[type].emissiveIntensity = p.emissiveBoost;
    });
    edgeMat.color.setHex(p.edgeColor);
    edgeMat.opacity = p.edgeOpacity;
    hemiLight.color.setHex(p.hemiSky);
    hemiLight.groundColor.setHex(p.hemiGround);
    keyLight.color.setHex(p.keyColor);
    rimLight.color.setHex(p.rimColor);
    if (Array.isArray(gridHelper.material)) {
      gridHelper.material[0].color.setHex(p.gridMain);
      gridHelper.material[1].color.setHex(p.gridSub);
    } else if (gridHelper.material) {
      gridHelper.material.color.setHex(p.gridMain);
    }
  }
  applySceneTheme(currentThemeKey());

  // Interactive camera / rotation state
  let mode = 'orbit';
  let paused = _isReducedMotion;
  let dragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let targetRotY = -0.58;
  let targetRotX = 0.08;
  let currentRotY = -0.58;
  let currentRotX = 0.08;
  let targetCamY = 2.2;
  let targetCamZ = 10.6;

  mount.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    mount.setPointerCapture?.(e.pointerId);
  });

  mount.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    targetRotY += dx * 0.008;
    targetRotX = THREE.MathUtils.clamp(targetRotX + dy * 0.006, -0.55, 0.72);
  });

  const endDrag = () => {
    dragging = false;
  };
  mount.addEventListener('pointerup', endDrag);
  mount.addEventListener('pointercancel', endDrag);
  mount.addEventListener('pointerleave', endDrag);

  const dockButtons = stage.querySelectorAll('[data-cosmos-action]');
  function updateDockActive() {
    dockButtons.forEach((btn) => {
      const action = btn.dataset.cosmosAction;
      if (action === 'orbit') btn.classList.toggle('is-active', mode === 'orbit' && !paused);
      if (action === 'equinox') btn.classList.toggle('is-active', mode === 'equinox' && !paused);
      if (action === 'pause') btn.classList.toggle('is-active', paused);
    });
  }

  dockButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.cosmosAction;
      if (action === 'orbit') {
        mode = 'orbit';
        paused = false;
        targetCamY = 2.2;
        targetCamZ = 10.6;
        targetRotX = 0.08;
      } else if (action === 'equinox') {
        mode = 'equinox';
        paused = false;
        targetCamY = 0.25;
        targetCamZ = 9.4;
        targetRotX = 0.0;
        targetRotY = 0.0;
      } else if (action === 'pause') {
        paused = !paused;
      }
      updateDockActive();
    });
  });
  updateDockActive();

  function resize() {
    const rect = stage.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('themechange', () => applySceneTheme(currentThemeKey()));

  const _clock = new THREE.Clock();
  let elapsed = 0;
  let frameId = 0;

  function afterDraw(cb) {
    const gl = renderer.getContext();
    if (!gl || typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 100);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 6);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 6);
  }

  function tick() {
    const dt = Math.min(0.05, _clock.getDelta());

    if (!paused) {
      elapsed += dt;
      if (!dragging) {
        targetRotY += dt * (mode === 'equinox' ? 0.08 : 0.12);
      }
      floatingPieces.forEach(({ grp, spec }) => {
        grp.position.y = spec.basePos[1] + Math.sin(elapsed * 0.55 + spec.phase) * (spec.dropRange * 0.25);
        grp.rotation.y += dt * (spec.spin * 0.55);
        grp.rotation.z += dt * (spec.spin * 0.25);
      });
    }

    currentRotY = THREE.MathUtils.damp(currentRotY, targetRotY, 5.5, dt);
    currentRotX = THREE.MathUtils.damp(currentRotX, targetRotX, 5.5, dt);
    rootGroup.rotation.y = currentRotY;
    rootGroup.rotation.x = currentRotX;

    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 4.5, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 4.5, dt);
    camera.lookAt(0, 0.2, 0);

    renderer.render(scene, camera);

    if (_isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }
  }

  if (!_isSoftwareGl) {
    renderer.compile(scene, camera);
  }
  tick();

  window.addEventListener('pagehide', () => {
    window.cancelAnimationFrame(frameId);
    window.clearTimeout(frameId);
    envTexture.dispose();
    renderer.dispose();
  });
}

initTetrisBackdrop();
initHeroTetris3D();
