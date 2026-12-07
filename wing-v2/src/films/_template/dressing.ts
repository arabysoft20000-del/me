import * as THREE from 'three';
import { kit, mat } from '../../engine/envHQ';
import { ROOM_X, World } from './world';

// Set dressing with the prop kit (Bible §22.4). Rules: >= 5 mm gap between a prop and the surface it rests on or hangs
// from (the guard's lift log must stay 0), no emissive lamp meshes, nothing between the camera and a character's face.
export function dressRoom(w: World) {
  const r = w.room;
  const X = ROOM_X;
  kit.plant(r, X - 3.0, -2.5, 1.1);
  kit.shelf(r, X - 2.2, -2.75, 1.0, 1.8);
  kit.frame(r, new THREE.Vector3(X - 0.6, 1.75, -2.94), new THREE.Vector3(0, 0, 1), 0.7, 0.5, kit.art(['#f1e4c8', '#2a7f8f', '#c8572e', '#e2b23a']));
  kit.curtain(r, X + 0.75, -2.9, 0.35, 2.3, '#c98a7a');
  kit.curtain(r, X + 2.45, -2.9, 0.35, 2.3, '#c98a7a');
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), mat('#6a2a2a', 'fabric', 0.95));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(X, 0.012, -0.6); // 12 mm over the floor
  rug.receiveShadow = true;
  r.add(rug);
}
