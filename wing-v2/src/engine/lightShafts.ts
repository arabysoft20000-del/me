/**
 * Soft additive window light shafts for cartoon interiors.
 *
 * Each shaft is a slanted prism extruded from a window opening along `dir`.
 * It is drawn with an additive ShaderMaterial on layer 1 (colour-only pass).
 *
 * Usage:
 *   const shaft = addLightShaft(room, {
 *     center: new THREE.Vector3(0, 1.6, -2.9),
 *     inward: new THREE.Vector3(0, 0, 1),
 *     width: 1.2, height: 1.4,
 *     dir: new THREE.Vector3(0.3, -1, 0.4),
 *     intensity: 0.04, seed: 7,
 *   });
 *   // each frame:
 *   setShaftTime(clock.elapsedTime);
 */
import * as THREE from 'three';

export interface ShaftOpts {
  /** centre of the window opening (world, metres) */ center: THREE.Vector3;
  /** unit vector pointing INTO the room, perpendicular to the wall */ inward: THREE.Vector3;
  width: number; height: number;             // opening size in metres (width along the wall, height vertical)
  /** direction the light travels (world, will be normalized); must have a positive dot with inward */ dir: THREE.Vector3;
  length?: number;      // metres along dir, default 3.2
  color?: THREE.ColorRepresentation; // default '#fff1d0'
  intensity?: number;   // peak additive brightness, default 0.05 (keep 0.02..0.08: subtle)
  dust?: number;        // 0..1 floating-dust speckle amount, default 0.35
  seed?: number;
}

/** Shared time uniform for all shafts (seconds). */
const timeU = { value: 0 };

const VERT = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

// Ray-marched through the slanted prism (drawn as back faces only): each fragment integrates the shaft's density
// along the view ray inside the volume, in the prism's own (u, v, w) coordinates. Soft edges, fade into the room,
// faint vertical streaks, sparse floating dust. (The first per-face-attribute version was invisible: every face of the
// prism has one of u, v, w pinned at 0 or 1, where the edge/fall terms are 0.)
const FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uDust;
  uniform float uSeed;
  uniform float uTime;
  uniform mat3 uInvB;
  uniform vec3 uCorner;
  varying vec3 vWorld;

  float h3(vec3 p) { p = fract(mod(p, 4096.0) * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); } // bounded (Hoskins)
  float dens(vec3 l) {
    float e = smoothstep(0.0, 0.18, l.x) * (1.0 - smoothstep(0.82, 1.0, l.x)) * smoothstep(0.0, 0.15, l.y) * (1.0 - smoothstep(0.85, 1.0, l.y));
    float f = pow(max(1.0 - l.z, 0.0), 1.6) * smoothstep(0.0, 0.08, l.z);
    float s = sin(l.x * 17.3) * 0.4 + sin(l.x * 29.7 + 0.7) * 0.35 + sin(l.x * 43.1 + 2.1) * 0.25;
    return e * f * (0.82 + 0.18 * (0.5 + 0.5 * s));
  }
  void main() {
    vec3 ro = cameraPosition;
    vec3 rd = vWorld - ro;
    vec3 lo = uInvB * (ro - uCorner);
    vec3 ld = uInvB * rd;
    vec3 sd = vec3(abs(ld.x) < 1e-6 ? 1e-6 : ld.x, abs(ld.y) < 1e-6 ? 1e-6 : ld.y, abs(ld.z) < 1e-6 ? 1e-6 : ld.z);
    vec3 t0 = -lo / sd;
    vec3 t1 = (vec3(1.0) - lo) / sd;
    vec3 tn = min(t0, t1);
    vec3 tf = max(t0, t1);
    float ta = max(max(tn.x, tn.y), max(tn.z, 0.0));
    float tb = min(min(tf.x, tf.y), min(tf.z, 1.0));
    if (tb <= ta) discard;
    float L = length(rd) * (tb - ta);
    float acc = 0.0;
    float dust = 0.0;
    for (int i = 0; i < 16; i++) {
      float t = ta + (tb - ta) * (float(i) + 0.5) / 16.0;
      float d = dens(lo + ld * t);
      acc += d;
      vec3 q = (ro + rd * t) * 38.0 + vec3(uSeed, uSeed * 0.7, uSeed * 1.3);
      q.y -= mod(uTime * 1.1, 4096.0);
      float speck = step(0.992, h3(floor(q))) * (1.0 - smoothstep(0.1, 0.45, length(fract(q) - 0.5)));
      dust += d * speck;
    }
    acc *= L / 16.0;
    dust *= L / 16.0;
    gl_FragColor = vec4(uColor * uIntensity * (acc + uDust * 6.0 * dust), 1.0);
  }
