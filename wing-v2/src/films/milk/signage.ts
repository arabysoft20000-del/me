import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { World, canvasTex } from './world';
import { mat } from '../../engine/envHQ';

type V3 = [number, number, number];

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

export function signTex(lines: string[], bg: string, fg: string, w = 1024, h = 384): THREE.CanvasTexture {
  return canvasTex(w, h, (c) => {
    const m = h * 0.04;
    const r = h * 0.12;
    c.fillStyle = bg;
    rr(c, m, m, w - 2 * m, h - 2 * m, r);
    c.fill();
    c.strokeStyle = '#ffffff';
    c.lineWidth = h * 0.03;
    rr(c, m * 2, m * 2, w - 4 * m, h - 4 * m, r * 0.7);
    c.stroke();
    const size = Math.round((h * 0.55) / lines.length);
    c.font = `900 ${size}px Cairo, sans-serif`;
    c.direction = 'rtl';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = fg;
    lines.forEach((line, i) => {
      c.fillText(line, w / 2, (h * (i + 0.5)) / lines.length);
    });
  });
}

export function makeSign(
  parent: THREE.Object3D,
  text: string,
  at: THREE.Vector3,
  yaw: number,
  width: number,
  height: number,
  bg = '#c8202a',
  fg = '#ffffff',
): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(at);
  g.rotation.y = yaw;

  const board = new THREE.Mesh(
    new RoundedBoxGeometry(width, height, 0.03, 3, 0.01),
    mat(bg, 'painted', 0.6, 0),
  );
  board.castShadow = true;
  board.receiveShadow = true;
  g.add(board);

  const canvasH = Math.max(64, Math.round((1024 * height) / width));
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 0.94, height * 0.9),
    new THREE.MeshStandardMaterial({
      map: signTex([text], bg, fg, 1024, canvasH),
      roughness: 0.5,
    }),
  );
  face.position.z = 0.023; // 8 mm in front of the 15 mm front face
  face.receiveShadow = true;
  g.add(face);

  parent.add(g);
  return g;
}

