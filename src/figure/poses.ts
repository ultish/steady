import { ang, ik, tip, frontLegDrop } from './kinematics.ts'
import { L, TUCK, type FrontPose, type SidePose } from './types.ts'

const GROUND = 318

/**
 * Knee bend for a figure facing +x. Negative puts the knee forward on a
 * standing leg, and drops the back knee of a split squat toward the floor.
 * The opposite sign folds the knee upward through the hip.
 */
const KNEE_FORWARD = -1

function side(p: Partial<SidePose> & Pick<SidePose, 'hipX' | 'hipY' | 'torso'>): SidePose {
  return {
    kind: 'side',
    hipX: p.hipX,
    hipY: p.hipY,
    torso: p.torso,
    neck: p.torso + TUCK,
    uarm: p.uarm ?? 170,
    farm: p.farm ?? 176,
    uarm2: p.uarm2 ?? 176,
    farm2: p.farm2 ?? 182,
    thigh: p.thigh ?? 176,
    shin: p.shin ?? 182,
    foot: p.foot ?? 90,
    thigh2: p.thigh2 ?? 184,
    shin2: p.shin2 ?? 186,
    foot2: p.foot2 ?? 92,
    ringRoll: p.ringRoll ?? 0,
    handBend: p.handBend ?? 0,
  }
}

function front(p: Partial<FrontPose> & Pick<FrontPose, 'hipX' | 'hipY' | 'shoulderY'>): FrontPose {
  return {
    kind: 'front',
    hipX: p.hipX,
    hipY: p.hipY,
    shoulderY: p.shoulderY,
    shoulderW: p.shoulderW ?? 34,
    neckTilt: TUCK,
    abdL: p.abdL ?? 8,
    abdR: p.abdR ?? 8,
    elbL: p.elbL ?? 12,
    elbR: p.elbR ?? 12,
    twistL: p.twistL ?? 0,
    twistR: p.twistR ?? 0,
    forwardL: p.forwardL ?? 0,
    forwardR: p.forwardR ?? 0,
    legOutL: p.legOutL ?? 6,
    legOutR: p.legOutR ?? 6,
    kneeL: p.kneeL ?? 3,
    kneeR: p.kneeR ?? 3,
    ringRoll: p.ringRoll ?? 0,
    handBend: p.handBend ?? 0,
    gripLX: p.gripLX,
    gripLY: p.gripLY,
    gripRX: p.gripRX,
    gripRY: p.gripRY,
    gripBend: p.gripBend,
  }
}

function legs(hipX: number, hipY: number, ankleX: number, ankleX2: number) {
  const near = ik(hipX, hipY, ankleX, GROUND, L.thigh, L.shin, KNEE_FORWARD)
  const far = ik(hipX, hipY, ankleX2, GROUND, L.thigh, L.shin, KNEE_FORWARD)
  return { near, far }
}

function kneeCross(hipX: number, hipY: number, joint: { x: number; y: number }, end: { x: number; y: number }) {
  return (joint.x - hipX) * (end.y - joint.y) - (joint.y - hipY) * (end.x - joint.x)
}

/** Pick the bend that keeps the knee from folding backward. */
function safeLeg(hipX: number, hipY: number, tx: number, ty: number) {
  const neg = ik(hipX, hipY, tx, ty, L.thigh, L.shin, -1)
  const pos = ik(hipX, hipY, tx, ty, L.thigh, L.shin, 1)
  const cn = kneeCross(hipX, hipY, neg.joint, neg.end)
  const cp = kneeCross(hipX, hipY, pos.joint, pos.end)
  if (cn >= -30 && cp < -30) return neg
  if (cp >= -30 && cn < -30) return pos
  return cn >= cp ? neg : pos
}

export function squatPose(depth: number): SidePose {
  const ankleX = 250
  const hipX = 234 - depth * 14
  const hipY = GROUND - 104 + depth * 40
  const torso = 4 + depth * 18
  const { near, far } = legs(hipX, hipY, ankleX, ankleX - 16)
  const uarm = 162 - depth * 78
  return side({
    hipX,
    hipY,
    torso,
    uarm,
    farm: uarm + 18,
    uarm2: uarm + 8,
    farm2: uarm + 24,
    thigh: near.a1,
    shin: near.a2,
    foot: 90,
    thigh2: far.a1,
    shin2: far.a2,
    foot2: 92,
  })
}

