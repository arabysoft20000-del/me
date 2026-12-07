import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mat } from '../../engine/envHQ';
import { paint } from '../../engine/paint';
import { buildFixtures } from './fixtures';
import { buildSignage } from './signage';
import { buildDock } from './dock';

export const STORE_X = 0;
export const DOCK_X = 60;
export const SUN_DIR = new THREE.Vector3(0.35, 0.9, 0.25).normalize();

export function canvasTex(
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (!g) throw new Error('canvasTex: no 2d context');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export const DOOR = new THREE.Vector3(0, 0, 10);
export const CHECKOUT = new THREE.Vector3(5, 0, 7);
export const DAIRY = new THREE.Vector3(-5.5, 0, -9.1);
export const STOREROOM_DOOR = new THREE.Vector3(-1.5, 0, -10);
export const BREAD = new THREE.Vector3(6.5, 0, -8.5);
export const EGGS = new THREE.Vector3(-7, 0, 8);
export const FRUIT = new THREE.Vector3(-2, 0, 8.5);
export const TRUCK_REAR = new THREE.Vector3(60, 0, -3.5);

export const AISLE_X = { left: -6, chips: -3, centre: 0, biscuits: 3, right: 6 } as const;
export const SHELF_X = [-4.5, -1.5, 1.5, 4.5] as const;

export interface World {
  store: THREE.Group;
  dock: THREE.Group;
  whatIf: THREE.Group;
  path: THREE.Group;
  ceiling: THREE.Group;
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  material: THREE.Material,
  radius = 0,
): THREE.Mesh {
  const geo = radius > 0
    ? new RoundedBoxGeometry(w, h, d, 3, radius)
    : new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function buildWorld(scene: THREE.Scene): World {
  const store = new THREE.Group();
  store.name = 'store';
  const dock = new THREE.Group();
  dock.name = 'dock';
  dock.position.set(DOCK_X, 0, 0);
  const whatIf = new THREE.Group();
  whatIf.name = 'whatIf';
  whatIf.visible = false;
  const path = new THREE.Group();
  path.name = 'path';

  // Floor: light tiles, 16 x 20 m
  const floorMat = paint('tiles', { base: '#e8e2d4' });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 20), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  store.add(floor);

  // Exterior: sidewalk, curb, street, outside ground
  const concrete = mat('#bdb6aa', 'plaster', 0.9);
  const curbMat = mat('#d9d4ca', 'plaster', 0.8);
  const asphalt = mat('#3b3f45', 'painted', 0.9);
  const yellow = mat('#f2c230', 'painted', 0.6);
  const outside = mat('#c9c9c6', 'plaster', 0.95);
  addBox(store, 24, 0.12, 4.8, 0, -0.06, 12.5, concrete);
  addBox(store, 24, 0.24, 0.1, 0, -0.12, 15.0, curbMat);
  addBox(store, 60, 0.12, 10.8, 0, -0.18, 20.6, asphalt);
  addBox(store, 120, 0.12, 33.95, 0, -0.18, 43.025, outside);
  for (let x = -24; x <= 24; x += 6) {
    addBox(store, 2, 0.02, 0.15, x, -0.125, 20.6, yellow);
  }
  addBox(store, 2.0, 0.02, 1.0, 0, 0.01, 10.9, mat('#3a3d42', 'painted'));
  for (const sx of [-2.2, 2.2]) {
    addBox(store, 0.9, 0.6, 0.9, sx, 0.3, 11.2, mat('#9a948a', 'plaster'));
    const shrub = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 16), mat('#3f7a3a', 'painted'));
    shrub.position.set(sx, 0.9, 11.2);
    shrub.castShadow = true;
    store.add(shrub);
  }

  // Walls
  const plaster = mat('#f3ead8', 'plaster', 0.8, 0);
  const band = mat('#c8302a', 'plaster', 0.6, 0);
  const H = 4.2;
  const noCast = (m: THREE.Object3D) => { m.userData.noCast = true; return m; };
  const T = 0.2;

  noCast(addBox(store, T, H, 20, -8.1, H / 2, 0, plaster)); // left
  noCast(addBox(store, T, H, 20, 8.1, H / 2, 0, plaster)); // right
  noCast(addBox(store, 16.4, H, T, 0, H / 2, -10.1, plaster)); // back

  // Front wall with 2.4 x 2.1 door opening centred at x=0
  noCast(addBox(store, 6.8, H, T, -4.6, H / 2, 10, plaster)); // left segment
  noCast(addBox(store, 6.8, H, T, 4.6, H / 2, 10, plaster)); // right segment
  noCast(addBox(store, 2.4, H - 2.1, T, 0, 2.1 + (H - 2.1) / 2, 10, plaster)); // lintel

  // Red band strips, 8 mm off the inside faces
  const bandY = 2.5;
  noCast(addBox(store, 0.02, 0.3, 20, -7.882, bandY, 0, band)); // left inside
  noCast(addBox(store, 0.02, 0.3, 20, 7.882, bandY, 0, band)); // right inside
  noCast(addBox(store, 16, 0.3, 0.02, 0, bandY, -9.882, band)); // back inside
  noCast(addBox(store, 6.8, 0.3, 0.02, -4.6, bandY, 9.882, band)); // front left
  noCast(addBox(store, 6.8, 0.3, 0.02, 4.6, bandY, 9.882, band)); // front right

  // Sliding glass entrance: two panels slightly open, metal frames
  const frameMat = mat('#8a9098', 'metal', 0.35, 0.8);
  const panelX = [-1.75, 1.75];
  const panelRot = [0, 0];
  panelX.forEach((px, i) => {
    const g = new THREE.Group();
    g.position.set(px, 0, 10.17);
    g.rotation.y = panelRot[i];
    addBox(g, 1.2, 0.06, 0.06, 0, 0.03, 0, frameMat, 0.01); // bottom rail
    addBox(g, 1.2, 0.06, 0.06, 0, 2.08, 0, frameMat, 0.01); // top rail
    addBox(g, 0.05, 2.1, 0.06, -0.575, 1.05, 0, frameMat, 0.01); // outer stile
    addBox(g, 0.05, 2.1, 0.06, 0.575, 1.05, 0, frameMat, 0.01); // inner stile
    store.add(g);
  });

  // Ceiling beams (open top): 5 beams at y=4.4, spanning x -8..8
  const ceiling = new THREE.Group();
  const beamMat = mat('#b9b2a4', 'metal', 0.5, 0.3);
  for (const z of [-8, -4, 0, 4, 8]) {
    noCast(addBox(ceiling, 16, 0.3, 0.25, 0, 4.4, z, beamMat, 0.02));
  }

  store.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  buildFixtures(store);

  const world: World = { store, dock, whatIf, path, ceiling };
  buildSignage(world);
  buildDock(dock);

  scene.add(store, dock, whatIf, path, ceiling);
  // re-apply shadow flags after all traversals so roofless-only meshes stay non-casting
  store.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = !o.userData.noCast; });
  return world;
}
