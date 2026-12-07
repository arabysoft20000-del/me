import * as THREE from 'three';
import { paint } from '../../engine/paint';

// The sets (Bible §22): build each set in its own group, far apart on X. Walls/floors here; small props go in dressing.ts.
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const SUN_DIR = V(0.45, 0.8, 0.4).normalize();
export const ROOM_X = 0;
export const WINDOW = { center: V(1.6, 1.55, -2.93), width: 1.5, height: 1.25 };

export interface World { room: THREE.Group }

function box(w: number, h: number, d: number, m: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  p.add(o);
  return o;
}
const flat = (c: string, rough = 0.9) => new THREE.MeshStandardMaterial({ color: c, roughness: rough });

export function buildWorld(scene: THREE.Scene): World {
  const room = new THREE.Group();
  scene.add(room);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 8), paint('wood', { base: '#b98a5a', grime: 0 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(ROOM_X, 0, 0.5);
  floor.receiveShadow = true;
  room.add(floor);
  const wall = flat('#f1dfbf', 0.92);
  // back wall with a window opening (4 pieces) at WINDOW
  box(4.45, 3.2, 0.2, wall, room, ROOM_X - 1.375, 1.6, -3.05); // -3.6 .. 0.85 (window left edge)
  box(1.25, 3.2, 0.2, wall, room, ROOM_X + 2.975, 1.6, -3.05); // 2.35 (window right edge) .. 3.6
  box(1.5, 0.92, 0.2, wall, room, ROOM_X + 1.6, 0.46, -3.05);
  box(1.5, 1.03, 0.2, wall, room, ROOM_X + 1.6, 2.69, -3.05);
  box(0.2, 3.2, 8, flat('#e7cfa6', 0.92), room, ROOM_X - 3.6, 1.6, 0.5);
  box(0.2, 3.2, 8, flat('#e7cfa6', 0.92), room, ROOM_X + 3.6, 1.6, 0.5);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.25), new THREE.MeshBasicMaterial({ color: '#9fd0f0', toneMapped: false }));
  sky.position.set(ROOM_X + 1.6, 1.55, -3.2);
  room.add(sky);
  return { room };
}
