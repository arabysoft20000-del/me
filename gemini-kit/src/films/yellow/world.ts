// Four painted 3D sets for "Yellow" (مفيش ولا نقطة صفرا على شاشتك):
//   Zone A (x = 0, z = 0)    — Warm Studio Room + Giant Smartphone (Banana + Zoomable RGB Subpixels)
//   Zone B (x = 18, z = 0)   — Painter's Workshop (Easel, Red & Green Paint Buckets, Muddy Brown Vat)
//   Zone C (x = -18, z = 0)  — Inside the Human Eye Chamber (Iris Window, R/G/B Cone Towers, Empty ? Pedestal, Brain Core)
//   Zone D (x = 0, z = -22)  — Engineer's Lab (Red & Green Giant LED Lamps + Switch + Signal Wires)
import * as THREE from 'three';
import { boxUVs, canvasTexture, paint, planeUVs } from '../../engine/paint';
import { rng } from '../../engine/util';
import { crates, dustMotes, framedWindow, makeMaterials, pendantLamp, wallShelf, workbench } from '../../engine/sets';

const R = rng(73);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const ZONE_A = V(0, 0, 0);
export const ZONE_B = V(18, 0, 0);
export const ZONE_C = V(-18, 0, 0);
export const ZONE_D = V(0, 0, -22);

function mesh(g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], parent: THREE.Object3D, x = 0, y = 0, z = 0, shadow = true) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = shadow;
  o.receiveShadow = true;
  parent.add(o);
  return o;
}

function box(w: number, h: number, d: number, m: THREE.Material | THREE.Material[], parent: THREE.Object3D, x: number, y: number, z: number) {
  const g = new THREE.BoxGeometry(w, h, d);
  boxUVs(g, w, h, d, R);
  return mesh(g, m, parent, x, y, z);
}

/** Painted yellow banana on dark studio screen backdrop */
function bananaScreenTex() {
  return canvasTexture(512, 768, (c) => {
    const bg = c.createRadialGradient(256, 384, 30, 256, 384, 420);
    bg.addColorStop(0, '#3a2e52');
    bg.addColorStop(1, '#181326');
    c.fillStyle = bg;
    c.fillRect(0, 0, 512, 768);

    // Subtle soft glow behind banana
    const glow = c.createRadialGradient(256, 390, 20, 256, 390, 210);
    glow.addColorStop(0, 'rgba(255, 224, 64, 0.45)');
    glow.addColorStop(1, 'rgba(255, 224, 64, 0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, 512, 768);

    // Bold cartoon yellow banana with thick ink outline
    c.save();
    c.translate(256, 400);
    c.rotate(-0.22);
    c.beginPath();
    c.moveTo(-130, -85);
    c.bezierCurveTo(-90, 110, 95, 130, 155, -20);
    c.bezierCurveTo(165, -45, 145, -75, 125, -55);
    c.bezierCurveTo(75, 45, -45, 35, -95, -95);
    c.closePath();
    const grad = c.createLinearGradient(-120, -60, 140, 100);
    grad.addColorStop(0, '#fff05a');
    grad.addColorStop(0.55, '#ffd426');
    grad.addColorStop(1, '#e8a812');
    c.fillStyle = grad;
    c.fill();
    c.lineWidth = 14;
    c.strokeStyle = '#181014';
    c.lineJoin = 'round';
    c.stroke();

    // Banana highlight & stem
    c.beginPath();
    c.moveTo(-80, -30);
    c.quadraticCurveTo(10, 58, 105, -5);
    c.strokeStyle = 'rgba(255,255,220,0.65)';
    c.lineWidth = 10;
    c.lineCap = 'round';
    c.stroke();

    // Brown stem tip
    c.fillStyle = '#4a2e16';
    c.beginPath();
    c.roundRect(-136, -118, 34, 38, 8);
    c.fill();
    c.lineWidth = 8;
    c.strokeStyle = '#181014';
    c.stroke();
    c.restore();
  });
}

/** Canvas sign with bold symbol or short label */
function badgeTex(text: string, bg: string, fg: string) {
  return canvasTexture(256, 256, (c) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, 256, 256);
    c.strokeStyle = '#161018';
    c.lineWidth = 16;
    c.strokeRect(8, 8, 240, 240);
    c.fillStyle = fg;
    c.font = '900 130px Inter, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, 128, 138);
  });
}

