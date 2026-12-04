/* =========================================================================
   ISLAND WALK — 20 second loop
   A heavy-set woman in an orange jumpsuit walks a beach path on a prison
   island at dusk. Procedural everything; Three.js r169.
   ========================================================================= */

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/* ---------------------------------- config ------------------------------- */
const DUR      = 20.0;   // loop length, seconds
const X0       = -8.0;   // start position along +X
const SPEED    = 1.12;   // m/s
const T_CYCLE  = 1.25;   // walk cycle (exactly 16 cycles in 20s -> perfect loop)

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp  = (a, b, t) => a + (b - a) * t;
const fract = (x) => x - Math.floor(x);

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261204);
const R = (a = 0, b = 1) => a + (b - a) * rand();

/* ---------------------------------- renderer ----------------------------- */
const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.10;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const FOG_COLOR = new THREE.Color(0x8a7468);
const FOG_DENSITY = 0.0060;
scene.fog = new THREE.FogExp2(FOG_COLOR, FOG_DENSITY);

const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.08, 2200);
camera.position.set(0, 1.4, 4);

const SUN_DIR = new THREE.Vector3(-0.30, 0.145, -1).normalize();

/* ---------------------------------- textures ----------------------------- */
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

const sandTex = makeTex(512, 512, (g, w, h) => {
  g.fillStyle = '#b1926f'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 24000; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = Math.random() * 1.5 + 0.25;
    const dark = Math.random() < 0.5;
    g.fillStyle = dark
      ? 'rgba(78,60,42,' + (0.04 + Math.random() * 0.16) + ')'
      : 'rgba(255,241,214,' + (0.04 + Math.random() * 0.13) + ')';
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  for (let i = 0; i < 34; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = 26 + Math.random() * 80;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, Math.random() < 0.5 ? 'rgba(88,68,46,0.11)' : 'rgba(232,208,172,0.10)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // wind ripples
  g.strokeStyle = 'rgba(90,70,50,0.055)'; g.lineWidth = 1.4;
  for (let i = 0; i < 26; i++) {
    g.beginPath();
    const y0 = Math.random() * h;
    for (let x = 0; x <= w; x += 8) {
      const y = y0 + Math.sin((x / w) * Math.PI * 4 + i) * 4 + Math.sin((x / w) * Math.PI * 9 + i * 2) * 1.5;
      x === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.stroke();
  }
});
sandTex.repeat.set(26, 26);

const concreteTex = makeTex(512, 512, (g, w, h) => {
  g.fillStyle = '#7d7a72'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 14000; i++) {
    const x = Math.random() * w, y = Math.random() * h;
    g.fillStyle = Math.random() < 0.5 ? 'rgba(40,40,38,' + (0.03 + Math.random() * 0.12) + ')'
                                      : 'rgba(215,212,200,' + (0.03 + Math.random() * 0.10) + ')';
    g.fillRect(x, y, Math.random() * 2 + 0.5, Math.random() * 2 + 0.5);
  }
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = 20 + Math.random() * 90;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, 'rgba(52,50,46,' + (0.05 + Math.random() * 0.14) + ')');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // cracks
  g.strokeStyle = 'rgba(38,38,36,0.35)'; g.lineWidth = 1.1;
  for (let i = 0; i < 9; i++) {
    let x = Math.random() * w, y = Math.random() * h;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 14; k++) { x += (Math.random() - 0.5) * 40; y += (Math.random() - 0.5) * 40; g.lineTo(x, y); }
    g.stroke();
  }
});
concreteTex.repeat.set(6, 3);

const chainTex = makeTex(256, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.lineCap = 'round';
  const step = 26;
  g.strokeStyle = 'rgba(168,176,178,0.95)'; g.lineWidth = 2.3;
  for (let i = -h; i < w + h; i += step) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke();
    g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke();
  }
  g.strokeStyle = 'rgba(230,238,238,0.22)'; g.lineWidth = 0.8;
  for (let i = -h; i < w + h; i += step) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke();
  }
}, { srgb: true });

const signTex = makeTex(512, 256, (g, w, h) => {
  g.fillStyle = '#2b3840'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#d9d4c4'; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28);
  g.fillStyle = '#e7e1cf'; g.textAlign = 'center';
  g.font = 'bold 44px Arial, Helvetica, sans-serif';
  g.fillText('RESTRICTED AREA', w / 2, 92);
  g.font = 'bold 24px Arial, Helvetica, sans-serif';
  g.fillText('AUTHORIZED PERSONNEL ONLY', w / 2, 146);
  g.fillText('NO PHOTOGRAPHY', w / 2, 184);
  // weathering
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 260; i++) {
    g.fillStyle = 'rgba(0,0,0,' + (0.1 + Math.random() * 0.5) + ')';
    g.fillRect(Math.random() * w, Math.random() * h, Math.random() * 26, Math.random() * 3);
  }
  g.globalCompositeOperation = 'source-over';
}, { repeat: false });

const barWinTex = makeTex(256, 192, (g, w, h) => {
  g.fillStyle = '#141717'; g.fillRect(0, 0, w, h);
  const grd = g.createLinearGradient(0, h, 0, 0);
  grd.addColorStop(0, 'rgba(210,140,70,0.34)');
  grd.addColorStop(0.5, 'rgba(120,80,50,0.06)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.fillStyle = '#8f918b';
  for (let i = 0; i < 6; i++) g.fillRect(22 + i * 40, 0, 5, h);
  g.fillRect(0, 26, w, 5); g.fillRect(0, h - 30, w, 5);
  g.fillStyle = 'rgba(20,20,20,0.6)'; g.fillRect(0, 0, w, 6); g.fillRect(0, 0, 6, h); g.fillRect(w - 6, 0, 6, h);
}, { repeat: false });

const stencilTex = makeTex(256, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(238,234,222,0.9)';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 150px "Courier New", monospace';
  g.fillText('082', w / 2, h / 2 + 8);
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 120; i++) g.fillRect(Math.random() * w, Math.random() * h, Math.random() * 20, Math.random() * 2);
}, { repeat: false });

const bumpTex = makeTex(256, 256, (g, w, h) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 30000; i++) {
    const v = Math.floor(90 + Math.random() * 90);
    g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
    g.fillRect(Math.random() * w, Math.random() * h, 1.4, 1.4);
  }
}, { srgb: false });

const foldTex = makeTex(512, 512, (g, w, h) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  g.filter = 'blur(5px)';
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * w, y = Math.random() * h;
    g.strokeStyle = Math.random() < 0.5 ? 'rgba(40,40,40,0.30)' : 'rgba(220,220,220,0.22)';
    g.lineWidth = 3 + Math.random() * 14;
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x + R(-70, 70), y + R(40, 120), x + R(-90, 90), y + R(120, 240), x + R(-60, 60), y + R(240, 330));
    g.stroke();
  }
  g.filter = 'none';
}, { srgb: false });

const glowTex = makeTex(128, 128, (g, w, h) => {
  const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.2, 'rgba(255,236,205,0.85)');
  grd.addColorStop(0.5, 'rgba(255,190,130,0.28)');
  grd.addColorStop(1, 'rgba(255,170,100,0)');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
}, { repeat: false });

const lightPoolTex = makeTex(256, 256, (g, w, h) => {
  const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  grd.addColorStop(0, 'rgba(255,214,160,0.55)');
  grd.addColorStop(0.45, 'rgba(255,190,120,0.22)');
  grd.addColorStop(1, 'rgba(255,170,90,0)');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
}, { repeat: false });

