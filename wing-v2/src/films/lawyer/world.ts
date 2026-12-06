import * as THREE from 'three';
import { paint } from '../../engine/paint';
import { rng } from '../../engine/util';

// "المحامي" — new world: حي النخلة (Palm Quarter). Four sets far apart on X:
//   HOME living room at x=0, STREET at x=60, CAFE interior at x=120, OFFICE (the partner's) at x=180.
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const SUN_DIR = V(0.45, 0.8, 0.4).normalize();
export const STREET_X = 60;
export const CAFE_X = 120;
export const OFFICE_X = 180;

// home
export const TABLE_H = V(-0.55, 0, -0.55); // coffee table (top at y 0.44)
export const PHONE_H = V(-0.45, 0.455, -0.5); // phone lying on the coffee table
export const DOOR_H = V(-3.45, 0, 0.4); // front door on the left wall
export const CLOCK_H = V(0.5, 2.2, -2.93);
export const CAL_H = V(-1.9, 1.55, -2.93);
export const WIN_H = V(2.0, 1.55, -2.95);
// street
export const CAFE_FRONT = V(STREET_X, 0, -30);
export const HOME_DOOR_S = V(STREET_X + 2.9, 0, 7.5);
// cafe
export const CTABLE = V(CAFE_X, 0, -0.6); // hero table (top at y 0.8)
export const CLOCK_C = V(CAFE_X + 1.7, 2.15, -2.93);
// office
export const DESK_O = V(OFFICE_X, 0, -1.2); // desk top y 0.78

const mcache = new Map<string, THREE.MeshStandardMaterial>();
export function flat(color: string, rough = 0.75, metal = 0, emissive?: string, ei = 1) {
  const k = `${color}|${rough}|${metal}|${emissive ?? ''}|${ei}`;
  let m = mcache.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive: emissive ?? '#000000', emissiveIntensity: emissive ? ei : 0 });
    mcache.set(k, m);
  }
  return m;
}
function box(w: number, h: number, d: number, m: THREE.Material, p: THREE.Object3D, x = 0, y = 0, z = 0, shadow = true) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  o.castShadow = shadow;
  o.receiveShadow = shadow;
  p.add(o);
  return o;
}
function mesh(geo: THREE.BufferGeometry, m: THREE.Material, p: THREE.Object3D, x = 0, y = 0, z = 0, shadow = true) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = shadow;
  o.receiveShadow = shadow;
  p.add(o);
  return o;
}
function plane(w: number, h: number, m: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, ry = 0) {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  o.position.set(x, y, z);
  o.rotation.y = ry;
  o.receiveShadow = true;
  p.add(o);
  return o;
}
function ground(w: number, d: number, m: THREE.Material, p: THREE.Object3D, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m);
  o.rotation.x = -Math.PI / 2;
  o.position.set(x, y, z);
  o.receiveShadow = true;
  p.add(o);
  return o;
}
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
const texMat = (t: THREE.Texture, rough = 0.8, glow = 0) =>
  new THREE.MeshStandardMaterial({ map: t, roughness: rough, emissive: glow ? '#ffffff' : '#000000', emissiveMap: glow ? t : null, emissiveIntensity: glow });

function sign(lines: [string, number, string?][], bg: string, fg: string, w = 1024, h = 384, border = '#3a2214') {
  return canvasTex(w, h, (c) => {
    c.fillStyle = bg;
    c.beginPath();
    c.roundRect(12, 12, w - 24, h - 24, 28);
    c.fill();
    c.lineWidth = 16;
    c.strokeStyle = border;
    c.stroke();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const step = (h - 50) / lines.length;
    lines.forEach(([txt, sz, col], i) => {
      c.fillStyle = col ?? fg;
      c.font = `900 ${sz}px Cairo`;
      c.fillText(txt, w / 2, 30 + step * (i + 0.5));
    });
  });
}

