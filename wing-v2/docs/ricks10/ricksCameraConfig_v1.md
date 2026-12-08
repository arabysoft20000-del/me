إليك ملف إعدادات الكاميرا والإيقاع الجاهز للاستخدام مباشرة في Remotion + Three.js / React Three Fiber (30 fps ومقاس 9:16)، مبني بالكامل على القياسات الفعلية المستخرجة من الفيديو:
1. ثوابت الإيقاع والانتقالات ومنحنيات الحركة (ricksCameraConfig.ts)
import { Easing } from "remotion";

export const FPS = 30;

/**
 * مدد الانتقالات بالفريم (عند 30 fps) كما قيسَت من الفيديو
 */
export const TRANSITION_FRAMES = {
  hardCut: 1,             // 0.03s — للحظات الصدمة وتغيير المكان الجذري (4-5 مرات في الدقيقة فقط)
  fastDissolve: 5,        // 0.17s (النطاق: 4 إلى 8 فريمات) — الانتقال الافتراضي السلس
  flyThroughIn: 15,       // 0.50s — اختراق الكاميرا من الخارج لداخل السيارة
  flyThroughOut: 23,      // 0.77s — انسحاب الكاميرا من الداخل للخارج
  dramaticPullOut: 34,    // 1.13s — انسحاب كاشف للحشد أو المشهد الواسع
  droneMove: 65,          // 2.17s — صعود/هبوط درون يكشف المدينة
} as const;

/**
 * قواعد الإيقاع العام لضمان حركة كاميرا بنسبة ~73% من الفيديو
 */
export const PACING_RULES = {
  avgEventIntervalFrames: 35, // نبضة/حركة كاميرا كل ~1.18 ثانية
  avgShotFrames: 57,          // متوسط طول اللقطة الرئيسية ~1.90 ثانية
  maxHoldWithoutMotion: 18,   // لا تترك الكاميرا ثابتة تماماً أكثر من 0.6 ثانية
  microDriftZoomRatio: 0.06,  // تقريب مجهري +6% أثناء الثبات الظاهري (النطاق: 3% - 9%)
  maxDynamicRollDeg: 11,      // أقصى ميلان (Bank/Roll) أثناء الطيران السريع (9° - 14°)
} as const;

/**
 * منحنيات التسارع (Easing) لكل نوع حركة
 */
export const CAMERA_EASINGS = {
  flyThrough: Easing.bezier(0.22, 1, 0.36, 1),     // انطلاق سريع وفرملة ناعمة عند الهدف
  dollyReveal: Easing.bezier(0.45, 0, 0.2, 1),     // تسارع تدريجي للانسحاب الدرامي
  droneAscent: Easing.bezier(0.33, 0, 0.25, 1),    // صعود سينمائي متصل
  tracking: Easing.bezier(0.25, 0.1, 0.25, 1),     // تتبع جانبي مستقر
  microDrift: Easing.linear,                       // انجراف خطي ناعم لا يشتت الانتباه
} as const;

2. إعدادات الزوايا الست الجاهزة (CAMERA_PRESETS)
في الفيديوهات العمودية 9:16، ارتفاع الكادر يسمح باستخدام FOV أوسع قليلاً في اللقطات الداخلية والمنخفضة لإعطاء عمق ثلاثي الأبعاد واضح دون قص الشخصيات:
export type Vec3 = [number, number, number];

export interface CameraPreset {
  name: string;
  fov: number;
  positionOffset: Vec3;   // إزاحة نسبية من مركز الهدف (بالمتر)
  lookAtOffset: Vec3;     // نقطة النظر النسبية من مركز الهدف
  microPushZ: number;     // مسافة التقريب المجهري أثناء اللقطة
  bankRollDeg: number;    // زاوية الميلان أثناء الدخول السريع (تعود لـ 0 عند الثبات)
}

export const CAMERA_PRESETS: Record<string, CameraPreset> = {
  // 1. زاوية التابلوه الداخلية (الأكثر استخداماً في الفيديو)
  dashboardMCU: {
    name: "Interior Dashboard 3/4",
    fov: 46,
    positionOffset: [0.55, 0.35, 1.35],
    lookAtOffset: [-0.08, 0.15, 0],
    microPushZ: -0.10,
    bankRollDeg: 9,
  },

  // 2. زاوية منخفضة قرب الأسفلت لتضخيم السيارات أو اللافتات
  lowAngleHero: {
    name: "Low Angle Street/Sign",
    fov: 42,
    positionOffset: [1.8, 0.45, 3.8],
    lookAtOffset: [0, 1.4, 0],
    microPushZ: -0.28,
    bankRollDeg: -10,
  },

  // 3. زاوية عين الطائر / الدرون للمدينة أو التقاطع
  highAngleDrone: {
    name: "High Angle / Bird's-Eye",
    fov: 50,
    positionOffset: [0, 14.0, 11.5],
    lookAtOffset: [0, 0, -2.0],
    microPushZ: -1.2,
    bankRollDeg: 0,
  },

  // 4. لقطة تفاصيل قريبة جداً (المسمار / شاشة الموبايل)
  extremeCloseUp: {
    name: "ECU Insert Shot",
    fov: 35,
    positionOffset: [0.18, 0.08, 0.65],
    lookAtOffset: [0, 0, 0],
    microPushZ: -0.05,
    bankRollDeg: 4,
  },

  // 5. مستوى العين للحوارات وردود الفعل المباشرة
  eyeLevelMedium: {
    name: "Eye-Level Medium",
    fov: 40,
    positionOffset: [0, 1.45, 3.2],
    lookAtOffset: [0, 1.35, 0],
    microPushZ: -0.14,
    bankRollDeg: 0,
  },

  // 6. تتبع جانبي بمحاذاة الهدف المتحرك (سيارة أو شخصية تمشي)
  lateralTruck: {
    name: "Lateral Tracking",
    fov: 44,
    positionOffset: [-2.4, 1.2, 4.2],
    lookAtOffset: [0.5, 1.0, 0],
    microPushZ: -0.20,
    bankRollDeg: -12,
  },
};

