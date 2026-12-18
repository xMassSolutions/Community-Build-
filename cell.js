/* =========================================================================
   CELL 082 — 20 second interior scene
   The same woman, later that evening: cell, bunk, photograph, lights out.
   ========================================================================= */

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildCharacter } from './character.js';

const W = 1280, H = 720, DUR = 20.0;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerpAngle = (a, b, t) => {
  let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return a + d * t;
};
const fract = x => x - Math.floor(x);

/* -------------------------------- renderer ------------------------------- */
const canvas = document.getElementById('stage');
const hudCanvas = document.getElementById('hud');
const hctx = hudCanvas.getContext('2d');

const renderer = new THREE.WebGLRenderer({
  canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance',
});
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050607);
const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 60);

/* -------------------------------- textures ------------------------------- */
function makeTex(w, h, draw, { srgb = true, repeat = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}

const wallTex = makeTex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#6d7267'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40000; i++) {
    const v = Math.random();
    g.fillStyle = v < 0.5
      ? 'rgba(30,34,30,' + (0.02 + Math.random() * 0.10) + ')'
      : 'rgba(210,214,198,' + (0.015 + Math.random() * 0.07) + ')';
    g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3);
  }
  // vertical damp streaks
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * w, ww = 4 + Math.random() * 40;
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, 'rgba(35,40,34,0)');
    grd.addColorStop(0.5, 'rgba(35,40,34,' + (0.04 + Math.random() * 0.10) + ')');
    grd.addColorStop(1, 'rgba(28,32,28,0.16)');
    g.fillStyle = grd; g.fillRect(x, 0, ww, h);
  }
  // patches / chips
  for (let i = 0; i < 45; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = 8 + Math.random() * 50;
    g.fillStyle = 'rgba(150,152,138,' + (0.05 + Math.random() * 0.12) + ')';
    g.beginPath();
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      const rr = r * (0.6 + Math.random() * 0.6);
      k ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    g.closePath(); g.fill();
  }
  // bottom damp
  const bg = g.createLinearGradient(0, h * 0.78, 0, h);
  bg.addColorStop(0, 'rgba(30,34,28,0)');
  bg.addColorStop(1, 'rgba(28,32,26,0.42)');
  g.fillStyle = bg; g.fillRect(0, h * 0.78, w, h * 0.22);
});
wallTex.repeat.set(1.4, 1.4);

const floorTex = makeTex(512, 512, (g, w, h) => {
  g.fillStyle = '#55524a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 30000; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(20,20,18,' + (0.03 + Math.random() * 0.10) + ')'
                                      : 'rgba(190,186,170,' + (0.02 + Math.random() * 0.07) + ')';
    g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
  for (let i = 0; i < 14; i++) {
    g.strokeStyle = 'rgba(25,24,22,' + (0.15 + Math.random() * 0.2) + ')';
    g.lineWidth = 1 + Math.random() * 2;
    let x = Math.random() * w, y = Math.random() * h;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 8; k++) { x += (Math.random() - 0.5) * 80; y += (Math.random() - 0.5) * 80; g.lineTo(x, y); }
    g.stroke();
  }
});
floorTex.repeat.set(3, 3);

const ceilTex = makeTex(512, 512, (g, w, h) => {
  g.fillStyle = '#5a5b52'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 18000; i++) {
    g.fillStyle = 'rgba(30,30,26,' + (0.02 + Math.random() * 0.08) + ')';
    g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
  }
  for (let i = 0; i < 10; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = 20 + Math.random() * 70;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, 'rgba(40,42,36,0.18)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
});
ceilTex.repeat.set(2, 2);

const mattressTex = makeTex(512, 256, (g, w, h) => {
  g.fillStyle = '#b6ad97'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 12000; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(80,72,56,0.06)' : 'rgba(255,250,232,0.05)';
    g.fillRect(Math.random() * w, Math.random() * h, 1, 1);
  }
  for (let i = 0; i < 12; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = 10 + Math.random() * 50;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, 'rgba(120,100,60,' + (0.05 + Math.random() * 0.12) + ')');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // seam
  g.strokeStyle = 'rgba(90,80,62,0.4)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, h * 0.5); g.lineTo(w, h * 0.5); g.stroke();
});

const blanketTex = makeTex(256, 256, (g, w, h) => {
  g.fillStyle = '#68725f'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 12000; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(30,36,26,0.08)' : 'rgba(200,210,180,0.05)';
    g.fillRect(Math.random() * w, Math.random() * h, 1, 1);
  }
  g.fillStyle = 'rgba(40,46,38,0.5)';
  g.fillRect(0, 16, w, 6); g.fillRect(0, h - 22, w, 6);
});

const photoTex = makeTex(300, 360, (g, w, h) => {
  g.fillStyle = '#e9e2cf'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#c8b48a'; g.fillRect(22, 22, w - 44, h - 44);
  const sky = g.createLinearGradient(0, 22, 0, h * 0.6);
  sky.addColorStop(0, '#e7c79a'); sky.addColorStop(1, '#b98a63');
  g.fillStyle = sky; g.fillRect(22, 22, w - 44, h * 0.5);
  g.fillStyle = '#6c5942'; g.fillRect(22, h * 0.52, w - 44, h * 0.48);
  // three soft figures
  g.fillStyle = 'rgba(60,45,35,0.72)';
  const figs = [[0.5, 0.62, 1.0], [0.33, 0.67, 0.72], [0.66, 0.68, 0.66]];
  for (const [fx, fy, s] of figs) {
    const x = 22 + (w - 44) * fx, y = 22 + (h - 44) * fy;
    g.beginPath(); g.arc(x, y - 46 * s, 15 * s, 0, 7); g.fill();
    g.beginPath(); g.ellipse(x, y + 6 * s, 20 * s, 40 * s, 0, 0, 7); g.fill();
  }
  g.fillStyle = 'rgba(255,248,225,0.18)'; g.fillRect(22, 22, w - 44, h - 44);
  g.strokeStyle = 'rgba(80,60,40,0.35)'; g.lineWidth = 3; g.strokeRect(22, 22, w - 44, h - 44);
}, { repeat: false });

const wallPhotoTex = makeTex(200, 240, (g, w, h) => {
  g.fillStyle = '#dcd6c6'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#8b9a8f'; g.fillRect(14, 14, w - 28, h - 28);
  g.fillStyle = 'rgba(40,50,44,0.7)';
  for (const [fx, fy, s] of [[0.42, 0.5, 1], [0.62, 0.55, 0.75]]) {
    const x = 14 + (w - 28) * fx, y = 14 + (h - 28) * fy;
    g.beginPath(); g.arc(x, y - 34 * s, 13 * s, 0, 7); g.fill();
    g.beginPath(); g.ellipse(x, y + 4 * s, 17 * s, 32 * s, 0, 0, 7); g.fill();
  }
  g.fillStyle = 'rgba(255,250,235,0.12)'; g.fillRect(14, 14, w - 28, h - 28);
}, { repeat: false });