// ---------------------------------------------------------------- hero prop: the phone
export interface Phone { group: THREE.Group; screen: THREE.Mesh; tex: Record<'msg' | 'off' | 'typing', THREE.Texture> }
function phoneScreens() {
  const W = 600, H = 1240;
  const base = (c: CanvasRenderingContext2D) => {
    c.fillStyle = '#f4f1ea';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#2b3a55';
    c.fillRect(0, 0, W, 230);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#ffffff';
    c.font = '900 70px Cairo';
    c.fillText('رقم غريب', W / 2, 95);
    c.font = '700 44px Cairo';
    c.fillStyle = '#c9d4ea';
    c.fillText('؟؟؟ ؟؟؟ ؟؟؟؟', W / 2, 175);
  };
  const msg = canvasTex(W, H, (c) => {
    base(c);
    c.fillStyle = '#ffffff';
    c.strokeStyle = '#c9c2b2';
    c.lineWidth = 6;
    c.beginPath();
    c.roundRect(40, 290, W - 80, 760, 44);
    c.fill();
    c.stroke();
    c.fillStyle = '#1c1612';
    c.textAlign = 'center';
    const L: [string, number, string?][] = [
      ['لو عايز تعرف', 70], ['مراتك بتروح فين', 70], ['كل يوم تلات', 74, '#c8302a'], ['الساعة 4', 92, '#c8302a'],
      ['تعالى الكافيه', 70], ['اللي في آخر', 70], ['شارعكم', 70],
    ];
    L.forEach(([s, z, col], i) => {
      c.fillStyle = col ?? '#1c1612';
      c.font = `900 ${z}px Cairo`;
      c.fillText(s, W / 2, 365 + i * 100);
    });
    c.fillStyle = '#8a8478';
    c.font = '700 40px Cairo';
    c.fillText('رسالة جديدة', W / 2, 1120);
  });
  const typing = canvasTex(W, H, (c) => {
    base(c);
    c.fillStyle = '#d8f5c8';
    c.beginPath();
    c.roundRect(40, 300, W - 80, 380, 44);
    c.fill();
    c.fillStyle = '#1c1612';
    c.textAlign = 'center';
    c.font = '900 66px Cairo';
    c.fillText('لو عايز تعرف', W / 2, 400);
    c.fillText('مراتك بتروح فين', W / 2, 500);
    c.fillText('...', W / 2, 590);
    c.fillStyle = '#2b3a55';
    c.fillRect(0, H - 170, W, 170);
    c.fillStyle = '#ffffff';
    c.font = '900 56px Cairo';
    c.fillText('إرسال', W / 2, H - 85);
  });
  const off = canvasTex(64, 128, (c) => {
    c.fillStyle = '#0d0f14';
    c.fillRect(0, 0, 64, 128);
  });
  return { msg, typing, off };
}
const SCREENS: { v?: ReturnType<typeof phoneScreens> } = {};
export function buildPhone(bodyCol = '#1a1c22'): Phone {
  SCREENS.v ??= phoneScreens();
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.17, 0.012), flat(bodyCol, 0.35, 0.3));
  body.castShadow = true;
  g.add(body);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.074, 0.153), new THREE.MeshBasicMaterial({ map: SCREENS.v.msg, toneMapped: false }));
  screen.position.z = 0.0065;
  g.add(screen);
  return { group: g, screen, tex: SCREENS.v };
}
export function setScreen(p: Phone, k: 'msg' | 'off' | 'typing', bright = 1) {
  const m = p.screen.material as THREE.MeshBasicMaterial;
  m.map = p.tex[k];
  m.color.setScalar(bright);
  m.needsUpdate = true;
}

// ---------------------------------------------------------------- clocks, calendar, papers
export interface WallClock { group: THREE.Group; hour: THREE.Object3D; min: THREE.Object3D }
function buildClock(p: THREE.Object3D, at: THREE.Vector3, r = 0.32, rim = '#3a2214'): WallClock {
  const g = new THREE.Group();
  g.position.copy(at);
  p.add(g);
  mesh(new THREE.CylinderGeometry(r * 1.1, r * 1.1, 0.05, 40), flat(rim, 0.5), g, 0, 0, 0).rotation.x = Math.PI / 2;
  const face = canvasTex(512, 512, (c) => {
    c.fillStyle = '#fbf5e6';
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = '#1a1210';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '900 64px Cairo';
    for (let i = 1; i <= 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      c.fillText(String(i), 256 + Math.sin(a) * 196, 256 - Math.cos(a) * 196);
    }
  });
  const fm = mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshStandardMaterial({ map: face, roughness: 0.6 }), g, 0, 0, 0.03, false);
  fm.castShadow = false;
  const hand = (len: number, w: number, z: number) => {
    const piv = new THREE.Group();
    piv.position.z = z;
    g.add(piv);
    box(w, len, 0.008, flat('#14100e', 0.5), piv, 0, len / 2 - 0.02, 0, false);
    return piv;
  };
  const hour = hand(r * 0.55, r * 0.09, 0.04);
  const min = hand(r * 0.8, r * 0.06, 0.05);
  mesh(new THREE.SphereGeometry(r * 0.07, 12, 8), flat('#c8302a', 0.4), g, 0, 0, 0.055, false);
  return { group: g, hour, min };
}
export function setClock(c: WallClock, hours: number) {
  c.min.rotation.z = -((hours % 1) * Math.PI * 2);
  c.hour.rotation.z = -(((hours % 12) / 12) * Math.PI * 2);
}

