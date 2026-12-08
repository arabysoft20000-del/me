import * as THREE from 'three';
import { mat } from '../../engine/envHQ';
import { paint } from '../../engine/paint';
import {
  aimBeam, banana, bananaScreenTex, beam, blueprintDraw, box, brainTex, canvasTex, coneSensor, irisTex, lampStand, magnifier, mesh,
  mixBowl, paintPot, rbox, screenMat, sign, spectrumDraw, swatchDraw, V,
} from './props';

// yellow: six sets, each its own group far apart on X; film.ts shows only the set(s) a frame needs.
//   ROOM   x=0    the hero's room: the giant phone with the banana, the paint table
//   PIX    x=60   inside the screen: a wall of red / green / blue sub-pixels
//   EYE    x=120  a giant eyeball in a studio (the fly-through portal into the eye)
//   HALL   x=160  inside the eye: three cone sensors (R, G, B), the empty yellow slot, the brain
//   NATURE x=200  a banana plant in the sun, the spectrum board
//   LAB    x=240  the engineers' lab: red / green / blue lamps lighting a white wall (real light mixing)
export const SUN_DIR = V(0.4, 0.85, 0.35).normalize();
export const X = { room: 0, pix: 60, eye: 120, hall: 160, nature: 200, lab: 240 } as const;
export type SetName = keyof typeof X;

// anchors used by the shots
export const PHONE = V(0, 1.08, -1.6); // centre of the phone; the screen faces +z
export const SCREEN_Z = -1.6 + 0.05 + 0.012;
/** the banana's centre on the screen */
export const BANANA_ON_SCREEN = V(0, 1.12, SCREEN_Z);
export const HERO_ROOM = V(-0.78, 0, -0.95);
export const TABLE = V(3.2, 0.55, -1.5); // top centre of the paint table
export const BOWL = V(3.2, 0.565, -1.3);
export const POT_R = V(2.72, 0.565, -1.72);
export const POT_G = V(3.68, 0.565, -1.72);
export const HERO_PAINT = V(3.2, 0, -0.55);
export const EYEBALL = V(120, 2.35, -2.6);
export const EYE_R = 1.75;
export const HERO_EYE = V(118.75, 0, -0.35);
export const CONE_X = [-1.0, 0, 1.0].map((x) => X.hall + x);
export const CONE_Z = -1.3;
export const SLOT = V(X.hall + 2.05, 0, CONE_Z);
export const BRAIN = V(X.hall, 3.25, -4.3);
export const HERO_HALL = V(X.hall - 1.55, 0, -0.75);
export const PLANT = V(X.nature, 0, -2.2);
export const BUNCH = V(X.nature + 0.32, 1.95, -1.95);
export const HERO_NATURE = V(X.nature - 0.85, 0, -1.45);
export const SPECTRUM = V(X.nature + 2.7, 1.75, -1.6);
export const WALL_Z = -3.0;
export const LAMP_X = [-0.5, 0, 0.5].map((x) => X.lab + x);
export const LAMP_Z = 2.2;
export const ENG1 = V(X.lab - 1.75, 0, 0.35);
export const ENG2 = V(X.lab + 1.75, 0, 0.35);
export const SPOT_AIM = [V(X.lab - 0.36, 2.1, WALL_Z + 0.11), V(X.lab + 0.36, 2.1, WALL_Z + 0.11), V(X.lab, 1.62, WALL_Z + 0.11)];
export const PIX_WALL_Z = -2;

export interface World {
  sets: Record<SetName, THREE.Group>;
  screens: THREE.MeshStandardMaterial[];
  mag: ReturnType<typeof magnifier>;
  magHandleLen: number;
  bowl: ReturnType<typeof mixBowl>;
  pour: { red: THREE.Mesh; green: THREE.Mesh };
  paintSigns: { q: THREE.Object3D; a: THREE.Object3D };
  cones: { bulbM: THREE.MeshStandardMaterial; light: THREE.PointLight; tip: THREE.Vector3 }[];
  cables: THREE.CatmullRomCurve3[];
  pulses: THREE.Mesh[];
  bubble: THREE.Object3D;
  brainGlow: THREE.PointLight;
  rays: { yellow: THREE.Mesh; red: THREE.Mesh; green: THREE.Mesh; sun: THREE.Mesh };
  lamps: { lensM: THREE.MeshStandardMaterial; spot: THREE.SpotLight; head: THREE.Object3D }[];
  bananaHeld: THREE.Object3D;
}

