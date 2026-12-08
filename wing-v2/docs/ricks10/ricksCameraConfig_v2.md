إليك النسخة المحدّثة والنهائية من مكتبة الكاميرا ricksCameraConfig.ts (v2) مضبوطة على المتوسطات الفعلية للـ 10 فيديوهات، ومضافاً إليها الـ 3 كاميرات الجديدة (portalFlyThrough، topDownFlatLay، corridorRunZ) وأوضاع الإيقاع حسب نوع القصة:
import * as THREE from "three";
import { Easing, interpolate } from "remotion";

export const FPS = 30;
export type Vec3 = [number, number, number];

/**
 * مدد الانتقالات بالفريم (30 fps) — معايرة على متوسط 10 فيديوهات
 */
export const TRANSITION_FRAMES = {
  hardCut: 1,              // 0.03s — نادر (~4 مرات/فيديو فقط عند الصدمة)
  fastDissolve: 7,         // 0.23s–0.25s (النطاق الفعلي: 6–9 فريمات)
  quickFlyThrough: 22,     // 0.73s — انتقالات الطيران السريع (Memory Economy)
  avgFlyThrough: 39,       // 1.30s — متوسط الطيران ثلاثي الأبعاد عبر القناة
  corridorFly: 57,         // 1.90s — طيران متصل داخل الممرات/الأوعية (Painkillers)
  droneReveal: 65,         // 2.17s — صعود/هبوط درون للمدينة أو البرج
} as const;

/**
 * أوضاع الإيقاع حسب نوع الفيديو (مأخوذة من قياسات الـ 10 فيديوهات)
 */
export const STORY_PACING_MODES = {
  // مثل: The Spike Effect / Freefall / Painkillers (حركة 74% - 96%)
  fastExplainer: {
    eventIntervalFrames: 38,   // نبضة كاميرا كل ~1.27 ثانية
    avgShotFrames: 68,         // ~2.27 ثانية للقطة
    targetMotionPct: 0.85,
    maxRollDeg: 15,            // وترتفع حتى 35° في السقوط الحر
    microPushScale: 0.08,
  },
  // مثل: Memory Economy / Manchineel / Pachinko (حركة 55% - 65%)
  dramaticStory: {
    eventIntervalFrames: 52,   // نبضة كاميرا كل ~1.73 ثانية
    avgShotFrames: 110,        // ~3.67 ثانية مع تركيز على تعبيرات الوجه
    targetMotionPct: 0.60,
    maxRollDeg: 10,
    microPushScale: 0.05,
  },
  // المتوسط العام للقناة
  channelBalanced: {
    eventIntervalFrames: 48,   // نبضة كاميرا كل 1.59 ثانية
    avgShotFrames: 90,
    targetMotionPct: 0.71,
    maxRollDeg: 12.3,
    microPushScale: 0.06,
  },
} as const;

export const CAMERA_EASINGS = {
  flyThrough: Easing.bezier(0.22, 1, 0.36, 1),
  portalPunch: Easing.bezier(0.7, 0, 0.2, 1),    // تسارع قوي في المنتصف لاختراق الشاشة/الصورة
  dollyReveal: Easing.bezier(0.45, 0, 0.2, 1),
  droneAscent: Easing.bezier(0.33, 0, 0.25, 1),
  corridorLinear: Easing.bezier(0.25, 0.1, 0.25, 1),
  microDrift: Easing.linear,
} as const;

export interface CameraPreset {
  name: string;
  fov: number;
  positionOffset: Vec3;
  lookAtOffset: Vec3;
  microPushZ: number;
  bankRollDeg: number;
}

/**
 * مكتبة الـ 9 كاميرات الكاملة المستخرجة من تحليل الـ 10 فيديوهات
 */
