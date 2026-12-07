import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/* Environment Quality module (env-hq-v2): pushes a three.js set toward a Blender (Cycles/Eevee) look.
 * Reusable for every short. Characters are NEVER touched: pass only the set groups.
 *   upgradeEnvironment(sets)  bevels boxes, adds world-space PBR micro-detail (wood grain, plaster, fabric weave,
 *                             tile grout, brushed metal) to albedo / roughness / normal, caps emissive (no lamp flashes)
 *   fixCoplanar(sets)         finds thin props flush with another surface (z-fighting) and lifts them 12 mm
 *   hqLights(scene, renderer) 8K soft shadows; env-only warm bounce + fill + interior HDRI reflections (beans untouched)
 *   HQ_VIEW                   view options: GTAO ambient occlusion + subtle depth of field
 *   kit                       set-dressing props (plants, frames, books, shelves, curtains, chairs, planters...)
 * Tone mapping: ACES (Core uAgx = 0). AgX is banned: it desaturates the beans (Bible §22). */

export type Surface = 'wood' | 'plaster' | 'fabric' | 'tile' | 'metal' | 'painted' | 'leaf' | 'ceramic' | 'wear' | 'none';
const KIND: Record<Surface, number> = { none: -1, painted: 0, wood: 1, plaster: 2, fabric: 3, tile: 4, metal: 5, leaf: 6, ceramic: 7, wear: 8 };

function guess(m: THREE.MeshStandardMaterial, big = false): Surface {
  if (m.userData.surface) return m.userData.surface as Surface;
  if (m.transparent || m.opacity < 1) return 'none';
  if (m.metalness > 0.45) return 'metal';
  const hsl = { h: 0, s: 0, l: 0 };
  m.color.getHSL(hsl);
  const h = hsl.h * 360;
  if (m.map) return 'none'; // already textured (prints, signs, painted floors): leave its own detail alone
  if (h >= 15 && h <= 42 && hsl.s > 0.2 && hsl.l < 0.55 && m.roughness < 0.85) return 'wood';
  if (h >= 80 && h <= 160 && hsl.s > 0.3) return 'leaf';
  if (m.roughness >= 0.85 && big) return 'plaster'; // walls, facades, kerbs
  if (m.roughness >= 0.88 && hsl.s < 0.3 && hsl.l > 0.55) return 'plaster';
  if (m.roughness >= 0.85) return 'fabric';
  if (m.roughness <= 0.45) return 'ceramic';
  return 'painted';
}

/** env-only light (Bible §22): bounce + hemispheric fill are added INSIDE the environment shader, so the beans
 *  (never patched) keep exactly the BEFORE lighting and colour. World-space, shared by every patched material. */
export const HQ_ENV = {
  uHqBounceDir: { value: new THREE.Vector3(0, 1, 0) },
  uHqBounceCol: { value: new THREE.Color(0, 0, 0) },
  uHqSky: { value: new THREE.Color(0, 0, 0) },
  uHqGround: { value: new THREE.Color(0, 0, 0) },
};
const HQ_MATS = new Set<THREE.MeshStandardMaterial>();
/** interior HDRI-style reflections on environment materials only (beans keep the scene environment) */
export function setEnvRoom(room: THREE.Texture | null, intensity = 1) {
  for (const m of HQ_MATS) {
    if (m.envMap !== room) { m.envMap = room; m.needsUpdate = true; }
    m.userData.hqEnvI ??= m.envMapIntensity;
    m.envMapIntensity = room ? (m.userData.hqEnvI as number) * intensity : (m.userData.hqEnvI as number);
  }
}