/* ---------------------------------- materials ---------------------------- */
const M = {
  sand:     new THREE.MeshStandardMaterial({ map: sandTex, color: 0xd8bda0, roughness: 1.0, metalness: 0 }),
  concrete: new THREE.MeshStandardMaterial({ map: concreteTex, color: 0xa8a49a, roughness: 0.95, metalness: 0 }),
  steel:    new THREE.MeshStandardMaterial({ color: 0x767b7a, roughness: 0.62, metalness: 0.55 }),
  darkSteel:new THREE.MeshStandardMaterial({ color: 0x3b3f3f, roughness: 0.7, metalness: 0.35 }),
  fence:    new THREE.MeshStandardMaterial({ map: chainTex, transparent: true, alphaTest: 0.06,
                                             side: THREE.DoubleSide, roughness: 0.5, metalness: 0.6,
                                             color: 0xb8bfc0, depthWrite: true }),
  razor:    new THREE.MeshStandardMaterial({ color: 0x9aa0a0, roughness: 0.45, metalness: 0.7 }),
  wall:     new THREE.MeshStandardMaterial({ map: concreteTex, color: 0x9c968a, roughness: 0.95 }),
  wallDark: new THREE.MeshStandardMaterial({ color: 0x4c4f4c, roughness: 0.9 }),
  window:   new THREE.MeshStandardMaterial({ map: barWinTex, roughness: 0.7, metalness: 0.1,
                                             emissive: 0xffa860, emissiveIntensity: 0.10, emissiveMap: barWinTex }),
  lampGlass:new THREE.MeshStandardMaterial({ color: 0xffd9a6, emissive: 0xffb066, emissiveIntensity: 4.0, roughness: 0.3 }),
  suit:     new THREE.MeshStandardMaterial({ color: 0xc9541f, roughness: 0.82, metalness: 0.02,
                                             bumpMap: foldTex, bumpScale: 0.0045 }),
  suitDark: new THREE.MeshStandardMaterial({ color: 0x9c3d13, roughness: 0.85 }),
  skin:     new THREE.MeshStandardMaterial({ color: 0xc08a63, roughness: 0.66, metalness: 0 }),
  hair:     new THREE.MeshStandardMaterial({ color: 0x171110, roughness: 0.42, metalness: 0.05 }),
  shoe:     new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.55 }),
  sole:     new THREE.MeshStandardMaterial({ color: 0x2a2a2c, roughness: 0.9 }),
  eye:      new THREE.MeshStandardMaterial({ color: 0x1b1310, roughness: 0.2 }),
  brow:     new THREE.MeshStandardMaterial({ color: 0x1a1210, roughness: 0.7 }),
  lip:      new THREE.MeshStandardMaterial({ color: 0x84483f, roughness: 0.55 }),
  hairTie:  new THREE.MeshStandardMaterial({ color: 0x2a2220, roughness: 0.6 }),
  badge:    new THREE.MeshStandardMaterial({ color: 0xe4dfd0, roughness: 0.7 }),
  palmTrunk:new THREE.MeshStandardMaterial({ color: 0x6a5340, roughness: 0.95 }),
  palmLeaf: new THREE.MeshStandardMaterial({ color: 0x3f5834, roughness: 0.85, side: THREE.DoubleSide }),
  palmLeaf2:new THREE.MeshStandardMaterial({ color: 0x4c663c, roughness: 0.85, side: THREE.DoubleSide }),
  grass:    new THREE.MeshStandardMaterial({ color: 0x6d6440, roughness: 1.0 }),
  rock:     new THREE.MeshStandardMaterial({ color: 0x5d554b, roughness: 0.95 }),
  hull:     new THREE.MeshStandardMaterial({ color: 0x2f3a3e, roughness: 0.7 }),
  bird:     new THREE.MeshBasicMaterial({ color: 0x1c1a1c, side: THREE.DoubleSide, fog: true }),
  hill:     new THREE.MeshBasicMaterial({ color: 0x33424a, fog: true }),
};
M.window.emissiveMap.colorSpace = THREE.SRGBColorSpace;