export function hingePose(depth: number): SidePose {
  const ankleX = 258
  const hipX = 242 - depth * 30
  const hipY = GROUND - 102 + depth * 4
  const torso = 6 + depth * 70
  const { near, far } = legs(hipX, hipY, ankleX, ankleX - 16)
  const uarm = 172 + depth * 4
  return side({
    hipX,
    hipY,
    torso,
    uarm,
    farm: uarm + 6,
    uarm2: uarm + 6,
    farm2: uarm + 10,
    thigh: near.a1,
    shin: near.a2,
    foot: 90,
    thigh2: far.a1,
    shin2: far.a2,
    foot2: 92,
  })
}

const PUSH_ANKLE = { x: 84, y: GROUND - 16 }
const PUSH_TOP = 65
const PUSH_BOTTOM = 74

function plank(ankleX: number, ankleY: number, torso: number) {
  const hip = tip(ankleX, ankleY, torso, L.thigh + L.shin)
  const shoulder = tip(hip.x, hip.y, torso, L.torso)
  return { hip, shoulder }
}

const pushTopBody = plank(PUSH_ANKLE.x, PUSH_ANKLE.y, PUSH_TOP)
/** Wrist grip. The ring is drawn so its bottom sits in this hand. */
export const PUSH_GRIP = { x: pushTopBody.shoulder.x + 3, y: pushTopBody.shoulder.y + 78 }
export const PUSH_GRIP_FAR = { x: PUSH_GRIP.x - 18, y: PUSH_GRIP.y - 3 }
export const PUSH_TOE = { x: PUSH_ANKLE.x - 16, y: GROUND }
export const PUSH_TOE_FAR = { x: PUSH_TOE.x - 12, y: GROUND }

export function pushupPose(depth: number): SidePose {
  const torso = PUSH_TOP + (PUSH_BOTTOM - PUSH_TOP) * depth
  const { hip } = plank(PUSH_ANKLE.x, PUSH_ANKLE.y, torso)
  const shoulder = tip(hip.x, hip.y, torso, L.torso)
  const near = ik(shoulder.x, shoulder.y, PUSH_GRIP.x, PUSH_GRIP.y, L.uarm, L.farm, 1)
  const far = ik(shoulder.x - 4, shoulder.y, PUSH_GRIP_FAR.x, PUSH_GRIP_FAR.y, L.uarm, L.farm, 1)
  const leg = torso + 180
  return side({
    hipX: hip.x,
    hipY: hip.y,
    torso,
    uarm: near.a1,
    farm: near.a2,
    uarm2: far.a1,
    farm2: far.a2,
    thigh: leg,
    shin: leg,
    foot: ang(PUSH_ANKLE.x, PUSH_ANKLE.y, PUSH_TOE.x, PUSH_TOE.y),
    thigh2: leg + 1.5,
    shin2: leg + 1.5,
    foot2: ang(PUSH_ANKLE.x - 8, PUSH_ANKLE.y, PUSH_TOE_FAR.x, PUSH_TOE_FAR.y),
    ringRoll: (1 - depth) * 14,
  })
}

export const PULL_BAR = { x1: 78, x2: 390, y: 36, gripX: 230, gripY: 48 }

export function pullPose(height: number, style: 'chin' | 'pull'): SidePose {
  const { gripX, gripY } = PULL_BAR
  const torso = 1
  const shoulderY = 124 - height * 22
  const shoulder = { x: gripX - (style === 'chin' ? 2 : 8), y: shoulderY }
  const hip = tip(shoulder.x, shoulder.y, torso + 180, L.torso)
  const bend = style === 'chin' ? 1 : -1
  const near = ik(shoulder.x, shoulder.y, gripX, gripY, L.uarm, L.farm, bend)
  const far = ik(shoulder.x - 8, shoulder.y + 1, gripX - 18, gripY, L.uarm, L.farm, bend)
  const thigh = 170 - height * 12
  const shin = 186 + height * 18
  return side({
    hipX: hip.x,
    hipY: hip.y,
    torso,
    uarm: near.a1,
    farm: near.a2,
    uarm2: far.a1,
    farm2: far.a2,
    thigh,
    shin,
    foot: 64 - height * 10,
    thigh2: thigh + 8,
    shin2: shin - 6,
    foot2: 70 - height * 8,
  })
}

