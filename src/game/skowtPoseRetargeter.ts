import * as THREE from 'three';

export interface SkowtPoseFile {
  format: 'skowt.cc pose';
  version: number;
  character: string;
  move: { name: string; time: number };
  joints: Record<string, [number, number, number, number]>;
  hips?: [number, number, number];
}

export interface SkowtFingerCurl {
  index: number;
  middle: number;
  ring: number;
  pinky: number;
  thumb: number;
  average: number;
}

export interface SkowtRelativePose {
  character: string;
  moveName: string;
  hipsOffset: [number, number, number];
  hips: THREE.Quaternion;
  spine: THREE.Quaternion;
  chest: THREE.Quaternion;
  neck: THREE.Quaternion;
  head: THREE.Quaternion;
  clavicleL: THREE.Quaternion;
  shoulderL: THREE.Quaternion;
  elbowL: THREE.Quaternion;
  wristL: THREE.Quaternion;
  clavicleR: THREE.Quaternion;
  shoulderR: THREE.Quaternion;
  elbowR: THREE.Quaternion;
  wristR: THREE.Quaternion;
  hipL: THREE.Quaternion;
  kneeL: THREE.Quaternion;
  ankleL: THREE.Quaternion;
  hipR: THREE.Quaternion;
  kneeR: THREE.Quaternion;
  ankleR: THREE.Quaternion;
  fingersL: SkowtFingerCurl;
  fingersR: SkowtFingerCurl;
}

/**
 * Verified Skowt.cc Pose Reference #1:
 * Raiden Shogun — Idle (from /public/assets/aistudio/raiden-shogun-pose_f2f462eb.json)
 */
export const RAIDEN_IDLE_SKOWT_POSE: SkowtPoseFile = {
  format: 'skowt.cc pose',
  version: 1,
  character: 'Raiden Shogun',
  move: { name: 'Idle', time: 0.3167 },
  joints: {
    hips: [-0.0317, -0.0087, 0.0042, 0.9994],
    spine: [-0.0719, 0.0234, 0.0085, 0.9971],
    chest: [0.0104, 0.0439, -0.0085, 0.9989],
    neck: [-0.0455, 0.0457, -0.0146, 0.9978],
    head: [0.0017, 0.016, -0.0016, 0.9999],
    'shoulder-L': [0.0026, -0.1067, -0.0111, 0.9942],
    'elbow-L': [-0.2295, 0.2237, -0.0903, 0.9429],
    'wrist-L': [-0.0891, 0.1114, 0.0211, 0.9896],
    'hip-L': [-0.0372, -0.0321, 0.0381, 0.9981],
    'knee-L': [-0.0377, -0.0407, 0.0376, 0.9978],
    'ankle-L': [-0.0257, -0.0929, 0.0041, 0.9953],
    'shoulder-R': [0.0122, 0.1454, 0.0449, 0.9883],
    'elbow-R': [-0.1622, -0.1467, 0.1149, 0.969],
    'wrist-R': [-0.1512, -0.1172, 0.0314, 0.981],
    'hip-R': [-0.0731, 0.0885, -0.0734, 0.9907],
    'knee-R': [0.025, 0.0954, -0.0765, 0.9922],
    'ankle-R': [-0.0152, 0.1443, -0.0014, 0.9894],
    'thumb-1-L': [0.139, 0.0394, 0.2593, 0.9549],
    'thumb-2-L': [0.2157, 0.0294, 0.225, 0.9497],
    'thumb-3-L': [0.4035, 0.0241, 0.1539, 0.9016],
    'index-1-L': [-0.018, 0.212, -0.1155, 0.9702],
    'index-2-L': [-0.0118, 0.1973, -0.2285, 0.9533],
    'index-3-L': [-0.0068, 0.1839, -0.3142, 0.9313],
    'middle-1-L': [-0.1002, 0.1085, -0.1635, 0.9754],
    'middle-2-L': [-0.1046, 0.0956, -0.3233, 0.9356],
    'middle-3-L': [-0.106, 0.0779, -0.4933, 0.8598],
    'ring-1-L': [-0.1834, -0.0476, -0.16, 0.9687],
    'ring-2-L': [-0.2155, -0.0554, -0.3441, 0.9122],
    'ring-3-L': [-0.2427, -0.0617, -0.5433, 0.8014],
    'pinky-1-L': [-0.2361, -0.1386, -0.1287, 0.9531],
    'pinky-2-L': [-0.3004, -0.1276, -0.3445, 0.8802],
    'pinky-3-L': [-0.3421, -0.1126, -0.5134, 0.7789],
    'thumb-1-R': [0.0753, -0.0514, -0.2123, 0.9729],
    'thumb-2-R': [0.1516, -0.0356, -0.179, 0.9714],
    'thumb-3-R': [0.3591, -0.0157, -0.1044, 0.9273],
    'index-1-R': [-0.077, -0.2084, 0.1586, 0.962],
    'index-2-R': [-0.0706, -0.1858, 0.2698, 0.9422],
    'index-3-R': [-0.065, -0.1666, 0.3538, 0.9181],
    'middle-1-R': [-0.1616, -0.1023, 0.2145, 0.9578],
    'middle-2-R': [-0.1639, -0.0788, 0.371, 0.9106],
    'middle-3-R': [-0.1612, -0.0495, 0.5358, 0.8273],
    'ring-1-R': [-0.2512, 0.0493, 0.2, 0.9458],
    'ring-2-R': [-0.2798, 0.0681, 0.3804, 0.8789],
    'ring-3-R': [-0.2997, 0.0869, 0.5734, 0.7575],
    'pinky-1-R': [-0.3067, 0.1355, 0.1619, 0.9281],
    'pinky-2-R': [-0.3655, 0.1363, 0.3743, 0.8412],
    'pinky-3-R': [-0.3996, 0.131, 0.539, 0.7298],
    'clavicle-L': [0.0069, -0.079, -0.0201, 0.9966],
    'clavicle-R': [0.0118, 0.1422, 0.0457, 0.9887],
  },
  hips: [-0.0037, 0.0038, -0.0162],
};