const NOISE = /* glsl */ `
uniform vec3 uHqBounceDir; uniform vec3 uHqBounceCol; uniform vec3 uHqSky; uniform vec3 uHqGround;
varying vec3 vHqP; varying vec3 vHqN;
uniform float uHqDetail;
float hqH(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float hqN(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(hqH(i), hqH(i+vec3(1,0,0)), f.x), mix(hqH(i+vec3(0,1,0)), hqH(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(hqH(i+vec3(0,0,1)), hqH(i+vec3(1,0,1)), f.x), mix(hqH(i+vec3(0,1,1)), hqH(i+vec3(1,1,1)), f.x), f.y), f.z); }
float hqAA(vec3 p, float freq){ return 1.0 - smoothstep(0.25, 0.5, length(fwidth(p)) * freq); }
float hqF(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a * hqN(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
// env-hq-v2 surfaces (Haiku-drafted, reviewed): subtle realistic wood (no stripes), worn plaster, floor wear
vec3 hq2Wood(vec3 p, vec3 n) {
    bool horiz = abs(n.y) > 0.5;

    // Grain-aligned 2D coordinates: x = along grain, y = across grain
    vec2 q;
    if (horiz) {
        q = vec2(p.x, p.z);
    } else {
        q = vec2(p.y, abs(n.x) > 0.5 ? p.z : p.x);
    }

    // Stretched space (~1:25 anisotropy: ~25-40 cycles/m across, low along)
    vec2 sc = vec2(q.x * 1.6, q.y * 40.0);

    // Low-frequency domain warp so streaks wander and never look periodic
    float w1 = hqF(vec3(sc * 0.5, 1.0));
    float w2 = hqF(vec3(sc * 0.5, 5.0));
    vec2 wp = sc + 3.0 * vec2(w1 - 0.47, w2 - 0.47) * 2.0;

    // Long soft streaks
    float streak = hqN(vec3(wp, 0.0));

    // Faint growth rings: smooth warped noise, not a sine, <= 4% contrast
    float ringN = hqN(vec3(wp.x * 0.3, wp.y * 0.6 + w1 * 4.0, 11.0));
    float ringV = (ringN - 0.5) * 0.04;

    // Fine pores along the grain at ~300 cycles/m across, faded below pixel size
    float poreN = smoothstep(0.7, 1.0, hqN(vec3(q.x * 30.0, q.y * 300.0, 9.0)));
    float pore = poreN * hqAA(p, 300.0);

    // Base albedo and height
    float a = 0.98 + (streak - 0.5) * 0.06 + ringV - 0.04 * pore;
    a = clamp(a, 0.88, 1.06);
    // the bump is a world-space slope: at 40 cycles/m even 0.1 of height is a steep ridge, so keep it in millimetres
    float h = (streak - 0.5) * 0.012 + ringV * 0.05 - pore * 0.003;

    // Roughness: pores slightly rougher
    float r = clamp(1.0 + pore * 0.12 + (streak - 0.5) * 0.06, 0.9, 1.15);

    // Floor boards: 0.16 m wide, soft seams, per-board tone
    if (p.y < 0.05 && abs(n.y) > 0.5) {
        float bz = p.z / 0.16;
        float id = floor(bz);
        float fx = fract(bz);
        float d = min(fx, 1.0 - fx) * 0.16;
        float seam = 1.0 - smoothstep(0.0, 0.012, d);
        float tone = (hqH(vec3(id, 0.0, 0.0)) - 0.5) * 0.10;

        a *= (1.0 + tone);
        a *= mix(1.0, 0.85, seam);
        h -= 0.02 * seam;
    }

    return vec3(a, r, h);
}
vec2 hq2Rot(vec2 v, float a) {
    float c = cos(a), s = sin(a);
    return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}

vec3 hq2Plaster(vec3 p, vec3 n) {
    float vert = 1.0 - abs(n.y);

    // Large soft mottling, 0.5..2 m scale (about +-3% albedo)
    float mot = hqN(p * 0.9) - 0.5;

    // Vertical streaks: noise stretched ~1:8 along y (about +-2% albedo)
    float streak = (hqN(vec3(p.x * 3.0, p.y * 0.375, p.z * 3.0)) - 0.5) * vert;

    // Sparse scuffs between 0.25 m and 1.1 m, soft edges
    float band = smoothstep(0.25, 0.35, p.y) * (1.0 - smoothstep(0.98, 1.1, p.y));
    float scuff = smoothstep(0.78, 0.86, hqN(p * 2.3 + 17.0)) * band;

    // Fine trowel texture, killed below pixel size
    float aa = hqAA(p, 40.0);
    float trowel = (hqF(p * 40.0) - 0.47) * aa; // fbm, not single-octave value noise (that read as a blocky grid)

    float alb = 1.0 + mot * 0.06 + streak * 0.04 - scuff * 0.05;
    alb = clamp(alb, 0.92, 1.03);

    float rough = 1.0 + mot * 0.12 + trowel * 0.1;
    rough = clamp(rough, 0.9, 1.12);

    float h = trowel * 0.015 + mot * 0.12; // gentle: the bump is a world-space slope (40 cycles/m trowel = millimetres)
    h = clamp(h, -0.4, 0.4);

    return vec3(alb, rough, h);
}

vec3 hq2Wear(vec3 p, vec3 n) {
    // Tone patches, 1..4 m scale (about +-3%)
    float tone = hqN(p * 0.6) - 0.5;

    // Traffic polish: low-frequency roughness mask
    float polish = smoothstep(0.4, 0.7, hqN(p * 0.4 + 5.0));

    // Tiny scratches: ~200 cycles/m across, stretched 1:6 along a fixed angle
    vec2 q = hq2Rot(p.xz, 0.6);
    float aa = hqAA(p, 200.0);
    float scratch = hqN(vec3(q.x * 200.0, q.y * 33.0, 0.0));
    scratch = smoothstep(0.75, 0.9, scratch) * aa;

    float alb = 1.0 + tone * 0.06;
    alb = clamp(alb, 0.95, 1.03);

    float rough = mix(1.1, 0.85, polish);
    rough -= scratch * 0.08;
    rough = clamp(rough, 0.8, 1.12);

    // Gentle height from tone only, well inside the 0.3 bound
    float h = clamp(tone * 0.2, -0.3, 0.3);

    return vec3(alb, rough, h);
}
// returns x = albedo multiplier, y = roughness multiplier, z = height (for the bump)
vec3 hqSurf(int k, vec3 p, vec3 n){
  vec3 an = abs(n);
  if (k == 1) return hq2Wood(p, n); // wood: soft wandering streaks, faint rings, pores, floor boards
  if (k == 2) return hq2Plaster(p, n); // plaster walls: mottling, faint streaks, sparse scuffs, trowel
  if (k == 8) return hq2Wear(p, n); // painted floors/ground (own map): tone patches, traffic polish, scratches
  if (k == 3) { // fabric: weave + pilling
    vec2 q = an.y > 0.5 ? p.xz : (an.x > an.z ? p.zy : p.xy);
    float w = (0.5 + 0.5 * sin(q.x * 380.0)) * (0.5 + 0.5 * sin(q.y * 380.0));
    float fade = 1.0 - smoothstep(0.004, 0.012, length(fwidth(q)));
    float m = hqF(p * 6.0);
    return vec3(0.9 + 0.1 * w * fade + 0.08 * m, 1.0 + 0.05 * m, w * fade * 0.6 + m * 0.3);
  }
  if (k == 4) { // tile: grid + grout lines
    vec2 q = an.y > 0.5 ? p.xz : (an.x > an.z ? p.zy : p.xy);
    vec2 c = abs(fract(q * 3.3333) - 0.5) * 2.0;
    float grout = smoothstep(0.93, 0.965, max(c.x, c.y));
    float var = hqN(vec3(floor(q * 3.3333), 5.0));
    return vec3((0.94 + 0.1 * var) * (1.0 - 0.3 * grout), 0.7 + 0.6 * grout, -grout * 1.6 + hqF(p * 20.0) * 0.15);
  }
  if (k == 5) { // metal: brushed streaks
    float s = hqN(vec3(p.x * 2.0, p.y * 300.0, p.z * 2.0));
    return vec3(0.95 + 0.07 * s, 0.75 + 0.5 * s, s * 0.25);
  }
  if (k == 6) { // leaves: veins + colour drift
    float m = hqF(p * 9.0);
    return vec3(0.86 + 0.24 * m, 0.95, m * 0.2);
  }
  if (k == 7) { // glazed ceramic / gloss: almost clean
    float m = hqF(p * 14.0);
    return vec3(0.98 + 0.03 * m, 0.9 + 0.2 * m, m * 0.1);
  }
  float m = hqF(p * 3.0), fine = hqF(p * 60.0) * hqAA(p, 60.0); // painted: soft orange peel (faded below pixel size: no shimmer)
  return vec3(0.96 + 0.06 * m, 0.92 + 0.16 * fine, fine * 0.08);
}`;