/** Knee-height couch. The back knee has room to drop toward the floor. */
export const SPLIT_COUCH = { x: 12, y: 252, w: 176, h: GROUND - 252 - 16 }

export function splitPose(depth: number): SidePose {
  const front = { x: 272, y: GROUND }
  const rear = { x: 164, y: SPLIT_COUCH.y + 6 }
  const hipX = 246 + depth * 8
  const hipY = 224 + depth * 28
  const torso = 7 + depth * 9
  const lead = ik(hipX, hipY, front.x, front.y, L.thigh, L.shin, KNEE_FORWARD)
  const back = ik(hipX, hipY, rear.x, rear.y, L.thigh, L.shin, KNEE_FORWARD)
  const shoulder = tip(hipX, hipY, torso, L.torso)
  const near = ik(shoulder.x, shoulder.y, hipX + 12, hipY + 8, L.uarm, L.farm, 1)
  const far = ik(shoulder.x, shoulder.y, hipX - 2, hipY + 6, L.uarm, L.farm, -1)
  return side({
    hipX,
    hipY,
    torso,
    uarm: near.a1,
    farm: near.a2,
    uarm2: far.a1,
    farm2: far.a2,
    thigh: lead.a1,
    shin: lead.a2,
    foot: 90,
    thigh2: back.a1,
    shin2: back.a2,
    foot2: 270,
  })
}

export function facePullPose(depth: number): SidePose {
  const hipX = 168 + depth * 10
  const hipY = GROUND - 103
  const torso = -22 + depth * 3
  const shoulder = tip(hipX, hipY, torso, L.torso)
  const head = tip(shoulder.x, shoulder.y, torso + TUCK, 24)
  const extended = { x: shoulder.x + 72, y: shoulder.y - 2 }
  const forehead = { x: head.x + 24, y: head.y + 8 }
  const hand = {
    x: extended.x + (forehead.x - extended.x) * depth,
    y: extended.y + (forehead.y - extended.y) * depth,
  }
  const near = ik(shoulder.x, shoulder.y, hand.x, hand.y, L.uarm, L.farm, -1)
  const far = ik(shoulder.x, shoulder.y, hand.x - 12, hand.y - 8, L.uarm, L.farm, -1)
  const lead = ik(hipX, hipY, hipX + 36, GROUND, L.thigh, L.shin, KNEE_FORWARD)
  const back = ik(hipX, hipY, hipX - 8, GROUND, L.thigh, L.shin, KNEE_FORWARD)
  return side({
    hipX,
    hipY,
    torso,
    uarm: near.a1,
    farm: near.a2,
    uarm2: far.a1,
    farm2: far.a2,
    thigh: lead.a1,
    shin: lead.a2,
    foot: 90,
    thigh2: back.a1,
    shin2: back.a2,
    foot2: 92,
  })
}

export function curlPose(depth: number): SidePose {
  const hipX = 176 + depth * 6
  const hipY = GROUND - 102
  const torso = -32
  const elbowAng = 48
  const farm = 34 - depth * 136
  const farm2 = 40 - depth * 134
  const lead = ik(hipX, hipY, hipX + 30, GROUND, L.thigh, L.shin, KNEE_FORWARD)
  const back = ik(hipX, hipY, hipX + 8, GROUND, L.thigh, L.shin, KNEE_FORWARD)
  return side({
    hipX,
    hipY,
    torso,
    uarm: elbowAng,
    farm,
    uarm2: elbowAng + 7,
    farm2,
    thigh: lead.a1,
    shin: lead.a2,
    foot: 88,
    thigh2: back.a1,
    shin2: back.a2,
    foot2: 90,
  })
}

export const CALF_POST = { x: 280, y: GROUND, h: 164 }