3. دالة تحريك الكاميرا في Three.js / Remotion (evaluateRicksCamera)
هذه الدالة تحسب موضع الكاميرا ونقطة النظر وFOV والميلان الديناميكي (roll) في أي فريم، بحيث تضيف تلقائياً إمالة الطيران أثناء الحركة السريعة ثم التنفس المجهري أثناء الاستقرار:
import * as THREE from "three";
import { interpolate } from "remotion";
import { CAMERA_EASINGS, PACING_RULES, CameraPreset, Vec3 } from "./ricksCameraConfig";

interface ShotTransition {
  from: CameraPreset;
  to: CameraPreset;
  targetCenter: Vec3;
  startFrame: number;
  transitionFrames: number; // مثلاً 15 للـ Fly-In أو 34 للـ Pull-Out
  holdFrames: number;       // مدة البقاء على اللقطة بعد وصول الكاميرا
  easing?: (t: number) => number;
}

export function evaluateRicksCamera(
  frame: number,
  shot: ShotTransition
) {
  const localFrame = Math.max(0, frame - shot.startFrame);
  const ease = shot.easing ?? CAMERA_EASINGS.flyThrough;

  // 1. نسبة التقدم في الانتقال (0 -> 1)
  const tMove = interpolate(localFrame, [0, Math.max(1, shot.transitionFrames)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease,
  });

  // 2. نسبة التقدم في التقريب المجهري بعد الاستقرار (0 -> 1)
  const tHold = interpolate(
    localFrame,
    [shot.transitionFrames, shot.transitionFrames + Math.max(1, shot.holdFrames)],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // 3. حساب الموضع ونقطة النظر + التقريب المجهري (لا ثبات ميت)
  const lerpVec = (a: Vec3, b: Vec3, t: number): THREE.Vector3 =>
    new THREE.Vector3(
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t
    );

  const center = new THREE.Vector3(...shot.targetCenter);
  const pos = lerpVec(shot.from.positionOffset, shot.to.positionOffset, tMove).add(center);
  const lookAt = lerpVec(shot.from.lookAtOffset, shot.to.lookAtOffset, tMove).add(center);

  // إضافة Micro Push-in أثناء فترة التثبيت
  const forward = lookAt.clone().sub(pos).normalize();
  pos.addScaledVector(forward, -shot.to.microPushZ * tHold);

  // 4. ميلان ديناميكي (Dynamic Roll) يصل ذروته في منتصف الطيران ويعود لصفر عند الثبات
  const bankCurve = Math.sin(tMove * Math.PI);
  const clampedRoll = Math.min(Math.abs(shot.to.bankRollDeg), PACING_RULES.maxDynamicRollDeg);
  const rollRad = THREE.MathUtils.degToRad(Math.sign(shot.to.bankRollDeg) * clampedRoll * bankCurve);

  // 5. مزج الـ FOV بسلاسة
  const fov = shot.from.fov + (shot.to.fov - shot.from.fov) * tMove;

  return { position: pos, lookAt, fov, rollRad };
}

طريقة تطبيق القواعد عملياً في مشاهدك
 * اربط الانتقال بنبرة السرد: استخدم flyThroughIn (15 فريم) عند دخول فكرة أو شخصية، وfastDissolve (5 فريمات) بين الأمثلة المتتالية السريعة، واحتفظ بـ hardCut (1 فريم) لـ 4–5 لحظات مفاجئة فقط في الدقيقة.
 * طبّق rollRad بعد camera.lookAt(lookAt): في Three.js، نفّذ camera.lookAt(lookAt) أولاً ثم camera.rotateZ(rollRad) حتى لا يُلغي lookAt زاوية الميلان.
 * تجنّب الفريمات الميتة: أي لقطة تزيد مدتها عن 18 فريم (0.6s) يجب أن تمرّر لها microPushZ غير صفري (حتى لو -0.05 متر فقط) لتبقى الصورة حية بنفس إحساس الفيديو.