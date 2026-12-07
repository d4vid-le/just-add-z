// Plays skill effects in the 3D view. A skill is a list of layers; each layer
// is a flipbook sheet drawn on squares that face the camera (or stand upright,
// or lie on the ground) at a place on the character: a hand, the chest, the
// mouth, the feet, a point in front of it, or a target further away. A layer can
// also fly from its place to the target (a shot). Timed to the animation, the
// layers start when the animation starts, so they land on its hit frames.
import * as THREE from 'three';
import { bonesOf, canonicalName } from './retarget.js';
import { findCreature } from './creature.js';

export const ANCHORS = [
  ['rightHand', 'Right hand'], ['leftHand', 'Left hand'], ['chest', 'Chest'], ['head', 'Head'], ['mouth', 'Mouth'],
  ['feet', 'Feet (ground)'], ['front', 'In front'], ['target', 'Target'], ['targetGround', 'Target (ground)'],
];
export const DESTINATIONS = [['', 'Stays where it starts'], ['target', 'Target'], ['targetGround', 'Target (ground)']];
export const STYLES = [['one', 'One'], ['burst', 'Burst'], ['stream', 'Stream']];
export const FACINGS = [['camera', 'Faces camera'], ['upright', 'Upright'], ['ground', 'On the ground']];

const VERT = `varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG = `uniform sampler2D map;
uniform vec2 grid;
uniform float frame;
uniform float frames;
uniform float loopIt;
uniform float opacity;
uniform vec3 tint;
uniform float smoke;
varying vec2 vUv;
vec3 cellAt(float f) {
  f = loopIt > 0.5 ? mod(f, frames) : clamp(f, 0.0, frames - 1.0);
  vec2 c = vec2(mod(f, grid.x), floor(f / grid.x));
  vec2 uv = clamp(vUv, 0.004, 0.996);
  return texture2D(map, (vec2(c.x, grid.y - 1.0 - c.y) + uv) / grid).rgb;
}
void main() {
  float f0 = floor(frame);
  vec3 c = mix(cellAt(f0), cellAt(f0 + 1.0), clamp(frame - f0, 0.0, 1.0));
  if (smoke > 0.5) {
    float a = clamp(max(c.r, max(c.g, c.b)) * 1.15, 0.0, 1.0) * opacity;
    gl_FragColor = vec4(tint, a);
  } else {
    gl_FragColor = vec4(c * tint * opacity, 1.0);
  }
}`;

const BONE_KEYS = { rightHand: ['righthand', 'rightforearm'], leftHand: ['lefthand', 'leftforearm'], head: ['head', 'neck'], chest: ['spine2', 'spine1', 'spine', 'hips'], hips: ['hips'] };

export class FxView {
  constructor(viewer) {
    this.v = viewer;
    this.group = new THREE.Group();
    this.group.name = 'Effects';
    viewer.scene.add(this.group);
    this.geo = new THREE.PlaneGeometry(1, 1);
    this.geoBase = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    this.layers = [];          // [{ spec, sheet }]
    this.textures = new Map(); // layer id -> { texture, canvas }
    this.parts = [];
    this.playing = false;
    this.repeat = 2.5;
    this.time = 0; this.cycleStart = 0;
    this.solo = null;          // layer id shown alone, big, on black
    this.cache = { model: null, bones: {}, height: 1.8 };
    this.tmp = new THREE.Vector3(); this.fwd = new THREE.Vector3(); this.cam = new THREE.Vector3();
    viewer.tickers.push(dt => this.update(dt));
  }

  // ---------- sheets and layers ----------
  setSheet(id, sheet) {
    const old = this.textures.get(id);
    if (old && old.canvas === sheet.canvas) return;
    if (old) old.texture.dispose();
    const tex = new THREE.CanvasTexture(sheet.canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    this.textures.set(id, { texture: tex, canvas: sheet.canvas, sheet });
    for (const p of this.parts) if (p.layerId === id) this.bindSheet(p.mesh.material, sheet, tex);
  }
  dropSheet(id) {
    const old = this.textures.get(id);
    if (old) { old.texture.dispose(); this.textures.delete(id); }
  }

  setLayers(specs) {
    const ids = new Set(specs.map(s => s.id));
    for (const id of [...this.textures.keys()]) if (!ids.has(id)) this.dropSheet(id);
    this.layers = specs.map(spec => ({ spec, spawned: false, streamUntil: -1, carry: 0 }));
    for (const p of [...this.parts]) {
      const L = this.layers.find(l => l.spec.id === p.layerId);
      if (!L) this.kill(p); else p.L = L;
    }
  }

  play() {
    this.clear();
    this.playing = true;
    this.time = 0; this.cycleStart = 0; this.lastClipTime = null;
    // Timed to the animation: start it over too, so both begin together.
    if (this.repeat < 0 && this.v.current) this.v.current.action.time = 0;
    for (const L of this.layers) { L.spawned = false; L.streamUntil = -1; }
  }
  stop() { this.playing = false; this.clear(); }
  clear() { for (const p of [...this.parts]) this.kill(p); }
  setSolo(id) {
    const was = this.solo;
    this.solo = id || null;
    const v = this.v;
    if (this.solo && !was) {
      this.saved = { bg: v.scene.background, grid: v.grid.visible, ground: v.ground.visible, model: v.model ? v.model.visible : true, skel: v.skel ? v.skel.visible : false };
      v.scene.background = new THREE.Color(0x000000);
      v.grid.visible = false; v.ground.visible = false;
      if (v.model) v.model.visible = false;
      if (v.skel) v.skel.visible = false;
    } else if (!this.solo && was && this.saved) {
      v.scene.background = this.saved.bg;
      v.grid.visible = this.saved.grid; v.ground.visible = this.saved.ground;
      if (v.model) v.model.visible = true;
      if (v.skel) v.skel.visible = this.saved.skel;
      this.saved = null;
    }
    this.play();
  }

  // ---------- places on the character ----------
  refreshModel() {
    const m = this.v.model;
    if (this.cache.model === m) return;
    this.cache = { model: m, bones: {}, height: 1.8, mouth: null };
    if (!m) return;
    const byName = {};
    for (const b of bonesOf(m)) { const k = canonicalName(b.name); if (k && !byName[k]) byName[k] = b; }
    for (const [a, keys] of Object.entries(BONE_KEYS)) { const hit = keys.map(k => byName[k]).find(Boolean); if (hit) this.cache.bones[a] = hit; }
    const box = new THREE.Box3().setFromObject(m, true);
    this.cache.height = Math.max(0.3, box.max.y - box.min.y) || 1.8;
    // A creature has no head bone by name: its mouth is the front-most point of its body.
    if (!this.cache.bones.head) { try { const cr = findCreature(m); if (cr && cr.ok) this.cache.mouth = cr.mouth; } catch { /* not a creature */ } }
  }
  anchor(name, out) {
    this.refreshModel();
    const m = this.v.model, h = this.cache.height;
    if (this.solo) return out.copy(this.v.orbit.target);
    const base = m ? m.getWorldPosition(this.tmp).clone() : new THREE.Vector3();
    const fwd = this.v.frontDirection(this.fwd); // the way the character faces, "face the front" turns counted
    const bone = this.cache.bones[name];
    if (bone && m && m.visible !== false) return bone.getWorldPosition(out);
    if (name === 'mouth' && m && m.visible !== false) {
      const mouth = this.cache.mouth, head = this.cache.bones.head;
      if (mouth) return mouth.bone.localToWorld(out.copy(mouth.local));
      if (head) return head.getWorldPosition(out).addScaledVector(fwd, 0.05 * h).setY(out.y + 0.03 * h);
    }
    switch (name) {
      case 'rightHand': return out.copy(base).addScaledVector(fwd, 0.15 * h).add(new THREE.Vector3(-fwd.z, 0, fwd.x).multiplyScalar(0.28 * h)).setY(base.y + 0.55 * h);
      case 'leftHand': return out.copy(base).addScaledVector(fwd, 0.15 * h).add(new THREE.Vector3(-fwd.z, 0, fwd.x).multiplyScalar(-0.28 * h)).setY(base.y + 0.55 * h);
      case 'head': return out.copy(base).setY(base.y + 0.93 * h);
      case 'mouth': return out.copy(base).addScaledVector(fwd, 0.1 * h).setY(base.y + 0.88 * h);
      case 'chest': return out.copy(base).setY(base.y + 0.68 * h);
      case 'hips': return out.copy(base).setY(base.y + 0.52 * h);
      case 'feet': return out.copy(base).setY(0.01);
      case 'front': return out.copy(base).addScaledVector(fwd, 0.55 * h).setY(base.y + 0.55 * h);
      case 'target': return out.copy(base).addScaledVector(fwd, 1.5 * h).setY(base.y + 0.5 * h);
      case 'targetGround': return out.copy(base).addScaledVector(fwd, 1.5 * h).setY(0.01);
      default: return out.copy(base).setY(base.y + 0.55 * h);
    }
  }

  // ---------- particles ----------
  bindSheet(mat, sheet, tex) {
    const u = mat.uniforms;
    u.map.value = tex;
    u.grid.value.set(sheet.cols, sheet.rows);
    u.frames.value = sheet.frames;
    u.loopIt.value = sheet.loop ? 1 : 0;
  }
  make(L, opts) {
    const spec = L.spec, entry = this.textures.get(spec.id);
    if (!entry) return null;
    const sheet = entry.sheet;
    const smoke = spec.blend === 'smoke';
    const tint = new THREE.Color(spec.tint || (smoke ? '#2a2826' : '#ffffff'));
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        map: { value: entry.texture }, grid: { value: new THREE.Vector2(sheet.cols, sheet.rows) }, frame: { value: 0 },
        frames: { value: sheet.frames }, loopIt: { value: sheet.loop ? 1 : 0 }, opacity: { value: 1 },
        tint: { value: tint }, smoke: { value: smoke ? 1 : 0 },
      },
      vertexShader: VERT, fragmentShader: FRAG,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: smoke ? THREE.NormalBlending : THREE.AdditiveBlending,
    });
    const facing = this.solo ? (spec.facing === 'upright' ? 'upright' : 'camera') : spec.facing || 'camera';
    const mesh = new THREE.Mesh(facing === 'upright' && !this.solo ? this.geoBase : this.geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = smoke ? 1 : 2;
    mesh.visible = false;
    this.group.add(mesh);
    const origin = this.anchor(spec.anchor, new THREE.Vector3());
    const dest = spec.to && !this.solo ? this.anchor(spec.to, new THREE.Vector3()) : null;
    const p = { L, layerId: spec.id, mesh, age: -(opts.delay || 0), life: opts.life, origin, dest, offset: opts.offset || new THREE.Vector3(),
      vel: opts.vel || new THREE.Vector3(), scale: opts.scale || 1, rot: opts.rot || 0, follow: opts.follow, facing, sheet, fps: (sheet.fps || 24) * (spec.speed || 1) };
    this.parts.push(p);
    return p;
  }
  kill(p) {
    this.group.remove(p.mesh);
    p.mesh.material.dispose();
    const i = this.parts.indexOf(p);
    if (i >= 0) this.parts.splice(i, 1);
  }
  runTime(L) {
    const e = this.textures.get(L.spec.id);
    if (!e) return 1;
    return e.sheet.frames / ((e.sheet.fps || 24) * (L.spec.speed || 1));
  }
  spawn(L) {
    const spec = L.spec, run = this.runTime(L);
    const entry = this.textures.get(spec.id);
    if (!entry) return;
    const loop = entry.sheet.loop;
    const style = this.solo ? 'one' : spec.style || 'one';
    const hold = loop ? Math.max(0.3, +spec.hold || 2) : run;
    if (style === 'one') {
      this.make(L, { life: hold, follow: !spec.to && spec.follow !== false, vel: new THREE.Vector3(0, +spec.rise || 0, 0) });
    } else if (style === 'burst') {
      const n = Math.max(1, Math.min(60, Math.round(spec.count || 6)));
      for (let i = 0; i < n; i++) {
        const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5);
        if (spec.facing === 'ground' || spec.facing === 'upright') dir.y = 0;
        dir.normalize().multiplyScalar((spec.spread ?? 0.3) * Math.cbrt(Math.random()));
        this.make(L, { life: hold * (0.8 + Math.random() * 0.4), delay: Math.random() * 0.12, offset: dir, scale: 0.7 + Math.random() * 0.6,
          rot: spec.facing === 'upright' ? 0 : Math.random() * Math.PI * 2, follow: false, vel: new THREE.Vector3(0, (+spec.rise || 0) * (0.7 + Math.random() * 0.6), 0) });
      }
    } else {
      L.streamUntil = this.time + Math.max(0.2, +spec.hold || 1);
      L.carry = 0;
    }
  }
  update(dt) {
    if (!this.playing) return;
    dt = Math.min(dt, 0.1);
    this.time += dt;
    let tt;
    const clip = this.repeat < 0 && !this.solo ? this.v.current : null;
    if (clip) {
      // Timed to the animation: its own clock, and each time it starts over, so do the layers.
      tt = clip.action.time;
      if (this.lastClipTime != null && tt < this.lastClipTime - 1e-4) for (const L of this.layers) L.spawned = false;
      this.lastClipTime = tt;
    } else {
      if (this.repeat > 0 && this.time - this.cycleStart >= this.repeat) {
        this.cycleStart = this.time;
        for (const L of this.layers) { L.spawned = false; }
      }
      tt = this.time - this.cycleStart;
    }
    for (const L of this.layers) {
      if (L.spec.hidden) continue;
      if (this.solo && L.spec.id !== this.solo) continue;
      if (!L.spawned && tt >= (this.solo ? 0 : +L.spec.start || 0)) { L.spawned = true; this.spawn(L); }
      if (L.streamUntil > this.time) {
        const rate = Math.max(1, Math.min(80, +L.spec.count || 8));
        L.carry += dt * rate;
        const run = this.runTime(L);
        while (L.carry >= 1) {
          L.carry -= 1;
          const off = new THREE.Vector3(Math.random() - 0.5, (Math.random() - 0.5) * 0.4, Math.random() - 0.5).multiplyScalar((L.spec.spread ?? 0.3) * 2);
          this.make(L, { life: run, offset: off, scale: 0.7 + Math.random() * 0.6, rot: L.spec.facing === 'upright' ? 0 : Math.random() * Math.PI * 2, follow: false,
            vel: new THREE.Vector3((Math.random() - 0.5) * 0.2, (+L.spec.rise || 0.4) * (0.7 + Math.random() * 0.6), (Math.random() - 0.5) * 0.2) });
        }
      }
    }
    const cam = this.v.camera;
    const dist = this.v.camera.position.distanceTo(this.v.orbit.target);
    for (const p of [...this.parts]) {
      p.age += dt;
      if (p.age < 0) continue;
      if (p.age > p.life) { this.kill(p); continue; }
      const spec = p.L.spec, m = p.mesh;
      if (p.dest) {
        // A shot: from where it started to the target, in a low arc.
        const k = Math.min(1, p.age / Math.max(p.life, 1e-3));
        m.position.lerpVectors(p.origin, p.dest, k).add(p.offset);
        m.position.y += Math.sin(Math.PI * k) * 0.15 * p.origin.distanceTo(p.dest);
      } else {
        const base = p.follow ? this.anchor(spec.anchor, this.tmp) : p.origin;
        m.position.copy(base).add(p.offset).addScaledVector(p.vel, p.age);
      }
      const size = this.solo ? dist * 0.62 : Math.max(0.02, +spec.size || 1) * p.scale;
      m.scale.set(size, size, size);
      if (p.facing === 'ground') { m.rotation.set(-Math.PI / 2, 0, p.rot); m.position.y = Math.max(m.position.y, 0.012); }
      else if (p.facing === 'upright') { cam.getWorldPosition(this.cam); m.rotation.set(0, Math.atan2(this.cam.x - m.position.x, this.cam.z - m.position.z), 0); }
      else { m.quaternion.copy(cam.quaternion); m.rotateZ(p.rot); }
      const u = m.material.uniforms;
      const frames = p.sheet.frames;
      u.frame.value = p.sheet.loop ? (p.age * p.fps) % frames : Math.min(frames - 1, (p.age / p.life) * (frames - 1));
      const fade = p.sheet.loop ? Math.min(1, p.age / 0.15, (p.life - p.age) / 0.25) : 1;
      u.opacity.value = Math.max(0, fade) * (spec.opacity ?? 1);
      m.visible = true;
    }
  }
}
