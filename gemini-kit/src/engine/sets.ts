// Reusable painted 3D set-piece library matching Ricks Clips' texture density (~4.3% edge detail),
// plum/slate shadow palette, warm practical lamps, and floating atmospheric dust motes.
import * as THREE from 'three';
import { boxUVs, canvasTexture, paint, planeUVs } from './paint';
import { rng } from './util';

export interface SetMaterials {
  brickWarm: THREE.Material;
  brickSlate: THREE.Material;
  plasterWarm: THREE.Material;
  plasterCool: THREE.Material;
  woodFloor: THREE.Material;
  woodDark: THREE.Material;
  stoneDark: THREE.Material;
  cobbles: THREE.Material;
  iron: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
}

export function makeMaterials(seed = 10): SetMaterials {
  return {
    brickWarm: paint('brick', { base: '#6e4752', seed: seed + 1, grime: 0.32 }),
    brickSlate: paint('brick', { base: '#647090', seed: seed + 2, grime: 0.35 }),
    plasterWarm: paint('plaster', { base: '#c4ab8e', seed: seed + 3, grime: 0.35 }),
    plasterCool: paint('plaster', { base: '#8e96ac', seed: seed + 4, grime: 0.32 }),
    woodFloor: paint('wood', { base: '#6e4930', seed: seed + 5, grime: 0.22 }),
    woodDark: paint('wood', { base: '#503422', seed: seed + 6, grime: 0.18 }),
    stoneDark: paint('stone', { base: '#3d354f', seed: seed + 7, grime: 0.35 }),
    cobbles: paint('cobbles', { seed: seed + 8, grime: 0.1, bump: 1.2 }),
    iron: new THREE.MeshStandardMaterial({ color: '#24222c', roughness: 0.45, metalness: 0.55 }),
    brass: new THREE.MeshStandardMaterial({ color: '#c89e48', roughness: 0.35, metalness: 0.65 }),
  };
}

export function addBox(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material | THREE.Material[],
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  seed = 1,
) {
  const g = new THREE.BoxGeometry(w, h, d);
  boxUVs(g, w, h, d, rng(seed));
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Build a complete 3-wall painted interior room shell with timber beams and baseboard trim. */
export function roomShell(
  parent: THREE.Object3D,
  mats: SetMaterials,
  opts: { w?: number; d?: number; h?: number; floor?: THREE.Material; back?: THREE.Material; side?: THREE.Material } = {},
) {
  const w = opts.w ?? 10;
  const d = opts.d ?? 10;
  const h = opts.h ?? 5.8;
  const g = new THREE.Group();
  parent.add(g);
  const fg = new THREE.PlaneGeometry(w, d);
  planeUVs(fg, w, d);
  fg.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(fg, opts.floor ?? mats.woodFloor);
  floor.receiveShadow = true;
  g.add(floor);
  addBox(w, h, 0.3, opts.back ?? mats.brickWarm, g, 0, h / 2, -d / 2 + 1.2, 11);
  addBox(0.3, h, d, opts.side ?? mats.plasterWarm, g, -w / 2, h / 2, 0.5, 12);
  addBox(0.3, h, d, opts.side ?? mats.plasterWarm, g, w / 2, h / 2, 0.5, 13);
  // Baseboards + exposed timber ceiling beams for Ricks-Clips edge detail density
  addBox(w, 0.22, 0.08, mats.woodDark, g, 0, 0.11, -d / 2 + 1.38, 14);
  for (let bx = -w / 2 + 1.4; bx <= w / 2 - 1.4; bx += 2.6) {
    addBox(0.28, h, 0.28, mats.woodDark, g, bx, h / 2, -d / 2 + 1.45, 15);
  }
  addBox(w, 0.34, 0.34, mats.woodDark, g, 0, h - 0.6, -d / 2 + 1.5, 16);
  return g;
}

/** Warm hanging pendant lamp with glowing bulb and decay-2 practical PointLight. */
export function pendantLamp(parent: THREE.Object3D, mats: SetMaterials, x: number, y: number, z: number, intensity = 11, color = '#ffbe70') {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.8, 8), mats.iron);
  cord.position.y = 0.9;
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.28, 16, 1, true), mats.iron);
  const bulbMat = new THREE.MeshStandardMaterial({ color: '#fff3d4', emissive: color, emissiveIntensity: 2.2 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), bulbMat);
  bulb.position.y = -0.12;
  const light = new THREE.PointLight(color, intensity, 16, 2);
  light.position.y = -0.25;
  g.add(cord, shade, bulb, light);
  return { group: g, light, bulbMat };
}