const backdropTex = makeTex(512, 512, (g, w, h) => {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#1a2b3c');
  sky.addColorStop(0.34, '#5b5a5e');
  sky.addColorStop(0.52, '#c98a5c');
  sky.addColorStop(0.58, '#e8a467');
  sky.addColorStop(0.62, '#8d6a52');
  sky.addColorStop(0.63, '#2c4048');
  sky.addColorStop(1, '#14262c');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  // sun
  const sx = w * 0.62, sy = h * 0.55;
  const sun = g.createRadialGradient(sx, sy, 0, sx, sy, 78);
  sun.addColorStop(0, 'rgba(255,232,190,1)');
  sun.addColorStop(0.18, 'rgba(255,205,140,0.9)');
  sun.addColorStop(0.5, 'rgba(255,170,100,0.25)');
  sun.addColorStop(1, 'rgba(255,160,90,0)');
  g.fillStyle = sun; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffe6bd'; g.beginPath(); g.arc(sx, sy, 7, 0, 7); g.fill();
  // sea glitter
  g.fillStyle = 'rgba(255,196,130,0.5)';
  for (let i = 0; i < 60; i++) {
    const y = h * 0.63 + Math.random() * h * 0.3;
    const ww = 2 + Math.random() * 22;
    g.fillRect(sx - 40 + (Math.random() - 0.5) * 120, y, ww, 1.4);
  }
  // distant tower / headland silhouette
  g.fillStyle = 'rgba(34,44,48,0.85)';
  g.fillRect(w * 0.12, h * 0.55, 34, h * 0.09);
  g.fillRect(w * 0.12 + 4, h * 0.53, 26, 5);
  g.fillRect(w * 0.12 + 12, h * 0.55 + 6, 3, h * 0.06);
  g.beginPath(); g.moveTo(0, h * 0.60); g.quadraticCurveTo(w * 0.3, h * 0.54, w * 0.55, h * 0.61); g.lineTo(w * 0.55, h); g.lineTo(0, h); g.fill();
}, { repeat: false });

const tallyTex = makeTex(512, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.strokeStyle = 'rgba(230,226,210,0.75)';
  g.lineWidth = 2.2;
  for (let i = 0; i < 23; i++) {
    const bx = 40 + (i % 6) * 72 + Math.random() * 10;
    const by = 50 + Math.floor(i / 6) * 52 + Math.random() * 6;
    const len = 30 + Math.random() * 12;
    if (i % 5 === 4) {
      g.beginPath(); g.moveTo(bx - 8, by + len); g.lineTo(bx + 40, by - 4); g.stroke();
    } else {
      g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + (Math.random() - 0.5) * 6, by + len); g.stroke();
    }
  }
}, { repeat: false });

const mirrorTex = makeTex(256, 340, (g, w, h) => {
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#3c4648'); bg.addColorStop(1, '#151b1d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.filter = 'blur(6px)';
  g.fillStyle = 'rgba(255,190,130,0.55)';
  g.fillRect(w * 0.45, h * 0.12, w * 0.4, h * 0.5);
  g.filter = 'none';
  g.strokeStyle = 'rgba(255,220,180,0.10)'; g.lineWidth = 2;
  g.strokeRect(w * 0.44, h * 0.10, w * 0.42, h * 0.54);
  const v = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.8);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)');
  g.fillStyle = v; g.fillRect(0, 0, w, h);
}, { repeat: false });

const noiseTex = makeTex(256, 256, (g, w, h) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  const id = g.getImageData(0, 0, w, h);
  for (let i = 0; i < id.data.length; i += 4) {
    const v = 60 + Math.random() * 160;
    id.data[i] = id.data[i + 1] = id.data[i + 2] = v;
    id.data[i + 3] = 255;
  }
  g.putImageData(id, 0, 0);
}, { srgb: false });

/* -------------------------------- materials ------------------------------ */
const M = {
  wall:    new THREE.MeshStandardMaterial({ map: wallTex, color: 0x9c9d8f, roughness: 0.96 }),
  band:    new THREE.MeshStandardMaterial({ map: wallTex, color: 0x4f5c4c, roughness: 0.96 }),
  floor:   new THREE.MeshStandardMaterial({ map: floorTex, color: 0x8f8b7e, roughness: 0.94 }),
  ceiling: new THREE.MeshStandardMaterial({ map: ceilTex, color: 0x7e7f72, roughness: 0.97 }),
  steel:   new THREE.MeshStandardMaterial({ color: 0x767b7a, roughness: 0.55, metalness: 0.55 }),
  darkSteel: new THREE.MeshStandardMaterial({ color: 0x3d4142, roughness: 0.62, metalness: 0.4 }),
  door:    new THREE.MeshStandardMaterial({ color: 0x5c6467, roughness: 0.7, metalness: 0.35, map: floorTex }),
  mattress:new THREE.MeshStandardMaterial({ map: mattressTex, color: 0xcfc6ae, roughness: 1.0 }),
  blanket: new THREE.MeshStandardMaterial({ map: blanketTex, color: 0xa8ad9a, roughness: 1.0 }),
  pillow:  new THREE.MeshStandardMaterial({ color: 0xcfc8b4, roughness: 1.0 }),
  paper:   new THREE.MeshStandardMaterial({ color: 0xded6c2, roughness: 0.9, side: THREE.DoubleSide }),
  dark:    new THREE.MeshStandardMaterial({ color: 0x14181a, roughness: 0.9 }),
  porcelain: new THREE.MeshStandardMaterial({ color: 0xcfd2cc, roughness: 0.35, metalness: 0.1 }),
  tube:    new THREE.MeshStandardMaterial({ color: 0xeaf6f5, emissive: 0xd8f0ee, emissiveIntensity: 3.2, roughness: 0.4 }),
  lampGlass: new THREE.MeshStandardMaterial({ color: 0xffd9a6, emissive: 0xffb066, emissiveIntensity: 3.0, roughness: 0.3 }),
  photo:   new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.85, side: THREE.DoubleSide }),
  wallPhoto: new THREE.MeshStandardMaterial({ map: wallPhotoTex, roughness: 0.9 }),
  tally:   new THREE.MeshBasicMaterial({ map: tallyTex, transparent: true, opacity: 0.55, depthWrite: false }),
  windowGlow: new THREE.MeshBasicMaterial({ map: backdropTex, fog: false }),
  mirror:  new THREE.MeshBasicMaterial({ map: mirrorTex, color: 0x8e9694 }),
  red:     new THREE.MeshStandardMaterial({ color: 0xff2a18, emissive: 0xff2a18, emissiveIntensity: 3 }),
};

