import * as THREE from 'three';
import { kit } from '../../engine/envHQ';
import { World } from './world';

// Set dressing with the prop kit (Bible §22.4): >= 5 mm gaps, no emissive lamps, nothing between camera and a face.
export function dressSets(w: World) {
  const r = w.sets.room;
  kit.plant(r, -4.4, -2.5, 1.3);
  kit.plant(r, 5.6, -2.4, 1.1, '#3a7ab8');
  kit.frame(r, new THREE.Vector3(1.75, 2.45, -3.09), new THREE.Vector3(0, 0, 1), 0.6, 0.45, kit.art(['#ffd21a', '#e0261c', '#1fae3a', '#2a5bf0'], 'sun'));
  kit.frame(r, new THREE.Vector3(-1.6, 2.75, -3.09), new THREE.Vector3(0, 0, 1), 0.5, 0.62, kit.art(['#f1e4c8', '#2a7f8f', '#c8572e', '#e2b23a']));
  kit.chair(r, 4.4, -0.6, -1.9);
  const l = w.sets.lab;
  kit.plant(l, 4.4, -2.4, 1.2);
  kit.shelf(l, -4.6, -2.0, 1.0, 1.8, 0.34, Math.PI / 2);
  const e = w.sets.eye;
  kit.planter(e, -2.6, -0.6, '#ffffff');
}
