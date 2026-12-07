// env-hq-v2 character render quality (first draft by Haiku via freemodel.in, reviewed + integrated by Hark).
// Shapes untouched (Bible §21.0); colour gate ΔE ≤ 3 vs BEFORE (§21.6/§22).
import * as THREE from 'three';

/* ------------------------------------------------------------------ */
/*  1. Bean skin: terminator warmth + faint albedo-tinted rim          */
/* ------------------------------------------------------------------ */

const SSS_UNIFORM_DEFAULT = 0.12;

/**
 * Patches a clay() MeshPhysicalMaterial with:
 *  (i)  a subsurface-like warm band at the shadow terminator, added to
 *       reflectedLight.directDiffuse (zero on the fully lit and fully dark sides);
 *  (ii) a very soft fresnel rim of the body's own albedo added to indirectDiffuse.
 * Base colour, roughness, metalness, clearcoat and lights are untouched.
 */
export function beanSkin(m: THREE.MeshPhysicalMaterial): THREE.MeshPhysicalMaterial {
  const prevOnBeforeCompile = m.onBeforeCompile;

  m.onBeforeCompile = (shader, renderer) => {
    // keep any existing patch working
    prevOnBeforeCompile.call(m, shader, renderer);

    shader.uniforms.uSss = { value: SSS_UNIFORM_DEFAULT };

    // declare the uniform just before main()
    shader.fragmentShader = shader.fragmentShader.replace(
      'void main() {',
      'uniform float uSss;\nvoid main() {',
    );

    // inject after the light loop; reflectedLight, diffuseColor, normal and
    // vViewPosition are all in scope here in r187
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
  // (i) terminator band: peaks where NdotL ~ 0 (shadow terminator)
  float sssNdL = dot( normal, directionalLights[ 0 ].direction );
  float sssW = smoothstep( 0.0, 0.35, sssNdL + 0.25 ) * ( 1.0 - smoothstep( 0.0, 0.45, sssNdL ) );
  // warm, red-shifted albedo, renormalised to the body's luminance
  vec3 sssAlb = diffuseColor.rgb * vec3( 1.0, 0.75, 0.6 );
  float sssLumIn = dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
  float sssLumOut = max( dot( sssAlb, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-4 );
  sssAlb *= sssLumIn / sssLumOut;
  reflectedLight.directDiffuse += sssW * uSss * directionalLights[ 0 ].color * sssAlb * RECIPROCAL_PI;
#endif
// (ii) very soft albedo-coloured fresnel rim on the indirect side
float sssNdV = clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 );
reflectedLight.indirectDiffuse += diffuseColor.rgb * pow( 1.0 - sssNdV, 3.0 ) * 0.06;
`,
    );
  };

  m.customProgramCacheKey = () => 'beanSkin';
  m.needsUpdate = true;
  return m;
}

/* ------------------------------------------------------------------ */
/*  2. Catchlights: soft feathered highlight quad (replaces hard dot)  */
/* ------------------------------------------------------------------ */

let CATCHLIGHT: THREE.CanvasTexture | null = null;

/** 128px soft, slightly elliptical main highlight plus a small secondary dot at lower-right. */
export function catchlightTex(): THREE.CanvasTexture {
  if (CATCHLIGHT) return CATCHLIGHT;

  const size = 128;
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const c = cv.getContext('2d')!;
  c.clearRect(0, 0, size, size);

  // main highlight: slightly elliptical, feathered edge
  c.save();
  c.translate(48, 44);
  c.scale(1, 0.8);
  const g1 = c.createRadialGradient(0, 0, 0, 0, 0, 24);
  g1.addColorStop(0.0, 'rgba(255,255,255,1)');
  g1.addColorStop(0.5, 'rgba(255,255,255,0.92)');
  g1.addColorStop(0.8, 'rgba(255,255,255,0.4)');
  g1.addColorStop(1.0, 'rgba(255,255,255,0)');
  c.fillStyle = g1;
  c.beginPath();
  c.arc(0, 0, 24, 0, Math.PI * 2);
  c.fill();
  c.restore();

  // secondary dot at lower-right, feathered
  const g2 = c.createRadialGradient(86, 86, 0, 86, 86, 9);
  g2.addColorStop(0.0, 'rgba(255,255,255,0.6)');
  g2.addColorStop(0.6, 'rgba(255,255,255,0.45)');
  g2.addColorStop(1.0, 'rgba(255,255,255,0)');
  c.fillStyle = g2;
  c.beginPath();
  c.arc(86, 86, 9, 0, Math.PI * 2);
  c.fill();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.premultiplyAlpha = false;
  tex.needsUpdate = true;
  CATCHLIGHT = tex;
  return tex;
}

/**
 * Adds a flat, feathered catchlight quad to the pupil (replaces the hard
 * white sphere; the caller hides the old one). Returns the mesh.
 */
export function addCatchlights(pupil: THREE.Object3D, ER: number): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: catchlightTex(),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  // quad sized so the main highlight keeps the old dot's size (r ≈ 0.12 ER) and centre (-0.22, 0.25) ER
  const S = ER * 0.62;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(S, S), mat);
  quad.position.set(-ER * 0.22 + S * 0.125, ER * 0.25 - S * 0.156, ER * 1.02);
  quad.renderOrder = 4;
  quad.castShadow = false;
  pupil.add(quad);
  return quad;
}

/* ------------------------------------------------------------------ */
/*  3. Soft contact-shadow alpha texture                              */
/* ------------------------------------------------------------------ */

let SOFT_BLOB: THREE.CanvasTexture | null = null;

/**
 * 256px contact-shadow alpha: dense core with a long gaussian-ish tail.
 * Alpha = exp(-r^2 k) renormalised so it reaches exactly 0 at the rim.
 */
export function softBlobTex(): THREE.CanvasTexture {
  if (SOFT_BLOB) return SOFT_BLOB;

  const size = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const c = cv.getContext('2d')!;
  const half = size / 2;

  const k = 6.0;
  const edge = Math.exp(-1.0 * k);
  const alphaAt = (r: number): number => {
    const f = (Math.exp(-r * r * k) - edge) / (1 - edge);
    return Math.min(1, Math.max(0, f));
  };

  const g = c.createRadialGradient(half, half, 0, half, half, half);
  const stops = 8;
  for (let i = 0; i < stops; i++) {
    const r = i / (stops - 1);
    g.addColorStop(r, `rgba(255,255,255,${alphaAt(r).toFixed(4)})`);
  }
  c.fillStyle = g;
  c.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  SOFT_BLOB = tex;
  return tex;
}
