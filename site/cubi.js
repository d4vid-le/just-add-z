// Cubi in 3D on the front page: the studio's own robot file, its three motions, and drag to turn it.
// Loaded by site.js only when this part of the page comes near. It uses the same three.js and the same
// cubi.glb as the browser demo, so the demo then opens from the browser's cache.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const VP_COLOR = 0x262523; // the studio's viewport colour

export async function start(vp) {
  const stage = vp.querySelector('.vp-stage');
  const status = vp.querySelector('.vp-status');
  const msg = vp.querySelector('[data-msg]');
  const playBtn = vp.querySelector('.vp-play');
  const clipBtns = [...vp.querySelectorAll('[data-clip]')];
  const bar = vp.querySelector('.vp-track i');
  const frameLabel = vp.querySelector('.vp-frame');
  const stats = vp.querySelector('[data-stats]');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Cubi, the orange robot, in 3D. Drag, or use the left and right arrow keys, to turn it.');

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(VP_COLOR);
  scene.fog = new THREE.Fog(VP_COLOR, 3.2, 7.5);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 40);

  scene.add(new THREE.HemisphereLight(0xf4f0e8, 0x2b2927, 1.25));
  const key = new THREE.DirectionalLight(0xffffff, 2.3);
  key.position.set(1.6, 3.4, 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { near: 0.5, far: 9, left: -1.3, right: 1.3, top: 1.6, bottom: -1.3 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xa9c2ff, 1.1);
  rim.position.set(-2.2, 2.2, -2.6);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffe2cc, 0.45);
  fill.position.set(-2.5, 1.2, 2);
  scene.add(fill);

  // The floor: the studio's grid, the X axis in red and the Z axis in blue.
  const grid = new THREE.GridHelper(10, 40, 0x46443f, 0x35332f);
  scene.add(grid);
  const axis = (color, a, b) => {
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineBasicMaterial({ color }));
    line.position.y = 0.002;
    scene.add(line);
  };
  axis(0xc9554d, new THREE.Vector3(-5, 0, 0), new THREE.Vector3(5, 0, 0));
  axis(0x3e8bff, new THREE.Vector3(0, 0, -5), new THREE.Vector3(0, 0, 5));
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.ShadowMaterial({ opacity: 0.4 }));
  catcher.rotation.x = -Math.PI / 2;
  catcher.position.y = 0.001;
  catcher.receiveShadow = true;
  scene.add(catcher);

  const pivot = new THREE.Group();
  scene.add(pivot);

  let gltf;
  try {
    gltf = await new GLTFLoader().loadAsync(vp.dataset.glb, (e) => {
      if (e.total) msg.textContent = `Loading Cubi · ${(e.loaded / 1048576).toFixed(1)} of ${(e.total / 1048576).toFixed(1)} MB`;
    });
  } catch (err) {
    renderer.dispose();
    throw err;
  }

  const model = gltf.scene;
  let triangles = 0;
  const bones = new Set();
  model.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.frustumCulled = false; // a moving skinned body can leave its rest-pose bounds
      const g = o.geometry;
      triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
      if (o.isSkinnedMesh) for (const b of o.skeleton.bones) bones.add(b);
    }
  });
  // Stand it on the floor, centred.
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const centre = box.getCenter(new THREE.Vector3());
  model.position.x -= centre.x;
  model.position.z -= centre.z;
  model.position.y -= box.min.y;
  pivot.add(model);
  const height = size.y || 1;
  if (stats) stats.textContent = `${Math.round(triangles).toLocaleString('en-US')} triangles · ${bones.size} bones`;

  // Motions. A walk keeps to its spot here: its forward travel is taken out, as the studio's export does.
  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const clip of gltf.animations) {
    if (/walk/i.test(clip.name)) holdInPlace(clip);
    actions[clip.name] = mixer.clipAction(clip);
  }
  for (const b of clipBtns) if (!actions[b.dataset.clip]) b.remove();

  let current = null;
  let paused = still;
  let greeting = !still && !!actions.Wave && !!actions.Idle;
  const setPressed = (name) => { for (const b of clipBtns) b.setAttribute('aria-pressed', String(b.dataset.clip === name)); };
  const play = (name, fade = 0.35) => {
    const next = actions[name];
    if (!next) return;
    if (next !== current) {
      next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
      if (current) current.crossFadeTo(next, fade, false);
      current = next;
    }
    setPressed(name);
  };
  mixer.addEventListener('loop', (e) => {
    if (greeting && e.action === actions.Wave) { greeting = false; play('Idle', 0.5); }
  });
  const setPaused = (p) => {
    paused = p;
    playBtn.classList.toggle('paused', p);
    playBtn.setAttribute('aria-label', p ? 'Play' : 'Pause');
  };
  playBtn.addEventListener('click', () => setPaused(!paused));
  for (const b of clipBtns) {
    b.addEventListener('click', () => {
      greeting = false;
      play(b.dataset.clip);
      if (paused) setPaused(false);
    });
  }
  play(greeting ? 'Wave' : (actions.Idle ? 'Idle' : Object.keys(actions)[0]), 0);
  setPaused(paused);
  if (paused) mixer.update(0);

  // Drag to turn, with a little glide; the arrow keys turn it too.
  let yaw = -0.42;
  let spin = 0;
  let dragX = null;
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragX = e.clientX;
    spin = 0;
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('drag');
  });
  stage.addEventListener('pointermove', (e) => {
    if (dragX === null) return;
    const dx = e.clientX - dragX;
    dragX = e.clientX;
    yaw += dx * 0.011;
    spin = dx * 0.011;
  });
  const endDrag = () => { dragX = null; stage.classList.remove('drag'); };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      yaw += e.key === 'ArrowLeft' ? -0.2 : 0.2;
      spin = 0;
    }
  });

  // Frame Cubi so the whole body fits, whatever the shape of the panel.
  const target = new THREE.Vector3(0, height * 0.5, 0);
  const fit = () => {
    const w = stage.clientWidth || 1;
    const h = stage.clientHeight || 1;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const dist = Math.max((height * 1.3) / 2 / t, (height * 1.2) / 2 / (t * cam.aspect));
    const dir = new THREE.Vector3(0, 0.2, 1).normalize();
    cam.position.copy(target).addScaledVector(dir, dist);
    cam.lookAt(target);
    cam.updateProjectionMatrix();
  };
  fit();
  new ResizeObserver(fit).observe(stage);

  const clock = new THREE.Clock();
  const frame = () => {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!paused) mixer.update(dt);
    if (dragX === null && Math.abs(spin) > 1e-4) { yaw += spin; spin *= 0.92; }
    pivot.rotation.y = yaw;
    renderer.render(scene, cam);
    if (current) {
      const d = current.getClip().duration || 1;
      const time = current.time % d;
      bar.style.width = `${(time / d) * 100}%`;
      const frames = Math.max(1, Math.round(d * 30));
      frameLabel.textContent = `${Math.min(frames, Math.floor(time * 30) + 1)} / ${frames}`;
    }
  };

  // Draw only while the panel is on screen and the tab is in front.
  let onScreen = true;
  const run = () => {
    const go = onScreen && !document.hidden;
    if (go) clock.getDelta();
    renderer.setAnimationLoop(go ? frame : null);
  };
  new IntersectionObserver((entries) => { onScreen = entries.some((e) => e.isIntersecting); run(); }).observe(stage);
  document.addEventListener('visibilitychange', run);

  stage.prepend(canvas);
  status.hidden = true;
  for (const b of [playBtn, ...clipBtns]) b.disabled = false;
  frame();
  run();
}

// Take the forward travel out of a walk: on each position track, the axis that moves furthest from the
// first frame to the last is held at its first value. The bob and sway on the other axes stay.
function holdInPlace(clip) {
  for (const track of clip.tracks) {
    if (!track.name.endsWith('.position') || track.getValueSize() !== 3) continue;
    const v = track.values;
    const n = v.length / 3;
    if (n < 2) continue;
    let axis = -1;
    let most = 0;
    for (let a = 0; a < 3; a++) {
      const travel = Math.abs(v[(n - 1) * 3 + a] - v[a]);
      if (travel > most) { most = travel; axis = a; }
    }
    if (axis < 0) continue;
    let span = 0;
    for (let a = 0; a < 3; a++) {
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < n; i++) { lo = Math.min(lo, v[i * 3 + a]); hi = Math.max(hi, v[i * 3 + a]); }
      span = Math.max(span, hi - lo);
    }
    if (most < span * 0.5) continue; // no steady travel: nothing to hold
    for (let i = 1; i < n; i++) v[i * 3 + axis] = v[axis];
  }
}