/**
 * Verified Skowt.cc Pose Reference #2:
 * Pantalone — Run (from /public/assets/aistudio/pantalone-pose_63081fe2.json)
 */
export const PANTALONE_RUN_SKOWT_POSE: SkowtPoseFile = {
  format: 'skowt.cc pose',
  version: 1,
  character: 'Pantalone',
  move: { name: 'Run', time: 0.1834 },
  joints: {
    hips: [0.1415, 0.1094, 0.0072, 0.9838],
    spine: [0.1305, -0.0355, -0.0253, 0.9905],
    chest: [0.3456, -0.1402, 0.0348, 0.9272],
    neck: [0.2584, -0.0191, -0.0097, 0.9658],
    head: [0.0607, 0.0029, -0.0079, 0.9981],
    'shoulder-L': [0.1218, 0.0427, 0.0734, 0.9889],
    'elbow-L': [-0.5354, -0.373, -0.288, 0.7009],
    'wrist-L': [-0.6203, -0.5111, -0.1385, 0.5787],
    'hip-L': [0.1918, 0.0336, 0.0119, 0.9808],
    'knee-L': [0.7899, 0.0049, -0.0514, 0.611],
    'ankle-L': [0.8656, 0.0159, -0.1769, 0.4683],
    'shoulder-R': [0.631, -0.1193, -0.0324, 0.7659],
    'elbow-R': [0.0536, 0.034, 0.2027, 0.9772],
    'wrist-R': [0.0669, 0.1199, 0.2341, 0.9625],
    'hip-R': [-0.3336, -0.0358, 0.0037, 0.942],
    'knee-R': [-0.1299, -0.0375, 0.0132, 0.9907],
    'ankle-R': [-0.0056, -0.017, 0.0027, 0.9998],
    'index-1-L': [-0.4644, -0.5392, -0.2305, 0.6636],
    'index-2-L': [-0.2728, -0.6935, -0.3589, 0.562],
    'index-3-L': [-0.1233, -0.7661, -0.4307, 0.4609],
    'middle-1-L': [-0.4663, -0.6299, -0.2951, 0.5466],
    'middle-2-L': [-0.2227, -0.7545, -0.4665, 0.4043],
    'middle-3-L': [0.0253, -0.7865, -0.5728, 0.2295],
    'ring-1-L': [-0.5104, -0.6766, -0.3304, 0.4153],
    'ring-2-L': [-0.1606, -0.7735, -0.5836, 0.188],
    'ring-3-L': [-0.1416, 0.7169, 0.6823, 0.0228],
    'pinky-1-L': [-0.619, -0.6657, -0.2564, 0.3286],
    'pinky-2-L': [-0.2823, -0.7514, -0.5847, 0.1177],
    'pinky-3-L': [-0.086, 0.649, 0.7476, 0.112],
    'index-1-R': [0.2087, 0.0307, 0.352, 0.9119],
    'index-2-R': [0.2308, 0.0349, 0.5896, 0.7732],
    'index-3-R': [0.2358, 0.0365, 0.7574, 0.6078],
    'middle-1-R': [0.113, 0.0678, 0.4735, 0.8709],
    'middle-2-R': [0.1227, 0.0297, 0.7348, 0.6664],
    'middle-3-R': [0.1187, -0.0119, 0.9149, 0.3855],
    'ring-1-R': [-0.0141, 0.1069, 0.5339, 0.8386],
    'ring-2-R': [-0.0273, 0.0024, 0.864, 0.5028],
    'ring-3-R': [-0.0336, -0.0857, 0.987, 0.1315],
    'pinky-1-R': [-0.1306, 0.1869, 0.4637, 0.8561],
    'pinky-2-R': [-0.1597, 0.017, 0.8294, 0.535],
    'pinky-3-R': [-0.1597, -0.1491, 0.9712, 0.0951],
    'clavicle-L': [0.3417, -0.1934, 0.034, 0.9191],
    'clavicle-R': [0.352, -0.1625, 0.0341, 0.9212],
  },
  hips: [0.0034, -0.0444, -0.0591],
};