/* -------------------------------- room ----------------------------------- */
const room = new THREE.Group();
scene.add(room);

function box(w, h, d, mat, x, y, z, cast = true, recv = true, parent = room) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast; m.receiveShadow = recv;
  parent.add(m);
  return m;
}
function cyl(rt, rb, h, seg, mat, x, y, z, parent = room) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}
function plane(w, h, mat, x, y, z, rx = 0, ry = 0, parent = room) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, 0);
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

const T = 0.12;
// back wall
box(3.2 + T * 2, 2.7, T, M.wall, 0, 1.35, -1.3 - T / 2);
// left wall
box(T, 2.7, 2.6, M.wall, -1.6 - T / 2, 1.35, 0);
// right wall — window opening z -0.95..-0.05, y 1.40..2.15
box(T, 1.40, 2.6, M.wall, 1.6 + T / 2, 0.70, 0);
box(T, 0.55, 2.6, M.wall, 1.6 + T / 2, 2.425, 0);
box(T, 0.75, 1.35, M.wall, 1.6 + T / 2, 1.775, 0.625);
box(T, 0.75, 0.35, M.wall, 1.6 + T / 2, 1.775, -1.125);
// front wall + door opening x 0.1..1.0, y 0..2.10
box(1.7, 2.7, T, M.wall, -0.75, 1.35, 1.3 + T / 2);
box(0.6, 2.7, T, M.wall, 1.30, 1.35, 1.3 + T / 2);
box(0.9, 0.6, T, M.wall, 0.55, 2.40, 1.3 + T / 2);
// ceiling
box(3.2, T, 2.6, M.ceiling, 0, 2.7 + T / 2, 0);
// floor
box(3.2, T, 2.6, M.floor, 0, -T / 2, 0);

// dark painted band (dado) on the walls
plane(3.2, 0.95, M.band, 0, 0.475, -1.294, 0, 0);
plane(2.6, 0.95, M.band, -1.594, 0.475, 0, 0, Math.PI / 2);
plane(2.6, 0.95, M.band, 1.594, 0.475, 0, 0, -Math.PI / 2);
plane(1.7, 0.95, M.band, -0.75, 0.475, 1.294, 0, Math.PI);
plane(0.6, 0.95, M.band, 1.30, 0.475, 1.294, 0, Math.PI);

// floor drain
cyl(0.11, 0.11, 0.02, 14, M.darkSteel, 0.9, 0.012, 0.55);

/* -------------------------------- corridor ------------------------------- */
const cor = new THREE.Group();
scene.add(cor);
{
  box(2.2, T, 4.1, M.floor, 0.55, -T / 2, 3.35, true, true, cor);
  box(2.2, T, 4.1, M.ceiling, 0.55, 2.56, 3.35, true, true, cor);
  box(T, 2.62, 4.1, M.wall, -0.55 - T / 2, 1.31, 3.35, true, true, cor);
  box(T, 2.62, 4.1, M.wall, 1.65 + T / 2, 1.31, 3.35, true, true, cor);
  box(2.2, 2.62, T, M.wall, 0.55, 1.31, 5.4 + T / 2, true, true, cor);

  // bench
  box(0.34, 0.06, 1.7, M.darkSteel, 1.44, 0.44, 3.4, true, true, cor);
  for (const z of [2.7, 4.1]) {
    box(0.04, 0.44, 0.04, M.darkSteel, 1.4, 0.22, z, true, true, cor);
    box(0.04, 0.44, 0.04, M.darkSteel, 1.5, 0.22, z, true, true, cor);
  }
  // corridor lamp
  box(0.34, 0.1, 0.5, M.darkSteel, 0.55, 2.48, 3.6, true, true, cor);
  const cl = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.42), M.lampGlass);
  cl.rotation.x = Math.PI / 2; cl.position.set(0.55, 2.425, 3.6); cor.add(cl);
  const corLight = new THREE.PointLight(0xbcd2d8, 14, 4.5, 1.7);
  corLight.position.set(0.55, 2.3, 3.55); cor.add(corLight);
  // sign
  const signC = makeTex(256, 160, (g, w, h) => {
    g.fillStyle = '#2f3a40'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#cfd6cc'; g.lineWidth = 4; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#dfe4d8'; g.textAlign = 'center';
    g.font = 'bold 62px Arial'; g.fillText('C-2', w / 2, 92);
    g.font = 'bold 18px Arial'; g.fillText('BLOCK', w / 2, 126);
  }, { repeat: false });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.38), new THREE.MeshStandardMaterial({ map: signC, roughness: 0.9 }));
  sign.position.set(-0.545, 1.7, 3.0); sign.rotation.y = Math.PI / 2; cor.add(sign);
}

/* -------------------------------- door ----------------------------------- */
const doorPivot = new THREE.Group();
doorPivot.position.set(0.10, 0, 1.30);
room.add(doorPivot);
{
  const slab = box(0.88, 2.06, 0.06, M.door, 0.44, 1.03, 0.03, true, true, doorPivot);
  // inner + outer faces get a window and a hatch
  for (const zz of [0.061, -0.001]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.34), M.dark);
    win.position.set(0.44, 1.58, zz); win.rotation.y = zz > 0 ? 0 : Math.PI;
    doorPivot.add(win);
    for (let i = 0; i < 3; i++) {
      const bar = box(0.014, 0.34, 0.014, M.steel, 0.34 + i * 0.10, 1.58, zz + (zz > 0 ? 0.008 : -0.008), true, true, doorPivot);
    }
    const hatch = box(0.34, 0.24, 0.02, M.darkSteel, 0.44, 0.98, zz + (zz > 0 ? 0.006 : -0.006), true, true, doorPivot);
    const hatchIn = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.18), M.dark);
    hatchIn.position.set(0.44, 0.98, zz + (zz > 0 ? 0.018 : -0.018));
    hatchIn.rotation.y = zz > 0 ? 0 : Math.PI;
    doorPivot.add(hatchIn);
  }
  // handle + hinges
  const hb = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 14, Math.PI), M.steel);
  hb.position.set(0.76, 1.02, 0.085); hb.rotation.z = Math.PI / 2; doorPivot.add(hb);
  cyl(0.05, 0.05, 0.03, 10, M.steel, 0.76, 1.02, 0.075, doorPivot).rotation.x = Math.PI / 2;
  for (const y of [0.32, 1.05, 1.80]) {
    box(0.06, 0.14, 0.05, M.darkSteel, 0.04, y, 0.03, true, true, doorPivot);
  }
  // stencil
  const st = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), new THREE.MeshBasicMaterial({ map: stencilDoor(), transparent: true, opacity: 0.55, depthWrite: false }));
  st.position.set(0.44, 1.86, 0.063); doorPivot.add(st);
}
function stencilDoor() {
  return makeTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(235,232,220,0.9)';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 120px "Courier New", monospace';
    g.fillText('082', w / 2, h / 2);
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 60; i++) g.fillRect(Math.random() * w, Math.random() * h, Math.random() * 18, Math.random() * 2);
  }, { repeat: false });
}