function calendarTex(highlightAll: boolean) {
  return canvasTex(768, 900, (c) => {
    c.fillStyle = '#fffdf6';
    c.fillRect(0, 0, 768, 900);
    c.fillStyle = '#c8302a';
    c.fillRect(0, 0, 768, 170);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '900 92px Cairo';
    c.fillText('يوم التلات', 384, 88);
    const days = ['سبت', 'حد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة'];
    // RTL week: first day on the right
    const colX = (i: number) => 768 - 60 - i * 108;
    c.font = '900 34px Cairo';
    days.forEach((d, i) => {
      c.fillStyle = i === 3 ? '#c8302a' : '#3a2a20';
      c.fillText(d, colX(i), 220);
    });
    c.font = '900 46px Cairo';
    for (let w = 0; w < 5; w++)
      for (let i = 0; i < 7; i++) {
        const n = w * 7 + i + 1;
        if (n > 31) continue;
        const x = colX(i), y = 310 + w * 125;
        if (i === 3 && (highlightAll || w === 3)) {
          c.strokeStyle = '#c8302a';
          c.lineWidth = 12;
          c.beginPath();
          c.arc(x, y, 46, 0, Math.PI * 2);
          c.stroke();
        }
        c.fillStyle = i === 3 ? '#c8302a' : '#3a2a20';
        c.fillText(String(n), x, y);
      }
  });
}

export function sheetTex(kind: 'papers' | 'evidence' | 'debt' | 'court' | 'case' | 'line2') {
  const W = 700, H = 900;
  return canvasTex(W, H, (c) => {
    c.fillStyle = kind === 'case' ? '#e2b36a' : kind === 'line2' ? '#ffe45c' : kind === 'papers' ? '#ece4d2' : '#f6f1e4';
    c.fillRect(0, 0, W, H);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const lines = (y0: number, n: number) => {
      c.fillStyle = '#9c968a';
      for (let i = 0; i < n; i++) c.fillRect(90, y0 + i * 52, W - 180 - ((i * 37) % 160), 14);
    };
    if (kind === 'papers') lines(120, 13);
    if (kind === 'evidence') {
      c.fillStyle = '#1c1612';
      c.font = '900 120px Cairo';
      c.fillText('أدلة', W / 2, 150);
      lines(270, 6);
      c.save();
      c.translate(W / 2, 700);
      c.rotate(-0.18);
      c.strokeStyle = '#c8302a';
      c.lineWidth = 14;
      c.strokeRect(-250, -85, 500, 170);
      c.fillStyle = '#c8302a';
      c.font = '900 104px Cairo';
      c.fillText('نصب', 0, 6);
      c.restore();
    }
    if (kind === 'debt') {
      c.fillStyle = '#c8302a';
      c.font = '900 150px Cairo';
      c.fillText('ديون', W / 2, 180);
      c.fillStyle = '#1c1612';
      c.font = '900 110px Cairo';
      c.fillText('1,000,000', W / 2, 400);
      lines(540, 5);
    }
    if (kind === 'court') {
      c.fillStyle = '#1c1612';
      c.font = '900 92px Cairo';
      c.fillText('إعلان جلسة', W / 2, 150);
      c.fillStyle = '#c8302a';
      c.font = '900 150px Cairo';
      c.fillText('بكرة', W / 2, 380);
      lines(560, 5);
    }
    if (kind === 'case') {
      c.fillStyle = '#fbf8f0';
      c.fillRect(110, 260, W - 220, 300);
      c.strokeStyle = '#3a2214';
      c.lineWidth = 10;
      c.strokeRect(110, 260, W - 220, 300);
      c.fillStyle = '#1c1612';
      c.font = '900 120px Cairo';
      c.fillText('القضية', W / 2, 410);
    }
    if (kind === 'line2') {
      c.fillStyle = '#1c1612';
      c.font = '900 210px Cairo';
      c.fillText('خط 2', W / 2, H / 2);
    }
  });
}