const flat = (c: string, r = 0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: r });

function floor(p: THREE.Object3D, w: number, d: number, m: THREE.Material, z = 0) {
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m);
  f.rotation.x = -Math.PI / 2;
  f.position.set(0, 0, z);
  f.receiveShadow = true;
  f.name = 'floor';
  p.add(f);
  return f;
}

function skyTex(top: string, bottom: string, sun = false) {
  return canvasTex(256, 512, (c, W, H) => {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,0.8)';
    for (const [x, y, r] of [[40, 150, 22], [62, 142, 28], [88, 152, 20], [180, 210, 18], [200, 202, 24], [222, 212, 16]] as const) {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }
    if (sun) {
      c.fillStyle = '#fff6c0';
      c.beginPath();
      c.arc(190, 90, 26, 0, Math.PI * 2);
      c.fill();
    }
  });
}

/** a backdrop: a big curved plane (a photo cyc) behind a set */
function backdrop(p: THREE.Object3D, tex: THREE.Texture, r: number, h: number, z: number, y0 = -0.5) {
  const geo = new THREE.CylinderGeometry(r, r, h, 48, 1, true, Math.PI * 0.62, Math.PI * 0.76);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false }));
  m.position.set(0, y0 + h / 2, z);
  m.rotation.y = Math.PI;
  m.userData.noHQ = true;
  m.name = 'backdrop';
  p.add(m);
  return m;
}