export interface World {
  // Zone A: Smartphone, Loupe, RGB subpixels
  loupe: THREE.Group;
  screenMat: THREE.MeshStandardMaterial;
  subpixelGroup: THREE.Group;
  subR: THREE.MeshStandardMaterial;
  subG: THREE.MeshStandardMaterial;
  subB: THREE.MeshStandardMaterial;
  phoneGlowLight: THREE.PointLight;
  // Zone B: Painter's mixing vat
  vatLiquidMat: THREE.MeshStandardMaterial;
  brushArm: THREE.Group;
  // Zone C: Eye Chamber cone towers, light beam, brain core
  coneRedMat: THREE.MeshStandardMaterial;
  coneGreenMat: THREE.MeshStandardMaterial;
  coneBlueMat: THREE.MeshStandardMaterial;
  coneRedLight: THREE.PointLight;
  coneGreenLight: THREE.PointLight;
  coneBlueLight: THREE.PointLight;
  yellowBeam: THREE.Mesh;
  signalOrbR: THREE.Mesh;
  signalOrbG: THREE.Mesh;
  brainMat: THREE.MeshStandardMaterial;
  brainLight: THREE.PointLight;
  // Zone D: Engineer's Lab red & green lamps + lever
  labRedMat: THREE.MeshStandardMaterial;
  labGreenMat: THREE.MeshStandardMaterial;
  labRedLight: THREE.PointLight;
  labGreenLight: THREE.PointLight;
  labMixGlow: THREE.Mesh;
  leverPivot: THREE.Group;
  colorPlane: THREE.Mesh;
  colorPlaneMat: THREE.MeshBasicMaterial;
  pourR: THREE.Mesh;
  pourG: THREE.Mesh;
  realBanana: THREE.Group;
  motes: { update: (t: number) => void }[];
  brain: THREE.Mesh;
  iris: THREE.Group;
  labBlueMat: THREE.MeshStandardMaterial;
  labBlueLight: THREE.PointLight;
}

