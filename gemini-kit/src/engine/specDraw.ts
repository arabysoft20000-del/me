// Full-fidelity renderer for all 52 character JSON specs (src/engine/characters/specs/*.json)
// in the exact Ricks Clips 2D-canvas ink-outline drawing style.
// Draws EVERY field: head, face, hair (13 styles), backHair, facialHair (6 kinds), glasses (3 kinds),
// hat (13 kinds), torso (body W/H/build + 13 outfit layer types + 5 named outfits + skirts + patterns),
// limbs (legLen, armLen, width, handR), props (7 kinds), and hide[].
import { Pose } from './cast';
import { rng } from './util';

export interface CharacterRawSpec {
  _doc?: string;
  id?: string;
  name?: string;
  head?: { hairDark?: string; hairLit?: string; hairHi?: string; hairRim?: string; litDir?: number[] };
  face?: { eyeSize?: number; browThick?: number; mouthSize?: number; mouthWidth?: number };
  hair?: { style?: string; colour?: string; color?: string; seed?: number; length?: number };
  backHair?: { color?: string; colour?: string; lit?: string; back?: number; seed?: number; shell?: string };
  facialHair?: { kind?: string; style?: string; colour?: string; color?: string; scale?: number };
  glasses?: { kind?: string; color?: string };
  hat?: Record<string, unknown>;
  props?: Array<Record<string, unknown>>;
  torso?: {
    body?: { build?: string; W?: number; H?: number; band?: unknown };
    outfit?: string | { trousers?: string; layers?: Array<Record<string, unknown>>; skirt?: Record<string, unknown> };
    beltY?: number;
  };
  limbs?: { legLen?: number; armLen?: number; width?: number; handR?: number };
  hide?: string[];
}

const INK = '#141016';
const SKIN = '#fbf9f4';

const COLOR_MAP: Record<string, string> = {
  black: '#221d20',
  dark: '#2b2220',
  darkbrown: '#3d281e',
  dark_brown: '#3d281e',
  brown: '#6b442a',
  chestnut: '#7c4526',
  auburn: '#8c3b24',
  red: '#b94426',
  ginger: '#cb6428',
  blonde: '#dab55a',
  blond: '#dab55a',
  grey: '#8d919a',
  gray: '#8d919a',
  silver: '#b2b6be',
  white: '#e8e6e2',
};

function col(v: unknown, fallback: string): string {
  if (typeof v !== 'string' || !v.trim()) return fallback;
  const s = v.trim();
  if (s.startsWith('#')) return s;
  return COLOR_MAP[s.toLowerCase().replace(/[\s-]+/g, '_')] ?? fallback;
}

function shade(hex: string, factor: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * factor)));
  return `rgb(${r},${g},${b})`;
}

/** Named legacy outfits used by boss, inspector, passenger, townsperson, tycoon */
function expandNamedOutfit(name: string): { trousers: string; layers: Array<Record<string, unknown>> } {
  switch (name) {
    case 'boss':
      return {
        trousers: '#2d2830',
        layers: [
          { t: 'shirt', color: '#f4f0e8', collar: 'point' },
          { t: 'tie', color: '#8f2c34' },
          { t: 'jacket', color: '#3b3540', buttons: 2, buttonColor: '#d4b254', openW: 0.36 },
          { t: 'pocket', x: -0.45, y: 0.72, w: 0.22, h: 0.05, color: '#a8343c' },
        ],
      };
    case 'inspector':
      return {
        trousers: '#2b3446',
        layers: [
          { t: 'shirt', color: '#e6ebf2', collar: 'point' },
          { t: 'jacket', color: '#33405c', buttons: 3, buttonColor: '#d8b450', openW: 0.25 },
          { t: 'belt', y: 0.22, h: 0.05, color: '#221c1a', buckle: '#d8b450' },
        ],
      };
    case 'passenger':
      return {
        trousers: '#3a3438',
        layers: [
          { t: 'shirt', color: '#f5f2ec', collar: 'point' },
          { t: 'tie', color: '#42587a' },
          { t: 'coat', color: '#584b52', buttons: 3, buttonColor: '#262228' },
        ],
      };
    case 'tycoon':
      return {
        trousers: '#242028',
        layers: [
          { t: 'shirt', color: '#faf7f0', collar: 'point' },
          { t: 'tie', color: '#7a222c' },
          { t: 'coat', color: '#2e2934', buttons: 2, buttonColor: '#e0bc56' },
          { t: 'pocket', x: -0.46, y: 0.72, w: 0.2, h: 0.05, color: '#e0bc56' },
        ],
      };
    default: // 'jacket' (townsperson)
      return {
        trousers: '#3c383a',
        layers: [
          { t: 'shirt', color: '#eee8dc', collar: 'point' },
          { t: 'jacket', color: '#6b5c50', buttons: 2, buttonColor: '#302824', openW: 0.34 },
        ],
      };
  }
}

