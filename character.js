/* =========================================================================
   character.js — shared procedural character
   Heavy-set East Asian woman, orange jumpsuit. Built from primitives on a
   joint-pivot hierarchy. No external models or textures.
   ========================================================================= */

import * as THREE from 'three';

function makeTex(w, h, draw, { srgb = true, repeat = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}

/* soft fabric folds for the jumpsuit bump */
const foldTex = makeTex(512, 512, (g, w, h) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  g.filter = 'blur(5px)';
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * w, y = Math.random() * h;
    const R = (a, b) => a + Math.random() * (b - a);
    g.strokeStyle = Math.random() < 0.5 ? 'rgba(40,40,40,0.3)' : 'rgba(220,220,220,0.22)';
    g.lineWidth = 3 + Math.random() * 14;
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x + R(-70, 70), y + R(40, 120), x + R(-90, 90), y + R(120, 240), x + R(-60, 60), y + R(240, 330));
    g.stroke();
  }
  g.filter = 'none';
}, { srgb: false });

/* stencilled inmate number */
const stencilTex = makeTex(256, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(238,234,222,0.9)';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 150px "Courier New", monospace';
  g.fillText('082', w / 2, h / 2 + 8);
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 120; i++) g.fillRect(Math.random() * w, Math.random() * h, Math.random() * 20, Math.random() * 2);
}, { repeat: false });

export const CM = {
  suit:     new THREE.MeshStandardMaterial({ color: 0xc9541f, roughness: 0.82, metalness: 0.02,
                                             bumpMap: foldTex, bumpScale: 0.0045 }),
  suitDark: new THREE.MeshStandardMaterial({ color: 0x9c3d13, roughness: 0.85 }),
  skin:     new THREE.MeshStandardMaterial({ color: 0xc4916b, roughness: 0.64, metalness: 0 }),
  hair:     new THREE.MeshStandardMaterial({ color: 0x171110, roughness: 0.42, metalness: 0.05 }),
  shoe:     new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.55 }),
  sole:     new THREE.MeshStandardMaterial({ color: 0x2a2a2c, roughness: 0.9 }),
  eye:      new THREE.MeshStandardMaterial({ color: 0x241a14, roughness: 0.25 }),
  brow:     new THREE.MeshStandardMaterial({ color: 0x1a1210, roughness: 0.7 }),
  lip:      new THREE.MeshStandardMaterial({ color: 0x6f3d36, roughness: 0.55 }),
  hairTie:  new THREE.MeshStandardMaterial({ color: 0x2a2220, roughness: 0.6 }),
  badge:    new THREE.MeshStandardMaterial({ color: 0xe4dfd0, roughness: 0.7 }),
  gold:     new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.9, roughness: 0.32 }),
};