export function buildWorld(scene: THREE.Scene): World {
  const root = new THREE.Group();
  scene.add(root);

  const woodDark = paint('wood', { base: '#5a3a26', seed: 11, grime: 0.15 });
  const woodFloor = paint('wood', { base: '#6e4930', seed: 12, grime: 0.2 });
  const brickWarm = paint('brick', { base: '#684452', seed: 13, grime: 0.3 });
  const brickLab = paint('brick', { base: '#3d465e', seed: 14, grime: 0.35 });
  const plasterWarm = paint('plaster', { base: '#c4aa8c', seed: 15, grime: 0.35 });
  const stoneDark = paint('stone', { base: '#38304c', seed: 16, grime: 0.35 });
  const iron = new THREE.MeshStandardMaterial({ color: '#24222c', roughness: 0.45, metalness: 0.55 });
  const brass = new THREE.MeshStandardMaterial({ color: '#c89e48', roughness: 0.35, metalness: 0.65 });

  // =========================================================================
  // ZONE A (0, 0, 0): WARM STUDIO ROOM + GIANT SMARTPHONE + LOUPE + SUBPIXELS
  // =========================================================================
  const za = new THREE.Group();
  za.position.copy(ZONE_A);
  root.add(za);

  // Floor, back wall, side walls
  const floorA = new THREE.PlaneGeometry(12, 12);
  planeUVs(floorA, 12, 12);
  floorA.rotateX(-Math.PI / 2);
  mesh(floorA, woodFloor, za, 0, 0, 0, false);
  box(12, 6.5, 0.3, brickWarm, za, 0, 3.25, -3.5);
  box(0.3, 6.5, 10, plasterWarm, za, -5.5, 3.25, 1.0);
  box(0.3, 6.5, 10, plasterWarm, za, 5.5, 3.25, 1.0);
  // Decorative wall shelves & books
  box(2.4, 0.12, 0.45, woodDark, za, -3.2, 2.4, -3.1);
  for (let i = 0; i < 5; i++) {
    const col = ['#8f3a3a', '#3b6a7a', '#c9973e', '#4d6b48', '#6a4278'][i];
    box(0.24, 0.42 + (i % 2) * 0.12, 0.28, new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 }), za, -3.9 + i * 0.32, 2.68, -3.1);
  }
  // Overhead warm pendant lamp
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 8), iron, za, 0, 5.2, 0.2, false);
  mesh(new THREE.ConeGeometry(0.42, 0.32, 16, 1, true), iron, za, 0, 4.35, 0.2);
  const studioLampBulb = new THREE.MeshStandardMaterial({ color: '#fff3d4', emissive: '#ffbe68', emissiveIntensity: 2.5 });
  mesh(new THREE.SphereGeometry(0.14, 12, 10), studioLampBulb, za, 0, 4.22, 0.2, false);
  const studioLight = new THREE.PointLight('#ffbe70', 12, 16, 2);
  studioLight.position.set(0, 4.0, 0.5);
  za.add(studioLight);

  // Giant Smartphone on wooden easel stand
  const phoneGrp = new THREE.Group();
  phoneGrp.position.set(0, 1.42, -1.6);
  phoneGrp.scale.setScalar(0.72);
  za.add(phoneGrp);
  // Stand base
  box(2.0, 0.18, 0.9, woodDark, za, 0, 0.09, -1.6);
  box(0.2, 0.2, 0.2, woodDark, za, -0.5, 0.26, -1.6);
  box(0.2, 0.2, 0.2, woodDark, za, 0.5, 0.26, -1.6);
  // Phone chassis
  box(2.05, 3.45, 0.22, iron, phoneGrp, 0, 0, 0);
  // Phone screen (Banana)
  const bananaTex = bananaScreenTex();
  const screenMat = new THREE.MeshStandardMaterial({
    map: bananaTex,
    emissiveMap: bananaTex,
    emissive: '#ffffff',
    emissiveIntensity: 0.5,
    roughness: 0.2,
  });
  mesh(new THREE.PlaneGeometry(1.82, 3.12), screenMat, phoneGrp, 0, 0, 0.12, false);

  // Glowing RGB Subpixel Grid (sits just in front of screen, fades/scales in during macro zoom & 16M color reveal)
  const subpixelGroup = new THREE.Group();
  subpixelGroup.position.set(0, 0.05, 0.14);
  phoneGrp.add(subpixelGroup);
  const subBack = new THREE.MeshStandardMaterial({ color: '#0c0a12', roughness: 0.9 });
  mesh(new THREE.PlaneGeometry(1.78, 3.06), subBack, subpixelGroup, 0, 0, -0.005, false);
  const subR = new THREE.MeshStandardMaterial({ color: '#ff2222', emissive: '#ff1e1e', emissiveIntensity: 2.2, roughness: 0.25 });
  const subG = new THREE.MeshStandardMaterial({ color: '#22ee44', emissive: '#18ee38', emissiveIntensity: 2.2, roughness: 0.25 });
  const subB = new THREE.MeshStandardMaterial({ color: '#2266ff', emissive: '#2266ff', emissiveIntensity: 0.1, roughness: 0.25 });
  const cols = 6;
  const rows = 9;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = -0.72 + c * 0.285;
      const py = -1.25 + r * 0.31;
      mesh(new THREE.BoxGeometry(0.068, 0.22, 0.03), subR, subpixelGroup, px - 0.08, py, 0.015, false);
      mesh(new THREE.BoxGeometry(0.068, 0.22, 0.03), subG, subpixelGroup, px, py, 0.015, false);
      mesh(new THREE.BoxGeometry(0.068, 0.22, 0.03), subB, subpixelGroup, px + 0.08, py, 0.015, false);
    }
  }
  subpixelGroup.visible = false;
  const colorPlaneMat = new THREE.MeshBasicMaterial({ color: '#ff00ff', transparent: true, opacity: 0, depthWrite: false });
  const colorPlane = mesh(new THREE.PlaneGeometry(1.82, 3.12), colorPlaneMat, phoneGrp, 0, 0, 0.165, false);
  colorPlane.visible = false;

  // Ricks-density dressing from engine/sets.ts: shelves flanking the phone, a sunny window over a real banana table
  const M = makeMaterials(40);
  wallShelf(za, M, -2.1, 2.9, -3.18, 1.9, 41);
  wallShelf(za, M, 2.1, 2.9, -3.18, 1.9, 42);
  wallShelf(za, M, -2.1, 1.75, -3.18, 1.9, 43);
  framedWindow(za, M, 3.3, 2.35, -3.32, '#ffe6a0');
  workbench(za, M, 3.3, -2.45, 1.5, 0.8, 0.92);
  crates(za, M, -3.6, -1.9);
  crates(za, M, 4.4, 0.8);
  const sunA = new THREE.PointLight('#fff0c0', 4, 6, 2);
  sunA.position.set(3.3, 2.5, -2.4);
  za.add(sunA);
  const bananaMat = new THREE.MeshStandardMaterial({ color: '#ffd21e', roughness: 0.45, emissive: '#5a3c00', emissiveIntensity: 0.25 });
  const stemMat = new THREE.MeshStandardMaterial({ color: '#4a3418', roughness: 0.7 });
  const realBanana = new THREE.Group();
  realBanana.position.set(3.3, 1.0, -2.4);
  za.add(realBanana);
  for (let i = 0; i < 3; i++) {
    const curve = new THREE.QuadraticBezierCurve3(V(-0.26, 0.2, 0), V(0, -0.06, 0), V(0.26, 0.2, 0));
    const b = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.055, 10, false), bananaMat);
    b.position.set(0, 0.06 + i * 0.02, (i - 1) * 0.11);
    b.rotation.y = (i - 1) * 0.25;
    b.castShadow = true;
    realBanana.add(b);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), stemMat);
    tip.position.set(-0.26, 0.26 + i * 0.02, (i - 1) * 0.11);
    realBanana.add(tip);
  }
  const motesA = dustMotes(za, V(0, 0, 0), 70, 3.2, 44);

  const phoneGlowLight = new THREE.PointLight('#ffd848', 4, 8, 2);
  phoneGlowLight.position.set(0, 1.45, -0.7);
  za.add(phoneGlowLight);

  // Giant Magnifying Glass (Loupe)
  const loupe = new THREE.Group();
  loupe.position.set(1.6, 1.4, -0.9);
  loupe.scale.setScalar(0.8);
  za.add(loupe);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.065, 14, 32), brass);
  loupe.add(ring);
  const glassMat = new THREE.MeshStandardMaterial({ color: '#cceeff', transparent: true, opacity: 0.22, roughness: 0.08, metalness: 0.1 });
  loupe.add(new THREE.Mesh(new THREE.CircleGeometry(0.52, 28), glassMat));
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.9, 12), woodDark);
  handle.position.set(0.58, -0.68, 0);
  handle.rotation.z = 0.72;
  loupe.add(handle);

  // =========================================================================
  // ZONE B (18, 0, 0): PAINTER'S WORKSHOP (RED + GREEN PAINT -> MUDDY BROWN)
  // =========================================================================
  const zb = new THREE.Group();
  zb.position.copy(ZONE_B);
  root.add(zb);

  const floorB = new THREE.PlaneGeometry(12, 12);
  planeUVs(floorB, 12, 12);
  floorB.rotateX(-Math.PI / 2);
  mesh(floorB, woodFloor, zb, 0, 0, 0, false);
  box(12, 6.5, 0.3, plasterWarm, zb, 0, 3.25, -3.5);
  box(0.3, 6.5, 10, brickWarm, zb, -5.5, 3.25, 1.0);
  box(0.3, 6.5, 10, brickWarm, zb, 5.5, 3.25, 1.0);
  const workLight = new THREE.PointLight('#ffca88', 13, 16, 2);
  workLight.position.set(0, 4.1, 0.8);
  zb.add(workLight);

  // Sturdy wooden workbench
  box(3.8, 0.16, 1.3, woodDark, zb, 0, 0.95, -0.8);
  for (const [lx, lz] of [[-1.7, -1.3], [1.7, -1.3], [-1.7, -0.3], [1.7, -0.3]]) {
    box(0.16, 0.95, 0.16, woodDark, zb, lx, 0.475, lz);
  }

  // Red Paint Bucket (left)
  const bucketMetal = new THREE.MeshStandardMaterial({ color: '#7a7e88', roughness: 0.45, metalness: 0.6 });
  mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.62, 18), bucketMetal, zb, -1.15, 1.34, -0.8);
  mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.05, 18), new THREE.MeshStandardMaterial({ color: '#e62626', roughness: 0.25 }), zb, -1.15, 1.64, -0.8, false);
  // Green Paint Bucket (right)
  mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.62, 18), bucketMetal, zb, 1.15, 1.34, -0.8);
  mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.05, 18), new THREE.MeshStandardMaterial({ color: '#22bb44', roughness: 0.25 }), zb, 1.15, 1.64, -0.8, false);

  // Central Mixing Vat (swirls into muddy brown)
  mesh(new THREE.CylinderGeometry(0.56, 0.48, 0.56, 24), bucketMetal, zb, 0, 1.31, -0.7);
  const vatLiquidMat = new THREE.MeshStandardMaterial({ color: '#6b4728', roughness: 0.2, metalness: 0.05 });
  mesh(new THREE.CylinderGeometry(0.51, 0.51, 0.06, 24), vatLiquidMat, zb, 0, 1.58, -0.7, false);

  // Stirring Paddle / Brush Arm
  const brushArm = new THREE.Group();
  brushArm.position.set(0, 1.6, -0.7);
  zb.add(brushArm);
  mesh(new THREE.CylinderGeometry(0.04, 0.045, 1.1, 10), woodDark, brushArm, 0.12, 0.42, 0);

  // Paint pours from the red and green buckets into the vat
  const pourCurve = (sx: number) => new THREE.QuadraticBezierCurve3(V(sx * 1.0, 1.72, -0.8), V(sx * 0.6, 2.15, -0.75), V(sx * 0.18, 1.62, -0.7));
  const pourR = mesh(new THREE.TubeGeometry(pourCurve(-1), 20, 0.05, 8, false), new THREE.MeshStandardMaterial({ color: '#e62626', roughness: 0.25 }), zb, 0, 0, 0, false);
  const pourG = mesh(new THREE.TubeGeometry(pourCurve(1), 20, 0.05, 8, false), new THREE.MeshStandardMaterial({ color: '#22bb44', roughness: 0.25 }), zb, 0, 0, 0, false);
  pourR.visible = false;
  pourG.visible = false;
  const MB = makeMaterials(50);
  wallShelf(zb, MB, 1.6, 2.7, -3.18, 2.2, 51);
  wallShelf(zb, MB, 1.6, 1.75, -3.18, 2.2, 52);
  pendantLamp(zb, MB, 0.2, 4.3, -1.6, 6, '#ffbe70');
  crates(zb, MB, 3.4, -1.9);
  crates(zb, MB, -4.2, 0.6);
  const motesB = dustMotes(zb, V(0, 0, -0.5), 70, 3.2, 53);
  const artTex = canvasTexture(256, 320, (c) => {
    c.fillStyle = '#f2ead8';
    c.fillRect(0, 0, 256, 320);
    c.fillStyle = '#d93030';
    c.beginPath(); c.arc(90, 120, 58, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#2aa84a';
    c.beginPath(); c.arc(166, 120, 58, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#6a4424';
    c.beginPath(); c.ellipse(128, 125, 22, 44, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#5a3b1e';
    c.beginPath(); c.ellipse(128, 250, 70, 34, 0, 0, Math.PI * 2); c.fill();
  });
  // Painter's easel in background
  box(1.5, 1.8, 0.08, new THREE.MeshStandardMaterial({ color: '#efe6d4', roughness: 0.85 }), zb, -3.25, 2.0, -1.7);
  mesh(new THREE.PlaneGeometry(1.36, 1.66), new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.8 }), zb, -3.25, 2.0, -1.65, false);
  box(0.1, 2.8, 0.1, woodDark, zb, -3.25, 1.4, -1.8);

  // =========================================================================
  // ZONE C (-18, 0, 0): INSIDE THE HUMAN EYE CHAMBER (R/G/B CONE TOWERS)
  // =========================================================================
  const zc = new THREE.Group();
  zc.position.copy(ZONE_C);
  root.add(zc);

  const floorC = new THREE.PlaneGeometry(14, 14);
  planeUVs(floorC, 14, 14);
  floorC.rotateX(-Math.PI / 2);
  mesh(floorC, stoneDark, zc, 0, 0, 0, false);
  box(14, 9.5, 0.4, stoneDark, zc, 0, 4.75, -4.4);
  box(0.4, 9.5, 12, stoneDark, zc, -5.8, 4.75, 1.0);
  box(0.4, 9.5, 12, stoneDark, zc, 5.8, 4.75, 1.0);

  // Glowing Iris Lens Window high on back wall
  const irisRing = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.18, 16, 36), new THREE.MeshStandardMaterial({ color: '#4c72b8', emissive: '#284080', emissiveIntensity: 0.9, roughness: 0.3 }));
  const iris = new THREE.Group();
  zc.add(iris);
  irisRing.position.set(0, 3.9, -4.1);
  iris.add(irisRing);
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#101424', emissive: '#4458a0', emissiveIntensity: 0.5 });
  mesh(new THREE.CircleGeometry(1.2, 48), pupilMat, iris, 0, 3.9, -4.12, false);

  // Three RGB Cone Sensor Towers + 1 Empty "?" Pedestal
  const pedMat = paint('stone', { base: '#504668', seed: 22, grime: 0.25 });
  const coneRedMat = new THREE.MeshStandardMaterial({ color: '#ff3030', emissive: '#ff1a1a', emissiveIntensity: 0.5, roughness: 0.25 });
  const coneGreenMat = new THREE.MeshStandardMaterial({ color: '#24dd55', emissive: '#14dd44', emissiveIntensity: 0.5, roughness: 0.25 });
  const coneBlueMat = new THREE.MeshStandardMaterial({ color: '#2888ff', emissive: '#1870ff', emissiveIntensity: 0.5, roughness: 0.25 });

  // Pedestals & Cones arranged in a dramatic shallow arc
  const towers: [number, number, THREE.MeshStandardMaterial, string, string][] = [
    [-2.2, -1.6, coneRedMat, 'R', '#d62828'],
    [-0.75, -2.0, coneGreenMat, 'G', '#20aa44'],
    [0.75, -2.0, coneBlueMat, 'B', '#2266dd'],
  ];
  for (const [tx, tz, mat, lbl, bg] of towers) {
    box(0.95, 0.75, 0.95, pedMat, zc, tx, 0.375, tz);
    mesh(new THREE.ConeGeometry(0.36, 1.55, 18), mat, zc, tx, 1.52, tz);
    mesh(new THREE.SphereGeometry(0.24, 16, 12), mat, zc, tx, 2.35, tz);
    // Crisp R / G / B badge on pedestal front
    const bMat = new THREE.MeshStandardMaterial({ map: badgeTex(lbl, bg, '#ffffff'), roughness: 0.5 });
    mesh(new THREE.PlaneGeometry(0.45, 0.45), bMat, zc, tx, 0.4, tz + 0.49, false);
  }
  // Empty 4th Pedestal (No Yellow Sensor!)
  box(0.95, 0.75, 0.95, pedMat, zc, 2.2, 0.375, -1.6);
  const qMat = new THREE.MeshStandardMaterial({ map: badgeTex('?', '#2a2434', '#ffd833'), roughness: 0.5 });
  mesh(new THREE.PlaneGeometry(0.45, 0.45), qMat, zc, 2.2, 0.4, -1.11, false);
  box(0.08, 0.9, 0.08, iron, zc, 2.2, 1.2, -1.7);
  mesh(new THREE.PlaneGeometry(0.8, 0.8), qMat, zc, 2.2, 1.95, -1.64, false);
  const qLight = new THREE.PointLight('#dfe6ff', 10, 6, 2);
  qLight.position.set(2.0, 2.7, -0.4);
  zc.add(qLight);
  const motesC = dustMotes(zc, V(0, 0, -0.5), 80, 3.6, 63);

  const coneRedLight = new THREE.PointLight('#ff3030', 2, 7, 2);
  coneRedLight.position.set(-2.2, 2.4, -1.2);
  zc.add(coneRedLight);
  const coneGreenLight = new THREE.PointLight('#22ee55', 2, 7, 2);
  coneGreenLight.position.set(-0.75, 2.4, -1.6);
  zc.add(coneGreenLight);
  const coneBlueLight = new THREE.PointLight('#2288ff', 2, 7, 2);
  coneBlueLight.position.set(0.75, 2.4, -1.6);
  zc.add(coneBlueLight);

  // True Yellow Light Beam (enters from iris lens between Red & Green cones)
  const beamGeo = new THREE.CylinderGeometry(0.16, 0.85, 4.2, 20, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({ color: '#ffe438', transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false });
  const yellowBeam = new THREE.Mesh(beamGeo, beamMat);
  yellowBeam.position.set(-1.45, 2.4, -2.8);
  yellowBeam.rotation.x = 0.55;
  yellowBeam.rotation.z = 0.32;
  yellowBeam.visible = false;
  zc.add(yellowBeam);

  // Signal Orbs flying from Red & Green cones up to the Brain Core
  const orbMatR = new THREE.MeshBasicMaterial({ color: '#ff4444' });
  const orbMatG = new THREE.MeshBasicMaterial({ color: '#33ff66' });
  const signalOrbR = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), orbMatR);
  const signalOrbG = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), orbMatG);
  signalOrbR.visible = false;
  signalOrbG.visible = false;
  zc.add(signalOrbR, signalOrbG);

  // Glowing Brain Core high in the chamber
  const brainMat = new THREE.MeshStandardMaterial({ color: '#e890b0', emissive: '#ffd828', emissiveIntensity: 0.05, roughness: 0.35 });
  const brain = mesh(new THREE.SphereGeometry(0.72, 64, 48), brainMat, zc, -1.45, 4.35, -1.2);
  const brainLight = new THREE.PointLight('#ffe033', 0, 10, 2);
  brainLight.position.set(-1.45, 4.1, -0.6);
  zc.add(brainLight);

  // =========================================================================
  // ZONE D (0, 0, -22): ENGINEER'S LAB (RED + GREEN GIANT LED LAMPS)
  // =========================================================================
  const zd = new THREE.Group();
  zd.position.copy(ZONE_D);
  root.add(zd);

  const floorD = new THREE.PlaneGeometry(12, 12);
  planeUVs(floorD, 12, 12);
  floorD.rotateX(-Math.PI / 2);
  mesh(floorD, stoneDark, zd, 0, 0, 0, false);
  box(12, 6.5, 0.35, brickLab, zd, 0, 3.25, -3.5);
  box(0.35, 6.5, 10, brickLab, zd, -5.5, 3.25, 1.0);
  box(0.35, 6.5, 10, brickLab, zd, 5.5, 3.25, 1.0);

  // Lab Bench
  box(4.2, 0.18, 1.4, woodDark, zd, 0, 0.96, -1.0);
  for (const [lx, lz] of [[-1.9, -1.5], [1.9, -1.5], [-1.9, -0.5], [1.9, -0.5]]) {
    box(0.16, 0.96, 0.16, iron, zd, lx, 0.48, lz);
  }

  // Giant Red (left), Blue (middle) & Green (right) bulbs: a screen's three lamps
  for (const bx of [-1.0, 0, 1.0]) mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.3, 18), iron, zd, bx, 1.2, -1.0);
  const labRedMat = new THREE.MeshStandardMaterial({ color: '#5a1e1e', emissive: '#ff1e1e', emissiveIntensity: 0.15, roughness: 0.18 });
  const labGreenMat = new THREE.MeshStandardMaterial({ color: '#1c5228', emissive: '#18ee40', emissiveIntensity: 0.15, roughness: 0.18 });
  const labBlueMat = new THREE.MeshStandardMaterial({ color: '#1c2a5a', emissive: '#2266ff', emissiveIntensity: 0.12, roughness: 0.18 });
  mesh(new THREE.SphereGeometry(0.46, 32, 24), labRedMat, zd, -1.0, 1.72, -1.0);
  mesh(new THREE.SphereGeometry(0.46, 32, 24), labBlueMat, zd, 0, 1.72, -1.0);
  mesh(new THREE.SphereGeometry(0.46, 32, 24), labGreenMat, zd, 1.0, 1.72, -1.0);

  const labRedLight = new THREE.PointLight('#ff2828', 1, 9, 2);
  labRedLight.position.set(-1.0, 1.85, -0.4);
  zd.add(labRedLight);
  const labGreenLight = new THREE.PointLight('#22ee44', 1, 9, 2);
  labGreenLight.position.set(1.0, 1.85, -0.4);
  zd.add(labGreenLight);
  const labBlueLight = new THREE.PointLight('#3070ff', 0, 9, 2);
  labBlueLight.position.set(0, 1.85, -0.4);
  zd.add(labBlueLight);

  // Perceived Yellow Halo glowing above both lamps when switched on
  const labMixGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 20, 16),
    new THREE.MeshBasicMaterial({ color: '#ffe438', transparent: true, opacity: 0.35, depthWrite: false }),
  );
  labMixGlow.position.set(0, 2.75, -1.0);
  labMixGlow.visible = false;
  zd.add(labMixGlow);

  const MD = makeMaterials(70);
  wallShelf(zd, MD, -2.3, 2.7, -3.15, 2.0, 71);
  wallShelf(zd, MD, 2.3, 2.7, -3.15, 2.0, 72);
  framedWindow(zd, MD, 0, 3.4, -3.3, '#9cb8ff');
  pendantLamp(zd, MD, -2.4, 4.3, -0.8, 5, '#ffd498');
  crates(zd, MD, -3.8, -1.8);
  crates(zd, MD, 3.9, -1.6);
  workbench(zd, MD, -3.2, 0.9, 1.2, 0.8, 0.9);
  const motesD = dustMotes(zd, V(0, 0, -0.5), 70, 3.2, 73);

  // Knife Switch Lever in front center of bench
  box(0.42, 0.16, 0.32, iron, zd, 0, 1.12, -0.45);
  const leverPivot = new THREE.Group();
  leverPivot.position.set(0, 1.2, -0.45);
  zd.add(leverPivot);
  mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.52, 10), brass, leverPivot, 0, 0.25, 0);
  mesh(new THREE.SphereGeometry(0.09, 12, 10), new THREE.MeshStandardMaterial({ color: '#dd3333', roughness: 0.3 }), leverPivot, 0, 0.52, 0);

  // round soft motes (the default square points read as white squares when one drifts near the lens)
  const moteTex = canvasTexture(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,240,210,1)');
    g.addColorStop(1, 'rgba(255,240,210,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  for (const m of [motesA, motesB, motesC, motesD]) {
    const pm = m.points.material as THREE.PointsMaterial;
    pm.map = moteTex;
    pm.size = 0.02;
    pm.opacity = 0.4;
  }

  return {
    loupe,
    screenMat,
    subpixelGroup,
    subR,
    subG,
    subB,
    phoneGlowLight,
    vatLiquidMat,
    brushArm,
    coneRedMat,
    coneGreenMat,
    coneBlueMat,
    coneRedLight,
    coneGreenLight,
    coneBlueLight,
    yellowBeam,
    signalOrbR,
    signalOrbG,
    brainMat,
    brainLight,
    labRedMat,
    labGreenMat,
    labRedLight,
    labGreenLight,
    labMixGlow,
    leverPivot,
    colorPlane,
    colorPlaneMat,
    pourR,
    pourG,
    realBanana,
    motes: [motesA, motesB, motesC, motesD],
    brain,
    iris,
    labBlueMat,
    labBlueLight,
  };
}