/* ---------------------------------- sky ---------------------------------- */
const skyUniforms = {
  uTime:     { value: 0 },
  uZenith:   { value: new THREE.Color(0x121f31) },
  uHorizon:  { value: new THREE.Color(0xe08a56) },
  uSunColor: { value: new THREE.Color(0xffd2a0) },
  uSunDir:   { value: SUN_DIR.clone() },
};
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(950, 40, 24),
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vDir;
      void main(){
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
      }`,
    fragmentShader: `
      precision highp float;
      uniform float uTime; uniform vec3 uZenith, uHorizon, uSunColor, uSunDir;
      varying vec3 vDir;

      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float noise(vec2 p){
        vec2 i = floor(p), f = fract(p);
        vec2 u = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), u.x),
                   mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y);
      }
      float fbm(vec2 p){
        float v = 0.0, a = 0.5;
        for(int i=0;i<5;i++){ v += a*noise(p); p = p*2.03 + 11.7; a *= 0.5; }
        return v;
      }

      void main(){
        vec3 d = normalize(vDir);
        float y = d.y;
        float hi = pow(clamp(y,0.0,1.0), 0.55);
        vec3 col = mix(uHorizon, uZenith, smoothstep(0.0, 0.78, hi));

        float sun = max(dot(d, uSunDir), 0.0);
        col += uSunColor * pow(sun, 7.0) * 0.42;
        col += uSunColor * pow(sun, 90.0) * 0.9;

        // cloud streaks
        vec2 cuv = vec2(atan(d.z,d.x) * 1.5, y * 5.5 + uTime * 0.006);
        float c = fbm(cuv * 2.1 + vec2(uTime*0.004, 0.0));
        c = smoothstep(0.50, 0.78, c) * smoothstep(0.005, 0.09, y) * (1.0 - smoothstep(0.26, 0.62, y));
        vec3 cloudCol = mix(vec3(0.10,0.10,0.14), uSunColor, clamp(pow(sun, 2.5)*0.85 + 0.18, 0.0, 1.0));
        col = mix(col, cloudCol, c * 0.55);

        // faint stars
        vec2 sp = vec2(atan(d.z, d.x) * 34.0, asin(clamp(d.y, -1.0, 1.0)) * 150.0);
        float s = hash(floor(sp));
        float star = smoothstep(0.9968, 0.9996, s) * smoothstep(0.20, 0.60, y);
        col += vec3(0.78,0.84,1.0) * star * 0.50;

        // sun disc
        col += uSunColor * smoothstep(0.99986, 0.99994, sun) * 5.0;

        // below horizon haze
        col = mix(col, uHorizon * 0.42, smoothstep(0.0, -0.10, y));
        gl_FragColor = vec4(col, 1.0);
      }`,
  })
);
sky.frustumCulled = false;
scene.add(sky);

/* ---------------------------------- lights -------------------------------- */
const hemi = new THREE.HemisphereLight(0x88aed0, 0x8a6a4a, 0.78);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xffb277, 3.30);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -26;
sun.shadow.camera.right = 26;
sun.shadow.camera.top = 26;
sun.shadow.camera.bottom = -26;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 130;
sun.shadow.bias = -0.00025;
sun.shadow.normalBias = 0.028;
scene.add(sun);
scene.add(sun.target);

const fill = new THREE.DirectionalLight(0xffc39c, 1.25);
fill.position.set(8, 5, 22);
scene.add(fill);

const rim = new THREE.DirectionalLight(0xff9a5e, 0.55);
rim.position.set(-14, 5, -18);
scene.add(rim);

/* ---------------------------------- terrain ------------------------------- */
function groundHeight(x, z) {
  let h = 0;
  // dune noise, only away from the path
  const corridor = sstep(2.0, 9.0, Math.abs(z - 0.5));
  h += (Math.sin(x * 0.12 + 1.3) * 0.26 + Math.sin(z * 0.19 - 0.4) * 0.20 + Math.sin((x + z) * 0.07) * 0.36) * corridor;
  // compound is flat
  const compound = sstep(-6.0, -9.5, z) * (1 - sstep(-35.0, -39.0, z));
  h *= (1 - compound * 0.95);
  // beach falls away to the sea
  h -= sstep(-38.0, -56.0, z) * 4.6;
  return h;
}

const groundGeo = new THREE.PlaneGeometry(360, 360, 190, 190);
groundGeo.rotateX(-Math.PI / 2);
{
  const p = groundGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, groundHeight(x, z));
  }
  groundGeo.computeVertexNormals();
}
const ground = new THREE.Mesh(groundGeo, M.sand);
ground.receiveShadow = true;
scene.add(ground);

// packed sand path
{
  const g = new THREE.PlaneGeometry(150, 3.6, 180, 8);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, groundHeight(x, z) + 0.012 + Math.sin(x * 2.7 + z) * 0.004);
  }
  g.computeVertexNormals();
  const alpha = makeTex(256, 64, (gg, w, h) => {
    gg.fillStyle = '#000'; gg.fillRect(0, 0, w, h);
    gg.fillStyle = '#fff';
    gg.fillRect(0, 0, w, h * 0.5);
    for (let i = 0; i < 250; i++) {
      const y = h * 0.5 + (Math.random() - 0.5) * h * 0.36;
      gg.fillRect(Math.random() * w, y, 2 + Math.random() * 8, 2);
    }
    gg.fillStyle = '#fff'; gg.fillRect(0, h * 0.5, w, h * 0.5);
  }, { srgb: false });
  alpha.repeat.set(40, 1);
  const mat = new THREE.MeshStandardMaterial({
    map: sandTex, color: 0xb99a78, roughness: 0.98,
    transparent: true, alphaMap: alpha, depthWrite: false,
  });
  const path = new THREE.Mesh(g, mat);
  path.position.set(0, 0.0, 0);
  path.receiveShadow = true;
  scene.add(path);
}

// concrete compound slab
{
  const g = new THREE.PlaneGeometry(128, 30);
  g.rotateX(-Math.PI / 2);
  const slab = new THREE.Mesh(g, M.concrete);
  slab.position.set(0, 0.045, -22);
  slab.receiveShadow = true;
  scene.add(slab);
  // faded yellow line
  const lineTex = makeTex(64, 512, (gg, w, h) => {
    gg.fillStyle = 'rgba(0,0,0,0)'; gg.fillRect(0, 0, w, h);
    gg.fillStyle = 'rgba(214,183,86,0.55)';
    for (let y = 0; y < h; y += 46) gg.fillRect(0, y, w, 24);
  }, { repeat: false });
  const lg = new THREE.PlaneGeometry(88, 0.26);
  lg.rotateX(-Math.PI / 2);
  const line = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ map: lineTex, transparent: true, opacity: 0.5, depthWrite: false }));
  line.position.set(0, 0.055, -19);
  scene.add(line);
}

/* ---------------------------------- sea ---------------------------------- */
const waterUniforms = {
  uTime:      { value: 0 },
  uSunDir:    { value: SUN_DIR.clone() },
  uSunColor:  { value: new THREE.Color(0xffbd85) },
  uDeep:      { value: new THREE.Color(0x0a262c) },
  uShallow:   { value: new THREE.Color(0x2b5557) },
  uFogColor:  { value: FOG_COLOR },
  uFogDensity:{ value: FOG_DENSITY },
};
{
  const g = new THREE.PlaneGeometry(1100, 800, 130, 90);
  g.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorld;
      void main(){
        vec3 p = position;
        float d = length(p.xz);
        float w = sin(p.x*0.075 + uTime*0.9)*0.22
                + sin(p.z*0.052 - uTime*0.7)*0.28
                + sin((p.x+p.z)*0.11 + uTime*1.25)*0.10;
        p.y += w * smoothstep(10.0, 90.0, d);
        vec4 wp = modelMatrix * vec4(p,1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      precision highp float;
      uniform float uTime, uFogDensity;
      uniform vec3 uSunDir, uSunColor, uDeep, uShallow, uFogColor;
      varying vec3 vWorld;

      float wave(vec2 p){
        return sin(dot(p, vec2(0.90,0.40))*0.62 + uTime*1.35)*0.50
             + sin(dot(p, vec2(-0.35,0.94))*1.10 - uTime*1.05)*0.30
             + sin(dot(p, vec2(0.70,-0.71))*2.20 + uTime*1.85)*0.13;
      }
      void main(){
        vec2 p = vWorld.xz;
        float e = 0.30;
        float h0 = wave(p), hx = wave(p+vec2(e,0.0)), hz = wave(p+vec2(0.0,e));
        vec3 n = normalize(vec3(-(hx-h0)/e*0.10, 1.0, -(hz-h0)/e*0.10));

        vec3 V = normalize(cameraPosition - vWorld);
        float fres = pow(1.0 - max(dot(n, V), 0.0), 3.5);
        vec3 R = reflect(-V, n);
        float spec = max(dot(R, uSunDir), 0.0);

        vec3 col = mix(uDeep, uShallow, clamp(fres*1.1, 0.0, 1.0));
        col += uSunColor * pow(spec, 260.0) * 4.2;
        col += uSunColor * pow(spec, 9.0) * 0.22;
        col += uSunColor * pow(fres, 4.0) * 0.18;

        float fd = length(cameraPosition - vWorld) * uFogDensity;
        col = mix(col, uFogColor, clamp(1.0 - exp(-fd*fd), 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const water = new THREE.Mesh(g, mat);
  water.position.set(0, -1.15, -420);
  scene.add(water);
}

/* ---------------------------------- fences -------------------------------- */
function buildFence(x0, x1, z, h, detail) {
  const grp = new THREE.Group();
  const len = x1 - x0;
  const segsX = Math.max(40, Math.floor(len / 1.0));
  const geo = new THREE.PlaneGeometry(len, h, segsX, 8);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const s = Math.sin(Math.PI * fract((x - x0) / 3.0));
    p.setY(i, y - s * 0.035 * sstep(-h / 2, h / 2, y));
    p.setZ(i, Math.sin(x * 0.7) * 0.02);
  }
  geo.computeVertexNormals();
  const t = chainTex.clone();
  t.needsUpdate = true;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(len / 1.0, h / 1.0);
  const mat = M.fence.clone(); mat.map = t;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set((x0 + x1) / 2, h / 2, z);
  grp.add(mesh);

  const posts = [];
  for (let x = x0; x <= x1 + 0.01; x += 3.0) posts.push(x);
  const pg = new THREE.CylinderGeometry(0.048, 0.052, h + 0.25, 8);
  const postMesh = new THREE.InstancedMesh(pg, M.steel, posts.length);
  const d = new THREE.Object3D();
  posts.forEach((x, i) => {
    d.position.set(x, (h + 0.25) / 2 - 0.05, z);
    d.updateMatrix(); postMesh.setMatrixAt(i, d.matrix);
  });
  postMesh.castShadow = true;
  grp.add(postMesh);

  // top rail
  const railG = new THREE.CylinderGeometry(0.028, 0.028, len, 6);
  railG.rotateZ(Math.PI / 2);
  const rail = new THREE.Mesh(railG, M.steel);
  rail.position.set((x0 + x1) / 2, h + 0.08, z);
  grp.add(rail);

  if (detail) {
    // razor wire coils along the top
    const coilG = new THREE.TorusGeometry(0.20, 0.011, 4, 10);
    const per = Math.floor(len / 0.30) * 2;
    const coils = new THREE.InstancedMesh(coilG, M.razor, per);
    let k = 0;
    for (let row = 0; row < 2; row++) {
      for (let x = x0; x < x1; x += 0.30) {
        if (k >= per) break;
        d.position.set(x, h + 0.24 + row * 0.30, z + (row ? 0.045 : -0.045));
        d.rotation.set(0, Math.PI / 2, 0);
        d.scale.set(1, 1, 1);
        d.updateMatrix(); coils.setMatrixAt(k++, d.matrix);
      }
    }
    coils.count = k;
    grp.add(coils);
  }
  return grp;
}
scene.add(buildFence(-62, 62, -8.2, 3.3, true));
scene.add(buildFence(-62, 62, -37.6, 2.9, false));

// sign on the fence
{
  const g = new THREE.PlaneGeometry(2.0, 1.0);
  const sign = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.9, metalness: 0.05 }));
  sign.position.set(-4.5, 2.35, -8.13);
  sign.rotation.y = 0.02;
  scene.add(sign);
}

/* ---------------------------------- towers -------------------------------- */
const searchRigs = [];

function buildTower(px, pz, s = 1, yaw = 0) {
  const g = new THREE.Group();
  g.position.set(px, groundHeight(px, pz), pz);
  g.rotation.y = yaw;
  g.scale.setScalar(s);

  const legH = 6.0;
  const legG = new THREE.BoxGeometry(0.20, legH, 0.20);
  for (const sx of [-1.55, 1.55]) for (const sz of [-1.55, 1.55]) {
    const leg = new THREE.Mesh(legG, M.darkSteel);
    leg.position.set(sx, legH / 2, sz);
    leg.rotation.z = sx * 0.012;
    leg.castShadow = true;
    g.add(leg);
  }
  // cross braces
  for (const sz of [-1.55, 1.55]) {
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.10, 0.10), M.darkSteel);
    b1.position.set(0, 2.0, sz); b1.rotation.z = 0.62; g.add(b1);
    const b2 = b1.clone(); b2.rotation.z = -0.62; g.add(b2);
    const b3 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.10, 0.10), M.darkSteel);
    b3.position.set(0, 4.4, sz); b3.rotation.z = 0.44; g.add(b3);
    const b4 = b3.clone(); b4.rotation.z = -0.44; g.add(b4);
  }
  for (const sx of [-1.55, 1.55]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 3.4), M.darkSteel);
    b.position.set(sx, 3.2, 0); b.rotation.x = 0.5; g.add(b);
  }

  // platform
  const plat = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.20, 3.9), M.darkSteel);
  plat.position.y = legH + 0.1;
  plat.castShadow = true;
  g.add(plat);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.06, 3.7), M.steel);
  floor.position.y = legH + 0.22; g.add(floor);

  // railings
  for (let i = 0; i < 4; i++) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.06, 0.06), M.steel);
    r.position.set(0, legH + 1.15, 0);
    r.rotation.y = i * Math.PI / 2;
    r.translateZ(1.93);
    g.add(r);
    for (let k = -1.6; k <= 1.61; k += 0.8) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.95, 0.05), M.steel);
      post.position.set(k, legH + 0.7, 0); post.rotation.y = i * Math.PI / 2; post.translateZ(1.93);
      g.add(post);
    }
  }

  // cabin
  const cabH = 2.05;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(3.1, cabH, 3.1), M.wallDark);
  cab.position.y = legH + 0.22 + cabH / 2;
  cab.castShadow = true;
  g.add(cab);
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(3.14, 0.72, 3.14),
    new THREE.MeshStandardMaterial({ color: 0x1b2325, roughness: 0.25, metalness: 0.4, emissive: 0xffb066, emissiveIntensity: 0.12 })
  );
  glass.position.y = legH + 0.22 + cabH * 0.62;
  g.add(glass);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 3.8), M.darkSteel);
  cap.position.y = legH + 0.22 + cabH + 0.06;
  cap.castShadow = true;
  g.add(cap);

  // ladder
  for (const sx of [-0.28, 0.28]) {
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.05, legH, 0.05), M.steel);
    railL.position.set(sx, legH / 2, 1.70); g.add(railL);
  }
  for (let y = 0.35; y < legH; y += 0.38) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.035, 0.035), M.steel);
    rung.position.set(0, y, 1.70); g.add(rung);
  }

  // antenna + beacon + speaker
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 2.2, 6), M.steel);
  mast.position.set(1.2, legH + 2.4, -1.2); g.add(mast);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xff2a1a, emissive: 0xff2a1a, emissiveIntensity: 3 }));
  beacon.position.set(1.2, legH + 3.52, -1.2);
  beacon.userData.beacon = true;
  g.add(beacon);
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.62, 10, 1, true), M.darkSteel);
  horn.position.set(-1.5, legH + 1.8, -1.55);
  horn.rotation.set(0.4, 0.8, 2.2);
  g.add(horn);

  // searchlight rig
  const rig = new THREE.Group();
  rig.rotation.order = 'YXZ';
  rig.position.set(0.2, legH + 0.35, 0.9);
  g.add(rig);

  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.42, 10), M.darkSteel);
  housing.rotation.x = Math.PI / 2;
  housing.position.z = -0.15;
  rig.add(housing);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.16, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff1cf }));
  lens.position.z = -0.36; rig.add(lens);

  const cone = makeLightCone(0xffd7a0, 46, 6.4, 0.30);
  cone.position.z = -0.36;
  rig.add(cone);

  const sp = new THREE.SpotLight(0xffd2a0, 420, 62, 0.17, 0.45, 1.35);
  sp.position.set(0, 0, -0.2);
  sp.target.position.set(0, 0, -40);
  rig.add(sp); rig.add(sp.target);

  const sglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffe5c0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.9 }));
  sglow.scale.set(2.4, 2.4, 1);
  sglow.position.z = -0.4;
  rig.add(sglow);

  searchRigs.push({ rig, cone, base: Math.PI - 0.06, amp: 0.42, speed: 0.30, phase: px * 0.05 });
  return g;
}

function makeLightCone(color, len, radius, intensity) {
  const geo = new THREE.ConeGeometry(radius, len, 26, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, -len / 2);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uIntensity: { value: intensity } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec3 vN; varying vec3 vV; varying float vT;
      void main(){
        vec4 wp = modelMatrix * vec4(position,1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        vT = clamp(-position.z / ${len.toFixed(1)}, 0.0, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uIntensity;
      varying vec3 vN; varying vec3 vV; varying float vT;
      void main(){
        float facing = abs(dot(normalize(vN), normalize(vV)));
        float a = pow(facing, 1.4) * pow(1.0 - vT, 2.0) * smoothstep(0.0, 0.06, vT) * uIntensity;
        gl_FragColor = vec4(uColor * a, a);
      }`,
  });
  return new THREE.Mesh(geo, mat);
}