function readQuat(
  joints: Record<string, [number, number, number, number]>,
  key: string,
  fallback?: THREE.Quaternion
): THREE.Quaternion {
  const arr = joints[key];
  if (!arr || arr.length < 4) {
    return fallback ? fallback.clone() : new THREE.Quaternion();
  }
  return new THREE.Quaternion(arr[0], arr[1], arr[2], arr[3]).normalize();
}

function relativeQuat(parentAbs: THREE.Quaternion, childAbs: THREE.Quaternion): THREE.Quaternion {
  return parentAbs.clone().invert().multiply(childAbs).normalize();
}

function extractFingerCurl(
  joints: Record<string, [number, number, number, number]>,
  side: 'L' | 'R'
): SkowtFingerCurl {
  const wrist = readQuat(joints, `wrist-${side}`);
  const measureFinger = (name: string): number => {
    const q1 = joints[`${name}-1-${side}`] ? readQuat(joints, `${name}-1-${side}`) : null;
    const q2 = joints[`${name}-2-${side}`] ? readQuat(joints, `${name}-2-${side}`) : null;
    if (!q1) return 0.35;
    const a1 = wrist.angleTo(q1);
    const a2 = q2 ? q1.angleTo(q2) : a1 * 0.65;
    return Math.min(1.55, a1 * 0.65 + a2 * 0.85);
  };

  const index = measureFinger('index');
  const middle = measureFinger('middle');
  const ring = measureFinger('ring');
  const pinky = measureFinger('pinky');
  const thumb = joints[`thumb-1-${side}`] ? measureFinger('thumb') * 0.72 : (index + middle) * 0.38;
  const average = (index + middle + ring + pinky) * 0.25;
  return { index, middle, ring, pinky, thumb, average };
}

/**
 * Converts a Skowt.cc character-root-space pose JSON into parent-relative Three.js bone
 * quaternions ready for zero-GC skeletal retargeting onto Shinobi3DBones.
 */