export function buildWorld(scene: THREE.Scene): World {
  const sets = {} as Record<SetName, THREE.Group>;
  for (const k of Object.keys(X) as SetName[]) {
    const g = new THREE.Group();
    g.name = k;
    g.position.set(X[k], 0, 0);
    scene.add(g);
    sets[k] = g;
  }
  const screens: THREE.MeshStandardMaterial[] = [];

  // ================================================================ ROOM (x = 0)
  const R = sets.room;
  floor(R, 14, 12, paint('wood', { base: '#c98d55', grime: 0 }));
  const wallM = flat('#7cc8e8', 0.9);
  box(R, 14, 4.6, 0.2, wallM, 0, 2.3, -3.2, 'backWall');
  box(R, 0.2, 4.6, 12, flat('#f2a3b8', 0.9), -5.2, 2.3, 0, 'leftWall');
  box(R, 0.2, 4.6, 12, flat('#f2a3b8', 0.9), 6.4, 2.3, 0, 'rightWall');
  box(R, 14, 0.16, 0.05, flat('#ffffff', 0.6), 0, 0.08, -3.08, 'skirting');
  // window (sky behind) on the back wall, right of the paint table
  const winSky = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.3), new THREE.MeshBasicMaterial({ map: skyTex('#3a8ae0', '#bfe6ff', true), fog: false }));
  winSky.position.set(-3.1, 2.2, -3.08);
  winSky.userData.noHQ = true;
  R.add(winSky);
  for (const [w, h, x, y] of [[1.8, 0.1, -3.1, 2.9], [1.8, 0.1, -3.1, 1.5], [0.1, 1.5, -4.0, 2.2], [0.1, 1.5, -2.2, 2.2], [0.06, 1.3, -3.1, 2.2]] as const)
    box(R, w, h, 0.1, flat('#ffffff', 0.5), x, y, -3.04);
  // the phone on its stand
  box(R, 1.0, 0.32, 0.5, mat('#a86a3a', 'wood', 0.6), 0, 0.16, -1.62, 'phoneStand');
  rbox(R, 0.86, 1.66, 0.1, 0.08, mat('#1d1f26', 'ceramic', 0.4), PHONE.x, PHONE.y, PHONE.z, 'phoneBody');
  const scr = screenMat(bananaScreenTex());
  screens.push(scr);
  mesh(new THREE.PlaneGeometry(0.77, 1.56), scr, R, PHONE.x, PHONE.y, SCREEN_Z, 'phoneScreen').castShadow = false;
  mesh(new THREE.CapsuleGeometry(0.03, 0.12, 4, 8), mat('#0c0c10', 'painted', 0.4), R, 0, PHONE.y + 0.74, SCREEN_Z + 0.012).rotation.z = Math.PI / 2;
  box(R, 0.04, 0.22, 0.05, mat('#2a2d36', 'painted', 0.4), 0.445, PHONE.y + 0.35, PHONE.z, 'phoneButton');
  // the paint table
  box(R, 1.7, 0.06, 1.0, mat('#e8e1d2', 'wood', 0.6), TABLE.x, TABLE.y - 0.03, TABLE.z, 'tableTop');
  for (const [dx, dz] of [[-0.75, -0.42], [0.75, -0.42], [-0.75, 0.42], [0.75, 0.42]]) box(R, 0.07, 0.52, 0.07, mat('#8a5a32', 'wood', 0.6), TABLE.x + dx, 0.26, TABLE.z + dz);
  const potR = paintPot('#e0261c');
  potR.position.copy(POT_R).add(V(0, 0.008, 0));
  R.add(potR);
  const potG = paintPot('#1fae3a');
  potG.position.copy(POT_G).add(V(0, 0.008, 0));
  R.add(potG);
  const bowl = mixBowl();
  bowl.g.position.copy(BOWL).add(V(0, 0.008, 0));
  R.add(bowl.g);
  const pourRed = mesh(new THREE.CylinderGeometry(0.022, 0.018, 1, 12), mat('#e0261c', 'painted', 0.25), R, 0, 0, 0, 'pourRed');
  const pourGreen = mesh(new THREE.CylinderGeometry(0.022, 0.018, 1, 12), mat('#1fae3a', 'painted', 0.25), R, 0, 0, 0, 'pourGreen');
  pourRed.visible = pourGreen.visible = false;
  // brushes in a jar
  mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.16, 20), mat('#9ad0e8', 'ceramic', 0.3), R, TABLE.x + 0.62, TABLE.y + 0.088, TABLE.z - 0.25);
  for (const [dx, col] of [[-0.02, '#e0261c'], [0.025, '#1fae3a']] as const) {
    const b = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8), mat('#d8b070', 'wood', 0.5), R, TABLE.x + 0.62 + dx, TABLE.y + 0.25, TABLE.z - 0.25);
    b.rotation.z = dx * 6;
    mesh(new THREE.ConeGeometry(0.02, 0.06, 8), mat(col, 'painted', 0.4), b, 0, 0.2, 0);
  }
  const qSign = sign(R, ['أحمر + أخضر = ؟'], V(3.2, 2.1, -3.08), 0, 1.5, 0.5, '#ffffff', '#2a2a33', { board: '#2a2a33' });
  const aSign = sign(R, ['أحمر + أخضر = بني'], V(3.2, 2.1, -3.02), 0, 1.5, 0.5, '#6b4226', '#ffffff', { board: '#2a2a33' });
  aSign.visible = false;
  // a shelf of colours on the left wall area
  box(R, 1.4, 0.05, 0.3, mat('#8a5a32', 'wood', 0.6), -3.1, 1.05, -2.92);
  for (let i = 0; i < 5; i++) mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 16), mat(['#e0261c', '#ff9a1a', '#1fae3a', '#2a5bf0', '#9a3ad0'][i], 'painted', 0.4), R, -3.65 + i * 0.27, 1.19, -2.92);

  const mag = magnifier();
  scene.add(mag.g);
  mag.g.visible = false;

  // ================================================================ PIX (x = 60): the sub-pixel wall
  const PX = sets.pix;
  box(PX, 14, 12, 0.1, flat('#050507', 0.9), 0, 5, PIX_WALL_Z - 0.08, 'pixBack');
  floor(PX, 14, 10, flat('#121218', 0.9));
  const COLS = 26, ROWS = 34, CW = 0.36, CH = 0.36;
  const bar = new THREE.BoxGeometry(0.095, 0.3, 0.045);
  const onM = [new THREE.MeshStandardMaterial({ color: '#ff2a1a', emissive: '#ff2a1a', emissiveIntensity: 0.35, roughness: 0.35 }), new THREE.MeshStandardMaterial({ color: '#1aff3a', emissive: '#1aff3a', emissiveIntensity: 0.35, roughness: 0.35 }), new THREE.MeshStandardMaterial({ color: '#2a4cff', emissive: '#2a4cff', emissiveIntensity: 0.35, roughness: 0.35 })];
  const offM = new THREE.MeshStandardMaterial({ color: '#15161c', roughness: 0.5 });
  // sample the banana picture: yellow pixels light R + G, sky pixels light G + B (cyan-blue), nothing lights all three
  const pic = document.createElement('canvas');
  pic.width = COLS;
  pic.height = ROWS;
  const pg = pic.getContext('2d')!;
  const src = (bananaScreenTex().image as HTMLCanvasElement);
  pg.drawImage(src, 0, ROWS * 0.0, COLS, ROWS);
  const px = pg.getImageData(0, 0, COLS, ROWS).data;
  const counts = [0, 0, 0, 0];
  const lit: boolean[][] = [];
  for (let j = 0; j < ROWS; j++)
    for (let i = 0; i < COLS; i++) {
      const k = (j * COLS + i) * 4;
      const r = px[k], g = px[k + 1], b = px[k + 2];
      // the banana, zoomed in: a fat crescent band through the middle of the wall (only R + G lit there)
      const u = (i - COLS / 2 + 0.5) / (COLS / 2), v = (j - ROWS * 0.5 + 0.5) / (ROWS / 2);
      const yellow = Math.abs(v - 0.35 * u * u + 0.12) < 0.32 && Math.abs(u) < 0.92;
      const L = yellow ? [true, true, false] : [r > 200, g > 110, b > 120];
      lit.push(L);
      L.forEach((on, c) => (on ? counts[c]++ : counts[3]++));
    }
  const inst = [0, 1, 2].map((c) => new THREE.InstancedMesh(bar, onM[c], counts[c]));
  const instOff = new THREE.InstancedMesh(bar, offM, counts[3]);
  const nOn = [0, 0, 0];
  let nOff = 0;
  const mtx = new THREE.Matrix4();
  for (let j = 0; j < ROWS; j++)
    for (let i = 0; i < COLS; i++) {
      const L = lit[j * COLS + i];
      for (let c = 0; c < 3; c++) {
        mtx.makeTranslation((i - COLS / 2) * CW + (c - 1) * 0.115, (ROWS - 1 - j) * CH + 0.3, PIX_WALL_Z + 0.02);
        if (L[c]) inst[c].setMatrixAt(nOn[c]++, mtx);
        else instOff.setMatrixAt(nOff++, mtx);
      }
    }
  for (const m of [...inst, instOff]) {
    m.castShadow = false;
    m.receiveShadow = true;
    m.userData.noHQ = true;
    PX.add(m);
  }

  // ================================================================ EYE (x = 120): the giant eyeball
  const E = sets.eye;
  floor(E, 16, 14, flat('#c9b6f0', 0.8));
  backdrop(E, skyTex('#9a7ae8', '#e6dcff'), 9, 12, 2);
  mesh(new THREE.CylinderGeometry(0.75, 0.95, 0.6, 40), mat('#ffffff', 'painted', 0.5), E, 0, 0.3, EYEBALL.z, 'eyePedestal');
  const ball = mesh(new THREE.SphereGeometry(EYE_R, 64, 48), new THREE.MeshStandardMaterial({ color: '#fbfaf6', roughness: 0.35 }), E, 0, EYEBALL.y, EYEBALL.z, 'eyeball');
  void ball;
  // iris and pupil: spherical caps just proud of the ball (no flat plane on a curved face)
  const cap = (r: number, th: number, m: THREE.Material, name: string) => {
    const s = mesh(new THREE.SphereGeometry(r, 64, 24, 0, Math.PI * 2, 0, th), m, E, 0, EYEBALL.y, EYEBALL.z, name);
    s.rotation.x = Math.PI / 2;
    return s;
  };
  const irisM = new THREE.MeshStandardMaterial({ map: irisTex(), roughness: 0.3 });
  cap(EYE_R + 0.014, 0.52, irisM, 'iris');
  cap(EYE_R + 0.03, 0.22, new THREE.MeshBasicMaterial({ color: '#000000' }), 'pupil');
  const cornea = cap(EYE_R + 0.09, 0.62, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.03, transparent: true, opacity: 0.04, depthWrite: false }), 'cornea');
  cornea.castShadow = false;
  cornea.userData.noHQ = true;
  // red veins as thin tubes over the white
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    const pts = [0, 1, 2, 3].map((k) => {
      const th = 0.66 + k * 0.22;
      const ph = a + Math.sin(k * 1.7 + i) * 0.12;
      return new THREE.Vector3(Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)).multiplyScalar(EYE_R + 0.012).add(V(0, EYEBALL.y, EYEBALL.z));
    });
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.012, 6), mat('#e05a6a', 'painted', 0.5), E).castShadow = false;
  }
  sign(E, ['عينك'], V(0, 0.32, EYEBALL.z + 0.98), 0, 1.0, 0.36, '#ff4f9a', '#ffffff');
  for (const [x, z, s] of [[-3.4, -3.2, 1.2], [3.6, -3.6, 1.0]] as const) {
    mesh(new THREE.SphereGeometry(s * 0.5, 32, 24), mat('#ffd0e8', 'painted', 0.5), E, x, s * 0.5, z);
  }

  // ================================================================ HALL (x = 160): inside the eye
  const HL = sets.hall;
  floor(HL, 16, 14, flat('#f0a8c0', 0.85));
  const wallH = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.2, 7, 64, 1, true, Math.PI * 0.55, Math.PI * 0.9), new THREE.MeshStandardMaterial({ color: '#8a4aa8', roughness: 0.9, side: THREE.BackSide }));
  wallH.position.set(0, 3.5, 0.5);
  wallH.rotation.y = Math.PI;
  wallH.receiveShadow = true;
  wallH.name = 'hallWall';
  HL.add(wallH);
  const cols = ['#e8232a', '#1fbf3a', '#2a5bf0'];
  const names = ['أحمر', 'أخضر', 'أزرق'];
  const cones: World['cones'] = [];
  cols.forEach((col, i) => {
    const s = coneSensor(col);
    s.g.scale.setScalar(0.78);
    s.g.position.set(CONE_X[i] - X.hall, 0, CONE_Z);
    HL.add(s.g);
    const light = new THREE.PointLight(col, 0, 4.5, 1.4);
    light.position.set(CONE_X[i], 1.9, CONE_Z + 0.45);
    scene.add(light);
    cones.push({ bulbM: s.bulbM, light, tip: V(CONE_X[i], 1.5, CONE_Z) });
    sign(HL, [names[i]], V(CONE_X[i] - X.hall, 0.82, CONE_Z + 0.24), 0, 0.5, 0.17, col, '#ffffff', { board: '#ffffff' });
  });
  // the empty yellow slot: a bare drum, a dashed ring and a crossed-out sign
  mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.24, 40), mat('#d8c8d4', 'painted', 0.6), HL, SLOT.x - X.hall, 0.12, SLOT.z, 'emptySlot');
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    const d = mesh(new THREE.BoxGeometry(0.13, 0.03, 0.05), mat('#ffd21a', 'painted', 0.5), HL, SLOT.x - X.hall + Math.cos(a) * 0.34, 0.255 + 0.008, SLOT.z + Math.sin(a) * 0.34);
    d.rotation.y = -a + Math.PI / 2;
  }
  sign(HL, ['أصفر'], V(SLOT.x - X.hall, 0.95, SLOT.z), 0, 0.8, 0.38, '#ffd21a', '#3a2a00', {
    draw: (c, W, H) => {
      c.strokeStyle = '#e8232a';
      c.lineWidth = H * 0.12;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(W * 0.15, H * 0.2);
      c.lineTo(W * 0.85, H * 0.8);
      c.moveTo(W * 0.85, H * 0.2);
      c.lineTo(W * 0.15, H * 0.8);
      c.stroke();
    },
  });
  box(HL, 0.06, 0.6, 0.06, mat('#5a5a66', 'metal', 0.5), SLOT.x - X.hall, 0.5, SLOT.z - 0.04);
  // the brain on its tower, cables from each cone tip
  mesh(new THREE.CylinderGeometry(0.55, 0.75, 2.5, 40), mat('#f3e6ee', 'painted', 0.5), HL, 0, 1.25, BRAIN.z, 'brainTower');
  const bt = brainTex();
  for (const s of [-1, 1]) {
    const h = mesh(new THREE.SphereGeometry(0.42, 48, 32), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.55 }), HL, s * 0.2, BRAIN.y, BRAIN.z, 'brain');
    h.scale.set(0.78, 0.82, 1.15);
  }
  const brainGlow = new THREE.PointLight('#ffe14a', 0, 4, 1.5);
  brainGlow.position.copy(BRAIN).add(V(0, 0.4, 1.2));
  scene.add(brainGlow);
  const bubble = sign(HL, ['أصفر!'], V(0, 4.2, BRAIN.z + 0.2), 0, 1.2, 0.5, '#ffd21a', '#3a2a00', { board: '#ffffff' });
  bubble.visible = false;
  const cables: THREE.CatmullRomCurve3[] = [];
  cones.forEach((c, i) => {
    const a = c.tip.clone().add(V(-X.hall, 0.2, -0.1));
    const b = BRAIN.clone().add(V(-X.hall + (i - 1) * 0.35, -0.5, 0.45));
    const curve = new THREE.CatmullRomCurve3([a, a.clone().add(V(0, 0.6, -0.4)), b.clone().add(V(0, -0.6, 0.9)), b]);
    mesh(new THREE.TubeGeometry(curve, 40, 0.035, 8), mat(cols[i], 'painted', 0.5), HL, 0, 0, 0, 'cable');
    cables.push(new THREE.CatmullRomCurve3(curve.points.map((p) => p.clone().add(V(X.hall, 0, 0)))));
  });
  const pulses = cols.map((col) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.3 }));
    m.visible = false;
    scene.add(m);
    return m;
  });
  // eye-wall dressing: soft spheres (rods) along the wall
  for (let k = 0; k < 9; k++) {
    const a = Math.PI * 0.7 + k * 0.08 * Math.PI;
    mesh(new THREE.SphereGeometry(0.22, 20, 14), mat('#c06ad0', 'painted', 0.6), HL, Math.sin(a) * 5.6, 0.22 + (k % 3) * 0.02, 0.5 + Math.cos(a) * 5.6);
  }

  // ================================================================ NATURE (x = 200)
  const N = sets.nature;
  floor(N, 40, 30, mat('#6ccf3a', 'leaf', 0.85), -4);
  backdrop(N, skyTex('#1f78d8', '#bfe8ff', true), 14, 18, 4, -1);
  for (const [x, z, s, col] of [[-6, -9, 4, '#4fb03a'], [5, -10, 5, '#5cc040'], [-1, -12, 4.5, '#47a636'], [9, -7, 3, '#68c848']] as const) {
    const h = mesh(new THREE.SphereGeometry(s, 40, 24), mat(col, 'leaf', 0.9), N, x, -s * 0.55, z);
    h.castShadow = false;
  }
  const trunkM = mat('#7a8a3a', 'wood', 0.7);
  mesh(new THREE.CylinderGeometry(0.15, 0.22, 2.4, 20), trunkM, N, PLANT.x - X.nature, 1.2, PLANT.z, 'trunk');
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const leaf = mesh(new THREE.SphereGeometry(1, 24, 12), mat(i % 2 ? '#2fae3a' : '#3cc84a', 'leaf', 0.6), N, 0, 0, 0, 'leaf');
    leaf.scale.set(1.15, 0.035, 0.3);
    leaf.position.set(PLANT.x - X.nature + Math.cos(a) * 0.95, 2.45 + Math.sin(i * 2.1) * 0.15, PLANT.z + Math.sin(a) * 0.95);
    leaf.rotation.set(0, -a, -0.35);
  }
  const bunch = new THREE.Group();
  bunch.position.copy(BUNCH).add(V(-X.nature, 0, 0));
  N.add(bunch);
  mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.7, 10), trunkM, bunch, -0.05, 0.35, 0).rotation.z = 0.5;
  for (let i = 0; i < 9; i++) {
    const b = banana(0.36, 0.05);
    const row = Math.floor(i / 3), k = i % 3;
    b.position.set(-0.06 + k * 0.1, -row * 0.13, (k - 1) * 0.09);
    b.rotation.set(0, (k - 1) * 0.5 - 1.3, 1.25);
    bunch.add(b);
  }
  sign(N, [], V(SPECTRUM.x - X.nature, SPECTRUM.y, SPECTRUM.z), -0.32, 1.45, 1.0, '#26263a', '#ffffff', { draw: spectrumDraw });
  for (const dx of [-0.62, 0.62]) {
    const post = box(N, 0.07, SPECTRUM.y, 0.07, mat('#6a4a2a', 'wood', 0.7), SPECTRUM.x - X.nature + dx * Math.cos(0.32), SPECTRUM.y / 2 - 0.25, SPECTRUM.z - 0.06 + dx * Math.sin(0.32));
    void post;
  }
  for (const [x, z] of [[-2.5, -1.2], [1.4, 0.6], [3.6, -2.8], [-3.6, -3.4]] as const) {
    mesh(new THREE.SphereGeometry(0.35, 20, 14), mat('#3a9a3a', 'leaf', 0.8), N, x, 0.22, z);
    for (let f = 0; f < 3; f++) mesh(new THREE.SphereGeometry(0.06, 10, 8), mat(['#ff5a8a', '#ffffff', '#ff9a1a'][f], 'painted', 0.5), N, x + (f - 1) * 0.18, 0.5, z + 0.2);
  }
  const bananaHeld = banana(0.3, 0.045);
  bananaHeld.visible = false;
  scene.add(bananaHeld);

  // ================================================================ LAB (x = 240)
  const L = sets.lab;
  floor(L, 14, 12, mat('#d6dae0', 'tile', 0.6));
  box(L, 12, 4.8, 0.2, flat('#cfcfcc', 0.95), 0, 2.4, WALL_Z - 0.1, 'whiteWall');
  box(L, 0.2, 4.8, 10, flat('#3a4a6a', 0.9), -5.2, 2.4, 0, 'labLeft');
  box(L, 0.2, 4.8, 10, flat('#3a4a6a', 0.9), 5.2, 2.4, 0, 'labRight');
  const lamps: World['lamps'] = [];
  const lampCols = ['#ff2a1a', '#22ff3a', '#2a50ff'];
  LAMP_X.forEach((x, i) => {
    const s = lampStand(lampCols[i]);
    s.g.position.set(x - X.lab, 0, LAMP_Z);
    L.add(s.g);
    s.head.lookAt(SPOT_AIM[i].clone().add(V(-X.lab, 0, 0)).add(V(X.lab, 0, 0)));
    const spot = new THREE.SpotLight(lampCols[i], 0, 14, 0.16, 0.25, 1.0);
    spot.position.set(x, 1.45, LAMP_Z - 0.2);
    spot.target.position.copy(SPOT_AIM[i]);
    scene.add(spot, spot.target);
    lamps.push({ lensM: s.lensM, spot, head: s.head });
  });
  sign(L, ['16,000,000 لون'], V(3.1, 2.45, WALL_Z + 0.01), 0, 1.6, 1.3, '#1d1f2a', '#ffffff', { draw: swatchDraw, size: 150 });
  // easel with the blueprint
  const easel = new THREE.Group();
  easel.position.set(-2.9 + 0.0, 0, -0.9);
  easel.rotation.y = 0.5;
  L.add(easel);
  for (const dx of [-0.45, 0.45]) box(easel, 0.06, 1.9, 0.06, mat('#8a5a32', 'wood', 0.6), dx, 0.95, 0);
  sign(easel, ['الثغرة!'], V(0, 1.45, 0.06), 0, 1.3, 1.0, '#1f4f9a', '#ffe600', { draw: blueprintDraw, size: 120 });
  box(easel, 1.1, 0.05, 0.14, mat('#8a5a32', 'wood', 0.6), 0, 0.9, 0.05);
  // a workbench
  box(L, 1.6, 0.08, 0.7, mat('#c9a070', 'wood', 0.6), 3.4, 0.9, -1.8);
  for (const [dx, dz] of [[-0.7, -0.28], [0.7, -0.28], [-0.7, 0.28], [0.7, 0.28]]) box(L, 0.07, 0.86, 0.07, mat('#5a5f6a', 'metal', 0.5), 3.4 + dx, 0.43, -1.8 + dz);
  mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.2, 20), mat('#e8c020', 'painted', 0.5), L, 3.0, 1.048, -1.8);
  box(L, 0.4, 0.18, 0.3, mat('#d0402a', 'painted', 0.5), 3.7, 1.034, -1.75);

  // rays (scene root, aimed per frame)
  const rays = { yellow: beam('#ffe21a', 0.1), red: beam('#ff2a1a', 0.09), green: beam('#22ff3a', 0.09), sun: beam('#ffe21a', 0.05) };
  for (const r of Object.values(rays)) {
    r.visible = false;
    scene.add(r);
  }
  aimBeam(rays.yellow, V(0, 0, 0), V(0, 1, 0));

  return {
    sets, screens, mag, magHandleLen: 0.58, bowl, pour: { red: pourRed, green: pourGreen },
    paintSigns: { q: qSign, a: aSign }, cones, cables, pulses, bubble, brainGlow, rays, lamps, bananaHeld,
  };
}