scene.add(buildTower(5, -17.5, 1.0, 0.10));
scene.add(buildTower(-38, -22, 0.95, 0.5));
scene.add(buildTower(46, -24, 0.95, -0.4));

/* ---------------------------------- cellblock ----------------------------- */
function buildCellblock(px, pz, w, hgt, dep, yaw = 0) {
  const g = new THREE.Group();
  g.position.set(px, groundHeight(px, pz) + 0.05, pz);
  g.rotation.y = yaw;

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, dep), M.wall);
  body.position.y = hgt / 2;
  body.castShadow = true; body.receiveShadow = true;
  g.add(body);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.22, dep + 0.5), M.wallDark);
  roof.position.y = hgt + 0.11;
  roof.castShadow = true;
  g.add(roof);

  // barred windows along +Z face
  const n = Math.floor(w / 2.2);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 1.35 + i * 2.2;
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.92), M.window);
    win.position.set(x, hgt * 0.58, dep / 2 + 0.012);
    g.add(win);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.06, 0.12), M.wallDark);
    sill.position.set(x, hgt * 0.58 - 0.5, dep / 2 + 0.05);
    g.add(sill);
  }

  // door + wall lamps
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 0.10), M.darkSteel);
  door.position.set(w * 0.28, 1.05, dep / 2 + 0.02);
  g.add(door);

  for (const sx of [-w * 0.33, w * 0.33]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.5), M.darkSteel);
    arm.position.set(sx, hgt + 0.25, dep / 2 + 0.25); g.add(arm);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.18), M.darkSteel);
    lamp.position.set(sx, hgt + 0.18, dep / 2 + 0.48); g.add(lamp);
    const bulb = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.06), M.lampGlass);
    bulb.rotation.x = Math.PI / 2;
    bulb.position.set(sx, hgt + 0.11, dep / 2 + 0.48); g.add(bulb);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffbe7a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.75 }));
    gl.scale.set(1.7, 1.7, 1); gl.position.set(sx, hgt + 0.1, dep / 2 + 0.52); g.add(gl);
    const pl = new THREE.PointLight(0xffab5e, 20, 16, 1.8);
    pl.position.set(sx, hgt, dep / 2 + 0.6); g.add(pl);
  }

  // roof clutter
  for (let i = 0; i < 3; i++) {
    const ac = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.6, 0.9), M.steel);
    ac.position.set(-w * 0.25 + i * w * 0.28, hgt + 0.5, -dep * 0.15); g.add(ac);
  }
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.4, 6), M.steel);
  pipe.position.set(-w * 0.42, hgt + 0.9, dep * 0.2); g.add(pipe);

  // stencilled number
  const num = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: stencilTex, transparent: true, opacity: 0.5, depthWrite: false }));
  num.position.set(-w * 0.02, hgt * 0.55, dep / 2 + 0.02);
  g.add(num);

  return g;
}
scene.add(buildCellblock(-16, -28.5, 22, 3.4, 7.0, 0.02));
scene.add(buildCellblock(28, -30.0, 14, 3.0, 6.0, -0.03));

// quonset huts far back
function hut(px, pz, len, r, yaw) {
  const g = new THREE.Group();
  g.position.set(px, groundHeight(px, pz) + 0.05, pz);
  g.rotation.y = yaw;
  const geo = new THREE.CylinderGeometry(r, r, len, 14, 1, true, 0, Math.PI);
  geo.rotateZ(Math.PI / 2);
  geo.scale(1, 0.62, 1);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x5b5f5c, roughness: 0.85, metalness: 0.25, side: THREE.DoubleSide }));
  m.position.y = r * 0.62;
  g.add(m);
  const base = new THREE.Mesh(new THREE.BoxGeometry(len, 0.6, r * 2), M.wallDark);
  base.position.y = 0.3; g.add(base);
  const cap = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 1.24), M.wallDark);
  cap.position.set(len / 2, r * 0.62, 0); cap.rotation.y = Math.PI / 2; g.add(cap);
  const cap2 = cap.clone(); cap2.position.x = -len / 2; g.add(cap2);
  const gl = new THREE.PointLight(0xffa860, 8, 12, 1.8);
  gl.position.set(0, 1.2, r + 1.0); g.add(gl);
  return g;
}
scene.add(hut(-44, -31, 10, 2.2, 0.15));
scene.add(hut(-30, -33, 7, 2.0, 0.05));
scene.add(hut(44, -32, 8, 2.0, -0.1));

/* ---------------------------------- floodlights --------------------------- */
function floodlight(px, pz, yaw, h = 4.8) {
  const g = new THREE.Group();
  const gy = groundHeight(px, pz);
  g.position.set(px, gy, pz);
  g.rotation.y = yaw;

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, h, 8), M.darkSteel);
  pole.position.y = h / 2; pole.castShadow = true; g.add(pole);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.25, 8), M.darkSteel);
  base.position.y = 0.1; g.add(base);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.9), M.darkSteel);
  arm.position.set(0, h - 0.05, 0.38); g.add(arm);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.26, 0.4), M.darkSteel);
  head.position.set(0, h - 0.16, 0.82); g.add(head);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.2), M.lampGlass);
  face.rotation.x = Math.PI / 2 + 0.12;
  face.position.set(0, h - 0.30, 0.82); g.add(face);

  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffc68c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.9 }));
  gl.scale.set(2.0, 2.0, 1); gl.position.set(0, h - 0.32, 0.86); g.add(gl);

  const cone = makeLightCone(0xffca92, 11.0, 4.6, 0.16);
  cone.position.set(0, h - 0.32, 0.86);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, -0.42, 1).normalize());
  g.add(cone);

  const pool = new THREE.Mesh(new THREE.PlaneGeometry(12, 12),
    new THREE.MeshBasicMaterial({ map: lightPoolTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.45 }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, 0.075, 1.6);
  g.add(pool);

  return g;
}
scene.add(floodlight(-26, -9.4, 0.1));
scene.add(floodlight(-6, -9.4, 0.0));
scene.add(floodlight(14, -9.4, -0.1));
scene.add(floodlight(34, -9.4, -0.2));
scene.add(floodlight(-46, -9.4, 0.2));

