import { L, TUCK, type FrontPose, type Pose, type Pt, type SidePose } from './types.ts'

export function tip(x: number, y: number, deg: number, len: number): Pt {
  const r = (deg * Math.PI) / 180
  return { x: x + Math.sin(r) * len, y: y - Math.cos(r) * len }
}

export function ang(x1: number, y1: number, x2: number, y2: number): number {
  return (Math.atan2(x2 - x1, -(y2 - y1)) * 180) / Math.PI
}

/**
 * Two-bone IK. `bend` picks which side the middle joint falls on.
 * +1 is clockwise of the hip/shoulder-to-target line.
 */
export function ik(
  ax: number,
  ay: number,
  tx: number,
  ty: number,
  l1: number,
  l2: number,
  bend: number,
): { joint: Pt; end: Pt; a1: number; a2: number } {
  let dx = tx - ax
  let dy = ty - ay
  let d = Math.hypot(dx, dy)
  const max = l1 + l2 - 0.2
  const min = Math.abs(l1 - l2) + 0.2
  if (d < 1e-3) {
    dx = 0
    dy = min
    d = min
  }
  if (d > max) {
    dx *= max / d
    dy *= max / d
    d = max
  } else if (d < min) {
    dx *= min / d
    dy *= min / d
    d = min
  }
  const end = { x: ax + dx, y: ay + dy }
  const theta = Math.atan2(dx, -dy)
  const cosA = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)
  const alpha = Math.acos(Math.min(1, Math.max(-1, cosA)))
  const a1 = theta + bend * alpha
  const joint = {
    x: ax + Math.sin(a1) * l1,
    y: ay - Math.cos(a1) * l1,
  }
  const a2 = Math.atan2(end.x - joint.x, -(end.y - joint.y))
  return {
    joint,
    end,
    a1: (a1 * 180) / Math.PI,
    a2: (a2 * 180) / Math.PI,
  }
}

export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  if (a.kind !== b.kind) return t < 0.5 ? a : b
  const out: Record<string, number | string> = { kind: a.kind }
  const left = a as unknown as Record<string, number | string>
  const right = b as unknown as Record<string, number | string>
  for (const key of Object.keys(left)) {
    if (key === 'kind') continue
    const av = left[key]
    const bv = right[key]
    if (typeof av === 'number' && typeof bv === 'number') out[key] = av + (bv - av) * t
    else out[key] = av
  }
  return out as unknown as Pose
}

export function lockNeck(pose: Pose): Pose {
  if (pose.kind === 'side') return { ...pose, neck: pose.torso + TUCK }
  return { ...pose, neckTilt: TUCK }
}

type SideJoints = {
  hip: Pt
  shoulder: Pt
  head: Pt
  elbow: Pt
  wrist: Pt
  hand: Pt
  elbow2: Pt
  wrist2: Pt
  hand2: Pt
  knee: Pt
  ankle: Pt
  toe: Pt
  heel: Pt
  knee2: Pt
  ankle2: Pt
  toe2: Pt
  chest: Pt
  eye: Pt
  gazeEnd: Pt
  face: Pt
}

export function faceVector(neckDeg: number): Pt {
  const a = ((neckDeg + 90) * Math.PI) / 180
  return { x: Math.sin(a), y: -Math.cos(a) }
}

export function sideJoints(pose: SidePose, gaze: 'face' | 'level' | 'front'): SideJoints {
  const hip = { x: pose.hipX, y: pose.hipY }
  const shoulder = tip(hip.x, hip.y, pose.torso, L.torso)
  const head = tip(shoulder.x, shoulder.y, pose.neck, L.neck + L.head * 0.72)
  const elbow = tip(shoulder.x, shoulder.y, pose.uarm, L.uarm)
  const wrist = tip(elbow.x, elbow.y, pose.farm, L.farm)
  const hand = tip(wrist.x, wrist.y, pose.farm + pose.handBend, 12)
  const elbow2 = tip(shoulder.x, shoulder.y, pose.uarm2, L.uarm)
  const wrist2 = tip(elbow2.x, elbow2.y, pose.farm2, L.farm)
  const hand2 = tip(wrist2.x, wrist2.y, pose.farm2, 12)
  const knee = tip(hip.x, hip.y, pose.thigh, L.thigh)
  const ankle = tip(knee.x, knee.y, pose.shin, L.shin)
  const toe = tip(ankle.x, ankle.y, pose.foot, L.foot)
  const heel = tip(ankle.x, ankle.y, pose.foot + 180, 7)
  const knee2 = tip(hip.x, hip.y, pose.thigh2, L.thigh)
  const ankle2 = tip(knee2.x, knee2.y, pose.shin2, L.shin)
  const toe2 = tip(ankle2.x, ankle2.y, pose.foot2, L.foot)
  const chest = tip(shoulder.x, shoulder.y, pose.torso + 48, 28)
  const face = faceVector(pose.neck)
  const eye = { x: head.x + face.x * 6.5, y: head.y + face.y * 5.5 }
  const gazeEnd =
    gaze === 'level'
      ? { x: eye.x + 26, y: eye.y }
      : { x: eye.x + face.x * 26, y: eye.y + face.y * 26 }
  return {
    hip,
    shoulder,
    head,
    elbow,
    wrist,
    hand,
    elbow2,
    wrist2,
    hand2,
    knee,
    ankle,
    toe,
    heel,
    knee2,
    ankle2,
    toe2,
    chest,
    eye,
    gazeEnd,
    face,
  }
}

