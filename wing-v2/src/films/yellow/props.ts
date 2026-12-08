import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mat } from '../../engine/envHQ';

// yellow: prop builders and canvas art. Every thin face sits >= 10 mm proud of the surface behind it (Bible SE-03:
// >= 5 mm, the guard's lift log must stay 0). Glowing things are non-emissive meshes (emissive <= 0.35) plus a real
// light placed in world.ts (Bible LC-07).

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const GAP = 0.012;

export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function mesh(g: THREE.BufferGeometry, m: THREE.Material, p: THREE.Object3D, x = 0, y = 0, z = 0, name = '') {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  if (name) o.name = name;
  p.add(o);
  return o;
}
export const box = (p: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, name = '') =>
  mesh(new THREE.BoxGeometry(w, h, d), m, p, x, y, z, name);
export const rbox = (p: THREE.Object3D, w: number, h: number, d: number, r: number, m: THREE.Material, x: number, y: number, z: number, name = '') =>
  mesh(new RoundedBoxGeometry(w, h, d, 3, r), m, p, x, y, z, name);

/** a lit-looking face: an albedo map plus the same map as emissive at the 0.35 cap (envHQ caps it there anyway) */
export function screenMat(t: THREE.Texture, glow = 0.35) {
  return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color('#ffffff'), emissiveIntensity: glow, roughness: 0.42 });
}

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

/** a sign: a rounded board with a face plane 12 mm proud of it. Text lines in Cairo Black. */
export function sign(
  p: THREE.Object3D,
  lines: string[],
  at: THREE.Vector3,
  yaw: number,
  w: number,
  h: number,
  bg: string,
  fg = '#ffffff',
  o: { board?: string; draw?: (g: CanvasRenderingContext2D, W: number, H: number) => void; size?: number } = {},
) {
  const g = new THREE.Group();
  g.position.copy(at);
  g.rotation.y = yaw;
  rbox(g, w, h, 0.03, 0.012, mat(o.board ?? '#2b2b33', 'painted', 0.6), 0, 0, 0);
  const W = 1024;
  const H = Math.max(64, Math.round((W * h) / w));
  const t = canvasTex(W, H, (c) => {
    const m = H * 0.05;
    c.fillStyle = bg;
    rr(c, m, m, W - 2 * m, H - 2 * m, Math.min(W, H) * 0.12);
    c.fill();
    if (o.draw) o.draw(c, W, H);
    if (lines.length) {
      const size = Math.round(o.size ?? Math.min((H * 0.62) / lines.length, (W * 1.5) / Math.max(...lines.map((l) => l.length + 1))));
      c.font = `900 ${size}px Cairo, sans-serif`;
      c.direction = 'rtl';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineJoin = 'round';
      lines.forEach((l, i) => {
        const y = (H * (i + 0.5)) / lines.length + size * 0.06;
        c.strokeStyle = 'rgba(0,0,0,0.35)';
        c.lineWidth = size * 0.12;
        c.strokeText(l, W / 2, y);
        c.fillStyle = fg;
        c.fillText(l, W / 2, y);
      });
    }
  });
  const face = mesh(new THREE.PlaneGeometry(w * 0.96, h * 0.92), new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 }), g, 0, 0, 0.015 + GAP);
  face.castShadow = false;
  p.add(g);
  return g;
}