// door frame
box(0.06, 2.16, 0.16, M.darkSteel, 0.07, 1.08, 1.30);
box(0.06, 2.16, 0.16, M.darkSteel, 1.03, 1.08, 1.30);
box(0.96, 0.06, 0.16, M.darkSteel, 0.55, 2.13, 1.30);
box(0.96, 0.02, 0.34, M.darkSteel, 0.55, 0.01, 1.30);

/* -------------------------------- window --------------------------------- */
// frame
box(0.10, 0.06, 0.96, M.steel, 1.585, 2.18, -0.5);
box(0.10, 0.06, 0.96, M.steel, 1.585, 1.37, -0.5);
box(0.10, 0.84, 0.06, M.steel, 1.585, 1.775, -0.02);
box(0.10, 0.84, 0.06, M.steel, 1.585, 1.775, -0.98);
// bars
for (let i = 0; i < 5; i++) {
  const z = -0.87 + i * 0.17;
  const b = cyl(0.017, 0.017, 0.82, 8, M.steel, 1.555, 1.775, z);
  b.castShadow = true;
}
box(0.035, 0.035, 0.94, M.steel, 1.555, 1.78, -0.5);
// sill
box(0.16, 0.04, 0.98, M.steel, 1.53, 1.40, -0.5);

// outside backdrop
{
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(7, 5.2), M.windowGlow);
  bg.position.set(3.9, 2.0, -0.5);
  bg.rotation.y = -Math.PI / 2;
  scene.add(bg);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeTex(128, 128, (g, w, h) => {
      const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      grd.addColorStop(0, 'rgba(255,236,205,1)');
      grd.addColorStop(0.3, 'rgba(255,196,140,0.5)');
      grd.addColorStop(1, 'rgba(255,170,90,0)');
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
    }, { repeat: false }),
    color: 0xffd0a0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.85,
  }));
  glow.scale.set(3.6, 3.0, 1);
  glow.position.set(3.2, 1.75, -0.5);
  scene.add(glow);
}

/* -------------------------------- bunk ----------------------------------- */
const BUNK_Z = -1.00;
{
  const bx = -0.60, bz = BUNK_Z;
  // frame
  for (const sx of [-1.42, 0.22]) for (const sz of [-0.335, 0.335]) {
    box(0.05, 0.44, 0.05, M.darkSteel, bx + sx, 0.22, bz + sz);
  }
  box(1.80, 0.06, 0.05, M.darkSteel, bx, 0.42, bz - 0.36);
  box(1.80, 0.06, 0.05, M.darkSteel, bx, 0.42, bz + 0.36);
  // mattress (top at 0.47 = seated pelvis height)
  box(1.78, 0.12, 0.72, M.mattress, bx, 0.41, bz);
  // sheet
  box(1.74, 0.012, 0.70, M.pillow, bx, 0.476, bz);
  // pillow
  box(0.42, 0.12, 0.30, M.pillow, bx - 0.62, 0.53, bz);
  // folded blanket
  box(0.55, 0.10, 0.68, M.blanket, bx + 0.55, 0.53, bz);
  box(0.14, 0.13, 0.68, M.blanket, bx + 0.30, 0.53, bz);
  // sandals beneath
  for (const sx of [-0.18, 0.02]) {
    box(0.11, 0.02, 0.26, M.dark, bx + sx, 0.03, bz + 0.25);
    box(0.10, 0.01, 0.05, M.dark, bx + sx, 0.045, bz + 0.33);
  }
}

// contact shadow on the mattress under her seat
{
  const shTex = makeTex(128, 128, (g, w, h) => {
    const grd = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    grd.addColorStop(0, 'rgba(0,0,0,0.78)');
    grd.addColorStop(0.55, 'rgba(0,0,0,0.34)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  }, { repeat: false });
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.78),
    new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2;
  sh.position.set(-0.45, 0.4835, -0.78);
  scene.add(sh);
}

/* -------------------------------- toilet + sink -------------------------- */
{
  // toilet in the back-right corner, clear of the bunk
  const tx = 1.14, tz = -1.02;
  box(0.42, 0.36, 0.48, M.porcelain, tx, 0.18, tz + 0.06);
  cyl(0.19, 0.16, 0.10, 16, M.porcelain, tx, 0.41, tz + 0.10);
  const seat = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.028, 6, 20), M.porcelain);
  seat.rotation.x = Math.PI / 2; seat.position.set(tx, 0.47, tz + 0.10); room.add(seat);
  box(0.40, 0.5, 0.14, M.porcelain, tx, 0.55, tz - 0.26);
  // sink on the left wall
  const sy = 1.0, sz = -0.15;
  box(0.44, 0.13, 0.34, M.porcelain, -1.38, sy, sz);
  box(0.34, 0.09, 0.26, M.darkSteel, -1.38, sy - 0.10, sz);
  const tap = cyl(0.012, 0.012, 0.16, 6, M.steel, -1.50, sy + 0.13, sz);
  tap.rotation.z = Math.PI / 2;
  const tap2 = cyl(0.012, 0.012, 0.10, 6, M.steel, -1.44, sy + 0.19, sz);
  // mirror
  const mFrame = box(0.05, 0.62, 0.46, M.darkSteel, -1.565, 1.58, sz);
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.40, 0.55), M.mirror);
  mirror.rotation.y = Math.PI / 2; mirror.position.set(-1.535, 1.58, sz); room.add(mirror);
  // towel + hook
  cyl(0.01, 0.01, 0.10, 6, M.steel, -1.57, 1.15, 0.62).rotation.z = Math.PI / 2;
  box(0.02, 0.34, 0.26, M.blanket, -1.565, 0.98, 0.62);
}

/* -------------------------------- shelf + props -------------------------- */
{
  const sx = -1.50, sy = 1.46, sz = 0.62;
  box(0.26, 0.035, 0.72, M.steel, sx, sy, sz);
  box(0.02, 0.10, 0.70, M.darkSteel, -1.61, sy - 0.07, sz);
  // cup + toothbrush
  cyl(0.035, 0.03, 0.10, 10, M.porcelain, sx + 0.02, sy + 0.067, sz + 0.20);
  const tb = cyl(0.006, 0.006, 0.16, 5, M.porcelain, sx + 0.03, sy + 0.14, sz + 0.19);
  tb.rotation.z = -0.22;
  // book
  box(0.17, 0.035, 0.12, M.paper, sx, sy + 0.035, sz - 0.02);
  // letters
  for (let i = 0; i < 4; i++) {
    box(0.15, 0.006, 0.11, M.paper, sx, sy + 0.024 + i * 0.007, sz - 0.20).rotation.y = (Math.random() - 0.5) * 0.2;
  }
  // tin
  cyl(0.045, 0.045, 0.05, 10, M.darkSteel, sx - 0.02, sy + 0.045, sz + 0.42);
}