function patch(m: THREE.MeshStandardMaterial, kind: Surface, detail: number) {
  if (m.userData.hq) return;
  m.userData.hq = true;
  HQ_MATS.add(m);
  const k = KIND[kind]; // -1 ('none'): no micro-detail, env-only light still applies
  const strength = { wood: 1, plaster: 0.8, fabric: 0.8, tile: 1, metal: 0.5, painted: 0.4, leaf: 0.7, ceramic: 0.2, wear: 1, none: 0 }[kind] * detail;
  m.onBeforeCompile = (sh) => {
    for (const c of ['#include <common>', '#include <begin_vertex>']) if (!sh.vertexShader.includes(c)) throw new Error(`env-hq: missing chunk ${c}`);
    for (const c of ['#include <common>', '#include <map_fragment>', '#include <lights_fragment_end>', '#include <roughnessmap_fragment>', '#include <normal_fragment_maps>']) if (!sh.fragmentShader.includes(c)) throw new Error(`env-hq: missing chunk ${c}`);
    sh.uniforms.uHqDetail = { value: strength };
    Object.assign(sh.uniforms, HQ_ENV);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vHqP; varying vec3 vHqN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHqP = (modelMatrix * vec4(transformed, 1.0)).xyz; vHqN = normalize(transpose(inverse(mat3(modelMatrix))) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + NOISE)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 hqS = ${k} < 0 ? vec3(1.0, 1.0, 0.0) : hqSurf(${k}, vHqP, normalize(vHqN));
        diffuseColor.rgb *= mix(1.0, hqS.x, uHqDetail);
        // contact darkening: walls get dirtier and darker in the last half metre above the floor (baked-AO feel)
        diffuseColor.rgb *= mix(1.0, 0.86 + 0.14 * smoothstep(0.0, 0.55, vHqP.y), (1.0 - abs(normalize(vHqN).y)) * uHqDetail);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        {
          vec3 wn = normalize(vHqN);
          vec3 hemiL = mix(uHqGround, uHqSky, 0.5 + 0.5 * wn.y);
          vec3 bnc = uHqBounceCol * max(dot(wn, normalize(uHqBounceDir)), 0.0);
          reflectedLight.indirectDiffuse += (hemiL + bnc * (0.55 + 0.45 * smoothstep(0.0, 0.5, vHqP.y))) * BRDF_Lambert(diffuseColor.rgb) * (1.0 - metalnessFactor);
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor * mix(1.0, hqS.y, uHqDetail), 0.04, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition);
          float dhx = dFdx(hqS.z), dhy = dFdy(hqS.z);
          vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx);
          float det = dot(dpx, r1);
          vec3 grad = sign(det) * (dhx * r1 + dhy * r2);
          normal = normalize(abs(det) * normal - 0.35 * uHqDetail * grad);
        }`);
  };
  m.customProgramCacheKey = () => `hq${k}`;
  m.needsUpdate = true;
}

const geoCache = new Map<string, THREE.BufferGeometry>();
export interface UpgradeOpts { bevel?: number; detail?: number; emissiveCap?: number }

/** call once after the sets are built and BEFORE Core.collect(scene). Pass only environment groups. */
export function upgradeEnvironment(roots: THREE.Object3D[], o: UpgradeOpts = {}) {
  const bevel = o.bevel ?? 0.022;
  const detail = o.detail ?? 1;
  const cap = o.emissiveCap ?? 0.35;
  const seen = new Map<THREE.Material, THREE.Material>();
  let beveled = 0, patched = 0;
  for (const root of roots)
    root.traverse((ob) => {
      const me = ob as THREE.Mesh;
      if (!me.isMesh || me.userData.noHQ) return;
      const g = me.geometry as THREE.BoxGeometry;
      const mat = me.material as THREE.MeshStandardMaterial;
      // bevel untextured boxes (textured ones keep their metre-scaled UVs)
      if (bevel > 0 && g.type === 'BoxGeometry' && mat && !Array.isArray(mat) && !mat.map) {
        const { width: w, height: h, depth: d } = g.parameters;
        const mn = Math.min(w, h, d);
        if (mn >= 0.015) {
          const r = Math.min(bevel, mn * 0.22);
          const key = `${w}|${h}|${d}|${r}`;
          let ng = geoCache.get(key);
          if (!ng) geoCache.set(key, (ng = new RoundedBoxGeometry(w, h, d, 3, r)));
          me.geometry = ng;
          beveled++;
        }
      }
      if (!mat || Array.isArray(mat) || !(mat as THREE.MeshStandardMaterial).isMeshStandardMaterial) return;
      // no glowing lamp meshes: an emissive surface above the bloom threshold flashes for single frames
      if (mat.emissiveIntensity > cap && mat.emissive.getHex() !== 0) {
        let cm = seen.get(mat) as THREE.MeshStandardMaterial | undefined;
        if (!cm) {
          cm = mat.clone();
          cm.emissiveIntensity = cap;
          seen.set(mat, cm);
        }
        me.material = cm;
      }
      const m2 = me.material as THREE.MeshStandardMaterial;
      if (!me.geometry.boundingBox) me.geometry.computeBoundingBox();
      const ext = me.geometry.boundingBox!.getSize(new THREE.Vector3());
      const ws = me.getWorldScale(new THREE.Vector3());
      const big = Math.max(ext.x * ws.x, ext.y * ws.y, ext.z * ws.z) > 2.4;
      let kind = guess(m2, big);
      // env-hq-v2: a big painted floor / ground (its own texture map) gets gentle wear on top: tone patches, traffic polish
      if (kind === 'none' && m2.map && big && !m2.userData.surface && !m2.transparent) {
        const up = new THREE.Vector3(0, 0, 1).applyQuaternion(me.getWorldQuaternion(new THREE.Quaternion()));
        if (g.type === 'PlaneGeometry' && up.y > 0.95) kind = 'wear';
      }
      patch(m2, kind, detail);
      patched++;
      if (!me.userData.noShadow) {
        me.receiveShadow = true;
        const bb = (me.geometry.boundingSphere ?? (me.geometry.computeBoundingSphere(), me.geometry.boundingSphere))!;
        if (bb.radius < 30 && bb.radius * Math.max(me.scale.x, me.scale.y, me.scale.z) > 0.04) me.castShadow = true; // not the huge ground planes, not crumbs
      }
    });
  return { beveled, patched };
}

/** thin meshes (< 2.5 cm) lying flush (< 5 mm) on another surface z-fight; lift them to an 8 mm gap. Returns the fixes. */
export function fixCoplanar(roots: THREE.Object3D[], gap = 0.008) {
  const items: { m: THREE.Mesh; b: THREE.Box3 }[] = [];
  for (const r of roots) {
    r.updateMatrixWorld(true);
    r.traverse((ob) => {
      const me = ob as THREE.Mesh;
      if (me.isMesh && me.visible && !me.userData.noLint) items.push({ m: me, b: new THREE.Box3().setFromObject(me) });
    });
  }
  const fixes: string[] = [];
  const ax = ['x', 'y', 'z'] as const;
  for (const A of items) {
    const s = A.b.getSize(new THREE.Vector3());
    for (let k = 0; k < 3; k++) {
      const a = ax[k];
      if (s[a] > 0.025) continue;
      const o1 = ax[(k + 1) % 3], o2 = ax[(k + 2) % 3];
      if (s[o1] < 0.05 || s[o2] < 0.05) continue;
      const c = (A.b.min[a] + A.b.max[a]) / 2;
      for (const B of items) {
        if (B === A || B.m.parent === A.m || A.m.parent === B.m) continue;
        if (B.b.max[o1] < A.b.min[o1] || B.b.min[o1] > A.b.max[o1] || B.b.max[o2] < A.b.min[o2] || B.b.min[o2] > A.b.max[o2]) continue;
        const sb = B.b.getSize(new THREE.Vector3());
        if (sb[o1] * sb[o2] < s[o1] * s[o2]) continue; // B must be the bigger surface
        for (const face of [B.b.min[a], B.b.max[a]]) {
          const dd = c - face;
          if (Math.abs(dd) < gap * 0.62) {
            const dir = dd >= 0 ? 1 : -1;
            const shift = dir * gap - dd;
            const wp = A.m.getWorldPosition(new THREE.Vector3());
            wp[a] += shift;
            A.m.parent!.worldToLocal(wp);
            A.m.position.copy(wp);
            A.m.updateMatrixWorld(true);
            A.b.setFromObject(A.m);
            const w0 = A.m.getWorldPosition(new THREE.Vector3());
            const col = (A.m.material as THREE.MeshStandardMaterial).color?.getHexString?.() ?? '?';
            const bcol = (B.m.material as THREE.MeshStandardMaterial).color?.getHexString?.() ?? '?';
            fixes.push(`${A.m.name || A.m.geometry.type} #${col} @(${w0.x.toFixed(3)},${w0.y.toFixed(3)},${w0.z.toFixed(3)}) size(${s.x.toFixed(3)},${s.y.toFixed(3)},${s.z.toFixed(3)}) on ${B.m.name || B.m.geometry.type} #${bcol} lifted ${(shift * 1000).toFixed(0)} mm on ${a}`);
            break; // centre moved: never test B's other face with the stale centre (double lifts)
          }
        }
      }
    }
  }
  return fixes;
}