export function buildCharacter() {
  const root = new THREE.Group();   // caller sets rotation.y; model faces +Z

  const body = new THREE.Group();
  root.add(body);

  const hips = new THREE.Group();
  hips.position.y = 0.87;
  body.add(hips);

  const torso = new THREE.Group();
  hips.add(torso);

  function add(parent, geo, mat, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  }

  // ---- pelvis
  const pelvis = add(hips, new THREE.SphereGeometry(0.25, 26, 18), CM.suit, 0, -0.020, 0);
  pelvis.scale.set(1.22, 0.68, 1.00);
  for (const sx of [-1, 1]) {
    const glute = add(hips, new THREE.SphereGeometry(0.155, 18, 14), CM.suit, sx * 0.128, -0.075, -0.135);
    glute.scale.set(1.05, 0.95, 1.0);
  }

  // ---- torso (lathe)
  const prof = [
    [0.001, 0.000], [0.235, 0.010], [0.285, 0.055], [0.300, 0.115],
    [0.305, 0.175], [0.292, 0.235], [0.268, 0.290], [0.258, 0.345],
    [0.258, 0.390], [0.236, 0.430], [0.196, 0.465], [0.140, 0.492],
    [0.070, 0.506],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const torsoMesh = add(torso, new THREE.LatheGeometry(prof, 40), CM.suit);
  torsoMesh.scale.set(1, 1, 0.82);

  const belly = add(torso, new THREE.SphereGeometry(0.195, 26, 20), CM.suit, 0, 0.125, 0.095);
  belly.scale.set(1.18, 0.86, 0.98);
  belly.userData.base = belly.scale.clone();

  for (const sx of [-1, 1]) {
    const b = add(torso, new THREE.SphereGeometry(0.112, 18, 14), CM.suit, sx * 0.112, 0.372, 0.105);
    b.scale.set(1, 0.92, 0.9);
  }
  for (const sx of [-1, 1]) {
    const d = add(torso, new THREE.SphereGeometry(0.098, 18, 14), CM.suit, sx * 0.206, 0.448, 0);
    d.scale.set(1, 0.95, 0.95);
  }

  // ---- jumpsuit details
  {
    const pts = [];
    for (const [r, y] of prof.slice(1, 11)) pts.push(new THREE.Vector3(0, y, r * 0.82 + 0.004));
    const zip = add(torso, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.0065, 5, false), CM.suitDark);
    zip.castShadow = false;
  }
  for (const sx of [-1, 1]) {
    const c = add(torso, new THREE.BoxGeometry(0.105, 0.022, 0.022), CM.suitDark, sx * 0.042, 0.472, 0.128);
    c.rotation.z = sx * 0.62; c.rotation.x = -0.25;
  }
  {
    const t = add(torso, new THREE.TorusGeometry(1, 0.0065, 4, 44), CM.suitDark, 0, 0.225, 0);
    t.rotation.x = Math.PI / 2;
    t.scale.set(0.296, 0.243, 1);
    t.castShadow = false;
  }
  {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), new THREE.MeshStandardMaterial({
      map: stencilTex, transparent: true, roughness: 0.9, depthWrite: false, opacity: 0.85,
    }));
    p.position.set(0, 0.36, -0.216);
    p.rotation.y = Math.PI;
    torso.add(p);
  }
  {
    const b = add(torso, new THREE.BoxGeometry(0.055, 0.075, 0.008), CM.badge, -0.095, 0.372, 0.205);
    b.castShadow = false; b.rotation.z = -0.04;
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.038, 0.012), new THREE.MeshBasicMaterial({ color: 0x2c3a44 }));
    l.position.set(-0.095, 0.393, 0.2105); l.rotation.z = -0.04; torso.add(l);
  }

  // ---- neck
  const neck = add(torso, new THREE.CylinderGeometry(0.062, 0.068, 0.128, 14), CM.skin, 0, 0.524, 0.012);
  neck.castShadow = false;
  const collarRing = add(torso, new THREE.TorusGeometry(0.077, 0.014, 6, 22), CM.suitDark, 0, 0.488, 0.012);
  collarRing.rotation.x = Math.PI / 2;
  collarRing.castShadow = false;

  // ---- head
  const head = new THREE.Group();
  head.position.set(0, 0.572, 0.012);
  head.scale.setScalar(1.11);
  torso.add(head);

  const skull = add(head, new THREE.SphereGeometry(0.127, 32, 24), CM.skin, 0, 0.055, 0);
  skull.scale.set(1.0, 1.06, 0.97);

  for (const sx of [-1, 1]) {
    const c = add(head, new THREE.SphereGeometry(0.040, 16, 12), CM.skin, sx * 0.062, 0.016, 0.056);
    c.scale.set(1, 0.86, 0.9);
    c.castShadow = false;
  }
  const chin = add(head, new THREE.SphereGeometry(0.058, 16, 12), CM.skin, 0, -0.055, 0.043);
  chin.scale.set(1.3, 0.6, 1.0);
  chin.castShadow = false;

  for (const sx of [-1, 1]) {
    const e = add(head, new THREE.SphereGeometry(0.034, 10, 8), CM.skin, sx * 0.128, 0.045, -0.002);
    e.scale.set(0.4, 0.8, 0.6);
  }

  // eyes — almond, slight lift at the outer corner
  const eyeL = add(head, new THREE.SphereGeometry(0.0205, 14, 10), CM.eye, 0.046, 0.067, 0.108);
  eyeL.scale.set(1.32, 0.54, 0.5);
  eyeL.rotation.z = 0.09;
  const eyeR = add(head, new THREE.SphereGeometry(0.0205, 14, 10), CM.eye, -0.046, 0.067, 0.108);
  eyeR.scale.set(1.32, 0.54, 0.5);
  eyeR.rotation.z = -0.09;
  eyeL.userData.baseY = eyeL.scale.y;
  eyeR.userData.baseY = eyeR.scale.y;

  // epicanthic fold at the inner corners
  for (const sx of [-1, 1]) {
    const f = add(head, new THREE.SphereGeometry(0.016, 12, 10), CM.skin, sx * 0.021, 0.0665, 0.1125);
    f.scale.set(1.25, 0.5, 0.32);
    f.castShadow = false;
  }

  for (const sx of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 6, 5), new THREE.MeshBasicMaterial({ color: 0xfff4e2 }));
    h.position.set(sx * 0.038, 0.0715, 0.1195);
    head.add(h);
  }

  for (const sx of [-1, 1]) {
    const l = add(head, new THREE.BoxGeometry(0.050, 0.004, 0.008), CM.brow, sx * 0.046, 0.0775, 0.110);
    l.rotation.z = sx * 0.11; l.castShadow = false;
  }
  for (const sx of [-1, 1]) {
    const b = add(head, new THREE.BoxGeometry(0.050, 0.006, 0.009), CM.brow, sx * 0.050, 0.103, 0.100);
    b.rotation.z = sx * 0.10; b.castShadow = false;
  }

  const nose = add(head, new THREE.SphereGeometry(0.021, 12, 10), CM.skin, 0, 0.038, 0.119);
  nose.scale.set(0.78, 0.95, 0.82);
  nose.castShadow = false;

  const lips = add(head, new THREE.SphereGeometry(0.026, 14, 10), CM.lip, 0, -0.010, 0.106);
  lips.scale.set(1.55, 0.48, 0.32);
  lips.castShadow = false;

  // hair
  const hairBack = add(head, new THREE.SphereGeometry(0.137, 28, 20), CM.hair, 0, 0.062, -0.030);
  hairBack.scale.set(1.04, 1.05, 1.02);
  const f1 = add(head, new THREE.SphereGeometry(0.09, 16, 12), CM.hair, -0.040, 0.147, 0.060);
  f1.scale.set(0.88, 0.30, 0.56); f1.rotation.z = -0.35;
  const f2 = add(head, new THREE.SphereGeometry(0.08, 16, 12), CM.hair, 0.052, 0.141, 0.062);
  f2.scale.set(0.74, 0.28, 0.52); f2.rotation.z = 0.42;
  for (const sx of [-1, 1]) {
    const pts = [
      new THREE.Vector3(sx * 0.102, 0.105, 0.066),
      new THREE.Vector3(sx * 0.128, 0.020, 0.052),
      new THREE.Vector3(sx * 0.121, -0.055, 0.030),
      new THREE.Vector3(sx * 0.104, -0.103, 0.018),
    ];
    const st = add(head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.0042, 4, false), CM.hair);
    st.castShadow = false;
  }
  for (const sx of [-1, 1]) {
    const e = add(head, new THREE.TorusGeometry(0.0135, 0.0035, 4, 12), CM.gold, sx * 0.130, 0.016, 0.008);
    e.rotation.y = Math.PI / 2;
    e.castShadow = false;
  }
  for (const sx of [-1, 1]) {
    const s = add(head, new THREE.SphereGeometry(0.075, 14, 12), CM.hair, sx * 0.117, 0.010, 0.006);
    s.scale.set(0.34, 0.95, 0.62);
  }
  const bun = add(head, new THREE.SphereGeometry(0.072, 18, 14), CM.hair, 0, 0.075, -0.148);
  bun.scale.set(1, 0.92, 0.9);
  const tie = add(head, new THREE.TorusGeometry(0.036, 0.008, 5, 16), CM.hairTie, 0, 0.058, -0.098);
  tie.castShadow = false;

  // ---- arms
  function makeArm(sx) {
    const sh = new THREE.Group();
    sh.position.set(sx * 0.218, 0.442, 0);
    sh.rotation.z = sx * 0.31;
    torso.add(sh);

    add(sh, new THREE.CylinderGeometry(0.098, 0.083, 0.30, 14), CM.suit, 0, -0.15, 0);
    add(sh, new THREE.SphereGeometry(0.100, 14, 12), CM.suit, 0, -0.005, 0).castShadow = false;
    const cuff = add(sh, new THREE.TorusGeometry(0.085, 0.011, 5, 18), CM.suitDark, 0, -0.297, 0);
    cuff.rotation.x = Math.PI / 2; cuff.castShadow = false;

    const el = new THREE.Group();
    el.position.y = -0.30;
    sh.add(el);
    add(el, new THREE.SphereGeometry(0.077, 14, 12), CM.suit, 0, 0.005, 0);
    add(el, new THREE.CylinderGeometry(0.070, 0.050, 0.29, 12), CM.skin, 0, -0.145, 0);
    add(el, new THREE.CylinderGeometry(0.046, 0.050, 0.05, 10), CM.skin, 0, -0.293, 0.004);
    const palm = add(el, new THREE.SphereGeometry(0.052, 14, 12), CM.skin, 0, -0.335, 0.012);
    palm.scale.set(0.82, 1.25, 0.58);
    const thumb = add(el, new THREE.SphereGeometry(0.022, 8, 8), CM.skin, -sx * 0.036, -0.322, 0.034);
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

    add(hip, new THREE.CylinderGeometry(0.155, 0.108, 0.42, 14), CM.suit, 0, -0.21, 0);
    add(hip, new THREE.SphereGeometry(0.150, 14, 12), CM.suit, 0, -0.005, 0).scale.set(1, 0.9, 1);

    const knee = new THREE.Group();
    knee.position.y = -0.42;
    hip.add(knee);
    add(knee, new THREE.SphereGeometry(0.108, 14, 12), CM.suit, 0, 0, 0);
    add(knee, new THREE.CylinderGeometry(0.100, 0.062, 0.36, 12), CM.suit, 0, -0.18, 0);
    add(knee, new THREE.TorusGeometry(0.066, 0.010, 5, 16), CM.suitDark, 0, -0.338, 0).rotation.x = Math.PI / 2;

    const foot = new THREE.Group();
    foot.position.y = -0.36;
    knee.add(foot);
    const shoe = add(foot, new THREE.SphereGeometry(0.09, 16, 12), CM.shoe, 0, -0.008, 0.052);
    shoe.scale.set(1.12, 0.72, 1.95);
    const sole = add(foot, new THREE.BoxGeometry(0.194, 0.030, 0.345), CM.sole, 0, -0.069, 0.052);
    sole.castShadow = false;
    foot.rotation.y = sx * 0.16;
    return { hip, knee, foot };
  }
  const legL = makeLeg(1);
  const legR = makeLeg(-1);

  return {
    root, body, hips, torso, head, belly, bun, neck,
    armL: armL.sh, foreL: armL.el, armR: armR.sh, foreR: armR.el,
    thighL: legL.hip, thighR: legR.hip, kneeL: legL.knee, kneeR: legR.knee,
    footL: legL.foot, footR: legR.foot,
    eyeL, eyeR,
  };
}