`;

/** Set the shared dust-drift clock (seconds). */
export function setShaftTime(t: number): void {
  timeU.value = t;
}

/** the basis columns (right*w | up*h | dir*len) as Matrix3.set's row-major arguments (parent-local) */
function basis(r: THREE.Vector3, u: THREE.Vector3, d: THREE.Vector3, w: number, h: number, l: number): [number, number, number, number, number, number, number, number, number] {
  return [r.x * w, u.x * h, d.x * l, r.y * w, u.y * h, d.y * l, r.z * w, u.z * h, d.z * l];
}

/** Builds a slanted prism from a window opening and adds it to `parent`. */
export function addLightShaft(parent: THREE.Object3D, o: ShaftOpts): THREE.Mesh {
  const dirN = o.dir.clone().normalize();
  const inN = o.inward.clone().normalize();
  if (dirN.dot(inN) <= 0) {
    throw new Error('addLightShaft: dir must have a positive dot with inward');
  }
  const length = o.length ?? 3.2;

  // Wall-plane basis: right along the wall, up perpendicular to right and inward.
  let right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), inN);
  if (right.lengthSq() < 1e-8) right = new THREE.Vector3(1, 0, 0);
  right.normalize();
  const up = new THREE.Vector3().crossVectors(inN, right).normalize();

  // 8 corners indexed i = u + 2v + 4w; attributes are the corner's own (u,v,w).
  const pos = new Float32Array(24);
  const p = new THREE.Vector3();
  for (let w = 0; w < 2; w++) {
    for (let v = 0; v < 2; v++) {
      for (let u = 0; u < 2; u++) {
        const i = u + 2 * v + 4 * w;
        p.copy(o.center)
          .addScaledVector(right, (u - 0.5) * o.width)
          .addScaledVector(up, (v - 0.5) * o.height)
          .addScaledVector(dirN, w * length);
        pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
      }
    }
  }

  // 6 quad faces, each split into 2 triangles.
  const quads: [number, number, number, number][] = [
    [0, 1, 3, 2], [4, 5, 7, 6], // w = 0 / w = 1
    [0, 2, 6, 4], [1, 3, 7, 5], // u = 0 / u = 1
    [0, 1, 5, 4], [2, 3, 7, 6], // v = 0 / v = 1
  ];
  const index: number[] = [];
  // wind every triangle outward (BackSide then draws exactly the far faces)
  const P = (i: number) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  const mid = new THREE.Vector3();
  for (let i = 0; i < 8; i++) mid.add(P(i));
  mid.multiplyScalar(1 / 8);
  for (const [a, b, c, d] of quads) {
    const n = new THREE.Vector3().subVectors(P(b), P(a)).cross(new THREE.Vector3().subVectors(P(c), P(a)));
    const fc = P(a).add(P(b)).add(P(c)).add(P(d)).multiplyScalar(0.25).sub(mid);
    if (n.dot(fc) >= 0) index.push(a, b, c, a, c, d);
    else index.push(a, c, b, a, d, c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(index);

  // the shader works in world space: bake the parent's world matrix into the corner and the basis
  parent.updateWorldMatrix(true, false);
  const PW = parent.matrixWorld;
  const cornerW = o.center.clone().addScaledVector(right, -0.5 * o.width).addScaledVector(up, -0.5 * o.height).applyMatrix4(PW);
  const lin = new THREE.Matrix3().setFromMatrix4(PW);
  const B = lin.clone().multiply(new THREE.Matrix3().set(...basis(right, up, dirN, o.width, o.height, length)));
  if (Math.abs(B.determinant()) < 1e-6) throw new Error('addLightShaft: degenerate shaft (dir almost parallel to the wall?)');
  const invB = B.clone().invert();
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      uTime: timeU,
      uColor: { value: new THREE.Color(o.color ?? '#fff1d0') },
      uIntensity: { value: o.intensity ?? 0.05 },
      uDust: { value: o.dust ?? 0.35 },
      uSeed: { value: o.seed ?? 0 },
      uInvB: { value: invB },
      uCorner: { value: cornerW },
    },
    transparent: true,
    depthWrite: false,
    depthTest: true,
    side: THREE.BackSide, // back faces only: each pixel of the shaft is integrated once
    blending: THREE.AdditiveBlending,
    fog: false,
    toneMapped: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = 9;
  mesh.frustumCulled = false;
  mesh.layers.set(1);
  mesh.userData.noHQ = true;
  mesh.userData.noLint = true;
  mesh.name = 'lightShaft';
  parent.add(mesh);
  return mesh;
}