/** soft shadows, a warm bounce fill (no shadow), an interior HDRI-style environment (RoomEnvironment, PMREM) */
export function hqLights(scene: THREE.Scene, renderer: THREE.WebGLRenderer, key: THREE.DirectionalLight) {
  renderer.shadowMap.type = THREE.PCFShadowMap; // radius is only honoured by PCF (PCFSoft ignores it)
  key.shadow.mapSize.set(8192, 8192); // §22: 8K key shadow map
  key.shadow.radius = 4;
  const pm = new THREE.PMREMGenerator(renderer);
  const room = pm.fromScene(new RoomEnvironment(), 0.035).texture;
  pm.dispose();
  void scene;
  return {
    room,
    /** env-only bounce (warm, from under/opposite the key) + hemispheric fill + room reflections. Beans see none of it. */
    place(_cx: number, _cz: number, keyDir: THREE.Vector3, interior: boolean, envI = 1) {
      HQ_ENV.uHqBounceDir.value.set(-keyDir.x, 0.35, -keyDir.z).normalize();
      HQ_ENV.uHqBounceCol.value.set('#ffcf9a').multiplyScalar(interior ? 0.3 : 0.25);
      const f = interior ? 0.12 : 0.1;
      HQ_ENV.uHqSky.value.set('#fff4e6').multiplyScalar(f);
      HQ_ENV.uHqGround.value.set('#a0703f').multiplyScalar(f);
      setEnvRoom(interior ? room : null, envI * 0.5); // the RoomEnvironment is much brighter than the day env: half keeps walls near the BEFORE tone
    },
  };
}