/* ---------------------------------- palms --------------------------------- */
function palm(x, z, s, yaw) {
  const g = new THREE.Group();
  g.position.set(x, groundHeight(x, z), z);
  g.rotation.y = yaw;
  g.scale.setScalar(s);

  const H = 5.6;
  const tg = new THREE.CylinderGeometry(0.10, 0.19, H, 7, 12);
  const p = tg.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const t = (y + H / 2) / H;
    p.setX(i, p.getX(i) + t * t * 0.95);
    p.setZ(i, p.getZ(i) + t * t * 0.10);
  }
  tg.translate(0, H / 2, 0);
  tg.computeVertexNormals();
  const trunk = new THREE.Mesh(tg, M.palmTrunk);
  trunk.castShadow = true;
  g.add(trunk);

  const crown = new THREE.Group();
  crown.position.set(0.95, H, 0.10);
  g.add(crown);

  for (let i = 0; i < 9; i++) {
    const fr = new THREE.Group();
    fr.rotation.y = (i / 9) * Math.PI * 2 + R(-0.2, 0.2);
    fr.rotation.z = R(-0.44, -0.08);
    const len = R(1.9, 2.9);
    const leaf = new THREE.Mesh(frondGeo(len, R(0.26, 0.36), R(0.7, 1.1)), i % 2 ? M.palmLeaf : M.palmLeaf2);
    leaf.castShadow = true;
    fr.add(leaf);
    crown.add(fr);
  }
  for (let i = 0; i < 3; i++) {
    const nut = new THREE.Mesh(new THREE.SphereGeometry(R(0.075, 0.095), 8, 6), M.palmTrunk);
    nut.position.set(R(-0.15, 0.15), R(-0.2, -0.05), R(-0.15, 0.15));
    crown.add(nut);
  }
  g.userData.sway = R(0.004, 0.012);
  g.userData.phase = R(0, 6.28);
  palms.push(g);
  return g;
}

function frondGeo(len, width, droop) {
  const segs = 11;
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = t * len;
    const y = Math.sin(t * Math.PI * 0.6) * 0.55 - droop * t * t * len * 0.32;
    const w = width * (1 - Math.pow(t, 1.5)) * (0.4 + 0.6 * Math.sin(Math.min(1, t * 3.0) * Math.PI / 2));
    // center ridge
    pos.push(x, y + w * 0.22, 0);
    pos.push(x, y, -w);
    pos.push(x, y, w);
    uv.push(t, 0.5, t, 0, t, 1);
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 3, b = (i + 1) * 3;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
    idx.push(a + 1, b + 1, a + 2, b + 1, b + 2, a + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const palms = [];

[[-19, 9.5, 1.15, 0.4], [-4.5, 12.5, 0.95, 1.8], [9, 8.0, 1.25, 2.6], [23, 12, 1.0, 0.9],
 [35, 7.5, 0.9, 4.0], [52, 11, 1.1, 5.0], [-33, 13, 1.05, 2.2], [-52, 8, 0.95, 3.4],
 [-26, -34, 1.0, 1.1], [12, -34.5, 0.9, 2.9], [56, -34, 1.05, 0.2], [-58, -33, 0.9, 4.2]]
  .forEach(([x, z, s, y]) => scene.add(palm(x, z, s, y)));

/* ---------------------------------- rocks + grass -------------------------- */
{
  const rockG = new THREE.DodecahedronGeometry(0.3, 0);
  const rocks = new THREE.InstancedMesh(rockG, M.rock, 90);
  const d = new THREE.Object3D();
  for (let i = 0; i < 90; i++) {
    let x, z;
    if (i < 45) { x = R(-60, 60); z = R(-52, -40); }
    else { x = R(-60, 60); z = R(3, 22); }
    d.position.set(x, groundHeight(x, z) + R(-0.05, 0.12), z);
    d.rotation.set(R(0, 6), R(0, 6), R(0, 6));
    const s = R(0.4, 1.5);
    d.scale.set(s, s * R(0.5, 0.9), s);
    d.updateMatrix();
    rocks.setMatrixAt(i, d.matrix);
  }
  rocks.castShadow = true; rocks.receiveShadow = true;
  scene.add(rocks);
}
{
  const bladeG = new THREE.ConeGeometry(0.045, 0.55, 3);
  bladeG.translate(0, 0.27, 0);
  const grass = new THREE.InstancedMesh(bladeG, M.grass, 900);
  const d = new THREE.Object3D();
  for (let i = 0; i < 900; i++) {
    const x = R(-60, 60);
    let z = R(2.2, 26);
    if (Math.random() < 0.25) z = R(-6.5, -2.2);
    d.position.set(x, groundHeight(x, z), z);
    d.rotation.y = R(0, 6.28);
    d.rotation.z = R(-0.25, 0.25);
    const s = R(0.5, 1.5);
    d.scale.set(s, s, s);
    d.updateMatrix();
    grass.setMatrixAt(i, d.matrix);
  }
  scene.add(grass);
}

/* ---------------------------------- boat + hills --------------------------- */
const boat = new THREE.Group();
{
  const hull = new THREE.Mesh(new THREE.BoxGeometry(9, 1.3, 2.6), M.hull);
  hull.position.y = 0.4; boat.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.4, 4), M.hull);
  bow.rotation.z = -Math.PI / 2; bow.rotation.y = Math.PI / 4;
  bow.position.set(5.4, 0.4, 0); boat.add(bow);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.7, 1.8), M.wallDark);
  cab.position.set(-1.2, 1.7, 0); boat.add(cab);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 3.4, 5), M.steel);
  mast.position.set(-0.4, 3.6, 0); boat.add(mast);
  const nav = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5),
    new THREE.MeshBasicMaterial({ color: 0xff3b2a }));
  nav.position.set(-0.4, 5.25, 0); boat.add(nav);
  const navGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff5a3a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.8 }));
  navGlow.scale.set(1.2, 1.2, 1); navGlow.position.copy(nav.position); boat.add(navGlow);
  boat.position.set(64, -0.9, -128);
  boat.rotation.y = -0.5;
  scene.add(boat);
}

// distant headlands
function ridge(z, height, color, x0, x1, segs) {
  const pos = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = lerp(x0, x1, t);
    const h = height * (0.35 + 0.65 * Math.abs(Math.sin(t * 5.1 + 1.2) * Math.cos(t * 2.3)));
    pos.push(x, -6, z); pos.push(x, h, z);
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, fog: true, side: THREE.DoubleSide }));
  return m;
}
scene.add(ridge(-260, 26, 0x2f3d45, -430, -80, 40));
scene.add(ridge(-300, 34, 0x35434b, 40, 460, 44));
scene.add(ridge(-150, 9, 0x2a373d, -240, -150, 22));

/* ---------------------------------- birds ---------------------------------- */
const birds = [];
{
  const wingG = new THREE.BufferGeometry();
  wingG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.62, 0.05, -0.16, 0.58, 0.02, 0.16], 3));
  wingG.computeVertexNormals();
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Group();
    const wl = new THREE.Mesh(wingG, M.bird);
    const wr = new THREE.Mesh(wingG, M.bird);
    wr.scale.x = -1;
    b.add(wl); b.add(wr);
    b.userData = { wl, wr, phase: R(0, 6.28), r: R(26, 46), h: R(16, 26), sp: R(0.10, 0.18), cx: R(-16, 10), cz: R(-40, -16) };
    b.scale.setScalar(R(0.8, 1.3));
    birds.push(b); scene.add(b);
  }
}