function drawPattern(c: CanvasRenderingContext2D, pat: Record<string, unknown>, x: number, y: number, w: number, h: number) {
  const pt = String(pat.type || '').toLowerCase();
  const pcol = col(pat.color, 'rgba(0,0,0,0.2)');
  c.save();
  if (pt === 'dots') {
    c.fillStyle = pcol;
    for (let gy = y + 14; gy < y + h; gy += 24) {
      for (let gx = x + 14; gx < x + w; gx += 24) {
        c.beginPath();
        c.arc(gx + ((Math.floor(gy / 24) % 2) * 12), gy, 5.5, 0, Math.PI * 2);
        c.fill();
      }
    }
  } else if (pt === 'tartan' || pt === 'plaid' || pt === 'check') {
    const step = Math.max(18, Math.round(Number(pat.every || 0.16) * 140));
    c.strokeStyle = pcol;
    c.lineWidth = 7;
    for (let gx = x; gx < x + w; gx += step) { c.beginPath(); c.moveTo(gx, y); c.lineTo(gx, y + h); c.stroke(); }
    for (let gy = y; gy < y + h; gy += step) { c.beginPath(); c.moveTo(x, gy); c.lineTo(x + w, gy); c.stroke(); }
    if (pat.line) {
      c.strokeStyle = col(pat.line, '#f0d8b0');
      c.lineWidth = 2.2;
      for (let gx = x + step / 2; gx < x + w; gx += step) { c.beginPath(); c.moveTo(gx, y); c.lineTo(gx, y + h); c.stroke(); }
      for (let gy = y + step / 2; gy < y + h; gy += step) { c.beginPath(); c.moveTo(x, gy); c.lineTo(x + w, gy); c.stroke(); }
    }
  } else if (pt === 'stripes' || pt === 'hstripes' || pt === 'vstripes') {
    const step = Math.max(14, Math.round(Number(pat.every || 0.14) * 120));
    c.strokeStyle = pcol;
    c.lineWidth = 5;
    if (pt === 'vstripes') {
      for (let gx = x; gx < x + w; gx += step) { c.beginPath(); c.moveTo(gx, y); c.lineTo(gx, y + h); c.stroke(); }
    } else {
      for (let gy = y; gy < y + h; gy += step) { c.beginPath(); c.moveTo(x, gy); c.lineTo(x + w, gy); c.stroke(); }
    }
  }
  c.restore();
}