// photos + tally on the back wall
{
  const zz = -1.288;
  for (let i = 0; i < 3; i++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.19), M.wallPhoto);
    p.position.set(-1.02 + i * 0.20, 1.70 + (i % 2) * 0.06, zz);
    p.rotation.z = (Math.random() - 0.5) * 0.12;
    room.add(p);
  }
  const tally = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.31), M.tally);
  tally.position.set(0.14, 1.32, zz);
  room.add(tally);
}

/* -------------------------------- ceiling fixtures ----------------------- */
let tubeMesh, tubeLight;
let TUBE_I = 7.0;
{
  box(0.16, 0.08, 1.30, M.darkSteel, 0.15, 2.66, 0.10);
  tubeMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 1.22, 10), M.tube);
  tubeMesh.rotation.x = Math.PI / 2;
  tubeMesh.position.set(0.15, 2.60, 0.10);
  room.add(tubeMesh);
  tubeLight = new THREE.PointLight(0xd9e9ea, TUBE_I, 4.6, 1.7);
  tubeLight.position.set(0.15, 2.46, 0.10);
  room.add(tubeLight);
  // glow
  const tg = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeTex(128, 128, (g, w, h) => {
      const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      grd.addColorStop(0, 'rgba(230,250,250,0.9)');
      grd.addColorStop(0.4, 'rgba(180,220,220,0.25)');
      grd.addColorStop(1, 'rgba(160,200,200,0)');
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
    }, { repeat: false }),
    color: 0xdcf0f0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.55,
  }));
  tg.scale.set(2.6, 0.9, 1);
  tg.position.set(0.15, 2.58, 0.10);
  room.add(tg);

  // vent
  box(0.55, 0.05, 0.40, M.darkSteel, -1.05, 2.66, 0.55);
  for (let i = 0; i < 7; i++) box(0.5, 0.012, 0.02, M.dark, -1.05, 2.63, 0.40 + i * 0.05);
  // conduit along the back wall
  const cnd = cyl(0.022, 0.022, 3.0, 6, M.darkSteel, 0, 2.42, -1.26);
  cnd.rotation.z = Math.PI / 2;
  // camera dome, front-right ceiling corner
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.dark);
  dome.position.set(1.42, 2.60, 1.12); dome.rotation.x = Math.PI; room.add(dome);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 5), M.red);
  led.position.set(1.40, 2.54, 1.10); room.add(led);
}

/* -------------------------------- lights --------------------------------- */
scene.add(new THREE.HemisphereLight(0x62727c, 0x2a241e, 0.40));

// Window light: placed just inside the opening so it cannot leak past the
// exterior wall. A projected floor decal supplies the bar pattern.
const sun = new THREE.SpotLight(0xffb173, 10, 9, 0.40, 0.45, 1.5);
sun.position.set(1.45, 2.32, -0.5);
sun.target.position.set(0.05, 0, -0.45);
sun.castShadow = false;
scene.add(sun);
scene.add(sun.target);

// soft ceiling key, only job is a contact shadow under her
const key = new THREE.SpotLight(0xe4ece9, 2.6, 6.5, 0.95, 0.7, 1.5);
key.position.set(0.35, 2.52, 0.35);
key.target.position.set(-0.42, 0.4, -0.55);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.camera.near = 0.5;
key.shadow.camera.far = 6;
key.shadow.bias = -0.0006;
key.shadow.normalBias = 0.02;
scene.add(key);
scene.add(key.target);

const bounce = new THREE.PointLight(0xff9c60, 1.0, 4.0, 2.0);
bounce.position.set(0.28, 0.30, -0.45);
scene.add(bounce);

const rim = new THREE.PointLight(0x9ec4d8, 0.7, 3.5, 2.0);
rim.position.set(-0.50, 1.55, -1.18);
scene.add(rim);

const doorFill = new THREE.PointLight(0xa9c2cc, 0.8, 4.5, 1.8);
doorFill.position.set(0.55, 1.9, 1.9);
scene.add(doorFill);

/* -------------------------------- light shaft ---------------------------- */
{
  // window rect on x=1.58, projected to the floor along the sun slope
  const y0 = 1.40, y1 = 2.15, z0 = -0.95, z1 = -0.05;
  const slope = 1.28; // dy/dx
  const fx = (y) => 1.58 - (y - 0.02) / slope;
  const far = fx(y1);
  const geo = new THREE.BufferGeometry();
  const pos = [
    1.58, y1, z0,  1.58, y1, z1,  far, 0.02, z1,
    1.58, y1, z0,  far, 0.02, z1,  far, 0.02, z0,
  ];
  const uv = [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1];
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uInt: { value: 0.22 } },
    vertexShader: `
      varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform float uInt; varying vec2 vUv;
      void main(){
        float bar = smoothstep(0.03, 0.16, abs(fract(vUv.x * 6.0) - 0.5));
        float fade = pow(1.0 - vUv.y, 1.25);
        float edge = smoothstep(0.0, 0.04, vUv.x) * (1.0 - smoothstep(0.96, 1.0, vUv.x));
        float a = bar * fade * edge * uInt;
        gl_FragColor = vec4(vec3(1.0, 0.78, 0.55) * a, a);
      }`,
  });
  const shaft = new THREE.Mesh(geo, mat);
  scene.add(shaft);
}

// projected bar pool on the floor (the window pattern)
{
  const barPatchTex = makeTex(256, 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = 'rgba(255,208,150,0.95)';
      g.fillRect(0, 9 + i * 42, w, 30);
    }
    g.globalCompositeOperation = 'destination-out';
    const lg = g.createLinearGradient(0, 0, w, 0);
    lg.addColorStop(0, 'rgba(0,0,0,1)'); lg.addColorStop(0.18, 'rgba(0,0,0,0)');
    lg.addColorStop(0.82, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = lg; g.fillRect(0, 0, w, h);
    const vg = g.createLinearGradient(0, 0, 0, h);
    vg.addColorStop(0, 'rgba(0,0,0,1)'); vg.addColorStop(0.16, 'rgba(0,0,0,0)');
    vg.addColorStop(0.84, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = vg; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
  }, { repeat: false });
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.05), new THREE.MeshBasicMaterial({
    map: barPatchTex, transparent: true, blending: THREE.AdditiveBlending,
    depthWrite: false, opacity: 0.5, color: 0xffc48a,
  }));
  patch.rotation.x = -Math.PI / 2;
  patch.position.set(0.08, 0.006, -0.47);
  scene.add(patch);
}