export const CAMERA_PRESETS: Record<string, CameraPreset> = {
  // 1. زاوية التابلوه الداخلية 3/4
  dashboardMCU: {
    name: "Interior Dashboard 3/4",
    fov: 46,
    positionOffset: [0.55, 0.35, 1.35],
    lookAtOffset: [-0.08, 0.15, 0],
    microPushZ: -0.10,
    bankRollDeg: 9,
  },
  // 2. زاوية منخفضة قرب الأرض/الشارع لتضخيم الهدف أو اللافتة
  lowAngleHero: {
    name: "Low Angle Street/Building",
    fov: 42,
    positionOffset: [1.8, 0.45, 3.8],
    lookAtOffset: [0, 1.5, 0],
    microPushZ: -0.28,
    bankRollDeg: -10,
  },
  // 3. زاوية عين الطائر / الدرون للمدينة أو الجزيرة
  highAngleDrone: {
    name: "High Angle / Drone",
    fov: 50,
    positionOffset: [0, 14.0, 11.5],
    lookAtOffset: [0, 0, -2.0],
    microPushZ: -1.2,
    bankRollDeg: 0,
  },
  // 4. لقطة تفاصيل قريبة جداً (شاشة موبايل / مسمار / عقد)
  extremeCloseUp: {
    name: "ECU Insert / Macro",
    fov: 35,
    positionOffset: [0.18, 0.08, 0.65],
    lookAtOffset: [0, 0, 0],
    microPushZ: -0.05,
    bankRollDeg: 4,
  },
  // 5. مستوى العين للحوارات وردود الفعل
  eyeLevelMedium: {
    name: "Eye-Level Medium",
    fov: 40,
    positionOffset: [0, 1.45, 3.2],
    lookAtOffset: [0, 1.35, 0],
    microPushZ: -0.14,
    bankRollDeg: 0,
  },
  // 6. تتبع جانبي بمحاذاة الهدف (أقل استخداماً — ~3 مرات/فيديو)
  lateralTruck: {
    name: "Lateral Tracking",
    fov: 44,
    positionOffset: [-2.4, 1.2, 4.2],
    lookAtOffset: [0.5, 1.0, 0],
    microPushZ: -0.20,
    bankRollDeg: -12,
  },
  // 7. [جديد] كاميرا البوابة — الدخول عبر شاشة / صورة / انعكاس ماء / زجاج
  portalFlyThrough: {
    name: "Portal Fly-Through",
    fov: 54, // FOV أوسع قليلاً لإحساس الاختراق السريع
    positionOffset: [0, 0.1, 0.25],
    lookAtOffset: [0, 0.1, -2.0],
    microPushZ: -0.45,
    bankRollDeg: 14,
  },
  // 8. [جديد] كاميرا علوية عمودية 90° (لوحة الأفكار / العملات / POV لأسفل)
  topDownFlatLay: {
    name: "Top-Down Overhead 90°",
    fov: 38,
    positionOffset: [0, 3.6, 0.05], // 0.05 لتفادي Gimbal Lock عند lookAt
    lookAtOffset: [0, 0, 0],
    microPushZ: -0.22,
    bankRollDeg: 0,
  },
  // 9. [جديد] كاميرا الجري/الطيران داخل الممرات والأنفاق على محور Z
  corridorRunZ: {
    name: "Corridor / Tunnel Z-Run",
    fov: 56,
    positionOffset: [0, 1.15, 0],
    lookAtOffset: [0, 1.1, -6.0],
    microPushZ: -0.5,
    bankRollDeg: 6,
  },
};

/**
 * دالة الحركة الأساسية بين أي لقطتين مع Bank Roll وتنفس مجهري
 */