function box(parent: THREE.Object3D, s: V3, p: V3, m: THREE.Material): THREE.Mesh {
  const r = Math.min(0.006, Math.min(...s) / 2.5);
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(s[0], s[1], s[2], 2, r), m);
  mesh.position.set(p[0], p[1], p[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

const PATH: [number, number][] = [
  [0, 9], [0, -6], [-2, -7.5], [-5.5, -7.5], [-3, -6], [-3, 4], [-3, 5.5], [3, 5.5],
  [3, -7], [6.5, -7], [6.8, -6], [6.8, 6], [0, 6.2], [-7, 7.6], [4.5, 6.2],
];

// Path layout (metres along each segment):
// dash 0.4 long, gap 0.3 between slots (period 0.7),
// first slot starts 0.2 after a corner, last slot ends >= 0.2 before a corner.
// Every 4th slot is an arrowhead instead of a dash (the dash is skipped).
const DASH_LEN = 0.4;
const SLOT_PERIOD = 0.7;
const CORNER_CLEAR = 0.2;

/** round 18 hook: the long way to the milk. A zigzag branch of the same painted path runs the whole left aisle from the
 *  front cross segment to the dairy fridges, so frame 0 (HOOK_CAM, low in this aisle) opens on a winding road to a tiny
 *  far milk sign. Permanent (not per-shot), so every store shot that sees the left aisle shows the same floor. */
const HOOK_PATH: [number, number][] = [
  [-6.2, 6.4], [-5.65, 4.8], [-6.75, 3.2], [-5.65, 1.6], [-6.75, 0.0], [-5.65, -1.6], [-6.75, -3.2], [-5.65, -4.8], [-6.75, -6.4], [-6.2, -8.0],
];
/** the hook branch is painted denser (short dashes, small gaps) so each zig reads as a line from the raised hook camera */
const HOOK_DASH = { len: 0.26, period: 0.4, clear: 0.08, minGap: 0.25 };

function buildPath(): THREE.Group {
  const g = new THREE.Group();
  const placed: [number, number][] = [];
  addDashes(g, PATH, placed);
  addDashes(g, HOOK_PATH, placed, HOOK_DASH);
  return g;
}

function addDashes(g: THREE.Group, PATH: [number, number][], placed: [number, number][], o = { len: DASH_LEN, period: SLOT_PERIOD, clear: CORNER_CLEAR, minGap: 0.5 }) {
  const DL = o.len, SP = o.period, CC = o.clear;
  const yellow = mat('#f2c40f', 'painted', 0.5, 0);
  const dashGeo = new THREE.BoxGeometry(DL, 0.006, 0.12);
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0.14, 0);
  arrowShape.lineTo(-0.1, 0.12);
  arrowShape.lineTo(-0.1, -0.12);
  arrowShape.closePath();
  const arrowGeo = new THREE.ExtrudeGeometry(arrowShape, { depth: 0.006, bevelEnabled: false });
  arrowGeo.rotateX(-Math.PI / 2); // shape lies on the floor, tip along +x, 6 mm thick

  let idx = 0;
  let segBase = 0;
  for (let i = 0; i < PATH.length - 1; i++) {
    const [ax, az] = PATH[i];
    const [bx, bz] = PATH[i + 1];
    const dx = bx - ax;
    const dz = bz - az;
    const L = Math.hypot(dx, dz);
    const ux = dx / L;
    const uz = dz / L;
    const theta = Math.atan2(-uz, ux);
    const limit = L - CC;
    const base = segBase;
    segBase += L;

    for (let k = 0; ; k++) {
      const a = CC + k * SP; // slot start along segment
      if (a + DL > limit) break;
      const c = a + DL / 2; // slot centre

      const isArrow = idx % 4 === 3;
      const s0 = base + (isArrow ? c - 0.1 : a);
      const s1 = base + (isArrow ? c + 0.14 : a + DL);
      const px = ax + ux * c;
      const pz = az + uz * c;
      void s0;
      if (placed.some(([x, z]) => Math.hypot(x - px, z - pz) < o.minGap)) {
        idx++;
        continue;
      }
      void s1;
      placed.push([px, pz]);
      const mesh = new THREE.Mesh(isArrow ? arrowGeo : dashGeo, yellow);
      mesh.position.set(ax + ux * c, isArrow ? 0.008 : 0.011, az + uz * c);
      mesh.rotation.y = theta;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      g.add(mesh);
      idx++;
    }
  }
}

function buildWhatIf(w: World): void {
  const f = new THREE.Group();
  f.position.set(2.2, 0, 9.0);
  f.rotation.y = Math.PI; // door faces into the store (-z)

  const white = mat('#f4f6f8', 'painted', 0.5, 0);
  const metal = mat('#b8c0c8', 'painted', 0.35, 0.6);
  const blue = mat('#1f6fd0', 'painted', 0.5, 0);
  const shelfM = mat('#d9dee4', 'painted', 0.6, 0);

  // hollow body so the interior is visible through the glass door
  box(f, [1.0, 2.0, 0.04], [0, 1.0, -0.38], white);
  box(f, [0.04, 2.0, 0.8], [-0.48, 1.0, 0], white);
  box(f, [0.04, 2.0, 0.8], [0.48, 1.0, 0], white);
  box(f, [1.0, 0.04, 0.8], [0, 1.98, 0], white);
  box(f, [1.0, 0.06, 0.8], [0, 0.03, 0], white);

  // door frame + glass
  box(f, [1.0, 0.05, 0.04], [0, 1.975, 0.4], metal);
  box(f, [1.0, 0.05, 0.04], [0, 0.025, 0.4], metal);
  box(f, [0.05, 2.0, 0.04], [-0.475, 1.0, 0.4], metal);
  box(f, [0.05, 2.0, 0.04], [0.475, 1.0, 0.4], metal);

  // 4 inner shelves, each with a row of small cartons with blue tops
  for (const sy of [0.35, 0.8, 1.25, 1.7]) {
    box(f, [0.9, 0.02, 0.7], [0, sy, 0], shelfM);
    for (let k = 0; k < 5; k++) {
      const cx = -0.36 + k * 0.18;
      box(f, [0.12, 0.18, 0.1], [cx, sy + 0.108, 0], white);
      box(f, [0.12, 0.04, 0.1], [cx, sy + 0.218, 0], blue);
    }
  }

  makeSign(f, 'لبن', v(0, 2.16, 0), 0, 0.9, 0.3, '#1f6fd0');

  w.whatIf.add(f);
}

export function buildSignage(w: World): void {
  const s = w.store;

  makeSign(s, 'سوبرماركت', v(0, 2.65, 9.85), Math.PI, 2.4, 0.6, '#c8202a');

  // hanging aisle signs on two thin rods each up to the beam at y 4.4
  const hanging: [string, number, number, string, number, number][] = [
    ['شيبسي', -3, 0, '#e8731a', 1.6, 0.55],
    ['بسكوت', 3, 0, '#7a3fb0', 1.6, 0.55],
  ];
  const rodM = mat('#5a5f66', 'painted', 0.4, 0.8);
  for (const [text, x, z, bg, width, height] of hanging) {
    const y = 3.2;
    makeSign(s, text, v(x, y, z), 0, width, height, bg);
    const top = y + height / 2;
    const L = 4.4 - top;
    for (const side of [-1, 1]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, L, 6), rodM);
      rod.position.set(x + side * width * 0.35, top + L / 2, z);
      rod.castShadow = true;
      s.add(rod);
    }
  }

  makeSign(s, 'لبن', v(-5.5, 2.6, -9.35), 0, 2.0, 0.6, '#1f6fd0');
  makeSign(s, 'المخزن', v(-1.5, 2.45, -9.85), 0, 1.6, 0.45, '#444a52');
  makeSign(s, 'عيش', v(6.5, 2.3, -9.35), 0, 1.3, 0.5, '#b8742a');
  makeSign(s, 'بيض', v(-7.85, 2.0, 8), Math.PI / 2, 1.2, 0.5, '#d8a21a');

  s.add(buildPath());

  buildWhatIf(w);
  s.add(w.whatIf);
  w.whatIf.visible = false;
}