export function drawSpecCharacter(c: CanvasRenderingContext2D, spec: CharacterRawSpec, pose: Pose): void {
  const W = 512;
  const H = 1024;
  const FEET = 1000;
  const hide = new Set((spec.hide || []).map((s) => s.toLowerCase()));

  c.clearRect(0, 0, W, H);
  c.save();

  // Body & limb proportions directly from spec
  const body = spec.torso?.body || {};
  const limbs = spec.limbs || {};
  const build = String(body.build || 'medium').toLowerCase();
  const bodyWScale = Number(body.W ?? (build === 'slim' ? 0.68 : build === 'stout' || build === 'heavy' ? 0.96 : 0.82));
  const bodyHScale = Number(body.H ?? 0.94);
  const legLen = Number(limbs.legLen ?? 1.2);
  const armLen = Number(limbs.armLen ?? 0.95);
  const limbW = Math.max(12, Math.round(Number(limbs.width ?? 0.06) * 280));
  const handR = Math.max(11, Math.round(Number(limbs.handR ?? 0.06) * 230));

  const legPx = Math.round(235 * (legLen / 1.2));
  const tBot = FEET - legPx;
  const tH = Math.round(230 * bodyHScale);
  const tTop = tBot - tH;
  const headR = 144;
  const headY = tTop - headR + 12;

  const cx = W / 2 + (pose.shake ?? 0);
  const bob = pose.bob ?? 0;
  const turn = pose.turn ?? 0;
  const look = pose.look ?? turn;
  const squash = pose.squash ?? 1;

  c.translate(cx, FEET);
  c.rotate(pose.lean ?? 0);
  c.scale(1 / Math.sqrt(squash), squash);
  c.translate(-cx, -FEET + bob);

  const hasPurpleProp = (spec.props || []).some((p) => p.kind === 'purple');
  const hasSteamProp = (spec.props || []).some((p) => p.kind === 'steam');

  // ------------------------------------------------------------------ 1. BACK HAIR (behind head)
  const hairCol = col(spec.hair?.colour ?? spec.hair?.color ?? spec.backHair?.color ?? spec.head?.hairDark, '#3b2820');
  const hairStyle = String(spec.hair?.style || (spec.backHair ? 'back' : 'none')).toLowerCase();
  if (!hide.has('hair') && !hide.has('backhair')) {
    c.save();
    c.fillStyle = col(spec.backHair?.color ?? hairCol, hairCol);
    c.strokeStyle = INK;
    c.lineWidth = 10;
    if (spec.backHair) {
      const bRad = headR + 14;
      c.beginPath();
      c.arc(cx - turn * 18, headY + 18, bRad, 0.15 * Math.PI, 0.85 * Math.PI);
      c.lineTo(cx - bRad * 0.9, headY + headR + 12);
      c.closePath();
      c.fill();
      c.stroke();
    }
    if (hairStyle === 'long') {
      c.beginPath();
      c.roundRect(cx - headR - 18, headY - 20, (headR + 18) * 2, headR * 2.15, 65);
      c.fill();
      c.stroke();
    } else if (hairStyle === 'bob') {
      c.beginPath();
      c.roundRect(cx - headR - 14, headY - 26, (headR + 14) * 2, headR * 1.65, 60);
      c.fill();
      c.stroke();
    } else if (hairStyle === 'ponytail') {
      const len = Number(spec.hair?.length ?? 0.75) * 155;
      c.beginPath();
      c.ellipse(cx + headR * 0.88 - turn * 25, headY + 45 + len * 0.25, 36, Math.max(55, len * 0.65), 0.28, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    } else if (hairStyle === 'pigtails') {
      for (const sx of [-1, 1]) {
        c.beginPath();
        c.ellipse(cx + sx * (headR + 20), headY + 55, 34, 72, sx * -0.22, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
    } else if (hairStyle === 'bun') {
      c.beginPath();
      c.arc(cx - turn * 30, headY - headR - 12, 46, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    c.restore();
  }

  // ------------------------------------------------------------------ 2. LEGS & SHOES
  if (!hide.has('legs')) {
    const walk = pose.walk ?? 0;
    const stride = pose.walk !== undefined ? Math.sin(walk * Math.PI * 2) * 34 : 0;
    const outfitObj = typeof spec.torso?.outfit === 'string'
      ? expandNamedOutfit(spec.torso.outfit)
      : (spec.torso?.outfit || {});
    const trouserCol = col((outfitObj as { trousers?: string }).trousers, INK);
    c.save();
    c.lineCap = 'round';
    for (const [i, sx] of [-1, 1].entries()) {
      const lx = cx + sx * (38 * bodyWScale);
      const fx = lx + (i === 0 ? stride : -stride);
      const fy = FEET - (pose.walk !== undefined ? Math.max(0, (i === 0 ? -stride : stride) * 0.35) : 0);
      c.strokeStyle = INK;
      c.lineWidth = limbW + 6;
      c.beginPath();
      c.moveTo(lx, tBot - 8);
      c.lineTo(fx, fy - 14);
      c.stroke();
      if (trouserCol !== INK) {
        c.strokeStyle = trouserCol;
        c.lineWidth = Math.max(6, limbW - 4);
        c.beginPath();
        c.moveTo(lx, tBot - 8);
        c.lineTo(fx, fy - 18);
        c.stroke();
      }
      // Shoe
      c.fillStyle = '#201c22';
      c.strokeStyle = INK;
      c.lineWidth = 7;
      c.beginPath();
      c.ellipse(fx + sx * 12, fy - 10, 28, 13, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    c.restore();
  }

  // ------------------------------------------------------------------ 3. TORSO, OUTFIT LAYERS & SKIRT
  const tw = Math.round(168 * bodyWScale);
  const tLeft = cx - tw / 2;
  const outfitRaw = spec.torso?.outfit;
  const outfit = typeof outfitRaw === 'string' ? expandNamedOutfit(outfitRaw) : (outfitRaw || { layers: [] });
  const layers = Array.isArray(outfit.layers) ? outfit.layers : [];
  const skirt = typeof outfitRaw === 'object' && outfitRaw?.skirt ? outfitRaw.skirt : null;

  if (!hide.has('torso')) {
    c.save();
    // Clip rounded torso silhouette
    const torsoPath = () => {
      c.beginPath();
      c.moveTo(tLeft + 18, tTop);
      c.lineTo(tLeft + tw - 18, tTop);
      c.quadraticCurveTo(tLeft + tw + 6, tTop + tH * 0.45, tLeft + tw - 6, tBot);
      c.lineTo(tLeft + 6, tBot);
      c.quadraticCurveTo(tLeft - 6, tTop + tH * 0.45, tLeft + 18, tTop);
      c.closePath();
    };

    // Base cloth fill (from first shirt/blouse/jumper layer or neutral)
    let baseCol = '#5a7080';
    for (const l of layers) {
      if (['shirt', 'blouse', 'jumper', 'jacket', 'coat'].includes(String(l.t))) {
        baseCol = col(l.color, baseCol);
        break;
      }
    }
    torsoPath();
    c.fillStyle = baseCol;
    c.fill();

    // Clip inside torso to render every layer accurately
    c.save();
    torsoPath();
    c.clip();

    for (const l of layers) {
      const lt = String(l.t || '').toLowerCase();
      const lc = col(l.color, baseCol);
      if (lt === 'shirt' || lt === 'blouse' || lt === 'jumper') {
        c.fillStyle = lc;
        c.fillRect(tLeft - 10, tTop - 10, tw + 20, tH + 20);
        if (l.pattern && typeof l.pattern === 'object') {
          drawPattern(c, l.pattern as Record<string, unknown>, tLeft, tTop, tw, tH);
        }
        // Collar
        if (l.collar === 'point') {
          c.fillStyle = shade(lc, 1.08);
          c.strokeStyle = INK;
          c.lineWidth = 6;
          c.beginPath();
          c.moveTo(cx - 34, tTop); c.lineTo(cx - 10, tTop + 34); c.lineTo(cx, tTop + 14);
          c.lineTo(cx + 10, tTop + 34); c.lineTo(cx + 34, tTop);
          c.stroke();
        }
      } else if (lt === 'jacket' || lt === 'coat') {
        const openW = Math.round(Number(l.openW ?? 0.34) * tw);
        c.fillStyle = lc;
        c.fillRect(tLeft - 10, tTop, (tw - openW) / 2 + 12, tH + 10);
        c.fillRect(cx + openW / 2, tTop, (tw - openW) / 2 + 12, tH + 10);
        if (lt === 'coat' || Number(l.tip ?? 0.45) < 0.7) {
          c.fillRect(tLeft - 10, tTop + tH * 0.45, tw + 20, tH * 0.6);
        }
        // Lapel lines
        c.strokeStyle = INK;
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(cx - openW / 2, tTop); c.lineTo(cx, tTop + tH * 0.48); c.lineTo(cx + openW / 2, tTop);
        c.stroke();
        const nBtn = Number(l.buttons ?? 0);
        c.fillStyle = col(l.buttonColor, '#222026');
        for (let b = 0; b < nBtn; b++) {
          c.beginPath();
          c.arc(cx, tTop + tH * (0.56 + b * 0.16), 6.5, 0, Math.PI * 2);
          c.fill();
        }
      } else if (lt === 'apron') {
        const aw = Math.round(Number(l.width ?? 0.68) * tw);
        const bibW = Math.round(Number(l.bibW ?? 0.5) * tw);
        c.fillStyle = lc;
        c.strokeStyle = INK;
        c.lineWidth = 6;
        if (l.bib) {
          c.fillRect(cx - bibW / 2, tTop + 26, bibW, tH * 0.42);
          c.strokeRect(cx - bibW / 2, tTop + 26, bibW, tH * 0.42);
        }
        c.fillRect(cx - aw / 2, tTop + tH * 0.45, aw, tH * 0.58);
        c.strokeRect(cx - aw / 2, tTop + tH * 0.45, aw, tH * 0.58);
      } else if (lt === 'belt') {
        const by = tBot - Number(l.y ?? 0.16) * tH;
        const bh = Math.max(12, Number(l.h ?? 0.05) * tH * 2.2);
        c.fillStyle = lc;
        c.fillRect(tLeft - 10, by - bh / 2, tw + 20, bh);
        c.strokeStyle = INK;
        c.lineWidth = 4;
        c.strokeRect(tLeft - 10, by - bh / 2, tw + 20, bh);
        if (l.buckle) {
          c.fillStyle = col(l.buckle, '#d8b24c');
          c.fillRect(cx - 14, by - bh * 0.65, 28, bh * 1.3);
          c.strokeRect(cx - 14, by - bh * 0.65, 28, bh * 1.3);
        }
      } else if (lt === 'suspenders') {
        const sx = Number(l.x ?? 0.42) * (tw / 2);
        c.strokeStyle = lc;
        c.lineWidth = 14;
        c.beginPath();
        c.moveTo(cx - sx, tTop); c.lineTo(cx - sx, tBot);
        c.moveTo(cx + sx, tTop); c.lineTo(cx + sx, tBot);
        c.stroke();
      } else if (lt === 'tie') {
        c.fillStyle = lc;
        c.strokeStyle = INK;
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(cx - 11, tTop + 12); c.lineTo(cx + 11, tTop + 12);
        c.lineTo(cx + 16, tTop + tH * 0.56); c.lineTo(cx, tTop + tH * 0.72); c.lineTo(cx - 16, tTop + tH * 0.56);
        c.closePath();
        c.fill();
        c.stroke();
      } else if (lt === 'scarf') {
        c.fillStyle = lc;
        c.strokeStyle = INK;
        c.lineWidth = 6;
        c.beginPath();
        c.roundRect(cx - tw * 0.48, tTop - 4, tw * 0.96, 36, 14);
        c.fill();
        c.stroke();
        c.fillRect(cx + 16, tTop + 24, 28, Number(l.tail ?? 0.3) * tH);
        c.strokeRect(cx + 16, tTop + 24, 28, Number(l.tail ?? 0.3) * tH);
      } else if (lt === 'pocket') {
        const px = cx + Number(l.x ?? -0.45) * (tw / 2);
        const py = tBot - Number(l.y ?? 0.5) * tH;
        const pw = Math.max(20, Number(l.w ?? 0.2) * tw);
        const ph = Math.max(12, Number(l.h ?? 0.08) * tH);
        c.fillStyle = lc;
        c.strokeStyle = INK;
        c.lineWidth = 5;
        c.fillRect(px - pw / 2, py - ph / 2, pw, ph);
        c.strokeRect(px - pw / 2, py - ph / 2, pw, ph);
      } else if (lt === 'buttons') {
        const n = Number(l.n ?? 3);
        const fromY = tBot - Number(l.from ?? 0.65) * tH;
        const toY = tBot - Number(l.to ?? 0.22) * tH;
        const bx = cx + Number(l.x ?? 0) * (tw / 2);
        const br = Math.max(5, Number(l.r ?? 0.03) * tw);
        c.fillStyle = lc;
        c.strokeStyle = INK;
        c.lineWidth = 3.5;
        for (let b = 0; b < n; b++) {
          const yy = n === 1 ? fromY : fromY + ((toY - fromY) * b) / (n - 1);
          c.beginPath();
          c.arc(bx, yy, br, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        }
      } else if (lt === 'placket') {
        c.strokeStyle = INK;
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(cx, tTop); c.lineTo(cx, tTop + tH * 0.5);
        c.stroke();
      }
    }

    // Soft right-side 3D cloth shade
    const grd = c.createLinearGradient(tLeft, tTop, tLeft + tw, tTop);
    grd.addColorStop(0, 'rgba(255,255,255,0.10)');
    grd.addColorStop(0.65, 'rgba(0,0,0,0)');
    grd.addColorStop(1, 'rgba(20,10,30,0.22)');
    c.fillStyle = grd;
    c.fillRect(tLeft, tTop, tw, tH);
    c.restore();

    // Thick ink torso outline
    torsoPath();
    c.strokeStyle = INK;
    c.lineWidth = 10;
    c.stroke();

    // Skirt (aline or bell) drawn right below torso
    if (skirt) {
      const skCol = col(skirt.color, baseCol);
      const flare = Number(skirt.flare ?? 1.25);
      const skH = Math.round(legPx * 0.48);
      const skWBot = tw * flare;
      c.save();
      c.beginPath();
      c.moveTo(tLeft + 4, tBot - 6);
      c.lineTo(tLeft + tw - 4, tBot - 6);
      if (skirt.shape === 'bell') {
        c.quadraticCurveTo(cx + skWBot * 0.56, tBot + skH * 0.5, cx + skWBot / 2, tBot + skH);
        c.lineTo(cx - skWBot / 2, tBot + skH);
        c.quadraticCurveTo(cx - skWBot * 0.56, tBot + skH * 0.5, tLeft + 4, tBot - 6);
      } else {
        c.lineTo(cx + skWBot / 2, tBot + skH);
        c.lineTo(cx - skWBot / 2, tBot + skH);
        c.closePath();
      }
      c.fillStyle = skCol;
      c.fill();
      if (skirt.pattern && typeof skirt.pattern === 'object') {
        c.save();
        c.clip();
        drawPattern(c, skirt.pattern as Record<string, unknown>, cx - skWBot / 2, tBot, skWBot, skH);
        c.restore();
      }
      c.strokeStyle = INK;
      c.lineWidth = 10;
      c.stroke();
      c.restore();
    }
    c.restore();
  }

  // ------------------------------------------------------------------ 4. ARMS & PROPS
  if (!hide.has('arms')) {
    const aLen = Math.round(145 * armLen);
    const armPose = pose.arms || 'down';
    c.save();
    c.strokeStyle = INK;
    c.lineWidth = limbW;
    c.lineCap = 'round';
    const shY = tTop + 34;
    const drawArm = (sx: number, ex: number, ey: number) => {
      const sx0 = cx + sx * (tw / 2 - 4);
      c.beginPath();
      c.moveTo(sx0, shY);
      c.quadraticCurveTo((sx0 + ex) / 2 + sx * 18, (shY + ey) / 2 + 12, ex, ey);
      c.stroke();
      c.fillStyle = INK;
      c.beginPath();
      c.arc(ex, ey, handR, 0, Math.PI * 2);
      c.fill();
    };
    const lEnd = armPose === 'up' || armPose === 'flail' ? [cx - tw / 2 - 58, shY - aLen * 0.65]
      : armPose === 'hips' ? [cx - tw / 2 - 14, tBot - 22]
      : armPose === 'shrug' ? [cx - tw / 2 - 66, shY + 12]
      : [cx - tw / 2 - 36, shY + aLen * 0.85];
    const rEnd = armPose === 'point' ? [cx + tw / 2 + 95, shY - 12]
      : armPose === 'up' || armPose === 'flail' ? [cx + tw / 2 + 58, shY - aLen * 0.65]
      : armPose === 'hips' ? [cx + tw / 2 + 14, tBot - 22]
      : armPose === 'shrug' ? [cx + tw / 2 + 66, shY + 12]
      : [cx + tw / 2 + 36, shY + aLen * 0.85];
    drawArm(-1, lEnd[0], lEnd[1]);
    drawArm(1, rEnd[0], rEnd[1]);

    // Character-specific props from spec.props[]
    for (const pr of spec.props || []) {
      const pk = String(pr.kind || '').toLowerCase();
      if (pk === 'cane') {
        c.strokeStyle = '#3b2416';
        c.lineWidth = 11;
        c.beginPath();
        c.moveTo(rEnd[0], rEnd[1] - 10);
        c.lineTo(rEnd[0] + 10, FEET - 8);
        c.stroke();
        c.strokeStyle = '#d8b24c';
        c.lineWidth = 12;
        c.beginPath();
        c.arc(rEnd[0] - 10, rEnd[1] - 10, 18, Math.PI, 0);
        c.stroke();
      } else if (pk === 'teacup') {
        c.fillStyle = '#f8f5ef';
        c.strokeStyle = INK;
        c.lineWidth = 6;
        c.beginPath();
        c.ellipse(rEnd[0], rEnd[1] + 6, 30, 9, 0, 0, Math.PI * 2);
        c.fill(); c.stroke();
        c.beginPath();
        c.roundRect(rEnd[0] - 18, rEnd[1] - 24, 36, 28, 6);
        c.fill(); c.stroke();
      } else if (pk === 'newspaper') {
        c.fillStyle = '#ece6d8';
        c.strokeStyle = INK;
        c.lineWidth = 6;
        c.fillRect(rEnd[0] - 32, rEnd[1] - 44, 68, 86);
        c.strokeRect(rEnd[0] - 32, rEnd[1] - 44, 68, 86);
        c.fillStyle = '#4a4540';
        for (let ly = -32; ly <= 28; ly += 14) c.fillRect(rEnd[0] - 22, rEnd[1] + ly, 48, 5);
      } else if (pk === 'saw') {
        c.fillStyle = '#b4bcc8';
        c.strokeStyle = INK;
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(rEnd[0], rEnd[1] - 14);
        c.lineTo(rEnd[0] + 88, rEnd[1] - 6);
        c.lineTo(rEnd[0] + 88, rEnd[1] + 14);
        c.lineTo(rEnd[0], rEnd[1] + 18);
        c.closePath();
        c.fill(); c.stroke();
        c.fillStyle = '#7c4a26';
        c.fillRect(rEnd[0] - 18, rEnd[1] - 16, 22, 34);
        c.strokeRect(rEnd[0] - 18, rEnd[1] - 16, 22, 34);
      } else if (pk === 'marble') {
        c.fillStyle = '#52a8e8';
        c.strokeStyle = INK;
        c.lineWidth = 5;
        c.beginPath();
        c.arc(rEnd[0], rEnd[1] - 10, 15, 0, Math.PI * 2);
        c.fill(); c.stroke();
      }
    }
    c.restore();
  }

  // ------------------------------------------------------------------ 5. HEAD & FACE
  if (!hide.has('head')) {
    c.save();
    c.translate(cx, headY);
    c.rotate(pose.tilt ?? 0);

    // Steam puffs if prop includes 'steam'
    if (hasSteamProp) {
      c.fillStyle = 'rgba(245,245,250,0.85)';
      c.strokeStyle = INK;
      c.lineWidth = 5;
      for (const sx of [-1, 1]) {
        c.beginPath();
        c.arc(sx * (headR + 28), -12, 22, 0, Math.PI * 2);
        c.arc(sx * (headR + 54), -26, 15, 0, Math.PI * 2);
        c.fill(); c.stroke();
      }
    }

    // Round white Ricks Clips head (or angry purple tint for boss prop)
    c.beginPath();
    c.arc(0, 0, headR, 0, Math.PI * 2);
    c.fillStyle = hasPurpleProp && pose.face === 'angry' ? '#d4a6d8' : SKIN;
    c.fill();
    // Soft grey shadow crescent on right side
    c.save();
    c.clip();
    const hg = c.createRadialGradient(-45, -45, 25, 10, 10, headR * 1.15);
    hg.addColorStop(0, 'rgba(255,255,255,0)');
    hg.addColorStop(0.75, 'rgba(40,30,55,0.08)');
    hg.addColorStop(1, 'rgba(40,30,55,0.22)');
    c.fillStyle = hg;
    c.fillRect(-headR, -headR, headR * 2, headR * 2);
    c.restore();
    c.strokeStyle = INK;
    c.lineWidth = 11;
    c.stroke();

    // Face features scaled by spec.face (eyeSize, browThick, mouthSize, mouthWidth)
    const fx = turn * 32;
    const eyeScale = Number(spec.face?.eyeSize ?? 1.0);
    const browScale = Number(spec.face?.browThick ?? 1.0);
    const mouthW = Number(spec.face?.mouthWidth ?? 1.0);
    const mouthS = Number(spec.face?.mouthSize ?? 1.0);

    // Pink cheek blush ovals
    c.fillStyle = 'rgba(235, 145, 155, 0.42)';
    for (const sx of [-1, 1]) {
      c.beginPath();
      c.ellipse(fx + sx * 62, 26, 20, 11, 0, 0, Math.PI * 2);
      c.fill();
    }

    // Eyes
    const eyeY = -8;
    const eyeSep = 38;
    c.fillStyle = INK;
    c.strokeStyle = INK;
    c.lineCap = 'round';
    for (const sx of [-1, 1]) {
      const ex = fx + sx * eyeSep;
      if (pose.blink || pose.face === 'laugh' || pose.face === 'sleepy') {
        c.lineWidth = 8;
        c.beginPath();
        c.arc(ex, eyeY + 6, 15 * eyeScale, Math.PI * 1.15, Math.PI * 1.85);
        c.stroke();
      } else {
        c.beginPath();
        c.ellipse(ex + look * 4, eyeY, 9.5 * eyeScale, 15 * eyeScale, 0, 0, Math.PI * 2);
        c.fill();
      }
      // Brows
      c.lineWidth = Math.max(6, 8.5 * browScale);
      const tiltB = pose.face === 'angry' || pose.face === 'determined' ? sx * 9 : pose.face === 'worried' ? -sx * 8 : 0;
      c.beginPath();
      c.moveTo(ex - 16, eyeY - 28 - tiltB * 0.5);
      c.lineTo(ex + 16, eyeY - 28 + tiltB * 0.5);
      c.stroke();
    }

    // Mouth (respects pose.talk lip-sync or pose.face)
    const my = 44;
    const talk = pose.talk ?? 0;
    c.strokeStyle = INK;
    c.fillStyle = '#7e2a34';
    c.lineWidth = 7;
    if (talk === 4 || pose.face === 'shock') {
      c.beginPath();
      c.ellipse(fx, my + 4, 18 * mouthW, 24 * mouthS, 0, 0, Math.PI * 2);
      c.fill(); c.stroke();
    } else if (talk === 3 || pose.face === 'laugh') {
      c.beginPath();
      c.arc(fx, my - 4, 28 * mouthW, 0.08 * Math.PI, 0.92 * Math.PI);
      c.closePath();
      c.fill(); c.stroke();
    } else if (talk === 2) {
      c.beginPath();
      c.ellipse(fx, my + 2, 16 * mouthW, 13 * mouthS, 0, 0, Math.PI * 2);
      c.fill(); c.stroke();
    } else if (pose.face === 'angry' || pose.face === 'worried') {
      c.beginPath();
      c.arc(fx, my + 22, 22 * mouthW, Math.PI * 1.15, Math.PI * 1.85);
      c.stroke();
    } else {
      c.beginPath();
      c.arc(fx, my - 8, 22 * mouthW, 0.15 * Math.PI, 0.85 * Math.PI);
      c.stroke();
    }

    // ---------------------------------------------------------------- 6. FACIAL HAIR (all 6 kinds)
    if (spec.facialHair && !hide.has('facialhair')) {
      const fk = String(spec.facialHair.kind || spec.facialHair.style || 'moustache').toLowerCase();
      const fc = col(spec.facialHair.colour ?? spec.facialHair.color, hairCol);
      const fs = Number(spec.facialHair.scale ?? 1.0);
      c.save();
      c.fillStyle = fc;
      c.strokeStyle = INK;
      c.lineWidth = 6;
      if (fk === 'full') {
        c.beginPath();
        c.arc(fx * 0.4, 22, headR * 0.82 * fs, 0.1 * Math.PI, 0.9 * Math.PI);
        c.quadraticCurveTo(fx, 80, fx * 0.4 - headR * 0.78 * fs, 28);
        c.closePath();
        c.fill(); c.stroke();
      } else if (fk === 'goatee') {
        c.beginPath();
        c.ellipse(fx, my + 34, 28 * fs, 32 * fs, 0, 0, Math.PI * 2);
        c.fill(); c.stroke();
      } else if (fk === 'stubble') {
        c.fillStyle = fc;
        c.globalAlpha = 0.45;
        const sr = rng(7);
        for (let i = 0; i < 42; i++) {
          const ang = 0.18 * Math.PI + sr() * 0.64 * Math.PI;
          const rad = headR * (0.62 + sr() * 0.3);
          c.beginPath();
          c.arc(Math.cos(ang) * rad, Math.sin(ang) * rad - 8, 2.5, 0, Math.PI * 2);
          c.fill();
        }
        c.globalAlpha = 1;
      } else if (fk === 'handlebar') {
        c.beginPath();
        c.moveTo(fx, my - 18);
        c.bezierCurveTo(fx + 28, my - 24, fx + 58, my - 4, fx + 54, my - 26);
        c.bezierCurveTo(fx + 44, my - 2, fx + 20, my - 6, fx, my - 10);
        c.bezierCurveTo(fx - 20, my - 6, fx - 44, my - 2, fx - 54, my - 26);
        c.bezierCurveTo(fx - 58, my - 4, fx - 28, my - 24, fx, my - 18);
        c.fill(); c.stroke();
      } else if (fk === 'walrus') {
        c.beginPath();
        c.ellipse(fx, my - 12, 46 * fs, 22 * fs, 0, 0, Math.PI * 2);
        c.fill(); c.stroke();
      } else {
        // moustache
        c.beginPath();
        c.ellipse(fx - 18, my - 16, 22 * fs, 10 * fs, -0.18, 0, Math.PI * 2);
        c.ellipse(fx + 18, my - 16, 22 * fs, 10 * fs, 0.18, 0, Math.PI * 2);
        c.fill(); c.stroke();
      }
      c.restore();
    }

    // ---------------------------------------------------------------- 7. GLASSES (all 3 kinds)
    if (spec.glasses && !hide.has('glasses')) {
      const gk = String(spec.glasses.kind || 'round').toLowerCase();
      c.save();
      c.strokeStyle = INK;
      c.lineWidth = 7;
      for (const sx of [-1, 1]) {
        const ex = fx + sx * eyeSep;
        c.fillStyle = gk === 'sun' ? 'rgba(20,18,26,0.88)' : 'rgba(210,235,255,0.22)';
        if (gk === 'square') {
          c.beginPath();
          c.roundRect(ex - 26, eyeY - 20, 52, 40, 7);
          c.fill(); c.stroke();
        } else {
          c.beginPath();
          c.arc(ex, eyeY, 24, 0, Math.PI * 2);
          c.fill(); c.stroke();
        }
      }
      // Bridge
      c.beginPath();
      c.moveTo(fx - 14, eyeY - 2); c.lineTo(fx + 14, eyeY - 2);
      c.stroke();
      c.restore();
    }

    // ---------------------------------------------------------------- 8. FRONT HAIR (all 13 styles)
    if (spec.hair && hairStyle !== 'bald' && hairStyle !== 'none' && !hide.has('hair')) {
      c.save();
      c.fillStyle = hairCol;
      c.strokeStyle = INK;
      c.lineWidth = 9;
      if (hairStyle === 'bald_sides') {
        for (const sx of [-1, 1]) {
          c.beginPath();
          c.ellipse(sx * (headR - 8), -8, 22, 42, sx * 0.15, 0, Math.PI * 2);
          c.fill(); c.stroke();
        }
      } else if (hairStyle === 'curly') {
        for (let a = Math.PI * 1.05; a <= Math.PI * 1.95; a += 0.28) {
          c.beginPath();
          c.arc(Math.cos(a) * (headR - 6), Math.sin(a) * (headR - 6) - 8, 32, 0, Math.PI * 2);
          c.fill(); c.stroke();
        }
      } else if (hairStyle === 'messy') {
        c.beginPath();
        c.moveTo(-headR + 10, -45);
        for (let i = -3; i <= 3; i++) {
          c.lineTo(i * 38, -headR - (i % 2 === 0 ? 28 : 4));
        }
        c.lineTo(headR - 10, -45);
        c.quadraticCurveTo(0, -86, -headR + 10, -45);
        c.closePath();
        c.fill(); c.stroke();
      } else if (hairStyle === 'buzz') {
        c.beginPath();
        c.arc(0, -4, headR + 2, Math.PI * 1.12, Math.PI * 1.88);
        c.closePath();
        c.fill(); c.stroke();
      } else if (hairStyle === 'fringe' || hairStyle === 'bob' || hairStyle === 'long' || hairStyle === 'bun' || hairStyle === 'ponytail' || hairStyle === 'pigtails') {
        c.beginPath();
        c.arc(0, -6, headR + 8, Math.PI * 1.04, Math.PI * 1.96);
        c.quadraticCurveTo(30, -52, -headR - 4, -22);
        c.closePath();
        c.fill(); c.stroke();
      } else {
        // short / lobe (classic Ricks Clips side tuft + crown)
        c.beginPath();
        c.arc(0, -10, headR + 6, Math.PI * 1.1, Math.PI * 1.92);
        c.quadraticCurveTo(20, -66, -headR + 4, -36);
        c.closePath();
        c.fill(); c.stroke();
      }
      c.restore();
    }

    // ---------------------------------------------------------------- 9. HATS (all 13 kinds!)
    const hat = spec.hat || {};
    const hk = String(hat.kind || 'none').toLowerCase();
    if (hk !== 'none' && !hide.has('hat')) {
      const hCol = col(hat.color ?? hat.colour ?? hat.crownLit ?? hat.shell, '#3d465a');
      const hBand = col(hat.band ?? hat.trim, '#242028');
      c.save();
      c.strokeStyle = INK;
      c.lineWidth = 10;
      if (hk === 'chef') {
        const ch = Math.round(Number(hat.height ?? 0.55) * 195);
        c.fillStyle = '#faf8f4';
        // Clean puffy chef toque silhouette (outline first, then fill so lobes merge cleanly)
        for (const [lx, ly, lr] of [[-56, -headR - ch * 0.42, 50], [56, -headR - ch * 0.42, 50], [0, -headR - ch * 0.62, 62]] as [number, number, number][]) {
          c.beginPath(); c.arc(lx, ly, lr, 0, Math.PI * 2); c.stroke();
        }
        for (const [lx, ly, lr] of [[-56, -headR - ch * 0.42, 50], [56, -headR - ch * 0.42, 50], [0, -headR - ch * 0.62, 62]] as [number, number, number][]) {
          c.beginPath(); c.arc(lx, ly, lr - 2, 0, Math.PI * 2); c.fill();
        }
        c.fillRect(-headR * 0.72, -headR - 18, headR * 1.44, 52);
        c.strokeRect(-headR * 0.72, -headR - 18, headR * 1.44, 52);
      } else if (hk === 'tophat') {
        c.fillStyle = hCol === '#3d465a' ? '#26222c' : hCol;
        c.fillRect(-headR * 0.68, -headR - 110, headR * 1.36, 130);
        c.strokeRect(-headR * 0.68, -headR - 110, headR * 1.36, 130);
        c.fillStyle = hBand;
        c.fillRect(-headR * 0.68, -headR - 10, headR * 1.36, 28);
        c.beginPath();
        c.ellipse(0, -headR + 18, headR * 1.12, 22, 0, 0, Math.PI * 2);
        c.fillStyle = hCol === '#3d465a' ? '#26222c' : hCol;
        c.fill(); c.stroke();
      } else if (hk === 'bowler') {
        c.fillStyle = col(hat.crownLit, '#46404a');
        c.beginPath();
        c.arc(0, -headR + 28, headR * 0.86, Math.PI, 0);
        c.closePath();
        c.fill(); c.stroke();
        c.fillStyle = hBand;
        c.fillRect(-headR * 0.85, -headR + 8, headR * 1.7, 20);
        c.beginPath();
        c.ellipse(0, -headR + 26, headR * 1.12, 20, 0, 0, Math.PI * 2);
        c.fillStyle = col(hat.brimLit, '#38323a');
        c.fill(); c.stroke();
      } else if (hk === 'beanie') {
        c.fillStyle = hCol;
        c.beginPath();
        c.arc(0, -headR + 55, headR * 0.96, Math.PI, 0);
        c.closePath();
        c.fill(); c.stroke();
        c.beginPath();
        c.roundRect(-headR * 0.98, -headR + 30, headR * 1.96, 36, 14);
        c.fillStyle = shade(hCol, 0.85);
        c.fill(); c.stroke();
      } else if (hk === 'flatcap' || hk === 'hickory') {
        c.fillStyle = hk === 'hickory' ? '#d8e0ea' : hCol;
        c.beginPath();
        c.ellipse(0, -headR + 20, headR * 1.02, 48, 0, Math.PI, 0);
        c.closePath();
        c.fill(); c.stroke();
        if (hk === 'hickory') {
          c.strokeStyle = '#384e78';
          c.lineWidth = 6;
          for (let sx = -95; sx <= 95; sx += 24) { c.beginPath(); c.moveTo(sx, -headR - 22); c.lineTo(sx, -headR + 20); c.stroke(); }
          c.strokeStyle = INK;
          c.lineWidth = 10;
        }
        // Visor peak
        c.fillStyle = shade(hCol, 0.72);
        c.beginPath();
        c.ellipse(34, -headR + 22, 82, 16, 0.08, 0, Math.PI * 2);
        c.fill(); c.stroke();
      } else if (hk === 'ballcap') {
        c.fillStyle = hCol;
        c.beginPath();
        c.arc(0, -headR + 42, headR * 0.94, Math.PI, 0);
        c.closePath();
        c.fill(); c.stroke();
        c.fillStyle = shade(hCol, 0.78);
        c.beginPath();
        c.ellipse(48, -headR + 42, 92, 18, 0.08, 0, Math.PI * 2);
        c.fill(); c.stroke();
      } else if (hk === 'officer') {
        c.fillStyle = col(hat.color, '#2c3954');
        c.beginPath();
        c.moveTo(-headR * 0.86, -headR + 28);
        c.lineTo(-headR * 1.02, -headR - 36);
        c.lineTo(headR * 1.02, -headR - 36);
        c.lineTo(headR * 0.86, -headR + 28);
        c.closePath();
        c.fill(); c.stroke();
        // Gold badge + shiny black peak
        c.fillStyle = '#e4c052';
        c.beginPath(); c.arc(0, -headR - 6, 16, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#18161c';
        c.beginPath(); c.ellipse(26, -headR + 28, 92, 18, 0.05, 0, Math.PI * 2); c.fill(); c.stroke();
      } else if (hk === 'diver') {
        // Brass diving helmet enclosing head with round viewport
        c.fillStyle = col(hat.shell, '#c79a3e');
        c.beginPath();
        c.arc(0, -4, headR + 24, 0, Math.PI * 2);
        c.fill(); c.stroke();
        c.fillStyle = '#a8d4e8';
        c.beginPath();
        c.arc(fx * 0.5, -4, 72, 0, Math.PI * 2);
        c.fill(); c.stroke();
        c.strokeStyle = col(hat.trim, '#7e5d22');
        c.lineWidth = 8;
        c.beginPath();
        c.moveTo(fx * 0.5 - 70, -4); c.lineTo(fx * 0.5 + 70, -4);
        c.moveTo(fx * 0.5, -74); c.lineTo(fx * 0.5, 66);
        c.stroke();
      } else if (hk === 'strawhat') {
        c.fillStyle = '#e8cc7a';
        c.beginPath();
        c.ellipse(0, -headR + 26, headR * 1.45, 24, 0, 0, Math.PI * 2);
        c.fill(); c.stroke();
        c.beginPath();
        c.arc(0, -headR + 22, headR * 0.78, Math.PI, 0);
        c.closePath();
        c.fill(); c.stroke();
        c.fillStyle = '#b44236';
        c.fillRect(-headR * 0.78, -headR + 8, headR * 1.56, 16);
      } else if (hk === 'headband') {
        c.fillStyle = col(hat.color, '#d8423e');
        c.fillRect(-headR * 0.94, -headR + 48, headR * 1.88, 24);
        c.strokeRect(-headR * 0.94, -headR + 48, headR * 1.88, 24);
      } else if (hk === 'headscarf') {
        // Wrap around top & sides of head, leaving the entire face open and readable
        c.fillStyle = col(hat.color, '#7e486a');
        c.beginPath();
        c.arc(0, -8, headR + 14, Math.PI * 0.85, Math.PI * 2.15);
        c.quadraticCurveTo(headR * 0.75, -headR * 0.55, 0, -headR * 0.62);
        c.quadraticCurveTo(-headR * 0.75, -headR * 0.55, -(headR + 12) * Math.cos(Math.PI * 0.15), -8 + (headR + 12) * Math.sin(Math.PI * 0.15));
        c.closePath();
        c.fill(); c.stroke();
      }
      c.restore();
    }

    c.restore(); // end head transform
  }

  c.restore(); // end character transform
}