// dust motes in the beam
const dust = (() => {
  const N = 320;
  const pos = new Float32Array(N * 3);
  const base = [];
  for (let i = 0; i < N; i++) {
    const x = 0.1 + Math.random() * 1.4;
    const y = 0.15 + Math.random() * 2.0;
    const z = -0.95 + Math.random() * 0.9;
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    base.push([x, y, z, Math.random() * 6.28]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dustTex = makeTex(64, 64, (g, w, h) => {
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,242,222,1)');
    grd.addColorStop(0.35, 'rgba(255,220,180,0.35)');
    grd.addColorStop(1, 'rgba(255,200,150,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  }, { repeat: false });
  const m = new THREE.PointsMaterial({
    size: 0.02, map: dustTex, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, color: 0xffd9b0, opacity: 0.28, sizeAttenuation: true,
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  scene.add(pts);
  return { pts, base, N };
})();

/* -------------------------------- character ------------------------------ */
const C = buildCharacter();
C.root.rotation.y = 0;              // faces +Z
scene.add(C.root);

// photo in her right hand
const heldPhoto = new THREE.Mesh(new THREE.PlaneGeometry(0.098, 0.126), M.photo);
heldPhoto.position.set(0.0, -0.350, 0.060);
heldPhoto.rotation.set(-0.45, 0.28, 0.02);
heldPhoto.visible = false;
C.foreR.add(heldPhoto);

/* -------------------------------- poses ---------------------------------- */
function blinkAt(t) {
  let b = 0;
  for (const bt of [5.4, 8.1, 11.3, 14.7, 18.3]) {
    const d = t - bt;
    if (d > 0 && d < 0.2) b = Math.max(b, Math.sin((d / 0.2) * Math.PI));
  }
  return b;
}

const T_CYCLE = 1.66;
function walkPose(t, amp) {
  const ph = (t / T_CYCLE) * Math.PI * 2;
  const sw = Math.sin(ph), cw = Math.cos(ph);
  const kneeL = 0.13 + 0.92 * Math.pow(Math.max(0, cw), 1.25);
  const kneeR = 0.13 + 0.92 * Math.pow(Math.max(0, -cw), 1.25);
  const thL = -0.44 * sw * amp, thR = 0.44 * sw * amp;
  return {
    bodyY: 0, bodyZ: 0,
    hipsY: 0.87 + (0.030 * (0.5 - 0.5 * Math.cos(ph * 2)) - 0.014) * amp,
    hipsYaw: 0.055 * sw * amp, hipsZ: 0.088 * sw * amp,
    torsoX: 0.055, torsoY: -0.075 * sw * amp, torsoZ: -0.05 * sw * amp,
    headX: -0.01, headY: 0.05 * sw * amp, headZ: 0,
    thLx: thL, thLz: 0, thRx: thR, thRz: 0,
    kneeL, kneeR,
    footL: -0.52 * (thL + kneeL) + 0.1,
    footR: -0.52 * (thR + kneeR) + 0.1,
    armLx: 0.36 * sw * amp, armLz: 0.31, foreL: -0.34 - 0.14 * Math.max(0, sw), armLy: 0, armRy: 0,
    armRx: -0.36 * sw * amp, armRz: -0.31, foreR: -0.34 - 0.14 * Math.max(0, -sw),
  };
}

function sitPose(t) {
  const photo = sstep(9.6, 10.5, t) * (1 - sstep(14.5, 15.1, t));
  const lookWin = sstep(12.7, 13.4, t) * (1 - sstep(14.2, 14.9, t));
  const breath = Math.sin(t * 1.55);
  const p = {
    bodyY: -0.21 + 0.004 * breath, bodyZ: 0,
    hipsY: 0.87 + 0.004 * breath, hipsYaw: 0, hipsZ: 0.004 * breath,
    torsoX: -0.09 + 0.008 * breath, torsoY: 0.018 * Math.sin(t * 0.31), torsoZ: 0,
    headX: 0.03 + 0.34 * photo - 0.04 * lookWin,
    headY: 0.10 * Math.sin(t * 0.26) * (1 - photo) + 0.62 * lookWin,
    headZ: 0,
    thLx: -1.05, thLz: 0.24, thRx: -1.05, thRz: -0.24,
    kneeL: 1.05, kneeR: 1.05, footL: 0.02, footR: 0.02,
    armLx: -0.42, armLz: 0.30, foreL: -0.62, armLy: 0, armRy: 0,
    armRx: -0.42, armRz: -0.30, foreR: -0.62,
  };
  p.armRx = lerp(p.armRx, -0.45, photo);
  p.armRz = lerp(p.armRz, -0.10, photo);
  p.foreR = lerp(p.foreR, -1.60, photo);
  p.armLx = lerp(p.armLx, -0.40, photo);
  p.armLz = lerp(p.armLz, 0.14, photo);
  p.foreL = lerp(p.foreL, -1.50, photo);
  p.armLy = lerp(p.armLy, -0.58, photo);
  p.armRy = lerp(p.armRy, 0.58, photo);
  return p;
}

const POSE_KEYS = ['bodyY', 'bodyZ', 'hipsY', 'hipsYaw', 'hipsZ', 'torsoX', 'torsoY', 'torsoZ',
  'headX', 'headY', 'headZ', 'thLx', 'thLz', 'thRx', 'thRz', 'kneeL', 'kneeR', 'footL', 'footR',
  'armLx', 'armLz', 'foreL', 'armRx', 'armRz', 'foreR', 'armLy', 'armRy'];

function blendPose(a, b, k) {
  const o = {};
  for (const key of POSE_KEYS) o[key] = lerp(a[key] ?? 0, b[key] ?? 0, k);
  return o;
}

function applyPose(p) {
  C.body.position.set(0, p.bodyY, p.bodyZ);
  C.hips.position.y = p.hipsY;
  C.hips.rotation.set(0, p.hipsYaw, p.hipsZ);
  C.torso.rotation.set(p.torsoX, p.torsoY, p.torsoZ);
  C.head.rotation.set(p.headX, p.headY, p.headZ);
  C.thighL.rotation.set(p.thLx, 0, p.thLz);
  C.thighR.rotation.set(p.thRx, 0, p.thRz);
  C.kneeL.rotation.x = p.kneeL;
  C.kneeR.rotation.x = p.kneeR;
  C.footL.rotation.x = p.footL;
  C.footR.rotation.x = p.footR;
  C.armL.rotation.set(p.armLx, p.armLy, p.armLz);
  C.armR.rotation.set(p.armRx, p.armRy, p.armRz);
  C.foreL.rotation.x = p.foreL;
  C.foreR.rotation.x = p.foreR;
  const bl = blinkAt(time);
  C.eyeL.scale.y = C.eyeL.userData.baseY * (1 - 0.92 * bl);
  C.eyeR.scale.y = C.eyeR.userData.baseY * (1 - 0.92 * bl);
}

/* -------------------------------- path ----------------------------------- */
const path = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.55, 0, 1.30),
  new THREE.Vector3(0.55, 0, 1.00),
  new THREE.Vector3(0.22, 0, 0.48),
  new THREE.Vector3(-0.22, 0, 0.06),
  new THREE.Vector3(-0.45, 0, -0.12),
], false, 'catmullrom', 0.2);

const SEAT = { x: -0.45, z: -0.78 };

function rootAt(t) {
  if (t <= 2.40) {
    const u = clamp((t - 0.15) / 2.25, 0, 1);
    const p = path.getPointAt(u);
    const tan = path.getTangentAt(u);
    return { x: p.x, z: p.z, yaw: Math.atan2(tan.x, tan.z) };
  }
  const p = path.getPointAt(1);
  const tan = path.getTangentAt(1);
  const endYaw = Math.atan2(tan.x, tan.z);
  const k = sstep(2.40, 3.65, t);
  return {
    x: lerp(p.x, SEAT.x, k),
    z: lerp(p.z, SEAT.z, k),
    yaw: lerpAngle(endYaw, 0, sstep(2.45, 3.55, t)),
  };
}

/* -------------------------------- doors / light -------------------------- */
function doorAngle(t) {
  if (t < 2.45) return -1.52;
  let a = lerp(-1.52, 0, sstep(2.45, 2.72, t));
  if (t > 2.72 && t < 2.96) a += Math.sin(((t - 2.72) / 0.24) * Math.PI) * 0.055;
  return a;
}
function tubeLevel(t) {
  if (t < 17.4) return 1;
  if (t > 19.05) return 0;
  const f = Math.sin(t * 47.0) * Math.sin(t * 13.0 + 0.7);
  let lvl = f > -0.15 ? 1 : 0.04;
  lvl *= 1 - sstep(18.5, 19.05, t) * 0.9;
  return lvl;
}
function fadeAt(t) { return sstep(19.15, 19.95, t); }

/* -------------------------------- shots ---------------------------------- */
const SHOTS = [
  { t0: 0.0, t1: 3.0, label: '01 · INTAKE', fov: 40, at(u, cx0) {
      return { p: [0.92 - 0.05 * u, 1.55, 2.58], l: [-0.10, 1.10, 0.30], sh: 0.018 };
  }},
  { t0: 3.0, t1: 8.8, label: '02 · QUARTERS', fov: 58, at(u, cx0) {
      return { p: [-1.12 + 0.06 * u, 1.55, 1.10], l: [0.02, 0.92, -0.72], sh: 0.016 };
  }},
  { t0: 8.8, t1: 15.0, label: '03 · THE PHOTO', fov: 30, at(u, cx0) {
      return { p: [0.95, 1.33, 0.85], l: [-0.38, 1.12, -0.72], sh: 0.012 };
  }},
  { t0: 15.0, t1: 20.0, label: '04 · LIGHTS OUT', fov: 54, at(u, cx0) {
      return { p: [-1.15, 1.82, 1.05], l: [-0.05, 0.85, -0.75], sh: 0.008 };
  }},
];
function shotAt(t) {
  for (const s of SHOTS) if (t >= s.t0 && t < s.t1) return { s, u: (t - s.t0) / (s.t1 - s.t0) };
  const s = SHOTS[SHOTS.length - 1];
  return { s, u: 1 };
}
function applyCamera(t) {
  const { s, u } = shotAt(t);
  const c = s.at(u, 0);
  const sh = c.sh;
  camera.position.set(
    c.p[0] + (Math.sin(t * 1.7 + 1.1) * 0.6 + Math.sin(t * 4.3 + 2.7) * 0.4) * sh,
    c.p[1] + (Math.sin(t * 2.3 + 4.2) * 0.55 + Math.sin(t * 5.1 + 0.6) * 0.45) * sh,
    c.p[2] + (Math.sin(t * 1.3 + 2.4) * 0.6 + Math.sin(t * 3.7 + 1.9) * 0.4) * sh
  );
  camera.fov = s.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(c.l[0], c.l[1], c.l[2]);
  return s.label;
}

/* -------------------------------- character update ----------------------- */
let time = 0;
function updateCharacter(t) {
  const r = rootAt(t);
  C.root.position.set(r.x, 0, r.z);
  C.root.rotation.y = r.yaw;

  const amp = 1 - sstep(2.35, 2.95, t);
  const sitW = sstep(2.45, 3.75, t);
  let p = blendPose(walkPose(t, amp), sitPose(t), sitW);

  const rec = sstep(15.3, 16.9, t);
  p.torsoX = lerp(p.torsoX, -0.64, rec);
  p.headX = lerp(p.headX, -0.18, rec);
  p.headY = lerp(p.headY, -0.06, rec);
  p.bodyZ = lerp(p.bodyZ, -0.03, rec);
  p.armLx = lerp(p.armLx, -0.18, rec);
  p.armLy = lerp(p.armLy, 0, rec);
  p.armRy = lerp(p.armRy, 0, rec);
  p.armLz = lerp(p.armLz, 0.34, rec);
  p.foreL = lerp(p.foreL, -0.3, rec);
  p.armRx = lerp(p.armRx, -0.18, rec);
  p.armRz = lerp(p.armRz, -0.34, rec);
  p.foreR = lerp(p.foreR, -0.3, rec);

  applyPose(p);

  heldPhoto.visible = t > 9.9 && t < 14.8;
  doorPivot.rotation.y = doorAngle(t);

  const lvl = tubeLevel(t);
  M.tube.emissiveIntensity = 0.1 + lvl * 2.4;
  tubeLight.intensity = 0.15 + lvl * TUBE_I;
  tubeLight.position.y = 2.46;
}

/* -------------------------------- HUD ------------------------------------ */
const vignette = document.createElement('canvas');
vignette.width = W; vignette.height = H;
{
  const g = vignette.getContext('2d');
  const grd = g.createRadialGradient(W / 2, H * 0.46, H * 0.20, W / 2, H * 0.5, H * 0.86);
  grd.addColorStop(0, 'rgba(0,0,0,0)');
  grd.addColorStop(1, 'rgba(0,0,0,0.62)');
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
}

function hudText(str, x, y, size, weight, spacing, color, align = 'left') {
  hctx.save();
  hctx.font = weight + ' ' + size + 'px "Helvetica Neue", Helvetica, Arial, sans-serif';
  if ('letterSpacing' in hctx) hctx.letterSpacing = spacing;
  hctx.fillStyle = color;
  hctx.textAlign = align;
  hctx.textBaseline = 'alphabetic';
  hctx.fillText(str, x, y);
  hctx.restore();
}

function drawHUD(t, label) {
  hctx.clearRect(0, 0, W, H);
  const bar = 52;

  // letterbox
  hctx.fillStyle = '#000';
  hctx.fillRect(0, 0, W, bar);
  hctx.fillRect(0, H - bar, W, bar);

  // vignette
  hctx.drawImage(vignette, 0, 0);

  // grain (deterministic offset from t)
  const pat = hctx.createPattern(noiseTex.image, 'repeat');
  hctx.save();
  hctx.globalAlpha = 0.035;
  hctx.translate((t * 37) % 256, (t * 53) % 256);
  hctx.fillStyle = pat;
  hctx.fillRect(-256, -256, W + 512, H + 512);
  hctx.restore();

  // brand
  hudText('CELL 082', 34, bar + 30, 11, 600, '0.38em', 'rgba(242,231,214,0.92)');
  hudText('20 SEC · ONE TAKE', 34, bar + 46, 8, 400, '0.3em', 'rgba(242,231,214,0.42)');

  // timecode
  const sec = Math.min(Math.floor(t), 19);
  const fr = Math.floor((t - Math.floor(t)) * 24);
  const tc = '00:' + String(sec).padStart(2, '0') + ':' + String(fr).padStart(2, '0');
  hudText(tc, W - 34, bar + 34, 10.5, 400, '0.16em', 'rgba(242,231,214,0.72)', 'right');

  // shot label
  hudText(label, 34, H - bar - 44, 9.5, 500, '0.34em', 'rgba(242,231,214,0.82)');

  // progress
  const x0 = 34, x1 = W - 34, y = H - bar - 24;
  hctx.fillStyle = 'rgba(242,231,214,0.16)';
  hctx.fillRect(x0, y, x1 - x0, 1);
  hctx.fillStyle = 'rgba(242,231,214,0.86)';
  hctx.fillRect(x0, y, (x1 - x0) * clamp(t / DUR, 0, 1), 1);
  for (const s of SHOTS) {
    const x = x0 + (x1 - x0) * (s.t0 / DUR);
    hctx.fillStyle = 'rgba(242,231,214,0.26)';
    hctx.fillRect(x, y - 3, 1, 7);
  }

  // title card
  const ta = 1 - sstep(2.4, 3.6, t);
  if (ta > 0.002) {
    hctx.save();
    hctx.globalAlpha = ta;
    hudText('A QUIET HOUR', W / 2, H * 0.40, 8.5, 400, '0.6em', 'rgba(242,231,214,0.55)', 'center');
    hudText('CELL 082', W / 2, H * 0.505, 52, 200, '0.36em', 'rgba(242,231,214,0.96)', 'center');
    hctx.fillStyle = 'rgba(242,231,214,0.35)';
    hctx.fillRect(W / 2 - 26, H * 0.545, 52, 1);
    hudText('A STUDY IN ORANGE', W / 2, H * 0.585, 8.5, 400, '0.46em', 'rgba(242,231,214,0.5)', 'center');
    hctx.restore();
  }

  // fade
  const f = fadeAt(t);
  if (f > 0.001) {
    hctx.fillStyle = 'rgba(0,0,0,' + f.toFixed(3) + ')';
    hctx.fillRect(0, 0, W, H);
  }
}

/* -------------------------------- render loop ---------------------------- */
const composer = (() => {
  try {
    const c = new EffectComposer(renderer);
    c.addPass(new RenderPass(scene, camera));
    c.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.34, 0.62, 0.85));
    c.addPass(new OutputPass());
    c.setSize(W, H);
    return c;
  } catch (e) {
    console.warn('composer unavailable', e);
    return null;
  }
})();

let playing = true;
let last = performance.now();
let first = true;
const loadEl = document.getElementById('load');

function renderAt(t) {
  time = t;
  updateCharacter(t);
  const label = applyCamera(t);
  // dust drift
  const arr = dust.pts.geometry.attributes.position.array;
  for (let i = 0; i < dust.N; i++) {
    const [x, y, z, ph] = dust.base[i];
    arr[i * 3] = x + Math.sin(t * 0.18 + ph) * 0.16;
    arr[i * 3 + 1] = y + Math.sin(t * 0.31 + ph * 1.7) * 0.14;
    arr[i * 3 + 2] = z + Math.cos(t * 0.15 + ph) * 0.10;
  }
  dust.pts.geometry.attributes.position.needsUpdate = true;

  if (composer) composer.render(); else renderer.render(scene, camera);
  drawHUD(t, label);

  if (first) {
    first = false;
    loadEl.classList.add('gone');
    window.__ready = true;
  }
}

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (playing) {
    time += dt;
    if (time >= DUR) { time = DUR; playing = false; }
    renderAt(time);
  }
}
requestAnimationFrame(tick);
renderAt(0);