/* ---------------------------------- dust ----------------------------------- */
const dust = (() => {
  const N = 420;
  const pos = new Float32Array(N * 3);
  const base = [];
  for (let i = 0; i < N; i++) {
    const x = R(-40, 40), y = R(0.15, 7), z = R(-12, 12);
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    base.push([x, y, z, R(0, 6.28)]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({
    size: 0.05, map: glowTex, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, color: 0xffd9b0, opacity: 0.42, sizeAttenuation: true,
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  scene.add(pts);
  return { pts, base, N };
})();

/* ========================================================================
   CHARACTER
   ======================================================================== */
function buildCharacter() {
  const root = new THREE.Group();
  root.rotation.y = Math.PI / 2;   // model faces +Z locally -> walks toward +X

  const body = new THREE.Group();
  root.add(body);

  const hips = new THREE.Group();
  hips.position.y = 0.87;
  body.add(hips);

  const torso = new THREE.Group();
  hips.add(torso);

  const meshes = [];
  function add(parent, geo, mat, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    meshes.push(m);
    return m;
  }

  // ---- pelvis
  const pelvis = add(hips, new THREE.SphereGeometry(0.25, 26, 18), M.suit, 0, -0.020, 0);
  pelvis.scale.set(1.22, 0.68, 1.00);
  for (const sx of [-1, 1]) {
    const glute = add(hips, new THREE.SphereGeometry(0.155, 18, 14), M.suit, sx * 0.128, -0.075, -0.135);
    glute.scale.set(1.05, 0.95, 1.0);
  }

  // ---- torso (lathe)
  const prof = [
    [0.001, 0.000], [0.235, 0.010], [0.285, 0.055], [0.300, 0.115],
    [0.305, 0.175], [0.292, 0.235], [0.268, 0.290], [0.258, 0.345],
    [0.258, 0.390], [0.236, 0.430], [0.196, 0.465], [0.140, 0.492],
    [0.070, 0.506],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const torsoG = new THREE.LatheGeometry(prof, 40);
  const torsoMesh = add(torso, torsoG, M.suit);
  torsoMesh.scale.set(1, 1, 0.82);

  // belly bulge (jiggle target)
  const belly = add(torso, new THREE.SphereGeometry(0.195, 26, 20), M.suit, 0, 0.125, 0.095);
  belly.scale.set(1.18, 0.86, 0.98);
  belly.userData.base = belly.scale.clone();

  // bust
  for (const sx of [-1, 1]) {
    const b = add(torso, new THREE.SphereGeometry(0.112, 18, 14), M.suit, sx * 0.112, 0.372, 0.105);
    b.scale.set(1, 0.92, 0.9);
  }

  // shoulder caps
  for (const sx of [-1, 1]) {
    const d = add(torso, new THREE.SphereGeometry(0.098, 18, 14), M.suit, sx * 0.206, 0.448, 0);
    d.scale.set(1, 0.95, 0.95);
  }

  // ---- jumpsuit details
  // zipper follows the front profile
  {
    const pts = [];
    for (const [r, y] of prof.slice(1, 11)) pts.push(new THREE.Vector3(0, y, r * 0.82 + 0.004));
    const curve = new THREE.CatmullRomCurve3(pts);
    const zip = add(torso, new THREE.TubeGeometry(curve, 30, 0.0065, 5, false), M.suitDark);
    zip.castShadow = false;
  }
  // collar
  for (const sx of [-1, 1]) {
    const c = add(torso, new THREE.BoxGeometry(0.105, 0.022, 0.022), M.suitDark, sx * 0.042, 0.472, 0.128);
    c.rotation.z = sx * 0.62; c.rotation.x = -0.25;
  }
  // waist seam
  {
    const t = add(torso, new THREE.TorusGeometry(1, 0.0065, 4, 44), M.suitDark, 0, 0.225, 0);
    t.rotation.x = Math.PI / 2;
    t.scale.set(0.296, 0.243, 1);
    t.castShadow = false;
  }
  // stencil number on the back
  {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), new THREE.MeshStandardMaterial({
      map: stencilTex, transparent: true, roughness: 0.9, depthWrite: false, opacity: 0.85,
    }));
    p.position.set(0, 0.36, -0.216);
    p.rotation.y = Math.PI;
    torso.add(p);
  }
  // ID badge
  {
    const b = add(torso, new THREE.BoxGeometry(0.055, 0.075, 0.008), M.badge, -0.095, 0.372, 0.205);
    b.castShadow = false;
    b.rotation.z = -0.04;
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.038, 0.012), new THREE.MeshBasicMaterial({ color: 0x2c3a44 }));
    l.position.set(-0.095, 0.393, 0.2105); l.rotation.z = -0.04; torso.add(l);
  }

  // ---- neck
  const neck = add(torso, new THREE.CylinderGeometry(0.062, 0.068, 0.12, 14), M.skin, 0, 0.522, 0.012);
  neck.castShadow = false;
  const collarRing = add(torso, new THREE.TorusGeometry(0.077, 0.014, 6, 22), M.suitDark, 0, 0.488, 0.012);
  collarRing.rotation.x = Math.PI / 2;
  collarRing.castShadow = false;

  // ---- head
  const head = new THREE.Group();
  head.position.set(0, 0.565, 0.012);
  head.scale.setScalar(1.07);
  torso.add(head);

  const skull = add(head, new THREE.SphereGeometry(0.127, 32, 24), M.skin, 0, 0.055, 0);
  skull.scale.set(1.0, 1.06, 0.97);

  // cheeks + chin
  for (const sx of [-1, 1]) {
    const c = add(head, new THREE.SphereGeometry(0.052, 16, 12), M.skin, sx * 0.070, 0.020, 0.068);
    c.scale.set(1, 0.86, 0.9);
    c.castShadow = false;
  }
  const chin = add(head, new THREE.SphereGeometry(0.058, 16, 12), M.skin, 0, -0.055, 0.043);
  chin.scale.set(1.3, 0.6, 1.0);
  chin.castShadow = false;

  // ears
  for (const sx of [-1, 1]) {
    const e = add(head, new THREE.SphereGeometry(0.034, 10, 8), M.skin, sx * 0.128, 0.045, -0.002);
    e.scale.set(0.4, 0.8, 0.6);
  }

  // eyes
  const eyeL = add(head, new THREE.SphereGeometry(0.0205, 14, 10), M.eye, 0.046, 0.067, 0.108);
  eyeL.scale.set(1.4, 0.64, 0.5);
  eyeL.rotation.z = 0.10;
  const eyeR = add(head, new THREE.SphereGeometry(0.0205, 14, 10), M.eye, -0.046, 0.067, 0.108);
  eyeR.scale.set(1.4, 0.64, 0.5);
  eyeR.rotation.z = -0.10;
  eyeL.userData.baseY = eyeL.scale.y;
  eyeR.userData.baseY = eyeR.scale.y;

  // highlights
  for (const sx of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 6, 5), new THREE.MeshBasicMaterial({ color: 0xfff4e2 }));
    h.position.set(sx * 0.040, 0.073, 0.1215);
    head.add(h);
  }

  // eyeliner
  for (const sx of [-1, 1]) {
    const l = add(head, new THREE.BoxGeometry(0.058, 0.006, 0.010), M.brow, sx * 0.046, 0.079, 0.110);
    l.rotation.z = sx * 0.11; l.castShadow = false;
  }
  // brows
  for (const sx of [-1, 1]) {
    const b = add(head, new THREE.BoxGeometry(0.057, 0.0085, 0.011), M.brow, sx * 0.050, 0.099, 0.100);
    b.rotation.z = sx * 0.10; b.castShadow = false;
  }

  // nose
  const nose = add(head, new THREE.SphereGeometry(0.023, 12, 10), M.skin, 0, 0.040, 0.120);
  nose.scale.set(0.8, 1.0, 0.85);
  nose.castShadow = false;

  // lips
  const lips = add(head, new THREE.SphereGeometry(0.026, 14, 10), M.lip, 0, -0.010, 0.111);
  lips.scale.set(1.55, 0.52, 0.42);
  lips.castShadow = false;

  // hair
  const hairBack = add(head, new THREE.SphereGeometry(0.137, 28, 20), M.hair, 0, 0.062, -0.030);
  hairBack.scale.set(1.025, 1.02, 1.01);
  // fringe
  const f1 = add(head, new THREE.SphereGeometry(0.09, 16, 12), M.hair, -0.040, 0.147, 0.060);
  f1.scale.set(0.88, 0.30, 0.56); f1.rotation.z = -0.35;
  const f2 = add(head, new THREE.SphereGeometry(0.08, 16, 12), M.hair, 0.052, 0.141, 0.062);
  f2.scale.set(0.74, 0.28, 0.52); f2.rotation.z = 0.42;
  // loose strands
  for (const sx of [-1, 1]) {
    const pts = [
      new THREE.Vector3(sx * 0.102, 0.105, 0.066),
      new THREE.Vector3(sx * 0.128, 0.020, 0.052),
      new THREE.Vector3(sx * 0.121, -0.055, 0.030),
      new THREE.Vector3(sx * 0.104, -0.103, 0.018),
    ];
    const st = add(head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.0042, 4, false), M.hair);
    st.castShadow = false;
  }
  // earrings
  const gold = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.9, roughness: 0.32 });
  for (const sx of [-1, 1]) {
    const e = add(head, new THREE.TorusGeometry(0.0135, 0.0035, 4, 12), gold, sx * 0.130, 0.016, 0.008);
    e.rotation.y = Math.PI / 2;
    e.castShadow = false;
  }
  // side locks
  for (const sx of [-1, 1]) {
    const s = add(head, new THREE.SphereGeometry(0.075, 14, 12), M.hair, sx * 0.117, 0.010, 0.006);
    s.scale.set(0.34, 0.95, 0.62);
  }
  // bun
  const bun = add(head, new THREE.SphereGeometry(0.072, 18, 14), M.hair, 0, 0.075, -0.145);
  bun.scale.set(1, 0.92, 0.9);
  const tie = add(head, new THREE.TorusGeometry(0.036, 0.008, 5, 16), M.hairTie, 0, 0.058, -0.098);
  tie.castShadow = false;

  // ---- arms
  function makeArm(sx) {
    const sh = new THREE.Group();
    sh.position.set(sx * 0.218, 0.442, 0);
    sh.rotation.z = sx * 0.31;
    torso.add(sh);

    add(sh, new THREE.CylinderGeometry(0.098, 0.083, 0.30, 14), M.suit, 0, -0.15, 0);
    add(sh, new THREE.SphereGeometry(0.100, 14, 12), M.suit, 0, -0.005, 0).castShadow = false;
    const cuff = add(sh, new THREE.TorusGeometry(0.085, 0.011, 5, 18), M.suitDark, 0, -0.297, 0);
    cuff.rotation.x = Math.PI / 2; cuff.castShadow = false;

    const el = new THREE.Group();
    el.position.y = -0.30;
    sh.add(el);
    add(el, new THREE.SphereGeometry(0.077, 14, 12), M.suit, 0, 0.005, 0);
    add(el, new THREE.CylinderGeometry(0.070, 0.050, 0.29, 12), M.skin, 0, -0.145, 0);
    add(el, new THREE.CylinderGeometry(0.046, 0.050, 0.05, 10), M.skin, 0, -0.293, 0.004);
    const watch = add(el, new THREE.TorusGeometry(0.049, 0.011, 5, 16), M.hair, 0, -0.268, 0.004);
    watch.rotation.x = Math.PI / 2; watch.castShadow = false;
    const palm = add(el, new THREE.SphereGeometry(0.052, 14, 12), M.skin, 0, -0.335, 0.012);
    palm.scale.set(0.82, 1.25, 0.58);
    const thumb = add(el, new THREE.SphereGeometry(0.022, 8, 8), M.skin, -sx * 0.036, -0.322, 0.034);
    thumb.scale.set(0.8, 1.2, 0.8);
    return { sh, el };
  }
  const armL = makeArm(1);
  const armR = makeArm(-1);

  // ---- legs
  function makeLeg(sx) {
    const hip = new THREE.Group();
    hip.position.set(sx * 0.128, -0.015, 0);
    hips.add(hip);

    const thigh = add(hip, new THREE.CylinderGeometry(0.155, 0.108, 0.42, 14), M.suit, 0, -0.21, 0);
    add(hip, new THREE.SphereGeometry(0.150, 14, 12), M.suit, 0, -0.005, 0).scale.set(1, 0.9, 1);

    const knee = new THREE.Group();
    knee.position.y = -0.42;
    hip.add(knee);
    add(knee, new THREE.SphereGeometry(0.108, 14, 12), M.suit, 0, 0, 0);
    add(knee, new THREE.CylinderGeometry(0.100, 0.062, 0.36, 12), M.suit, 0, -0.18, 0);
    add(knee, new THREE.TorusGeometry(0.066, 0.010, 5, 16), M.suitDark, 0, -0.338, 0).rotation.x = Math.PI / 2;

    const foot = new THREE.Group();
    foot.position.y = -0.36;
    knee.add(foot);
    const shoe = add(foot, new THREE.SphereGeometry(0.09, 16, 12), M.shoe, 0, -0.008, 0.052);
    shoe.scale.set(1.12, 0.72, 1.95);
    const sole = add(foot, new THREE.BoxGeometry(0.194, 0.030, 0.345), M.sole, 0, -0.069, 0.052);
    sole.castShadow = false;
    foot.rotation.y = sx * 0.16;
    return { hip, knee, foot };
  }
  const legL = makeLeg(1);
  const legR = makeLeg(-1);

  return {
    root, body, hips, torso, head, belly, bun,
    armL: armL.sh, foreL: armL.el, armR: armR.sh, foreR: armR.el,
    thighL: legL.hip, thighR: legR.hip, kneeL: legL.knee, kneeR: legR.knee,
    footL: legL.foot, footR: legR.foot,
    eyeL, eyeR,
  };
}