export function extractSkowtRelativePose(pose: SkowtPoseFile): SkowtRelativePose {
  const j = pose.joints;
  const hips = readQuat(j, 'hips');
  const spineAbs = readQuat(j, 'spine', hips);
  const chestAbs = readQuat(j, 'chest', spineAbs);
  const neckAbs = readQuat(j, 'neck', chestAbs);
  const headAbs = readQuat(j, 'head', neckAbs);

  const clavLAbs = readQuat(j, 'clavicle-L', chestAbs);
  const shLAbs = readQuat(j, 'shoulder-L', clavLAbs);
  const elLAbs = readQuat(j, 'elbow-L', shLAbs);
  const wrLAbs = readQuat(j, 'wrist-L', elLAbs);

  const clavRAbs = readQuat(j, 'clavicle-R', chestAbs);
  const shRAbs = readQuat(j, 'shoulder-R', clavRAbs);
  const elRAbs = readQuat(j, 'elbow-R', shRAbs);
  const wrRAbs = readQuat(j, 'wrist-R', elRAbs);

  const hipLAbs = readQuat(j, 'hip-L', hips);
  const kneeLAbs = readQuat(j, 'knee-L', hipLAbs);
  const ankleLAbs = readQuat(j, 'ankle-L', kneeLAbs);

  const hipRAbs = readQuat(j, 'hip-R', hips);
  const kneeRAbs = readQuat(j, 'knee-R', hipRAbs);
  const ankleRAbs = readQuat(j, 'ankle-R', kneeRAbs);

  return {
    character: pose.character,
    moveName: pose.move?.name ?? 'Idle',
    hipsOffset: pose.hips ? [pose.hips[0], pose.hips[1], pose.hips[2]] : [0, 0, 0],
    hips,
    spine: relativeQuat(hips, spineAbs),
    chest: relativeQuat(spineAbs, chestAbs),
    neck: relativeQuat(chestAbs, neckAbs),
    head: relativeQuat(neckAbs, headAbs),
    clavicleL: relativeQuat(chestAbs, clavLAbs),
    shoulderL: relativeQuat(clavLAbs, shLAbs),
    elbowL: relativeQuat(shLAbs, elLAbs),
    wristL: relativeQuat(elLAbs, wrLAbs),
    clavicleR: relativeQuat(chestAbs, clavRAbs),
    shoulderR: relativeQuat(clavRAbs, shRAbs),
    elbowR: relativeQuat(shRAbs, elRAbs),
    wristR: relativeQuat(elRAbs, wrRAbs),
    hipL: relativeQuat(hips, hipLAbs),
    kneeL: relativeQuat(hipLAbs, kneeLAbs),
    ankleL: relativeQuat(kneeLAbs, ankleLAbs),
    hipR: relativeQuat(hips, hipRAbs),
    kneeR: relativeQuat(hipRAbs, kneeRAbs),
    ankleR: relativeQuat(kneeRAbs, ankleRAbs),
    fingersL: extractFingerCurl(j, 'L'),
    fingersR: extractFingerCurl(j, 'R'),
  };
}

function mirrorQuatX(q: THREE.Quaternion): THREE.Quaternion {
  // Reflect rotation across YZ sagittal plane: negate Y and Z components
  return new THREE.Quaternion(q.x, -q.y, -q.z, q.w).normalize();
}

/**
 * Produces the exact biomechanical left-right mirror of a SkowtRelativePose
 * (used to turn a single Skowt.cc Run keyframe into a full continuous two-legged sprint cycle!).
 */
export function mirrorSkowtRelativePose(src: SkowtRelativePose): SkowtRelativePose {
  return {
    character: src.character,
    moveName: `${src.moveName} (Mirrored)`,
    hipsOffset: [-src.hipsOffset[0], src.hipsOffset[1], src.hipsOffset[2]],
    hips: mirrorQuatX(src.hips),
    spine: mirrorQuatX(src.spine),
    chest: mirrorQuatX(src.chest),
    neck: mirrorQuatX(src.neck),
    head: mirrorQuatX(src.head),
    clavicleL: mirrorQuatX(src.clavicleR),
    shoulderL: mirrorQuatX(src.shoulderR),
    elbowL: mirrorQuatX(src.elbowR),
    wristL: mirrorQuatX(src.wristR),
    clavicleR: mirrorQuatX(src.clavicleL),
    shoulderR: mirrorQuatX(src.shoulderL),
    elbowR: mirrorQuatX(src.elbowL),
    wristR: mirrorQuatX(src.wristL),
    hipL: mirrorQuatX(src.hipR),
    kneeL: mirrorQuatX(src.kneeR),
    ankleL: mirrorQuatX(src.ankleR),
    hipR: mirrorQuatX(src.hipL),
    kneeR: mirrorQuatX(src.kneeL),
    ankleR: mirrorQuatX(src.ankleL),
    fingersL: { ...src.fingersR },
    fingersR: { ...src.fingersL },
  };
}

function lerpCurl(a: SkowtFingerCurl, b: SkowtFingerCurl, t: number, out: SkowtFingerCurl): void {
  out.index = a.index + (b.index - a.index) * t;
  out.middle = a.middle + (b.middle - a.middle) * t;
  out.ring = a.ring + (b.ring - a.ring) * t;
  out.pinky = a.pinky + (b.pinky - a.pinky) * t;
  out.thumb = a.thumb + (b.thumb - a.thumb) * t;
  out.average = a.average + (b.average - a.average) * t;
}