export type FrontJoints = {
  hipL: Pt
  hipR: Pt
  shoulderL: Pt
  shoulderR: Pt
  head: Pt
  elbowL: Pt
  wristL: Pt
  elbowR: Pt
  wristR: Pt
  kneeL: Pt
  ankleL: Pt
  kneeR: Pt
  ankleR: Pt
  chest: Pt
}

function frontArm(
  side: -1 | 1,
  shoulder: Pt,
  abd: number,
  elb: number,
  forward: number,
  cx: number,
): { elbow: Pt; wrist: Pt } {
  const uAngle = side === -1 ? 180 + abd : 180 - abd
  let elbow = tip(shoulder.x, shoulder.y, uAngle, L.uarm)
  const fAngle = uAngle + side * elb
  let wrist = tip(elbow.x, elbow.y, fAngle, L.farm)
  elbow = {
    x: elbow.x + (cx - elbow.x) * forward * 0.62,
    y: elbow.y + 12 * forward,
  }
  wrist = {
    x: wrist.x + (cx + side * 12 - wrist.x) * forward * 0.8,
    y: wrist.y + 8 * forward,
  }
  return { elbow, wrist }
}

export function frontJoints(pose: FrontPose): FrontJoints {
  const cx = pose.hipX
  const shoulderL = { x: cx - pose.shoulderW, y: pose.shoulderY }
  const shoulderR = { x: cx + pose.shoulderW, y: pose.shoulderY }
  const hipL = { x: cx - 12, y: pose.hipY }
  const hipR = { x: cx + 12, y: pose.hipY }
  const head = { x: cx + pose.neckTilt * 0.28, y: pose.shoulderY - 34 }
  const left = frontArm(-1, shoulderL, pose.abdL, pose.elbL, pose.forwardL, cx)
  const right = frontArm(1, shoulderR, pose.abdR, pose.elbR, pose.forwardR, cx)
  const leg = (side: -1 | 1, out: number, kneeBend: number, hip: Pt) => {
    const shorten = Math.cos((Math.min(kneeBend, 40) * Math.PI) / 180)
    const knee = {
      x: hip.x + side * (8 + out * 0.35),
      y: hip.y + L.thigh * (0.62 + 0.38 * shorten),
    }
    const ankle = {
      x: knee.x + side * (4 + out * 0.12),
      y: knee.y + L.shin * (0.7 + 0.3 * shorten),
    }
    return { knee, ankle }
  }
  const lLeg = leg(-1, pose.legOutL, pose.kneeL, hipL)
  const rLeg = leg(1, pose.legOutR, pose.kneeR, hipR)
  return {
    hipL,
    hipR,
    shoulderL,
    shoulderR,
    head,
    elbowL: left.elbow,
    wristL: left.wrist,
    elbowR: right.elbow,
    wristR: right.wrist,
    kneeL: lLeg.knee,
    ankleL: lLeg.ankle,
    kneeR: rLeg.knee,
    ankleR: rLeg.ankle,
    chest: { x: cx, y: pose.shoulderY + 30 },
  }
}

export function applySideBar(
  joints: SideJoints,
  gripX: number,
  gripY: number,
  bend: number,
): SideJoints {
  const near = ik(joints.shoulder.x, joints.shoulder.y, gripX, gripY, L.uarm, L.farm, bend)
  const far = ik(joints.shoulder.x - 7, joints.shoulder.y + 1, gripX - 14, gripY, L.uarm, L.farm, bend)
  return {
    ...joints,
    elbow: near.joint,
    wrist: near.end,
    hand: tip(near.end.x, near.end.y, ang(near.joint.x, near.joint.y, near.end.x, near.end.y), 8),
    elbow2: far.joint,
    wrist2: far.end,
    hand2: far.end,
  }
}

export function applyFrontBar(joints: FrontJoints, gripY: number, bend: number): FrontJoints {
  const spread = Math.abs(joints.shoulderR.x - joints.shoulderL.x) * 0.72
  const cx = (joints.shoulderL.x + joints.shoulderR.x) / 2
  const left = ik(joints.shoulderL.x, joints.shoulderL.y, cx - spread, gripY, L.uarm, L.farm, bend)
  const right = ik(joints.shoulderR.x, joints.shoulderR.y, cx + spread, gripY, L.uarm, L.farm, -bend)
  return {
    ...joints,
    elbowL: left.joint,
    wristL: left.end,
    elbowR: right.joint,
    wristR: right.end,
  }
}

export function allPoints(pose: Pose, gaze: 'face' | 'level' | 'front'): Pt[] {
  if (pose.kind === 'side') {
    const joints = sideJoints(pose, gaze)
    return [
      joints.hip,
      joints.shoulder,
      joints.head,
      joints.elbow,
      joints.wrist,
      joints.hand,
      joints.elbow2,
      joints.wrist2,
      joints.hand2,
      joints.knee,
      joints.ankle,
      joints.toe,
      joints.heel,
      joints.knee2,
      joints.ankle2,
      joints.toe2,
      joints.chest,
      joints.eye,
      joints.gazeEnd,
    ]
  }
  const joints = frontJoints(pose)
  return Object.values(joints)
}