const C = buildCharacter();
scene.add(C.root);

/* ---------------------------------- walk pose ------------------------------ */
function blinkAt(t) {
  let b = 0;
  for (const bt of [2.4, 7.3, 11.9, 16.2, 19.1]) {
    const d = t - bt;
    if (d > 0 && d < 0.20) b = Math.max(b, Math.sin((d / 0.20) * Math.PI));
  }
  return b;
}

function poseCharacter(t) {
  const ph = (t / T_CYCLE) * Math.PI * 2;
  const sw = Math.sin(ph);
  const cw = Math.cos(ph);
  const sw2 = Math.sin(ph * 2);

  const look = sstep(18.15, 18.95, t) * (1 - sstep(19.45, 19.92, t));

  // body mass
  C.body.position.x = 0.048 * sw;
  C.body.position.y = 0.006 * sw2;
  C.hips.position.y = 0.87 + 0.030 * (0.5 - 0.5 * Math.cos(ph * 2)) - 0.014;
  C.hips.rotation.z = 0.088 * sw;
  C.hips.rotation.y = 0.055 * sw;

  C.torso.rotation.x = 0.055 + 0.012 * sw2;
  C.torso.rotation.y = -0.075 * sw;
  C.torso.rotation.z = -0.050 * sw;

  C.head.rotation.y = 0.05 * sw - 0.34 * look;
  C.head.rotation.x = -0.015 - 0.02 * look;
  C.head.rotation.z = -0.02 * sw;

  // legs
  const amp = 0.44;
  C.thighL.rotation.x = -amp * sw;
  C.thighR.rotation.x = amp * sw;
  const kneeL = 0.13 + 0.92 * Math.pow(Math.max(0, cw), 1.25);
  const kneeR = 0.13 + 0.92 * Math.pow(Math.max(0, -cw), 1.25);
  C.kneeL.rotation.x = kneeL;
  C.kneeR.rotation.x = kneeR;
  C.footL.rotation.x = -0.52 * (C.thighL.rotation.x + kneeL) + 0.10;
  C.footR.rotation.x = -0.52 * (C.thighR.rotation.x + kneeR) + 0.10;

  // arms
  C.armL.rotation.x = 0.36 * sw;
  C.armR.rotation.x = -0.36 * sw;
  C.armL.rotation.z = 0.31 + 0.018 * sw2;
  C.armR.rotation.z = -0.31 - 0.018 * sw2;
  C.foreL.rotation.x = -0.34 - 0.14 * Math.max(0, sw);
  C.foreR.rotation.x = -0.34 - 0.14 * Math.max(0, -sw);

  // mass in motion
  const j = Math.sin(ph * 2 + 0.8);
  C.belly.scale.set(1.18 * (1 + 0.020 * j), 0.86 * (1 + 0.028 * j), 0.98 * (1 + 0.022 * j));
  C.belly.position.y = 0.125 + 0.006 * j;
  C.bun.position.y = 0.075 + 0.007 * Math.sin(ph * 2 + 1.3);
  C.bun.position.z = -0.145 + 0.005 * Math.sin(ph * 2 + 2.0);

  // blink
  const bl = blinkAt(t);
  C.eyeL.scale.y = C.eyeL.userData.baseY * (1 - 0.92 * bl);
  C.eyeR.scale.y = C.eyeR.userData.baseY * (1 - 0.92 * bl);
}