export function calfPose(height: number): SidePose {
  const toeX = 236
  const along = 22 - height * 13
  const ankleX = toeX - along
  const ankleY = GROUND - Math.sqrt(Math.max(0, L.foot * L.foot - along * along))
  const hipX = 214
  const hipY = ankleY - 100
  const stance = ik(hipX, hipY, ankleX, ankleY, L.thigh, L.shin, KNEE_FORWARD)
  const shoulder = tip(hipX, hipY, 2, L.torso)
  const bell = ik(shoulder.x, shoulder.y, hipX + 8, hipY - 2, L.uarm, L.farm, 1)
  const support = ik(shoulder.x, shoulder.y, CALF_POST.x, 170, L.uarm, L.farm, -1)
  // Free foot behind the standing calf, off the floor. Knee stays in front of that foot.
  const free = ik(hipX, hipY, hipX - 20, GROUND - 52, L.thigh, L.shin, KNEE_FORWARD)
  return side({
    hipX,
    hipY,
    torso: 2,
    uarm: bell.a1,
    farm: bell.a2,
    uarm2: support.a1,
    farm2: support.a2,
    thigh: stance.a1,
    shin: stance.a2,
    foot: ang(ankleX, ankleY, toeX, GROUND),
    thigh2: free.a1,
    shin2: free.a2,
    foot2: 250,
  })
}

const ROW_ANKLE = { x: 88, y: GROUND - 6 }
const ROW_EXT = 66
const ROW_PULL = 44
const rowTop = plank(ROW_ANKLE.x, ROW_ANKLE.y, ROW_PULL)
const rowRibs = tip(rowTop.shoulder.x, rowTop.shoulder.y, ROW_PULL + 180, 34)
export const ROW_GRIP = tip(rowRibs.x, rowRibs.y, ROW_PULL - 90, 8)
export const ROW_GRIP_FAR = { x: ROW_GRIP.x - 7, y: ROW_GRIP.y + 1 }
export const ROW_TOE = { x: ROW_ANKLE.x - 18, y: GROUND }
export const ROW_TOE_FAR = { x: ROW_TOE.x - 10, y: GROUND }

export function rowPose(depth: number): SidePose {
  const torso = ROW_EXT + (ROW_PULL - ROW_EXT) * depth
  const { hip } = plank(ROW_ANKLE.x, ROW_ANKLE.y, torso)
  const shoulder = tip(hip.x, hip.y, torso, L.torso)
  const near = ik(shoulder.x, shoulder.y, ROW_GRIP.x, ROW_GRIP.y, L.uarm, L.farm, -1)
  const far = ik(shoulder.x, shoulder.y, ROW_GRIP_FAR.x, ROW_GRIP_FAR.y, L.uarm, L.farm, -1)
  const leg = torso + 180
  return side({
    hipX: hip.x,
    hipY: hip.y,
    torso,
    uarm: near.a1,
    farm: near.a2,
    uarm2: far.a1,
    farm2: far.a2,
    thigh: leg,
    shin: leg,
    foot: ang(ROW_ANKLE.x, ROW_ANKLE.y, ROW_TOE.x, ROW_TOE.y),
    thigh2: leg + 1.5,
    shin2: leg + 1.5,
    foot2: ang(ROW_ANKLE.x - 6, ROW_ANKLE.y, ROW_TOE_FAR.x, ROW_TOE_FAR.y),
  })
}

export function rdlPose(depth: number): SidePose {
  const ankleX = 272
  const hipX = 254 - depth * 24
  const hipY = GROUND - 102 + depth * 3
  const torso = depth * 72
  const stance = ik(hipX, hipY, ankleX, GROUND, L.thigh, L.shin, KNEE_FORWARD)
  const shoulder = tip(hipX, hipY, torso, L.torso)
  const balance = ik(shoulder.x, shoulder.y, shoulder.x - 16, shoulder.y + 16 + depth * 20, L.uarm, L.farm, -1)
  const bell = ik(shoulder.x, shoulder.y, shoulder.x + 8, shoulder.y + 66, L.uarm, L.farm, 1)
  const back = torso + 180
  const extended = tip(hipX, hipY, back, L.thigh + L.shin - 2)
  const trail = safeLeg(
    hipX,
    hipY,
    ankleX - 18 + (extended.x - (ankleX - 18)) * depth,
    GROUND + (extended.y - GROUND) * depth,
  )
  return side({
    hipX,
    hipY,
    torso,
    uarm: balance.a1,
    farm: balance.a2,
    uarm2: bell.a1,
    farm2: bell.a2,
    thigh: stance.a1,
    shin: stance.a2,
    foot: 90,
    thigh2: trail.a1,
    shin2: trail.a2,
    foot2: trail.a2 + 8,
  })
}