export function evaluateRicksCamera(
  frame: number,
  params: {
    from: CameraPreset;
    to: CameraPreset;
    targetCenter: Vec3;
    startFrame: number;
    transitionFrames: number;
    holdFrames: number;
    easing?: (t: number) => number;
    maxRollDeg?: number;
  }
) {
  const localFrame = Math.max(0, frame - params.startFrame);
  const ease = params.easing ?? CAMERA_EASINGS.flyThrough;

  const tMove = interpolate(localFrame, [0, Math.max(1, params.transitionFrames)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease,
  });

  const tHold = interpolate(
    localFrame,
    [params.transitionFrames, params.transitionFrames + Math.max(1, params.holdFrames)],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const lerpVec = (a: Vec3, b: Vec3, t: number) =>
    new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);

  const center = new THREE.Vector3(...params.targetCenter);
  const pos = lerpVec(params.from.positionOffset, params.to.positionOffset, tMove).add(center);
  const lookAt = lerpVec(params.from.lookAtOffset, params.to.lookAtOffset, tMove).add(center);

  // التقريب المجهري (Micro Push-in) أثناء التثبيت لمنع الفريمات الميتة
  const forward = lookAt.clone().sub(pos).normalize();
  pos.addScaledVector(forward, -params.to.microPushZ * tHold);

  // ميلان ديناميكي أثناء الطيران يعود لصفر عند الاستقرار
  const limit = params.maxRollDeg ?? STORY_PACING_MODES.channelBalanced.maxRollDeg;
  const rollDeg = Math.sign(params.to.bankRollDeg) * Math.min(Math.abs(params.to.bankRollDeg), limit) * Math.sin(tMove * Math.PI);
  const rollRad = THREE.MathUtils.degToRad(rollDeg);

  // نبضة FOV خفيفة عند اختراق البوابات لإعطاء إحساس السرعة
  const fovPunch = params.to === CAMERA_PRESETS.portalFlyThrough ? Math.sin(tMove * Math.PI) * 8 : 0;
  const fov = params.from.fov + (params.to.fov - params.from.fov) * tMove + fovPunch;

  return { position: pos, lookAt, fov, rollRad };
}

/**
 * دالة مخصصة للطيران المستمر على محور Z داخل الممرات/الأوعية (مثل Painkillers و Pachinko)
 */
export function evaluateCorridorRun(
  frame: number,
  params: {
    startFrame: number;
    durationFrames: number;
    startZ: number;
    endZ: number;
    heightY?: number;
    swayAmpX?: number;  // اهتزاز جانبي خفيف يشبه الجري/الطيران
    swayRollDeg?: number;
  }
) {
  const local = Math.max(0, frame - params.startFrame);
  const t = interpolate(local, [0, Math.max(1, params.durationFrames)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: CAMERA_EASINGS.corridorLinear,
  });

  const y = params.heightY ?? CAMERA_PRESETS.corridorRunZ.positionOffset[1];
  const swayX = Math.sin(t * Math.PI * 4) * (params.swayAmpX ?? 0.08);
  const z = params.startZ + (params.endZ - params.startZ) * t;
  const rollRad = THREE.MathUtils.degToRad(Math.cos(t * Math.PI * 4) * (params.swayRollDeg ?? 2.5));

  return {
    position: new THREE.Vector3(swayX, y, z),
    lookAt: new THREE.Vector3(swayX * 0.4, y - 0.05, z - 6.0),
    fov: CAMERA_PRESETS.corridorRunZ.fov,
    rollRad,
  };
}

نصيحة سريعة لتطبيقها في مشاهدك القادمة
 * استخدم STORY_PACING_MODES.fastExplainer عندما يكون الفيديو علمياً/ميكانيكياً سريعاً (مثل شرح آلية عمل شيء أو تجربة)، وdramaticStory عندما تكون القصة إنسانية أو تاريخية تعتمد على ردود أفعال الشخصيات.
 * في انتقالات البوابة (portalFlyThrough)، ضع fastDissolve (7 فريمات) في آخر 30% من حركة الطيران حتى يتم التبديل بين المشهدين أثناء ذروة السرعة (fovPunch) فتختفي لحظة الانتقال تماماً عن عين المشاهد.