// ---------------------------------------------------------------- people-sized furniture helpers
function palm(p: THREE.Object3D, x: number, z: number, h = 5) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  p.add(g);
  for (let i = 0; i < 7; i++) mesh(new THREE.CylinderGeometry(0.16 - i * 0.008, 0.18 - i * 0.008, h / 7, 10), flat(i % 2 ? '#8a6438' : '#9c7444', 0.95), g, Math.sin(i * 0.4) * 0.05 * i, (i + 0.5) * (h / 7), 0);
  const leaf = flat('#2e9a3c', 0.7);
  for (let k = 0; k < 8; k++) {
    const l = mesh(new THREE.SphereGeometry(1, 10, 6), leaf, g, 0, h, 0);
    l.scale.set(1.5, 0.12, 0.38);
    l.rotation.y = (k / 8) * Math.PI * 2;
    l.rotation.z = -0.35;
    l.position.set(Math.cos((k / 8) * Math.PI * 2) * 0.9, h - 0.15, -Math.sin((k / 8) * Math.PI * 2) * 0.9);
  }
}

function house(p: THREE.Object3D, x: number, z: number, w: number, h: number, col: string, side: 1 | -1, r: () => number) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  p.add(g);
  box(3, h, w, flat(col, 0.92), g, side * 1.5, h / 2, 0);
  box(3.3, 0.25, w + 0.3, flat('#f6ead2', 0.8), g, side * 1.5, h + 0.12, 0);
  const winM = flat('#2b4f7a', 0.25, 0.2);
  const shut = flat(['#2a7f8f', '#c8572e', '#4b8f3a', '#e0b22e'][Math.floor(r() * 4)], 0.8);
  for (let fl = 0; fl < Math.floor(h / 2.6); fl++)
    for (const dz of [-w / 4, w / 4]) {
      box(0.06, 1.0, 0.7, winM, g, -side * 0.02, 1.4 + fl * 2.6, dz, false);
      box(0.08, 1.0, 0.18, shut, g, -side * 0.03, 1.4 + fl * 2.6, dz - 0.45, false);
      box(0.08, 1.0, 0.18, shut, g, -side * 0.03, 1.4 + fl * 2.6, dz + 0.45, false);
    }
  return g;
}

export interface World {
  home: THREE.Group;
  street: THREE.Group;
  cafe: THREE.Group;
  office: THREE.Group;
  phone: Phone;
  phone2: Phone; // the partner's second line
  homeClock: WallClock;
  cafeClock: WallClock;
  door: THREE.Group;
  props: Record<'papers' | 'folder' | 'folderOpen' | 'debt' | 'court' | 'money' | 'calendar' | 'cafeSign' | 'picture' | 'evid', THREE.Object3D>;
}