/* -------------------------------- input ---------------------------------- */
canvas.addEventListener('click', () => {
  playing = !playing;
  if (!playing && time >= DUR) { time = 0; playing = true; }
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    playing = !playing;
    if (!playing && time >= DUR) { time = 0; playing = true; }
  }
  if (e.key === 'r' || e.key === 'R') { time = 0; playing = true; last = performance.now(); renderAt(0); }
  if (e.key === 'f' || e.key === 'F') {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
  }
});

/* -------------------------------- debug / export ------------------------- */
window.__DUR = DUR;
window.__scrub = (t) => { playing = false; time = clamp(t, 0, DUR); renderAt(time); };
window.__play = () => { playing = true; last = performance.now(); };
window.__pause = () => { playing = false; };
window.__state = () => ({ t: time, playing, calls: renderer.info.render.calls });
window.__setLight = (name, v) => {
  if (name === 'sun') sun.intensity = v;
  if (name === 'bounce') bounce.intensity = v;
  if (name === 'tube') { TUBE_I = v; tubeLight.intensity = v; }
  if (name === 'fill') doorFill.intensity = v;
  renderAt(time);
};
window.__lights = () => ({ sun: sun.intensity, bounce: bounce.intensity, tube: TUBE_I, fill: doorFill.intensity });

window.__frame = (t) => {
  playing = false;
  time = clamp(t, 0, DUR);
  renderAt(time);
  const out = document.createElement('canvas');
  out.width = W; out.height = H;
  const ctx = out.getContext('2d');
  ctx.drawImage(canvas, 0, 0);
  ctx.drawImage(hudCanvas, 0, 0);
  return out.toDataURL('image/jpeg', 0.95);
};

window.__cam = (x, y, z, lx, ly, lz, fov = 40, t = 10) => {
  playing = false;
  time = t;
  updateCharacter(t);
  camera.position.set(x, y, z);
  camera.fov = fov; camera.updateProjectionMatrix();
  camera.lookAt(lx, ly, lz);
  if (composer) composer.render(); else renderer.render(scene, camera);
  drawHUD(t, 'DEBUG');
};

window.__errors = window.__errors || [];