/** Core.view extras for the Blender look */
export const HQ_VIEW = { ao: 0.8, aoRadius: 0.22, aperture: 1.1 }; // radius 0.4 left dark halos on the beans next to their arms

// ------------------------------------------------------------------ set-dressing kit
const kc = new Map<string, THREE.MeshStandardMaterial>();
export function mat(color: string, surface: Surface, rough = 0.8, metal = 0) {
  const key = `${color}|${surface}|${rough}|${metal}`;
  let m = kc.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
    m.userData.surface = surface;
    kc.set(key, m);
  }
  return m;
}
function add(p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  p.add(o);
  return o;
}
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const BOOKS = ['#8a2f2a', '#2f4f7a', '#3f6a3a', '#c9a24a', '#5a3a6a', '#e8dcc0', '#2a2a2a', '#b85a2e'];

export const kit = {
  /** potted plant: terracotta pot, soil, a cluster of leaf blobs */
  plant(p: THREE.Object3D, x: number, z: number, h = 1.0, pot = '#b8643a', y = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    p.add(g);
    const pr = 0.12 + h * 0.1;
    add(g, new THREE.CylinderGeometry(pr, pr * 0.78, pr * 1.6, 24), mat(pot, 'ceramic', 0.7), 0, pr * 0.8, 0);
    add(g, new THREE.CylinderGeometry(pr * 0.92, pr * 0.92, 0.02, 20), mat('#3a2a1c', 'fabric', 1), 0, pr * 1.6 - 0.025, 0);
    const lm = mat('#3f8a3c', 'leaf', 0.7), lm2 = mat('#2f7a34', 'leaf', 0.7);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + rnd();
      const r = pr * (0.3 + rnd() * 0.9);
      const lf = add(g, new THREE.SphereGeometry(1, 12, 8), i % 2 ? lm : lm2, Math.cos(a) * r, pr * 1.6 + h * (0.25 + rnd() * 0.55), Math.sin(a) * r);
      lf.scale.set(h * 0.16, h * 0.22, h * 0.07);
      lf.rotation.set(rnd() * 0.8, a, (rnd() - 0.5) * 1.2);
    }
    return g;
  },
  /** framed art on a wall. n = outward wall normal; the frame sits 15 mm proud, mat board and print each >= 5 mm proud of the surface behind */
  frame(p: THREE.Object3D, at: THREE.Vector3, n: THREE.Vector3, w: number, h: number, art: THREE.Texture | string, frameCol = '#2a1c12') {
    const g = new THREE.Group();
    g.position.copy(at).addScaledVector(n, 0.015);
    g.lookAt(g.position.clone().add(n));
    p.add(g);
    add(g, new THREE.BoxGeometry(w, h, 0.025), mat(frameCol, 'wood', 0.6), 0, 0, 0);
    add(g, new THREE.BoxGeometry(w - 0.06, h - 0.06, 0.004), mat('#f4efe4', 'painted', 0.9), 0, 0, 0.02);
    const pm = typeof art === 'string' ? mat(art, 'painted', 0.85) : new THREE.MeshStandardMaterial({ map: art, roughness: 0.85 });
    add(g, new THREE.PlaneGeometry(w - 0.14, h - 0.14), pm, 0, 0, 0.0275);
    return g;
  },
  /** abstract art canvas texture */
  art(cols: string[], kind: 'blocks' | 'sun' | 'lines' = 'blocks') {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 320;
    const x = c.getContext('2d')!;
    x.fillStyle = cols[0];
    x.fillRect(0, 0, 256, 320);
    if (kind === 'sun') {
      x.fillStyle = cols[1];
      x.beginPath();
      x.arc(128, 140, 70, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = cols[2];
      x.fillRect(0, 210, 256, 110);
    } else if (kind === 'lines') {
      for (let i = 0; i < 7; i++) {
        x.strokeStyle = cols[1 + (i % (cols.length - 1))];
        x.lineWidth = 10;
        x.beginPath();
        x.moveTo(20, 40 + i * 38);
        x.bezierCurveTo(90, 10 + i * 38, 170, 80 + i * 38, 236, 40 + i * 38);
        x.stroke();
      }
    } else for (let i = 0; i < 5; i++) {
      x.fillStyle = cols[1 + (i % (cols.length - 1))];
      x.fillRect(20 + rnd() * 140, 20 + rnd() * 200, 60 + rnd() * 80, 50 + rnd() * 90);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  },
  /** a row of books standing on a surface at height y, running along x (yaw rotates the row) */
  books(p: THREE.Object3D, x: number, y: number, z: number, len: number, yaw = 0, depth = 0.2) {
    const g = new THREE.Group();
    g.position.set(x, y + 0.002, z);
    g.rotation.y = yaw;
    p.add(g);
    let u = -len / 2;
    while (u < len / 2 - 0.03) {
      const t = 0.022 + rnd() * 0.03, h = 0.18 + rnd() * 0.1;
      const b = add(g, new THREE.BoxGeometry(t, h, depth * (0.8 + rnd() * 0.2)), mat(BOOKS[Math.floor(rnd() * BOOKS.length)], 'painted', 0.75), u + t / 2, h / 2, 0);
      if (rnd() < 0.12 && u > -len / 2 + 0.1) {
        b.rotation.z = 0.18; // a leaning book needs room: its tilted box must clear the next spine (lift log 0)
        b.position.x += 0.012;
        u += 0.04;
      }
      u += t + 0.003;
    }
    return g;
  },
  /** bookshelf with books, against a wall. yaw 0 faces +z */
  shelf(p: THREE.Object3D, x: number, z: number, w = 1.0, h = 1.8, d = 0.34, yaw = 0, col = '#6a4428') {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    p.add(g);
    const m = mat(col, 'wood', 0.65);
    add(g, new THREE.BoxGeometry(0.03, h, d), m, -w / 2 + 0.015, h / 2, 0);
    add(g, new THREE.BoxGeometry(0.03, h, d), m, w / 2 - 0.015, h / 2, 0);
    add(g, new THREE.BoxGeometry(w, h, 0.015), m, 0, h / 2, -d / 2 + 0.0075);
    const n = Math.max(3, Math.round(h / 0.38));
    for (let i = 0; i <= n; i++) {
      const sy = 0.05 + (i * (h - 0.08)) / n;
      add(g, new THREE.BoxGeometry(w - 0.06, 0.025, d - 0.02), m, 0, sy, 0.005);
      if (i < n) {
        const fill = 0.45 + rnd() * 0.45;
        kit.books(g, -w / 2 + 0.04 + ((w - 0.08) * fill) / 2, sy + 0.0125, 0.01, (w - 0.08) * fill, 0, d - 0.08);
        if (fill < 0.75) add(g, new THREE.CylinderGeometry(0.05, 0.045, 0.12, 16), mat(['#e8e2d4', '#2f6a7a', '#c88a3a'][i % 3], 'ceramic', 0.35), w / 2 - 0.15, sy + 0.0725, 0);
      }
    }
    return g;
  },
  /** draped curtain panel with real folds, hanging from y top down to the floor; spans along x at depth z */
  curtain(p: THREE.Object3D, x: number, z: number, w: number, top: number, col: string, yaw = 0) {
    const geo = new THREE.PlaneGeometry(w, top - 0.02, 48, 4);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin((pos.getX(i) / w) * Math.PI * 9) * 0.035);
    geo.computeVertexNormals();
    const m = mat(col, 'fabric', 0.95);
    m.side = THREE.DoubleSide;
    const o = add(p, geo, m, x, (top - 0.02) / 2 + 0.02, z);
    o.rotation.y = yaw;
    return o;
  },
  /** soft cushion (squashed rounded box) */
  cushion(p: THREE.Object3D, x: number, y: number, z: number, col: string, yaw = 0, tilt = -0.25) {
    const o = add(p, new RoundedBoxGeometry(0.42, 0.4, 0.13, 4, 0.06), mat(col, 'fabric', 0.95), x, y, z);
    o.rotation.set(tilt, yaw, 0);
    return o;
  },
  /** cafe chair */
  chair(p: THREE.Object3D, x: number, z: number, yaw: number, col = '#2a2420', seat = '#9a6a40') {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    p.add(g);
    const lm = mat(col, 'metal', 0.45, 0.7);
    for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) add(g, new THREE.CylinderGeometry(0.015, 0.015, 0.46, 8), lm, dx, 0.23, dz);
    add(g, new THREE.BoxGeometry(0.44, 0.04, 0.44), mat(seat, 'wood', 0.6), 0, 0.47, 0);
    add(g, new THREE.BoxGeometry(0.42, 0.3, 0.03), mat(seat, 'wood', 0.6), 0, 0.72, -0.2);
    add(g, new THREE.CylinderGeometry(0.015, 0.015, 0.32, 8), lm, -0.19, 0.64, -0.2);
    add(g, new THREE.CylinderGeometry(0.015, 0.015, 0.32, 8), lm, 0.19, 0.64, -0.2);
    return g;
  },
  /** street planter box with a shrub */
  planter(p: THREE.Object3D, x: number, z: number, col = '#d8c6a4') {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    p.add(g);
    add(g, new THREE.BoxGeometry(0.7, 0.5, 0.7), mat(col, 'plaster', 0.9), 0, 0.25, 0);
    const lm = mat('#3c8a3a', 'leaf', 0.75);
    for (let i = 0; i < 6; i++) {
      const s = add(g, new THREE.SphereGeometry(0.22 + rnd() * 0.1, 12, 8), lm, (rnd() - 0.5) * 0.35, 0.6 + rnd() * 0.25, (rnd() - 0.5) * 0.35);
      s.scale.y = 0.85;
    }
    return g;
  },
  /** window flower box under a street window (outward normal along x: side +1 / -1) */
  flowerBox(p: THREE.Object3D, x: number, y: number, z: number, side: 1 | -1) {
    add(p, new THREE.BoxGeometry(0.22, 0.18, 0.8), mat('#8a5a34', 'wood', 0.7), x + side * 0.13, y, z);
    for (let i = 0; i < 6; i++)
      add(p, new THREE.SphereGeometry(0.07, 8, 6), mat(['#d8443a', '#f2c84a', '#e86aa0'][i % 3], 'leaf', 0.8), x + side * 0.13, y + 0.13, z - 0.3 + i * 0.12);
  },
  /** bench */
  bench(p: THREE.Object3D, x: number, z: number, yaw = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    p.add(g);
    const wm = mat('#8a5a34', 'wood', 0.7), mm = mat('#2a2a2a', 'metal', 0.5, 0.6);
    for (let i = 0; i < 3; i++) add(g, new THREE.BoxGeometry(1.5, 0.035, 0.1), wm, 0, 0.45, -0.12 + i * 0.12);
    for (let i = 0; i < 2; i++) add(g, new THREE.BoxGeometry(1.5, 0.1, 0.035), wm, 0, 0.62 + i * 0.13, -0.2);
    for (const dx of [-0.65, 0.65]) add(g, new THREE.BoxGeometry(0.05, 0.45, 0.4), mm, dx, 0.225, -0.05);
    return g;
  },
};