/** Wall shelf populated with painted books & jars (adds natural mid-ground detail). */
export function wallShelf(parent: THREE.Object3D, mats: SetMaterials, x: number, y: number, z: number, width = 2.2, seed = 20) {
  const r = rng(seed);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  addBox(width, 0.1, 0.42, mats.woodDark, g, 0, 0, 0, seed);
  const colors = ['#8f3a3a', '#3b6a7a', '#c9973e', '#4d6b48', '#6a4278', '#a05a3c'];
  let cur = -width / 2 + 0.22;
  while (cur < width / 2 - 0.22) {
    const bw = 0.14 + r() * 0.12;
    const bh = 0.28 + r() * 0.22;
    const col = colors[Math.floor(r() * colors.length)];
    addBox(bw, bh, 0.26, new THREE.MeshStandardMaterial({ color: col, roughness: 0.72 }), g, cur, 0.05 + bh / 2, 0, seed + 1);
    cur += bw + 0.04;
  }
  return g;
}

/** Wooden workbench / table prop. */
export function workbench(parent: THREE.Object3D, mats: SetMaterials, x: number, z: number, w = 3.2, d = 1.2, h = 0.96) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  parent.add(g);
  addBox(w, 0.14, d, mats.woodDark, g, 0, h, 0, 31);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(0.14, h, 0.14, mats.woodDark, g, sx * (w / 2 - 0.18), h / 2, sz * (d / 2 - 0.18), 32);
    }
  }
  return g;
}

/** Painted wooden crates (foreground / mid-ground depth anchors). */
export function crates(parent: THREE.Object3D, mats: SetMaterials, x: number, z: number) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  parent.add(g);
  const c1 = addBox(0.68, 0.68, 0.68, mats.woodFloor, g, 0, 0.34, 0, 41);
  c1.rotation.y = 0.14;
  const c2 = addBox(0.54, 0.54, 0.54, mats.woodFloor, g, 0.04, 0.95, 0.02, 42);
  c2.rotation.y = -0.22;
  return g;
}

/** Framed glowing window with mullion bars (back-wall anchor with soft moonlight or amber glow). */
export function framedWindow(parent: THREE.Object3D, mats: SetMaterials, x: number, y: number, z: number, glowColor = '#9cb8ff') {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  const tex = canvasTexture(256, 256, (c) => {
    const gr = c.createRadialGradient(128, 110, 14, 128, 128, 175);
    gr.addColorStop(0, '#eef4ff');
    gr.addColorStop(0.45, glowColor);
    gr.addColorStop(1, '#262b46');
    c.fillStyle = gr;
    c.fillRect(0, 0, 256, 256);
  });
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 1.5),
    new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.9, roughness: 0.2 }),
  );
  g.add(glass);
  addBox(1.48, 0.12, 0.12, mats.woodDark, g, 0, 0.78, 0.04, 51);
  addBox(1.48, 0.12, 0.12, mats.woodDark, g, 0, -0.78, 0.04, 52);
  addBox(0.12, 1.62, 0.12, mats.woodDark, g, -0.68, 0, 0.04, 53);
  addBox(0.12, 1.62, 0.12, mats.woodDark, g, 0.68, 0, 0.04, 54);
  addBox(0.06, 1.5, 0.08, mats.woodDark, g, 0, 0, 0.04, 55);
  addBox(1.3, 0.06, 0.08, mats.woodDark, g, 0, 0.1, 0.04, 56);
  return g;
}

/** Atmospheric floating dust motes (gives every interior Ricks Clips' lived-in depth). */
export function dustMotes(parent: THREE.Object3D, center: THREE.Vector3, count = 90, spread = 4.5, seed = 61) {
  const r = rng(seed);
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = center.x + (r() - 0.5) * spread * 2;
    pos[i * 3 + 1] = center.y + 0.4 + r() * 3.8;
    pos[i * 3 + 2] = center.z + (r() - 0.5) * spread * 1.6;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: '#ffe8c4', size: 0.038, transparent: true, opacity: 0.55, depthWrite: false });
  const pts = new THREE.Points(geo, mat);
  pts.layers.set(2); // exempt from ink pass
  parent.add(pts);
  return {
    points: pts,
    update(t: number) {
      pts.position.y = Math.sin(t * 0.45) * 0.12;
      pts.position.x = Math.cos(t * 0.3) * 0.08;
    },
  };
}
