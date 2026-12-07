import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mat } from '../../engine/envHQ';

// Hero props for Milk. Origin = item centre (armload: bottom centre). Sized for a 1.5 m bean; mitts ~0.14 m.
// Every item: bevelled body, >= 4 parts, >= 2 materials, a secondary detail (label, icon, seal, barcode).

export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d')!;
  c.direction = 'rtl';
  draw(c);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const sh = (m: THREE.Mesh) => {
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

function label(text: string, bg: string, fg: string, px = 150, w = 512, h = 256) {
  return canvasTex(w, h, (c) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.fillStyle = fg;
    c.font = `900 ${px}px Cairo`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, w / 2, h / 2);
  });
}

// plane 8 mm in front of a face; face normal +z in local space
function facePlane(g: THREE.Group, w: number, h: number, tex: THREE.Texture, z: number, rotY = 0) {
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, transparent: true, alphaTest: 0.02 });
  const p = sh(new THREE.Mesh(new THREE.PlaneGeometry(w, h), m));
  p.position.set(0, 0, z);
  p.rotation.y = rotY;
  g.add(p);
  return p;
}

export function chipsBag(): THREE.Group {
  const g = new THREE.Group();
  const d = 0.09;
  const bagM = mat('#f2b233', 'painted', 0.45);
  const body = sh(new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.32, d, 5, 0.035), bagM));
  g.add(body);
  // crimped top and bottom seals
  const sealM = mat('#d9441f', 'painted', 0.5);
  for (const y of [0.165, -0.165]) {
    const s = sh(new THREE.Mesh(new RoundedBoxGeometry(0.27, 0.025, d + 0.012, 3, 0.01), sealM));
    s.position.y = y;
    g.add(s);
  }
  // label and icon on front
  facePlane(g, 0.2, 0.08, label('شيبسي', '#d9441f', '#fff6d6', 96, 512, 160), d / 2 + 0.008);
  // potato-chip icon
  const chipM = mat('#f7d77a', 'ceramic', 0.4);
  const chip = sh(new THREE.Mesh(new THREE.CircleGeometry(0.05, 14, 0, Math.PI * 1.4), chipM));
  chip.position.set(0, -0.06, d / 2 + 0.008);
  chip.rotation.z = 0.6;
  g.add(chip);
  // barcode strip
  const bcM = mat('#1a1a1a', 'painted', 0.6);
  const bc = sh(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.002), bcM));
  bc.position.set(0.07, -0.13, d / 2 + 0.009);
  g.add(bc);
  return g;
}

export function biscuitBox(): THREE.Group {
  const g = new THREE.Group();
  const d = 0.07;
  const boxM = mat('#2f6fc2', 'painted', 0.5);
  g.add(sh(new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.18, d, 5, 0.018), boxM)));
  facePlane(g, 0.2, 0.07, label('بسكوت', '#2f6fc2', '#ffffff', 96, 512, 160), d / 2 + 0.008);
  // round biscuit icons
  const bisM = mat('#e0a85a', 'ceramic', 0.5);
  for (const x of [-0.07, 0.0, 0.07]) {
    const b = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 16), bisM));
    b.rotation.x = Math.PI / 2;
    b.position.set(x, -0.045, d / 2 + 0.008);
    g.add(b);
  }
  // tear strip across the top
  const tearM = mat('#f4efe4', 'painted', 0.6);
  const tear = sh(new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.012, d + 0.004, 2, 0.004), tearM));
  tear.position.y = 0.075;
  g.add(tear);
  return g;
}

export function milkCarton(): THREE.Group {
  const g = new THREE.Group();
  const w = 0.09;
  const bodyH = 0.19;
  const cartonM = mat('#f7f5ef', 'painted', 0.55);
  const body = sh(new THREE.Mesh(new RoundedBoxGeometry(w, bodyH, w, 4, 0.008), cartonM));
  body.position.y = bodyH / 2;
  g.add(body);
  // gable roof: two sloped planes meeting at a ridge
  const roofM = mat('#eceae2', 'painted', 0.6);
  const roofH = 0.05;
  for (const s of [1, -1]) {
    const r = sh(new THREE.Mesh(new RoundedBoxGeometry(w, 0.012, w * 0.75, 2, 0.004), roofM));
    r.position.set(0, bodyH + roofH * 0.5, s * w * 0.18);
    r.rotation.x = s * 0.6;
    g.add(r);
  }
  // top fin
  const fin = sh(new THREE.Mesh(new RoundedBoxGeometry(0.006, 0.02, w * 0.5, 1, 0.002), mat('#d8d4c8', 'painted', 0.5)));
  fin.position.y = bodyH + roofH + 0.002;
  g.add(fin);
  // screw cap
  const cap = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.02, 14), mat('#1f5fb0', 'painted', 0.4)));
  cap.position.y = bodyH + roofH + 0.012;
  g.add(cap);
  // blue band and label
  const bandM = mat('#1f5fb0', 'painted', 0.5);
  const band = sh(new THREE.Mesh(new RoundedBoxGeometry(w + 0.002, 0.03, w + 0.002, 2, 0.003), bandM));
  band.position.y = 0.035;
  g.add(band);
  const labelFront = facePlane(g, 0.07, 0.07, label('لبن', '#ffffff', '#1f5fb0', 120, 256, 256), w / 2 + 0.008);
  labelFront.position.y = bodyH * 0.5;
  const labelBack = facePlane(g, 0.07, 0.07, label('لبن', '#ffffff', '#1f5fb0', 120, 256, 256), -w / 2 - 0.008, Math.PI);
  labelBack.position.y = bodyH * 0.5;
  // drop-shadow-safe offsets: centre the carton on its origin
  body.position.y = bodyH / 2 - 0.0; // keep carton body centred around y 0.095 below
  g.position.y = 0;
  g.children.forEach((c) => (c.position.y -= (bodyH + roofH + 0.02) / 2));
  return g;
}