export function createEmptyRelativePose(): SkowtRelativePose {
  const zeroCurl = (): SkowtFingerCurl => ({
    index: 0,
    middle: 0,
    ring: 0,
    pinky: 0,
    thumb: 0,
    average: 0,
  });
  return {
    character: '',
    moveName: '',
    hipsOffset: [0, 0, 0],
    hips: new THREE.Quaternion(),
    spine: new THREE.Quaternion(),
    chest: new THREE.Quaternion(),
    neck: new THREE.Quaternion(),
    head: new THREE.Quaternion(),
    clavicleL: new THREE.Quaternion(),
    shoulderL: new THREE.Quaternion(),
    elbowL: new THREE.Quaternion(),
    wristL: new THREE.Quaternion(),
    clavicleR: new THREE.Quaternion(),
    shoulderR: new THREE.Quaternion(),
    elbowR: new THREE.Quaternion(),
    wristR: new THREE.Quaternion(),
    hipL: new THREE.Quaternion(),
    kneeL: new THREE.Quaternion(),
    ankleL: new THREE.Quaternion(),
    hipR: new THREE.Quaternion(),
    kneeR: new THREE.Quaternion(),
    ankleR: new THREE.Quaternion(),
    fingersL: zeroCurl(),
    fingersR: zeroCurl(),
  };
}

/**
 * Zero-GC spherical linear interpolation between two SkowtRelativePoses.
 */
export function slerpSkowtRelativePose(
  a: SkowtRelativePose,
  b: SkowtRelativePose,
  t: number,
  out: SkowtRelativePose
): SkowtRelativePose {
  const k = Math.max(0, Math.min(1, t));
  out.hipsOffset[0] = a.hipsOffset[0] + (b.hipsOffset[0] - a.hipsOffset[0]) * k;
  out.hipsOffset[1] = a.hipsOffset[1] + (b.hipsOffset[1] - a.hipsOffset[1]) * k;
  out.hipsOffset[2] = a.hipsOffset[2] + (b.hipsOffset[2] - a.hipsOffset[2]) * k;

  out.hips.slerpQuaternions(a.hips, b.hips, k);
  out.spine.slerpQuaternions(a.spine, b.spine, k);
  out.chest.slerpQuaternions(a.chest, b.chest, k);
  out.neck.slerpQuaternions(a.neck, b.neck, k);
  out.head.slerpQuaternions(a.head, b.head, k);
  out.clavicleL.slerpQuaternions(a.clavicleL, b.clavicleL, k);
  out.shoulderL.slerpQuaternions(a.shoulderL, b.shoulderL, k);
  out.elbowL.slerpQuaternions(a.elbowL, b.elbowL, k);
  out.wristL.slerpQuaternions(a.wristL, b.wristL, k);
  out.clavicleR.slerpQuaternions(a.clavicleR, b.clavicleR, k);
  out.shoulderR.slerpQuaternions(a.shoulderR, b.shoulderR, k);
  out.elbowR.slerpQuaternions(a.elbowR, b.elbowR, k);
  out.wristR.slerpQuaternions(a.wristR, b.wristR, k);
  out.hipL.slerpQuaternions(a.hipL, b.hipL, k);
  out.kneeL.slerpQuaternions(a.kneeL, b.kneeL, k);
  out.ankleL.slerpQuaternions(a.ankleL, b.ankleL, k);
  out.hipR.slerpQuaternions(a.hipR, b.hipR, k);
  out.kneeR.slerpQuaternions(a.kneeR, b.kneeR, k);
  out.ankleR.slerpQuaternions(a.ankleR, b.ankleR, k);
  lerpCurl(a.fingersL, b.fingersL, k, out.fingersL);
  lerpCurl(a.fingersR, b.fingersR, k, out.fingersR);
  return out;
}

// Precomputed zero-GC runtime reference pose tables from both user-supplied Skowt.cc pose JSONs
export const SKOWT_RAIDEN_IDLE_REL: SkowtRelativePose =
  extractSkowtRelativePose(RAIDEN_IDLE_SKOWT_POSE);
export const SKOWT_RAIDEN_IDLE_MIRROR_REL: SkowtRelativePose =
  mirrorSkowtRelativePose(SKOWT_RAIDEN_IDLE_REL);

export const SKOWT_PANTALONE_RUN_A_REL: SkowtRelativePose =
  extractSkowtRelativePose(PANTALONE_RUN_SKOWT_POSE);
export const SKOWT_PANTALONE_RUN_B_REL: SkowtRelativePose =
  mirrorSkowtRelativePose(SKOWT_PANTALONE_RUN_A_REL);