// ------------------------------------------------------------------ the banana picture (phone screen, pixel wall)
export function drawBanana(c: CanvasRenderingContext2D, W: number, H: number, cx: number, cy: number, s: number) {
  c.save();
  c.translate(cx, cy);
  c.rotate(-0.35);
  c.scale(s, s);
  // body: a fat crescent
  c.beginPath();
  c.moveTo(-200, -40);
  c.bezierCurveTo(-120, 150, 140, 170, 220, -30);
  c.bezierCurveTo(150, 70, -100, 70, -200, -40);
  c.closePath();
  const gr = c.createLinearGradient(0, -40, 0, 160);
  gr.addColorStop(0, '#fff27a');
  gr.addColorStop(0.5, '#ffd81a');
  gr.addColorStop(1, '#e8b000');
  c.fillStyle = gr;
  c.fill();
  c.lineWidth = 7;
  c.strokeStyle = '#8a5a00';
  c.stroke();
  // ridge highlight
  c.beginPath();
  c.moveTo(-150, 0);
  c.bezierCurveTo(-80, 95, 100, 105, 180, 10);
  c.strokeStyle = 'rgba(255,255,220,0.8)';
  c.lineWidth = 9;
  c.stroke();
  // tips
  c.fillStyle = '#5a3a12';
  c.beginPath();
  c.ellipse(-203, -44, 14, 10, -0.6, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#6b8a2a';
  c.beginPath();
  c.ellipse(226, -36, 16, 12, 0.5, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

/** the phone's home screen: sky wallpaper, a big yellow banana, a status bar */
export function bananaScreenTex() {
  return canvasTex(512, 1080, (c, W, H) => {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#2f7fe0');
    g.addColorStop(1, '#8fd2ff');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    // soft clouds
    c.fillStyle = 'rgba(255,255,255,0.55)';
    for (const [x, y, r] of [[90, 210, 60], [150, 190, 70], [400, 820, 70], [450, 850, 50], [70, 900, 45]] as const) {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }
    drawBanana(c, W, H, W / 2, H * 0.47, 1.05);
    c.fillStyle = 'rgba(255,255,255,0.9)';
    c.font = '700 26px Inter, sans-serif';
    c.fillText('9:41', 28, 44);
    c.fillRect(W - 80, 26, 44, 20);
    c.fillStyle = 'rgba(255,255,255,0.85)';
    rr(c, W / 2 - 70, H - 34, 140, 10, 5);
    c.fill();
  });
}

/** what the lens shows on the screen: only red and green sub-pixels, black gaps, no yellow anywhere */
export function subpixelTex(withBlue = false) {
  return canvasTex(512, 512, (c, W, H) => {
    c.fillStyle = '#07070a';
    c.fillRect(0, 0, W, H);
    const cw = 64, chh = 92;
    for (let y = 0; y < H + chh; y += chh)
      for (let x = 0, k = 0; x < W + cw; x += cw, k++) {
        const oy = (k % 2) * chh * 0.5 - 20;
        const cols = [['#ff2a1a', 1], ['#1aff3a', 1], ['#2a4cff', withBlue ? 1 : 0.12]] as const;
        cols.forEach(([col, on], i) => {
          c.globalAlpha = on;
          c.fillStyle = col;
          rr(c, x + 4 + i * 20, y + oy + 6, 15, chh - 14, 7);
          c.fill();
        });
        c.globalAlpha = 1;
      }
  });
}

/** a liquid surface: red and green poured side by side with a swirl between */
export function swirlTex() {
  return canvasTex(512, 512, (c, W, H) => {
    c.fillStyle = '#e0261c';
    c.fillRect(0, 0, W / 2, H);
    c.fillStyle = '#1fae3a';
    c.fillRect(W / 2, 0, W / 2, H);
    c.lineWidth = 26;
    for (let i = 0; i < 5; i++) {
      c.strokeStyle = i % 2 ? '#e0261c' : '#1fae3a';
      c.beginPath();
      c.arc(W / 2, H / 2, 40 + i * 40, i * 1.3, i * 1.3 + 2.2);
      c.stroke();
    }
  });
}

/** the giant eye's iris: radial hazel-green rays */
export function irisTex() {
  return canvasTex(512, 512, (c, W) => {
    const r = W / 2;
    const g = c.createRadialGradient(r, r, r * 0.2, r, r, r);
    g.addColorStop(0, '#5a3a14');
    g.addColorStop(0.45, '#3f8f5a');
    g.addColorStop(0.85, '#2a6a8a');
    g.addColorStop(1, '#173a5a');
    c.fillStyle = g;
    c.beginPath();
    c.arc(r, r, r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(255,240,200,0.35)';
    c.lineWidth = 4;
    for (let a = 0; a < Math.PI * 2; a += 0.12) {
      c.beginPath();
      c.moveTo(r + Math.cos(a) * r * 0.36, r + Math.sin(a) * r * 0.36);
      c.lineTo(r + Math.cos(a + 0.05) * r * 0.92, r + Math.sin(a + 0.05) * r * 0.92);
      c.stroke();
    }
  });
}

/** brain folds: pink with darker squiggles */
export function brainTex() {
  return canvasTex(512, 256, (c, W, H) => {
    c.fillStyle = '#f59ab6';
    c.fillRect(0, 0, W, H);
    c.strokeStyle = '#c95a80';
    c.lineWidth = 7;
    c.lineCap = 'round';
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 46; i++) {
      let x = rnd() * W, y = rnd() * H;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 5; k++) {
        x += (rnd() - 0.5) * 70;
        y += (rnd() - 0.5) * 50;
        c.quadraticCurveTo(x + 20, y - 20, x, y);
      }
      c.stroke();
    }
  });
}

/** the visible spectrum, red on the right (Arabic reads right to left), with yellow marked between red and green */
export function spectrumDraw(c: CanvasRenderingContext2D, W: number, H: number) {
  const x0 = W * 0.06, x1 = W * 0.94, y0 = H * 0.42, y1 = H * 0.8;
  const g = c.createLinearGradient(x1, 0, x0, 0);
  const stops: [number, string][] = [[0, '#ff1a1a'], [0.18, '#ff7a00'], [0.33, '#ffe600'], [0.5, '#2ee02e'], [0.72, '#1a6aff'], [1, '#7a2aff']];
  for (const [k, col] of stops) g.addColorStop(k, col);
  c.fillStyle = g;
  rr(c, x0, y0, x1 - x0, y1 - y0, 18);
  c.fill();
  const yx = x1 - (x1 - x0) * 0.33;
  // the yellow arrow
  c.fillStyle = '#ffe600';
  c.strokeStyle = '#3a2a00';
  c.lineWidth = 8;
  c.beginPath();
  c.moveTo(yx, y0 - 8);
  c.lineTo(yx - 46, y0 - 70);
  c.lineTo(yx + 46, y0 - 70);
  c.closePath();
  c.fill();
  c.stroke();
  c.font = `900 ${Math.round(H * 0.2)}px Cairo, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.direction = 'rtl';
  c.lineWidth = H * 0.03;
  c.strokeStyle = 'rgba(0,0,0,0.5)';
  c.strokeText('أصفر', yx, y0 - 120);
  c.fillStyle = '#ffffff';
  c.fillText('أصفر', yx, y0 - 120);
  c.font = `900 ${Math.round(H * 0.13)}px Cairo, sans-serif`;
  c.strokeText('أحمر', x1 - 70, y1 + 50);
  c.fillText('أحمر', x1 - 70, y1 + 50);
  c.strokeText('أخضر', x1 - (x1 - x0) * 0.5, y1 + 50);
  c.fillText('أخضر', x1 - (x1 - x0) * 0.5, y1 + 50);
}

/** an RGB "venn" of colour swatches for the 16,000,000 board */
export function swatchDraw(c: CanvasRenderingContext2D, W: number, H: number) {
  const n = 12;
  const cw = (W * 0.86) / n;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 3; j++) {
      const hue = (i / n) * 360;
      c.fillStyle = `hsl(${hue}, ${85 - j * 15}%, ${50 + (j - 1) * 14}%)`;
      rr(c, W * 0.07 + i * cw + 3, H * 0.62 + j * (H * 0.1) + 3, cw - 6, H * 0.1 - 6, 6);
      c.fill();
    }
}

/** blueprint: an eye with three cones and a red ring on the gap */
export function blueprintDraw(c: CanvasRenderingContext2D, W: number, H: number) {
  c.strokeStyle = '#e8f4ff';
  c.lineWidth = 6;
  c.beginPath();
  c.ellipse(W * 0.5, H * 0.5, W * 0.3, H * 0.26, 0, 0, Math.PI * 2);
  c.stroke();
  const cols = ['#ff3a3a', '#3aff5a', '#3a7aff'];
  cols.forEach((col, i) => {
    const x = W * (0.32 + i * 0.13);
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x, H * 0.36);
    c.lineTo(x - 34, H * 0.62);
    c.lineTo(x + 34, H * 0.62);
    c.closePath();
    c.fill();
  });
  // the gap between red and green, circled
  c.strokeStyle = '#ffe600';
  c.lineWidth = 10;
  c.beginPath();
  c.arc(W * 0.385, H * 0.5, 62, 0, Math.PI * 2);
  c.stroke();
}

// ------------------------------------------------------------------ 3D props
/** a big magnifying glass: brass ring, a lens that can show the sub-pixel close-up, a wooden handle along -y */
export function magnifier() {
  const g = new THREE.Group();
  g.name = 'magnifier';
  const ring = mesh(new THREE.TorusGeometry(0.2, 0.028, 18, 48), mat('#c8902a', 'metal', 0.4, 0.3), g, 0, 0, 0, 'magRing');
  ring.castShadow = true;
  const glass = new THREE.MeshStandardMaterial({ color: '#cfefff', roughness: 0.08, transparent: true, opacity: 0.28 });
  const lens = mesh(new THREE.CircleGeometry(0.19, 48), glass, g, 0, 0, 0, 'magLens');
  lens.castShadow = false;
  const zoom = screenMat(subpixelTex(false));
  const lensZoom = mesh(new THREE.CircleGeometry(0.185, 48), zoom, g, 0, 0, 0.012, 'magZoom');
  lensZoom.castShadow = false;
  lensZoom.visible = false;
  const neck = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 16), mat('#c8902a', 'metal', 0.4, 0.3), g, 0, -0.25, 0);
  void neck;
  mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.3, 16), mat('#7a3a1a', 'wood', 0.6), g, 0, -0.43, 0, 'magHandle');
  return { g, lensZoom };
}

/** a banana: a tube along a bent curve, brown stem and tip */
export function banana(len = 0.34, r = 0.045) {
  const g = new THREE.Group();
  const curve = new THREE.QuadraticBezierCurve3(V(-len / 2, 0, 0), V(0, -len * 0.32, 0), V(len / 2, 0, 0));
  const geo = new THREE.TubeGeometry(curve, 24, r, 12, false);
  // taper the ends
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const pts = curve.getSpacedPoints(24);
  for (let i = 0; i < pos.count; i++) {
    const ring = Math.floor(i / 13);
    const k = ring / 24;
    const taper = 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, Math.max(0, k)));
    const c = pts[Math.min(24, ring)];
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    pos.setXYZ(i, c.x + (x - c.x) * taper, c.y + (y - c.y) * taper, c.z + (z - c.z) * taper);
  }
  geo.computeVertexNormals();
  mesh(geo, mat('#ffd21a', 'painted', 0.5), g);
  mesh(new THREE.SphereGeometry(r * 0.45, 10, 8), mat('#4a3010', 'painted', 0.7), g, -len / 2, 0, 0);
  mesh(new THREE.CylinderGeometry(r * 0.3, r * 0.35, len * 0.14, 8), mat('#6a7a2a', 'painted', 0.7), g, len / 2 + len * 0.05, len * 0.03, 0).rotation.z = -1.2;
  return g;
}

/** an open paint pot with its paint (a solid slug inside the rim, no thin planes) */
export function paintPot(col: string) {
  const g = new THREE.Group();
  mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.26, 32, 1, true), new THREE.MeshStandardMaterial({ color: '#d9dde2', roughness: 0.5, side: THREE.DoubleSide }), g, 0, 0.13, 0);
  mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 32), mat('#c8ccd2', 'painted', 0.5), g, 0, 0.01, 0);
  mesh(new THREE.CylinderGeometry(0.158, 0.158, 0.2, 32), mat(col, 'painted', 0.25), g, 0, 0.12, 0);
  mesh(new THREE.TorusGeometry(0.17, 0.012, 8, 32), mat('#aeb4bb', 'metal', 0.4), g, 0, 0.26, 0).rotation.x = Math.PI / 2;
  // a drip down the side
  mesh(new THREE.CapsuleGeometry(0.018, 0.08, 4, 8), mat(col, 'painted', 0.25), g, 0, 0.21, 0.172);
  return g;
}

/** the mixing bowl; returns the liquid so a shot can recolour it */
export function mixBowl() {
  const g = new THREE.Group();
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 0.5;
    pts.push(new THREE.Vector2(0.06 + Math.sin(a) * 0.3, 0.2 - Math.cos(a) * 0.2));
  }
  mesh(new THREE.LatheGeometry(pts, 40), new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.35, side: THREE.DoubleSide }), g, 0, 0, 0);
  const swirl = new THREE.MeshStandardMaterial({ map: swirlTex(), roughness: 0.25 });
  const brown = new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.3 });
  const liq = mesh(new THREE.CylinderGeometry(0.29, 0.22, 0.07, 40), [brown, swirl, brown] as unknown as THREE.Material, g, 0, 0.135, 0);
  return { g, liq, swirl, brown };
}

/** a lamp head on a stand, its lens tinted; the real light is added in world.ts */
export function lampStand(col: string) {
  const g = new THREE.Group();
  const metal = mat('#2c2f36', 'metal', 0.45, 0.3);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 8), metal, g, Math.cos(a) * 0.22, 0.42, Math.sin(a) * 0.22);
    leg.rotation.z = Math.cos(a) * 0.45;
    leg.rotation.x = -Math.sin(a) * 0.45;
  }
  mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 8), metal, g, 0, 1.1, 0);
  const head = new THREE.Group();
  head.position.set(0, 1.45, 0);
  g.add(head);
  const can = mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.36, 24), mat('#3a3d45', 'metal', 0.4, 0.3), head);
  can.rotation.x = Math.PI / 2;
  const lensM = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.0, roughness: 0.2 });
  const lens = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 24), lensM, head, 0, 0, 0.19);
  lens.rotation.x = Math.PI / 2;
  mesh(new THREE.TorusGeometry(0.17, 0.02, 8, 24), metal, head, 0, 0, 0.18);
  return { g, head, lensM };
}

/** a cone sensor: base drum, coloured cone, a bulb on top that lights up */
export function coneSensor(col: string) {
  const g = new THREE.Group();
  mesh(new THREE.CylinderGeometry(0.58, 0.64, 0.3, 40), mat('#f3e6ee', 'painted', 0.5), g, 0, 0.15, 0);
  mesh(new THREE.ConeGeometry(0.46, 1.5, 40), mat(col, 'painted', 0.45), g, 0, 0.3 + 0.75, 0);
  const bulbM = new THREE.MeshStandardMaterial({ color: '#4a4650', emissive: col, emissiveIntensity: 0.0, roughness: 0.25 });
  bulbM.userData.on = col;
  const bulb = mesh(new THREE.SphereGeometry(0.2, 24, 16), bulbM, g, 0, 1.92, 0);
  bulb.castShadow = false;
  mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 32), mat('#ffffff', 'painted', 0.4), g, 0, 1.78, 0).rotation.x = Math.PI / 2;
  return { g, bulbM };
}

/** a beam of light: a soft tinted cylinder between two points (unit cylinder, scaled per frame) */
export function beam(col: string, r = 0.09) {
  const m = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, transparent: true, opacity: 0.78, roughness: 0.4, depthWrite: false });
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 20, 1, true), m);
  o.castShadow = false;
  o.receiveShadow = false;
  o.userData.noHQ = true;
  o.name = 'beam';
  return o;
}
/** aim a unit beam from a to b, drawn to fraction k (0..1) of the way */
export function aimBeam(o: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, k = 1) {
  const end = a.clone().lerp(b, Math.max(0.001, k));
  const mid = a.clone().add(end).multiplyScalar(0.5);
  const d = end.clone().sub(a);
  o.position.copy(mid);
  o.scale.set(1, d.length(), 1);
  o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
}