export function buildWorld(scene: THREE.Scene): World {
  const r = rng(7);
  // ================================================================ HOME living room
  const home = new THREE.Group();
  scene.add(home);
  ground(7.2, 8, paint('wood', { base: '#b98a5a', grime: 0 }), home, 0, 0, 0.5);
  const wallM = flat('#f1dfbf', 0.92);
  // back wall with a window cut (built from 4 pieces)
  box(3.9, 3.2, 0.2, wallM, home, -1.55, 1.6, -3.05);
  box(0.9, 3.2, 0.2, wallM, home, 3.05, 1.6, -3.05);
  box(1.7, 0.75, 0.2, wallM, home, 2.0, 0.375, -3.05);
  box(1.7, 1.0, 0.2, wallM, home, 2.0, 2.7, -3.05);
  box(0.2, 3.2, 8, flat('#e7cfa6', 0.92), home, -3.6, 1.6, 0.5);
  box(0.2, 3.2, 8, flat('#e7cfa6', 0.92), home, 3.6, 1.6, 0.5);
  box(7.4, 0.14, 0.06, flat('#8a5a34', 0.7), home, 0, 0.07, -2.94, false); // skirting
  // window frame + view of the street toward the cafe
  const view = canvasTex(1024, 768, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 768);
    g.addColorStop(0, '#4fa3e8');
    g.addColorStop(1, '#cbe9f8');
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 768);
    c.fillStyle = '#d9c39a';
    c.beginPath();
    c.moveTo(380, 768);
    c.lineTo(500, 430);
    c.lineTo(530, 430);
    c.lineTo(660, 768);
    c.fill();
    for (const [x, col] of [[150, '#e9a46a'], [300, '#9fc7c0'], [760, '#e6c070'], [900, '#d9826a']] as [number, string][]) {
      c.fillStyle = col;
      c.fillRect(x - 90, 380, 180, 400);
    }
    c.fillStyle = '#c8572e';
    c.fillRect(440, 360, 150, 80);
    c.fillStyle = '#fff';
    c.font = '900 34px Cairo';
    c.textAlign = 'center';
    c.fillText('كافيه', 515, 402);
  });
  plane(1.6, 1.2, new THREE.MeshBasicMaterial({ map: view, toneMapped: false }), home, WIN_H.x, WIN_H.y, -3.2);
  const frameM = flat('#f8f4ea', 0.6);
  box(1.75, 0.08, 0.26, frameM, home, 2.0, 0.78, -3.0);
  box(1.75, 0.08, 0.26, frameM, home, 2.0, 2.18, -3.0);
  box(0.08, 1.45, 0.26, frameM, home, 1.16, 1.48, -3.0);
  box(0.08, 1.45, 0.26, frameM, home, 2.84, 1.48, -3.0);
  // sofa (dusty rose) and coffee table
  const sofaM = flat('#c98a7a', 0.9);
  box(2.2, 0.42, 0.9, sofaM, home, -0.7, 0.21, -2.35);
  box(2.2, 0.75, 0.25, sofaM, home, -0.7, 0.62, -2.72);
  box(0.25, 0.62, 0.9, sofaM, home, -1.85, 0.31, -2.35);
  box(0.25, 0.62, 0.9, sofaM, home, 0.45, 0.31, -2.35);
  const wood = flat('#7a4a2a', 0.65);
  box(1.1, 0.05, 0.6, wood, home, TABLE_H.x, 0.43, TABLE_H.z);
  for (const [dx, dz] of [[-0.48, -0.25], [0.48, -0.25], [-0.48, 0.25], [0.48, 0.25]]) box(0.05, 0.41, 0.05, wood, home, TABLE_H.x + dx, 0.205, TABLE_H.z + dz);
  mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.1, 16), flat('#f4f1ea', 0.4), home, TABLE_H.x - 0.3, 0.505, TABLE_H.z + 0.05); // tea cup
  // rug
  const rug = ground(2.6, 1.8, flat('#3f6fa8', 0.95), home, -0.6, 0.012, -0.9); // §22.5: 12 mm over the floor (no z-fight)
  rug.receiveShadow = true;
  // floor lamp + plant
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 8), flat('#2a2420', 0.5), home, -2.9, 0.8, -2.5);
  mesh(new THREE.ConeGeometry(0.28, 0.35, 20, 1, true), flat('#f6e3b0', 0.8, 0, '#ffd58a', 0.6), home, -2.9, 1.7, -2.5);
  mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.4, 16), flat('#c8572e', 0.8), home, 3.1, 0.2, -2.5);
  const lf = mesh(new THREE.SphereGeometry(0.45, 12, 8), flat('#3c9a46', 0.8), home, 3.1, 0.75, -2.5);
  lf.scale.set(1, 1.2, 1);
  // front door (left wall), opens inward
  const door = new THREE.Group();
  door.position.set(DOOR_H.x + 0.12, 0, DOOR_H.z - 0.5);
  home.add(door);
  box(0.08, 2.15, 1.0, flat('#8a4b2a', 0.6), door, 0, 1.075, 0.5);
  mesh(new THREE.SphereGeometry(0.04, 10, 8), flat('#e2b23a', 0.3, 0.8), door, 0.07, 1.05, 0.88);
  box(0.1, 2.3, 0.12, frameM, home, DOOR_H.x + 0.08, 1.15, DOOR_H.z - 0.56);
  box(0.1, 2.3, 0.12, frameM, home, DOOR_H.x + 0.08, 1.15, DOOR_H.z + 0.56);
  box(0.1, 0.12, 1.24, frameM, home, DOOR_H.x + 0.08, 2.3, DOOR_H.z);
  // wall clock + calendar (hero time props)
  const homeClock = buildClock(home, CLOCK_H, 0.3);
  const calendar = new THREE.Group();
  calendar.position.copy(CAL_H);
  home.add(calendar);
  plane(0.62, 0.73, texMat(calendarTex(true), 0.8), calendar, 0, 0, 0.01);
  box(0.66, 0.06, 0.03, flat('#3a2214', 0.6), calendar, 0, 0.39, 0, false);
  // framed picture of the couple's home (cheerful)
  const pic = canvasTex(512, 384, (c) => {
    c.fillStyle = '#9fd3ef';
    c.fillRect(0, 0, 512, 384);
    c.fillStyle = '#e9a46a';
    c.fillRect(150, 150, 210, 200);
    c.fillStyle = '#b84530';
    c.beginPath();
    c.moveTo(130, 160);
    c.lineTo(255, 60);
    c.lineTo(380, 160);
    c.fill();
  });
  const picture = new THREE.Group();
  picture.position.set(-0.75, 1.65, -2.93);
  home.add(picture);
  plane(0.6, 0.45, texMat(pic), picture, 0, 0, 0.018); // §22.5: 8 mm proud of the frame's face
  box(0.66, 0.51, 0.03, flat('#3a2214', 0.6), picture, 0, 0, -0.005, false);

  // ================================================================ STREET (حي النخلة)
  const street = new THREE.Group();
  scene.add(street);
  const X = STREET_X;
  ground(6, 90, paint('slabs', { base: '#d8c6a4', grime: 0 }), street, X, 0, -12);
  for (const s of [-1, 1]) box(1.2, 0.14, 90, flat('#efe2c6', 0.95), street, X + s * 3.6, 0.07, -12, false);
  ground(400, 400, flat('#e8cf9a', 1), street, X, -0.02, -60);
  const cols = ['#f0b27a', '#9fd0c8', '#f2d48a', '#e8957a', '#c9b8e8', '#f7c6a0', '#a8d8a0'];
  for (let i = 0; i < 9; i++) {
    const z = 14 - i * 5.2;
    house(street, X + 4.2, z, 4.8, 4.2 + (i % 3) * 1.3, cols[i % cols.length], 1, r);
    house(street, X - 4.2, z - 2.4, 4.8, 3.8 + ((i + 1) % 3) * 1.4, cols[(i + 3) % cols.length], -1, r);
    if (i >= 7) continue; // keep the cafe sign clear
    if (i % 2 === 0) palm(street, X + 3.3, z - 2.6, 4.6 + (i % 3) * 0.5);
    else palm(street, X - 3.3, z - 1.0, 4.4 + (i % 3) * 0.6);
  }
  // home front door (Nader's house), first house on the right
  box(0.12, 2.2, 1.1, flat('#8a4b2a', 0.6), street, HOME_DOOR_S.x - 0.66, 1.1, HOME_DOOR_S.z);
  // the cafe at the end of the street, facing the camera (+z)
  const cafeB = new THREE.Group();
  cafeB.position.copy(CAFE_FRONT);
  street.add(cafeB);
  box(8, 4.6, 4, flat('#fbefd8', 0.92), cafeB, 0, 2.3, -2);
  box(8.4, 0.3, 4.3, flat('#c8572e', 0.8), cafeB, 0, 4.7, -2);
  const glass = flat('#3a6d8f', 0.15, 0.3);
  box(2.4, 2.0, 0.08, glass, cafeB, -2.4, 1.4, 0.02, false);
  box(2.4, 2.0, 0.08, glass, cafeB, 2.4, 1.4, 0.02, false);
  box(1.2, 2.3, 0.1, flat('#7a3f22', 0.6), cafeB, 0, 1.15, 0.03, false);
  // striped awning
  const aw = canvasTex(512, 128, (c) => {
    for (let i = 0; i < 16; i++) {
      c.fillStyle = i % 2 ? '#ffffff' : '#c8302a';
      c.fillRect(i * 32, 0, 32, 128);
    }
  });
  const awn = box(7.6, 0.06, 1.4, texMat(aw), cafeB, 0, 2.75, 0.65);
  awn.rotation.x = 0.28;
  const cafeSign = new THREE.Group();
  cafeSign.position.set(0, 3.6, 0.08);
  cafeB.add(cafeSign);
  plane(4.4, 1.25, texMat(sign([['كافيه النخلة', 140]], '#2a7f8f', '#ffffff', 1024, 290, '#f8f0dc'), 0.7, 0.18), cafeSign, 0, 0, 0.02);
  for (const dx of [-3.2, 3.2]) {
    mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 20), flat('#f8f4ea', 0.5), cafeB, dx, 0.75, 1.9);
    mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.75, 8), flat('#2a2420', 0.5), cafeB, dx, 0.375, 1.9);
  }
  palm(cafeB, -5.6, 1.2, 4.6);
  palm(cafeB, 5.6, 1.2, 4.4);

  // ================================================================ CAFE interior
  const cafe = new THREE.Group();
  scene.add(cafe);
  const C = CAFE_X;
  ground(9, 9, paint('tiles', { base: '#e9dcc4', grime: 0 }), cafe, C, 0, 0.5);
  box(9, 3.4, 0.2, paint('brick', { base: '#c77b52', grime: 0 }), cafe, C, 1.7, -3.05);
  box(0.2, 3.4, 9, flat('#f3e6cc', 0.92), cafe, C - 4.3, 1.7, 0.5);
  box(0.2, 3.4, 9, flat('#f3e6cc', 0.92), cafe, C + 4.3, 1.7, 0.5);
  // menu board + sign inside
  plane(1.6, 0.48, texMat(sign([['كافيه النخلة', 140]], '#2a7f8f', '#ffffff', 1024, 300, '#f8f0dc'), 0.7, 0.12), cafe, C - 0.8, 2.6, -2.93);
  const cafeClock = buildClock(cafe, CLOCK_C, 0.3, '#1a1210');
  // counter + espresso machine (back right)
  box(2.6, 1.0, 0.7, flat('#6a3f24', 0.6), cafe, C + 2.6, 0.5, -2.4);
  box(2.7, 0.06, 0.8, flat('#efe7d8', 0.4), cafe, C + 2.6, 1.03, -2.4);
  box(0.6, 0.45, 0.4, flat('#c9ccd2', 0.55, 0.2), cafe, C + 2.9, 1.28, -2.5);
  // hero table + two side tables
  const tableAt = (x: number, z: number, top = 0.8, rad = 0.55) => {
    mesh(new THREE.CylinderGeometry(rad, rad, 0.05, 32), flat('#9a6a40', 0.6), cafe, x, top, z);
    mesh(new THREE.CylinderGeometry(0.05, 0.05, top, 10), flat('#2a2420', 0.7, 0), cafe, x, top / 2, z);
    mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.04, 20), flat('#2a2420', 0.7, 0), cafe, x, 0.02, z);
  };
  tableAt(CTABLE.x, CTABLE.z);
  tableAt(C - 2.6, -1.6, 0.8, 0.45);
  tableAt(C + 2.8, 1.2, 0.8, 0.45);
  mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.09, 16), flat('#f4f1ea', 0.4), cafe, CTABLE.x + 0.32, 0.87, CTABLE.z - 0.15);
  mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.09, 16), flat('#f4f1ea', 0.4), cafe, CTABLE.x - 0.34, 0.87, CTABLE.z - 0.12);
  // big window on the left wall (daylight)
  plane(2.4, 1.6, new THREE.MeshBasicMaterial({ map: view, toneMapped: false }), cafe, C - 4.18, 1.7, -0.2, Math.PI / 2);
  // hanging lamps
  for (const dx of [-1.5, 0, 1.5]) {
    mesh(new THREE.ConeGeometry(0.22, 0.25, 18, 1, true), flat('#2a7f8f', 0.6, 0, '#ffd58a', 0.3), cafe, C + dx, 2.75, -0.6, false);
    mesh(new THREE.SphereGeometry(0.07, 10, 8), flat('#fff3c8', 0.6, 0, '#fff0b0', 1.0), cafe, C + dx, 2.62, -0.6, false);
  }
  palm(cafe, C - 3.7, -2.5, 2.2);

  // ================================================================ OFFICE (the partner's, late afternoon)
  const office = new THREE.Group();
  scene.add(office);
  const O = OFFICE_X;
  ground(8, 8, paint('wood', { base: '#5c3f2c', grime: 0 }), office, O, 0, 0);
  box(8, 3.2, 0.2, flat('#7f8fae', 0.92), office, O, 1.6, -3.05);
  box(0.2, 3.2, 8, flat('#73829f', 0.92), office, O - 3.6, 1.6, 0);
  box(0.2, 3.2, 8, flat('#73829f', 0.92), office, O + 3.6, 1.6, 0);
  const dusk = canvasTex(512, 384, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 384);
    g.addColorStop(0, '#2c3f7a');
    g.addColorStop(1, '#f39a5a');
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 384);
    c.fillStyle = '#1d2238';
    for (let i = 0; i < 8; i++) c.fillRect(i * 64 + 6, 250 - (i % 3) * 40, 50, 200);
  });
  plane(2.2, 1.3, new THREE.MeshBasicMaterial({ map: dusk, toneMapped: false }), office, O + 1.4, 1.75, -2.94);
  box(2.3, 0.08, 0.1, frameM, office, O + 1.4, 1.08, -2.92);
  // desk
  const dk = flat('#3a2418', 0.55);
  box(2.0, 0.07, 0.9, dk, office, DESK_O.x, 0.78, DESK_O.z);
  box(0.08, 0.75, 0.85, dk, office, DESK_O.x - 0.95, 0.375, DESK_O.z);
  box(0.08, 0.75, 0.85, dk, office, DESK_O.x + 0.95, 0.375, DESK_O.z);
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 8), flat('#1a1a1a', 0.4, 0.6), office, DESK_O.x - 0.75, 1.0, DESK_O.z - 0.25);
  mesh(new THREE.ConeGeometry(0.14, 0.16, 16, 1, true), flat('#2f7a4a', 0.5, 0.2, '#ffd58a', 0.5), office, DESK_O.x - 0.72, 1.2, DESK_O.z - 0.2);
  // money stacks
  const money = new THREE.Group();
  money.position.set(DESK_O.x + 0.55, 0.815, DESK_O.z + 0.05);
  office.add(money);
  for (let i = 0; i < 5; i++) box(0.22, 0.05, 0.1, flat('#4f9a52', 0.8), money, (i % 3) * 0.08 - 0.08, Math.floor(i / 3) * 0.05 + 0.025, (i % 2) * 0.12 - 0.06);

  // ================================================================ movable props
  const phone = buildPhone();
  scene.add(phone.group);
  const phone2 = buildPhone('#6a1e1e');
  scene.add(phone2.group);
  const l2 = plane(0.074, 0.09, texMat(sheetTex('line2'), 0.9), phone2.group, 0, 0, -0.0065, Math.PI);
  l2.rotation.z = Math.PI;
  l2.castShadow = false;
  const sheet = (k: Parameters<typeof sheetTex>[0], w = 0.21, h = 0.27) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), texMat(sheetTex(k), 0.85));
    m.rotation.x = -Math.PI / 2;
    m.receiveShadow = true;
    return m;
  };
  const papers = new THREE.Group();
  scene.add(papers);
  for (let i = 0; i < 9; i++) {
    const s = sheet('papers');
    s.position.set(Math.sin(i * 2.1) * 0.22, 0.002 + i * 0.0015, Math.cos(i * 1.7) * 0.12);
    s.rotation.z = Math.sin(i * 3.1) * 0.5;
    papers.add(s);
  }
  const ev = sheet('evidence');
  ev.position.set(0.02, 0.02, 0.02);
  papers.add(ev);
  const folder = new THREE.Group(); // closed case folder held upright
  scene.add(folder);
  box(0.24, 0.31, 0.012, flat('#d9a55a', 0.85), folder, 0, 0, 0);
  plane(0.24, 0.31, texMat(sheetTex('case'), 0.85), folder, 0, 0, 0.0065);
  const folderOpen = new THREE.Group(); // folder lying open on a table
  scene.add(folderOpen);
  const fo1 = sheet('evidence', 0.24, 0.31);
  fo1.position.set(-0.125, 0.004, 0);
  folderOpen.add(fo1);
  const fo2 = sheet('debt', 0.24, 0.31);
  fo2.position.set(0.125, 0.004, 0);
  folderOpen.add(fo2);
  const fb = ground(0.52, 0.34, flat('#d9a55a', 0.85), folderOpen, 0, 0.002, 0);
  fb.receiveShadow = true;
  const debt = new THREE.Group();
  scene.add(debt);
  plane(0.3, 0.39, texMat(sheetTex('debt'), 0.85), debt, 0, 0, 0);
  const evid = new THREE.Group();
  scene.add(evid);
  plane(0.3, 0.39, texMat(sheetTex('evidence'), 0.85), evid, 0, 0, 0);
  const court = new THREE.Group();
  scene.add(court);
  plane(0.3, 0.39, texMat(sheetTex('court'), 0.85), court, 0, 0, 0);

  return {
    home, street, cafe, office, phone, phone2, homeClock, cafeClock, door,
    props: { papers, folder, folderOpen, debt, court, money, calendar, cafeSign, picture, evid },
  };
}