export function juiceBottle(): THREE.Group {
  const g = new THREE.Group();
  const glassM = mat('#ff8a1f', 'ceramic', 0.25);
  const body = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.17, 20), glassM));
  g.add(body);
  const neck = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.035, 0.04, 16), glassM));
  neck.position.y = 0.105;
  g.add(neck);
  const cap = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 14), mat('#2a9d4a', 'painted', 0.4)));
  cap.position.y = 0.14;
  g.add(cap);
  const lab = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.0445, 0.0445, 0.07, 20, 1, true, 0, Math.PI * 1.1), new THREE.MeshStandardMaterial({ map: label('عصير', '#ffe066', '#c94a12', 80, 256, 128), roughness: 0.5 })));
  lab.position.y = 0;
  g.add(lab);
  return g;
}

export function candyBar(): THREE.Group {
  const g = new THREE.Group();
  const wrapM = mat('#c2185b', 'painted', 0.45);
  g.add(sh(new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.2, 0.025, 4, 0.008), wrapM)));
  const foil = sh(new THREE.Mesh(new RoundedBoxGeometry(0.104, 0.07, 0.022, 3, 0.006), mat('#d8d8d8', 'ceramic', 0.3, 0.6)));
  foil.position.y = 0.06;
  g.add(foil);
  facePlane(g, 0.08, 0.04, label('شوكولا', '#ffd23f', '#c2185b', 60, 256, 128), 0.0125 + 0.008);
  for (const y of [0.1, -0.1]) {
    const crimp = sh(new THREE.Mesh(new RoundedBoxGeometry(0.102, 0.01, 0.027, 2, 0.003), mat('#8a0f3c', 'painted', 0.5)));
    crimp.position.y = y;
    g.add(crimp);
  }
  return g;
}

export function sticker5(): THREE.Group {
  const g = new THREE.Group();
  const r = 0.08;
  const disc = sh(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.005, 36), mat('#e0281e', 'painted', 0.4)));
  disc.rotation.x = Math.PI / 2;
  g.add(disc);
  const rim = sh(new THREE.Mesh(new THREE.TorusGeometry(r - 0.006, 0.004, 8, 36), mat('#ffffff', 'painted', 0.4)));
  rim.position.z = 0.0028;
  g.add(rim);
  facePlane(g, r * 1.5, r * 1.5, canvasTex(256, 256, (c) => {
    c.clearRect(0, 0, 256, 256);
    c.fillStyle = '#ffffff';
    c.font = '900 200px Cairo';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('5', 128, 136);
  }), 0.0025 + 0.008);
  return g;
}

// stacking helper: place item at (x, y, z) with a yaw/tilt, then pack into the group
function put(g: THREE.Group, o: THREE.Object3D, x: number, y: number, z: number, ry = 0, rz = 0) {
  o.position.set(x, y, z);
  o.rotation.set(0, ry, rz);
  g.add(o);
}

/** carried load against the chest: origin bottom centre, volume ~0.55 m wide x 0.5 m tall, faces +z */
export function armload(n: number): THREE.Group {
  const g = new THREE.Group();
  const k = Math.max(0, Math.min(5, Math.round(n)));
  if (k >= 1) put(g, chipsBag(), -0.1, 0.22, 0.0, -0.12, 0.05);
  if (k >= 2) put(g, biscuitBox(), 0.1, 0.2, 0.02, 0.1, -0.04);
  if (k >= 3) put(g, juiceBottle(), -0.02, 0.12, 0.06, 0.0, 0.0);
  if (k >= 4) put(g, candyBar(), 0.17, 0.36, 0.04, 0.2, 0.12);
  if (k >= 5) put(g, chipsBag(), 0.0, 0.42, -0.03, 0.25, -0.2);
  return g;
}

export { milkCarton as default };

/** round 18: a milk crate the driver carries off the truck (shot 16). Origin = bottom centre. Blue plastic crate with a
 *  lighter rim, hand slots, a white label strip and four gable-top cartons inside. */
export function milkCrate(): THREE.Group {
  const g = new THREE.Group();
  const body = mat('#2f78d0', 'ceramic', 0.6);
  const rim = mat('#5a9be6', 'ceramic', 0.6);
  const slot = mat('#163c6e', 'ceramic', 0.7);
  const white = mat('#ffffff', 'painted', 0.5);
  const cap = mat('#1f6fd1', 'painted', 0.5);
  g.add(sh(new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.22, 0.32, 3, 0.025), body)).translateY(0.11));
  g.add(sh(new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.035, 0.34, 3, 0.012), rim)).translateY(0.225));
  for (const sx of [-1, 1]) {
    const s = sh(new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.04, 0.12, 2, 0.01), slot));
    s.position.set(sx * 0.232, 0.17, 0);
    g.add(s);
  }
  const strip = sh(new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.05, 0.03, 2, 0.01), white));
  strip.position.set(0, 0.11, 0.155);
  g.add(strip);
  for (let i = 0; i < 4; i++) {
    const cx = -0.11 + (i % 2) * 0.22, cz = -0.07 + Math.floor(i / 2) * 0.14;
    const c = sh(new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.16, 0.1, 2, 0.01), white));
    c.position.set(cx, 0.23 + 0.08 - 0.04, cz);
    g.add(c);
    const top = sh(new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.03, 0.1, 2, 0.008), cap));
    top.position.set(cx, 0.23 + 0.16 - 0.04 + 0.023, cz);
    g.add(top);
  }
  return g;
}