/* ---------------------------------- camera shots --------------------------- */
const SHOTS = [
  { t0: 0.0, t1: 4.0, label: '01 · ESTABLISH', fov: 36, at(u, cx, cx0) {
      return { p: [cx - 3.6 - 0.65 * u, 1.55 + 0.10 * u, 3.25], l: [cx + 1.45, 1.02, -1.6], sh: 0.030 };
  }},
  { t0: 4.0, t1: 8.4, label: '02 · APPROACH', fov: 34, at(u, cx, cx0) {
      return { p: [cx + 2.72 + 0.34 * u, 1.19 + 0.08 * u, 3.85 - 0.55 * u], l: [cx + 0.03, 1.03, 0], sh: 0.026 };
  }},
  { t0: 8.4, t1: 12.8, label: '03 · PROFILE', fov: 38, at(u, cx, cx0) {
      return { p: [cx - 0.30 + 0.65 * u, 1.05 + 0.05 * u, 5.55 - 0.45 * u], l: [cx + 0.08, 0.99, -7.0], sh: 0.024 };
  }},
  { t0: 12.8, t1: 16.8, label: '04 · THE CAMP', fov: 42, at(u, cx, cx0) {
      const e = u * u * (3 - 2 * u);
      return { p: [cx0 - 7.5 + 4.5 * e, 2.1 + 9.4 * e, 12.5 + 9.5 * e], l: [cx0 + 1.5, 1.2 - 0.4 * e, -9 - 7 * e], sh: 0.014 };
  }},
  { t0: 16.8, t1: 20.0, label: '05 · CLOSE', fov: 15, at(u, cx, cx0) {
      return { p: [cx0 + 10.2, 1.36, 2.40], l: [cx + 0.10, 1.24, 0], sh: 0.018 };
  }},
];

function shotAt(t) {
  for (let i = 0; i < SHOTS.length; i++) {
    const s = SHOTS[i];
    if (t >= s.t0 && t < s.t1) return { s, i, u: (t - s.t0) / (s.t1 - s.t0), cx: X0 + SPEED * t, cx0: X0 + SPEED * s.t0 };
  }
  const s = SHOTS[SHOTS.length - 1];
  return { s, i: SHOTS.length - 1, u: 1, cx: X0 + SPEED * t, cx0: X0 + SPEED * s.t0 };
}

function applyCamera(t) {
  const { s, u, cx, cx0 } = shotAt(t);
  const c = s.at(u, cx, cx0);
  const sh = c.sh;
  const p = c.p.slice();
  p[0] += (Math.sin(t * 1.70 + 1.1) * 0.6 + Math.sin(t * 4.30 + 2.7) * 0.4) * sh;
  p[1] += (Math.sin(t * 2.30 + 4.2) * 0.55 + Math.sin(t * 5.10 + 0.6) * 0.45) * sh;
  p[2] += (Math.sin(t * 1.30 + 2.4) * 0.6 + Math.sin(t * 3.70 + 1.9) * 0.4) * sh;
  camera.position.set(p[0], p[1], p[2]);
  camera.fov = s.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(c.l[0], c.l[1], c.l[2]);
  return s.label;
}

/* ---------------------------------- HUD ------------------------------------ */
const elTC = document.getElementById('tc');
const elShot = document.getElementById('shot');
const elBar = document.getElementById('barfill');
const elTitle = document.getElementById('title');
const elLoad = document.getElementById('load');
const elTicks = document.getElementById('ticks');
SHOTS.forEach((s) => {
  const b = document.createElement('b');
  b.style.left = (s.t0 / DUR * 100) + '%';
  elTicks.appendChild(b);
});

function pad(n) { return String(n).padStart(2, '0'); }
function updateHUD(t, label) {
  const sec = Math.floor(t);
  const fr = Math.floor((t - sec) * 24);
  elTC.textContent = '00:' + pad(sec) + ':' + pad(fr);
  elShot.textContent = label;
  elBar.style.width = (t / DUR * 100).toFixed(2) + '%';
  const vis = 1 - sstep(2.9, 3.9, t);
  elTitle.style.opacity = vis.toFixed(3);
  elTitle.style.transform = 'translateY(' + (-6 * (1 - vis)).toFixed(2) + 'px)';
}

/* ---------------------------------- scene animation ------------------------- */
const beaconMats = [];
scene.traverse((o) => { if (o.userData && o.userData.beacon) beaconMats.push(o); });

function animateWorld(t) {
  skyUniforms.uTime.value = t;
  waterUniforms.uTime.value = t;

  // sun follows the walker so shadows stay crisp
  sun.position.set(X0 + SPEED * t + SUN_DIR.x * 55, SUN_DIR.y * 55, SUN_DIR.z * 55);
  sun.target.position.set(X0 + SPEED * t, 0, 0);
  sun.target.updateMatrixWorld();

  // searchlights
  for (const s of searchRigs) {
    s.rig.rotation.y = s.base + Math.sin(t * s.speed + s.phase) * s.amp + 0.10;
    s.rig.rotation.x = -0.30 + Math.sin(t * s.speed * 0.7 + s.phase) * 0.05;
  }

  // palm sway
  for (const p of palms) {
    p.rotation.z = Math.sin(t * 0.7 + p.userData.phase) * p.userData.sway;
    p.rotation.x = Math.cos(t * 0.53 + p.userData.phase * 1.3) * p.userData.sway * 0.7;
  }

  // birds
  for (const b of birds) {
    const d = b.userData;
    const a = t * d.sp + d.phase;
    b.position.set(d.cx + Math.cos(a) * d.r, d.h + Math.sin(t * 0.5 + d.phase) * 0.8, d.cz + Math.sin(a) * d.r * 0.55);
    b.rotation.y = -a + Math.PI / 2;
    const f = Math.sin(t * 8.5 + d.phase) * 0.5 + 0.5;
    d.wl.rotation.z = 0.15 + f * 0.55;
    d.wr.rotation.z = -0.15 - f * 0.55;
  }

  // boat
  boat.position.y = -0.9 + Math.sin(t * 0.42) * 0.07;
  boat.rotation.z = Math.sin(t * 0.31) * 0.012;
  boat.rotation.x = Math.cos(t * 0.27) * 0.010;

  // beacon pulse
  const pulse = 0.4 + 0.6 * Math.pow(Math.max(0, Math.sin(t * 1.1)), 6);
  for (const b of beaconMats) b.material.emissiveIntensity = 0.5 + pulse * 5;

  // dust
  const arr = dust.pts.geometry.attributes.position.array;
  for (let i = 0; i < dust.N; i++) {
    const [x, y, z, ph] = dust.base[i];
    arr[i * 3] = x + Math.sin(t * 0.22 + ph) * 0.9;
    arr[i * 3 + 1] = y + Math.sin(t * 0.37 + ph * 1.7) * 0.45;
    arr[i * 3 + 2] = z + Math.cos(t * 0.19 + ph) * 0.7;
  }
  dust.pts.geometry.attributes.position.needsUpdate = true;
}

/* ---------------------------------- composer ------------------------------- */
let composer = null;
try {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.52, 0.72, 0.78);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
} catch (e) {
  console.warn('composer unavailable, falling back', e);
  composer = null;
}

/* ---------------------------------- main loop ------------------------------ */
let time = 0;
let playing = true;
let last = performance.now();
let firstFrame = true;

function renderAt(t) {
  const cx = X0 + SPEED * t;
  C.root.position.set(cx, groundHeight(cx, 0) + 0.021, 0);
  poseCharacter(t);
  const label = applyCamera(t);
  animateWorld(t);
  if (composer) composer.render(); else renderer.render(scene, camera);
  updateHUD(t, label);
  if (firstFrame) {
    firstFrame = false;
    elLoad.classList.add('gone');
    window.__ready = true;
  }
}

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (playing) {
    time = (time + dt) % DUR;
    renderAt(time);
  }
}
requestAnimationFrame(tick);

/* ---------------------------------- resize + input -------------------------- */
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  if (composer) composer.setSize(w, h);
}
window.addEventListener('resize', resize);

const hint = document.getElementById('hint');
canvas.addEventListener('click', () => { playing = !playing; });
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') { e.preventDefault(); playing = !playing; }
  if (e.key === 'r' || e.key === 'R') { time = 0; playing = true; last = performance.now(); }
  if (e.key === 'f' || e.key === 'F') {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {});
  }
  if (e.key === 'h' || e.key === 'H') hint.classList.toggle('on');
});

/* ---------------------------------- debug hooks ----------------------------- */
window.__ready = false;
window.__scrub = (t) => { playing = false; time = ((t % DUR) + DUR) % DUR; renderAt(time); };
window.__play = () => { playing = true; last = performance.now(); };
window.__pause = () => { playing = false; };
window.__state = () => ({ t: time, playing, cx: C.root.position.x, calls: renderer.info.render.calls });
window.__cam = (az, dist, hgt, t, lookY = 0.95) => {
  playing = false; time = t;
  const cx = X0 + SPEED * t;
  C.root.position.set(cx, groundHeight(cx, 0) + 0.021, 0);
  poseCharacter(t); animateWorld(t);
  camera.position.set(cx + Math.cos(az) * dist, hgt, Math.sin(az) * dist);
  camera.fov = 26; camera.updateProjectionMatrix();
  camera.lookAt(cx, lookY, 0);
  updateHUD(t, 'DEBUG');
  if (composer) composer.render(); else renderer.render(scene, camera);
};
window.__DUR = DUR;
