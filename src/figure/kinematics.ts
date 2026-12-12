import { L, TUCK, type FrontPose, type Gear, type Plant, type Pose, type Pt, type SidePose, type ToePlant } from './types.ts'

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

export type SideJoints = {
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
  heel2: Pt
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
  const heel2 = tip(ankle2.x, ankle2.y, pose.foot2 + 180, 7)
  const chest = tip(shoulder.x, shoulder.y, pose.torso + 48, 22)
  const face = faceVector(pose.neck)
  const eye = { x: head.x + face.x * 6.5, y: head.y + face.y * 5.5 }
  const gazeLen = 8
  const gazeEnd =
    gaze === 'level'
      ? { x: eye.x + gazeLen, y: eye.y }
      : { x: eye.x + face.x * gazeLen, y: eye.y + face.y * gazeLen }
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
    heel2,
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

function frontArm(side: -1 | 1, shoulder: Pt, abd: number, elb: number): { elbow: Pt; wrist: Pt } {
  const uAngle = side === -1 ? 180 + abd : 180 - abd
  const elbow = tip(shoulder.x, shoulder.y, uAngle, L.uarm)
  const fAngle = uAngle + side * elb
  const wrist = tip(elbow.x, elbow.y, fAngle, L.farm)
  return { elbow, wrist }
}

/** How far a nearly straight front-view foot sits below the hip. */
export function frontLegDrop(kneeBend: number): number {
  return frontLeg({ x: 0, y: 0 }, 1, kneeBend).ankle.y
}

function frontLeg(hip: Pt, side: -1 | 1, kneeBend: number): { knee: Pt; ankle: Pt } {
  const flex = (Math.min(Math.max(kneeBend, 0), 70) * Math.PI) / 180
  const kneeDx = side * (6 + Math.sin(flex) * 8)
  const kneeDy = Math.sqrt(Math.max(0, L.thigh * L.thigh - kneeDx * kneeDx))
  const knee = { x: hip.x + kneeDx, y: hip.y + kneeDy }
  const shinDx = side * Math.sin(flex) * -5
  const shinDy = Math.sqrt(Math.max(0, L.shin * L.shin - shinDx * shinDx))
  return { knee, ankle: { x: knee.x + shinDx, y: knee.y + shinDy } }
}

export function frontJoints(pose: FrontPose): FrontJoints {
  const cx = pose.hipX
  const shoulderL = { x: cx - pose.shoulderW, y: pose.shoulderY }
  const shoulderR = { x: cx + pose.shoulderW, y: pose.shoulderY }
  const hipL = { x: cx - 12, y: pose.hipY }
  const hipR = { x: cx + 12, y: pose.hipY }
  const head = { x: cx + pose.neckTilt * 0.28, y: pose.shoulderY - 34 }
  const bend = pose.gripBend ?? 1
  const left =
    pose.gripLX != null && pose.gripLY != null
      ? ik(shoulderL.x, shoulderL.y, pose.gripLX, pose.gripLY, L.uarm, L.farm, bend)
      : null
  const right =
    pose.gripRX != null && pose.gripRY != null
      ? ik(shoulderR.x, shoulderR.y, pose.gripRX, pose.gripRY, L.uarm, L.farm, -bend)
      : null
  const leftArm = left
    ? { elbow: left.joint, wrist: left.end }
    : frontArm(-1, shoulderL, pose.abdL, pose.elbL)
  const rightArm = right
    ? { elbow: right.joint, wrist: right.end }
    : frontArm(1, shoulderR, pose.abdR, pose.elbR)
  const lLeg = frontLeg(hipL, -1, pose.kneeL)
  const rLeg = frontLeg(hipR, 1, pose.kneeR)
  return {
    hipL,
    hipR,
    shoulderL,
    shoulderR,
    head,
    elbowL: leftArm.elbow,
    wristL: leftArm.wrist,
    elbowR: rightArm.elbow,
    wristR: rightArm.wrist,
    kneeL: lLeg.knee,
    ankleL: lLeg.ankle,
    kneeR: rLeg.knee,
    ankleR: rLeg.ankle,
    chest: { x: cx, y: pose.shoulderY + 30 },
  }
}

export const RING_RX = 9.5
export const RING_RY = 13

/**
 * A ring hangs on the strap. The hoop center and the strap attachment sit on the
 * line from the hand toward the anchor, so strap length stays constant when the
 * hand moves on a circle around that anchor.
 */
export function ringHang(grip: Pt, anchor: Pt): { center: Pt; top: Pt; tilt: number } {
  const dx = anchor.x - grip.x
  const dy = anchor.y - grip.y
  const len = Math.hypot(dx, dy) || 1
  const ux = dx / len
  const uy = dy / len
  const center = { x: grip.x + ux * (RING_RY - 1), y: grip.y + uy * (RING_RY - 1) }
  const top = { x: grip.x + ux * (RING_RY * 2 - 1), y: grip.y + uy * (RING_RY * 2 - 1) }
  return { center, top, tilt: ang(center.x, center.y, anchor.x, anchor.y) }
}

/** Fingers curl around a bar or the bottom of a ring instead of stabbing through it. */
function wrapGrip(elbow: Pt, wrist: Pt, style: 'over' | 'under'): Pt {
  const forearm = ang(elbow.x, elbow.y, wrist.x, wrist.y)
  const hook = style === 'under' ? 135 : -145
  return tip(wrist.x, wrist.y, forearm + hook, 11)
}

export function applySideBar(
  joints: SideJoints,
  gripX: number,
  gripY: number,
  bend: number,
  gripX2 = gripX - 6,
  gripY2 = gripY + 1,
  style: 'over' | 'under' = 'over',
): SideJoints {
  const near = ik(joints.shoulder.x, joints.shoulder.y, gripX, gripY, L.uarm, L.farm, bend)
  const far = ik(joints.shoulder.x, joints.shoulder.y, gripX2, gripY2, L.uarm, L.farm, bend)
  return {
    ...joints,
    elbow: near.joint,
    wrist: near.end,
    hand: wrapGrip(near.joint, near.end, style),
    elbow2: far.joint,
    wrist2: far.end,
    hand2: wrapGrip(far.joint, far.end, style),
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

export function applySideRings(
  joints: SideJoints,
  live: { x: number; y: number; x2: number; y2: number },
  bend: number,
): SideJoints {
  const near = ik(joints.shoulder.x, joints.shoulder.y, live.x, live.y, L.uarm, L.farm, bend)
  const far = ik(joints.shoulder.x, joints.shoulder.y, live.x2, live.y2, L.uarm, L.farm, bend)
  return {
    ...joints,
    elbow: near.joint,
    wrist: near.end,
    hand: wrapGrip(near.joint, near.end, 'over'),
    elbow2: far.joint,
    wrist2: far.end,
    hand2: wrapGrip(far.joint, far.end, 'over'),
  }
}

function plantLeg(hip: Pt, plant: Plant) {
  const solved = ik(hip.x, hip.y, plant.x, plant.y, L.thigh, L.shin, plant.bend)
  const foot = plant.foot ?? 90
  return {
    knee: solved.joint,
    ankle: solved.end,
    toe: tip(solved.end.x, solved.end.y, foot, L.foot),
    heel: tip(solved.end.x, solved.end.y, foot + 180, 8),
  }
}

/** Straight plank leg whose toe stays on a floor point. */
function lockToe(hip: Pt, toe: ToePlant) {
  const dx = toe.x - hip.x
  const dy = toe.y - hip.y
  const dist = Math.hypot(dx, dy) || 1
  const ux = dx / dist
  const uy = dy / dist
  let ankle = { x: toe.x - ux * L.foot, y: toe.y - uy * L.foot }
  const reach = Math.hypot(ankle.x - hip.x, ankle.y - hip.y)
  const max = L.thigh + L.shin - 0.15
  if (reach > max) ankle = { x: hip.x + ux * max, y: hip.y + uy * max }
  const solved = ik(hip.x, hip.y, ankle.x, ankle.y, L.thigh, L.shin, -1)
  const foot = ang(solved.end.x, solved.end.y, toe.x, toe.y)
  return {
    knee: solved.joint,
    ankle: solved.end,
    toe: tip(solved.end.x, solved.end.y, foot, L.foot),
    heel: tip(solved.end.x, solved.end.y, foot + 180, 7),
  }
}

export function resolveSideJoints(
  pose: SidePose,
  gear: Gear[],
  plants: { near?: Plant; far?: Plant; toe?: ToePlant; toe2?: ToePlant } | undefined,
  gaze: 'face' | 'level' | 'front',
): SideJoints {
  let joints = sideJoints(pose, gaze)
  if (plants?.near) {
    const leg = plantLeg(joints.hip, plants.near)
    joints = { ...joints, knee: leg.knee, ankle: leg.ankle, toe: leg.toe, heel: leg.heel }
  }
  if (plants?.far) {
    const leg = plantLeg(joints.hip, plants.far)
    joints = { ...joints, knee2: leg.knee, ankle2: leg.ankle, toe2: leg.toe, heel2: leg.heel }
  }
  if (plants?.toe) {
    const leg = lockToe(joints.hip, plants.toe)
    joints = { ...joints, knee: leg.knee, ankle: leg.ankle, toe: leg.toe, heel: leg.heel }
  }
  if (plants?.toe2) {
    const leg = lockToe(joints.hip, plants.toe2)
    joints = { ...joints, knee2: leg.knee, ankle2: leg.ankle, toe2: leg.toe, heel2: leg.heel }
  }
  const bar = gear.find((item) => item.type === 'bar')
  if (bar?.type === 'bar' && bar.live) {
    joints = applySideBar(
      joints,
      bar.live.gripX,
      bar.live.gripY,
      bar.live.bend,
      bar.live.gripX2,
      bar.live.gripY2,
      bar.grip ?? 'over',
    )
  }
  const rings = gear.find((item) => item.type === 'rings')
  if (rings?.type === 'rings' && rings.live) {
    joints = applySideRings(joints, rings.live, rings.live.bend)
  } else if (rings?.type === 'rings') {
    joints = { ...joints, hand: wrapGrip(joints.elbow, joints.wrist, 'over'), hand2: wrapGrip(joints.elbow2, joints.wrist2, 'over') }
  }
  return joints
}

export function resolveFrontJoints(pose: FrontPose, gear: Gear[]): FrontJoints {
  let joints = frontJoints(pose)
  const bar = gear.find((item) => item.type === 'bar')
  if (bar?.type === 'bar' && bar.live) joints = applyFrontBar(joints, bar.live.gripY, bar.live.bend)
  return joints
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
      joints.heel2,
      joints.chest,
      joints.eye,
      joints.gazeEnd,
    ]
  }
  const joints = frontJoints(pose)
  return Object.values(joints)
}