export function gobletPose(depth: number): SidePose {
  const base = squatPose(depth)
  const shoulder = tip(base.hipX, base.hipY, base.torso, L.torso)
  const hold = { x: shoulder.x + 18, y: shoulder.y + 16 }
  const near = ik(shoulder.x, shoulder.y, hold.x, hold.y, L.uarm, L.farm, 1)
  const far = ik(shoulder.x - 2, shoulder.y - 1, hold.x - 8, hold.y + 2, L.uarm, L.farm, 1)
  return { ...base, uarm: near.a1, farm: near.a2, uarm2: far.a1, farm2: far.a2 }
}

export function flyPose(depth: number): FrontPose {
  const knee = 3
  const hipY = GROUND - frontLegDrop(knee)
  const shoulderY = hipY - L.torso
  const cx = 230
  const spread = 20 + depth * 86
  const drop = 36 - depth * 16
  return front({
    hipX: cx,
    hipY,
    shoulderY,
    shoulderW: 36,
    gripLX: cx - spread,
    gripLY: shoulderY + drop,
    gripRX: cx + spread,
    gripRY: shoulderY + drop,
    gripBend: 1,
    kneeL: knee,
    kneeR: knee,
    ringRoll: depth * 10,
  })
}

export function hangPose(lift: number): FrontPose {
  const shoulderY = HANG_BAR.gripY + 76 - lift * 8
  return front({
    hipX: 230,
    hipY: shoulderY + L.torso,
    shoulderY,
    shoulderW: 44 - lift * 8,
    abdL: 174,
    abdR: 174,
    elbL: 5,
    elbR: 5,
    forwardL: 0,
    forwardR: 0,
    kneeL: 8,
    kneeR: 11,
    legOutL: 4,
    legOutR: 6,
  })
}

export function circlePose(abd: number): FrontPose {
  const knee = 3
  const hipY = GROUND - frontLegDrop(knee)
  return front({
    hipX: 230,
    hipY,
    shoulderY: hipY - L.torso,
    abdL: abd,
    abdR: abd,
    elbL: 14,
    elbR: 14,
    kneeL: knee,
    kneeR: knee,
    legOutL: 8,
    legOutR: 8,
  })
}

export function erPose(height: number): SidePose {
  const torso = -90
  const hipX = 318
  const hipY = GROUND - 18
  const shoulder = tip(hipX, hipY, torso, L.torso)
  const uarm = 98
  const elbow = tip(shoulder.x, shoulder.y, uarm, L.uarm)
  const farm = 50 - height * 62
  const wrist = tip(elbow.x, elbow.y, farm, L.farm)
  return side({
    hipX,
    hipY,
    torso,
    uarm: ang(shoulder.x, shoulder.y, elbow.x, elbow.y),
    farm: ang(elbow.x, elbow.y, wrist.x, wrist.y),
    uarm2: 104,
    farm2: 112,
    thigh: 92,
    shin: 94,
    foot: 86,
    thigh2: 98,
    shin2: 102,
    foot2: 88,
    handBend: -6,
  })
}

export const SEAT = { x: 58, y: 224, w: 168, h: GROUND - 224 - 16 }

export function wristPose(curl: number): SidePose {
  const hipX = 168
  const hipY = SEAT.y + 8
  const torso = -6
  const near = ik(hipX, hipY, 246, GROUND, L.thigh, L.shin, KNEE_FORWARD)
  const far = ik(hipX, hipY, 228, GROUND, L.thigh, L.shin, KNEE_FORWARD)
  const shoulder = tip(hipX, hipY, torso, L.torso)
  const knee = tip(hipX, hipY, near.a1, L.thigh)
  const wrist = { x: knee.x + 18, y: knee.y - 4 }
  const arm = ik(shoulder.x, shoulder.y, wrist.x, wrist.y, L.uarm, L.farm, 1)
  return side({
    hipX,
    hipY,
    torso,
    uarm: arm.a1,
    farm: arm.a2,
    uarm2: 158,
    farm2: 170,
    thigh: near.a1,
    shin: near.a2,
    foot: 90,
    thigh2: far.a1,
    shin2: far.a2,
    foot2: 92,
    handBend: -42 + curl * 72,
  })
}

export const GROUND_Y = GROUND
export const HANG_BAR = { x1: 70, x2: 400, y: 48, gripY: 58 }
