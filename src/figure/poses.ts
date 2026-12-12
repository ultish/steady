import { ang, faceVector, ik, tip, frontLegDrop } from './kinematics.ts'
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
const PUSH_STRAP = 96
const pushTopY = (gripY: number) => gripY - (13 * 2 - 1)
export const PUSH_ANCHOR = { x: PUSH_GRIP.x, y: pushTopY(PUSH_GRIP.y) - PUSH_STRAP }
export const PUSH_ANCHOR_FAR = { x: PUSH_GRIP_FAR.x, y: pushTopY(PUSH_GRIP_FAR.y) - PUSH_STRAP }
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

/** End-on pull-up bar. The shaft runs into the page; both hands share this cap. */
export const BAR = { x: 228, y: 46, r: 8 }
export const BAR_GRIP = { x: BAR.x, y: BAR.y + BAR.r - 1.5 }
export const BAR_GRIP_FAR = { x: BAR.x - 6, y: BAR.y + BAR.r - 0.5 }

function hangShoulder(lift: number, style: 'hang' | 'chin' | 'pull') {
  const rise = style === 'hang' ? lift * 6 : lift * 24
  const back = style === 'chin' ? lift * 8 : 0
  return { x: BAR_GRIP.x - back, y: BAR_GRIP.y + 79.2 - rise }
}

/** Side-view hang. `lift` 0 is a dead hang; 1 is a small scapular rise with straight arms. */
export function hangSidePose(lift: number): SidePose {
  return barPose(hangShoulder(lift, 'hang'), 0, 1, lift)
}

export function pullPose(height: number, style: 'chin' | 'pull'): SidePose {
  const bend = style === 'chin' ? 1 : -1
  const torso = style === 'chin' ? -5 * height : 4 * height
  return barPose(hangShoulder(height, style), torso, bend, height)
}

function barPose(shoulder: { x: number; y: number }, torso: number, bend: number, height: number): SidePose {
  const hip = tip(shoulder.x, shoulder.y, torso + 180, L.torso)
  const near = ik(shoulder.x, shoulder.y, BAR_GRIP.x, BAR_GRIP.y, L.uarm, L.farm, bend)
  const far = ik(shoulder.x, shoulder.y, BAR_GRIP_FAR.x, BAR_GRIP_FAR.y, L.uarm, L.farm, bend)
  const thigh = 172 - height * 8
  const shin = 188 + height * 10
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
    foot: 68 - height * 8,
    thigh2: thigh + 6,
    shin2: shin - 4,
    foot2: 74 - height * 6,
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
  return side({
    hipX,
    hipY,
    torso,
    uarm: 176,
    farm: 182,
    uarm2: 188,
    farm2: 194,
    thigh: lead.a1,
    shin: lead.a2,
    foot: 90,
    thigh2: back.a1,
    shin2: back.a2,
    foot2: 270,
  })
}

/** Straight body leaning back around a planted heel. Lean is degrees back from vertical. */
function leanBody(heelX: number, lean: number) {
  const torso = -lean
  const ankle = { x: heelX + 8, y: GROUND }
  const hip = tip(ankle.x, ankle.y, torso, L.thigh + L.shin - 1.2)
  const shoulder = tip(hip.x, hip.y, torso, L.torso)
  const head = tip(shoulder.x, shoulder.y, torso + TUCK, L.neck + L.head * 0.72)
  return { torso, ankle, hip, shoulder, head }
}

function leanPose(heelX: number, lean: number, grip: { x: number; y: number }, bend: number): SidePose {
  const { torso, hip, shoulder } = leanBody(heelX, lean)
  const farGrip = { x: grip.x - 9, y: grip.y - 3 }
  const near = ik(shoulder.x, shoulder.y, grip.x, grip.y, L.uarm, L.farm, bend)
  const far = ik(shoulder.x, shoulder.y, farGrip.x, farGrip.y, L.uarm, L.farm, bend)
  const lead = ik(hip.x, hip.y, heelX + 8, GROUND, L.thigh, L.shin, KNEE_FORWARD)
  const back = ik(hip.x, hip.y, heelX + 1, GROUND, L.thigh, L.shin, KNEE_FORWARD)
  return side({
    hipX: hip.x,
    hipY: hip.y,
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

const FP_HEEL = 268
const FP_END = leanBody(FP_HEEL, 20)
const fpFace = faceVector(FP_END.torso + TUCK)
export const FP_GRIP = { x: FP_END.head.x + fpFace.x * 18, y: FP_END.head.y - 4 }
export const FP_GRIP_FAR = { x: FP_GRIP.x - 9, y: FP_GRIP.y - 3 }
const FP_START = leanBody(FP_HEEL, 36)
const fpArm = ang(FP_START.shoulder.x, FP_START.shoulder.y, FP_GRIP.x, FP_GRIP.y)
export const FP_ANCHOR = tip(FP_GRIP.x, FP_GRIP.y, fpArm, 72)
export const FP_ANCHOR_FAR = { x: FP_ANCHOR.x - 9, y: FP_ANCHOR.y }

/** Elbows travel back to ear height. The rings stay on a fixed strap. */
export function facePullPose(depth: number): SidePose {
  const lean = 36 + (20 - 36) * depth
  return leanPose(FP_HEEL, lean, FP_GRIP, -1)
}

const CURL_HEEL = 300
const CURL_END = leanBody(CURL_HEEL, 14)
const curlFace = faceVector(CURL_END.torso + TUCK)
export const CURL_GRIP = { x: CURL_END.head.x + curlFace.x * 26, y: CURL_END.head.y - 8 }
export const CURL_GRIP_FAR = { x: CURL_GRIP.x - 9, y: CURL_GRIP.y - 3 }
const CURL_START = leanBody(CURL_HEEL, 28)
const curlArm = ang(CURL_START.shoulder.x, CURL_START.shoulder.y, CURL_GRIP.x, CURL_GRIP.y)
export const CURL_ANCHOR = tip(CURL_GRIP.x, CURL_GRIP.y, curlArm, 74)
export const CURL_ANCHOR_FAR = { x: CURL_ANCHOR.x - 9, y: CURL_ANCHOR.y }

/** Body pivots up toward rings that do not move. Elbows stay forward and high. */
export function curlPose(depth: number): SidePose {
  const lean = 28 + (14 - 28) * depth
  return leanPose(CURL_HEEL, lean, CURL_GRIP, 1)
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
  // Elbow hangs under the reach to the post. The bell arm is straight down, set below.
  const support = ik(shoulder.x, shoulder.y, CALF_POST.x, shoulder.y + 6, L.uarm, L.farm, 1)
  // Free foot behind the standing calf, off the floor. Knee stays in front of that foot.
  const free = ik(hipX, hipY, hipX - 20, GROUND - 52, L.thigh, L.shin, KNEE_FORWARD)
  return side({
    hipX,
    hipY,
    torso: 2,
    uarm: 178,
    farm: 184,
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

const ROW_HEEL = 280
const ROW_END = leanBody(ROW_HEEL, 28)
export const ROW_GRIP = tip(ROW_END.shoulder.x, ROW_END.shoulder.y, ROW_END.torso + 150, 36)
export const ROW_GRIP_FAR = { x: ROW_GRIP.x - 9, y: ROW_GRIP.y - 2 }
const ROW_START = leanBody(ROW_HEEL, 46)
const rowArm = ang(ROW_START.shoulder.x, ROW_START.shoulder.y, ROW_GRIP.x, ROW_GRIP.y)
export const ROW_ANCHOR = tip(ROW_GRIP.x, ROW_GRIP.y, rowArm, 68)
export const ROW_ANCHOR_FAR = { x: ROW_ANCHOR.x - 9, y: ROW_ANCHOR.y }

/** Heels stay down. The body pivots up until the hands meet the ribs. Elbows point down. */
export function rowPose(depth: number): SidePose {
  const lean = 46 + (28 - 46) * depth
  return leanPose(ROW_HEEL, lean, ROW_GRIP, 1)
}

export function rdlPose(depth: number): SidePose {
  const ankleX = 272
  const hipX = 254 - depth * 24
  const hipY = GROUND - 102 + depth * 3
  const torso = depth * 72
  const stance = ik(hipX, hipY, ankleX, GROUND, L.thigh, L.shin, KNEE_FORWARD)
  const reach = L.thigh + L.shin - 0.6
  const lifted = torso + 180
  const want = 180 + (lifted - 180) * depth
  const footAt = (angle: number) => tip(hipX, hipY, angle, reach)
  let thigh2 = want
  let shin2 = want
  let foot2 = want
  if (footAt(want).y > GROUND - 1) {
    const planted = ik(hipX, hipY, hipX - 16 - depth * 10, GROUND, L.thigh, L.shin, KNEE_FORWARD)
    thigh2 = planted.a1
    shin2 = planted.a2
    foot2 = 88
  }
  return side({
    hipX,
    hipY,
    torso,
    uarm: 200,
    farm: 204,
    uarm2: 178,
    farm2: 184,
    thigh: stance.a1,
    shin: stance.a2,
    foot: 90,
    thigh2,
    shin2,
    foot2,
  })
}

export function gobletPose(depth: number): SidePose {
  const base = squatPose(depth)
  const shoulder = tip(base.hipX, base.hipY, base.torso, L.torso)
  const hold = { x: shoulder.x + 16, y: shoulder.y + 32 }
  const near = ik(shoulder.x, shoulder.y, hold.x, hold.y, L.uarm, L.farm, -1)
  const far = ik(shoulder.x, shoulder.y, hold.x - 6, hold.y + 3, L.uarm, L.farm, -1)
  return { ...base, uarm: near.a1, farm: near.a2, uarm2: far.a1, farm2: far.a2 }
}

export const FLY_ANCHOR_L = { x: 212, y: 78 }
export const FLY_ANCHOR_R = { x: 248, y: 78 }
const FLY_R = 136
const FLY_OPEN = 38

/** Hands travel on a fixed-length strap from shoulder-width anchors. Arms stay long. */
export function flyPose(depth: number): FrontPose {
  const knee = 4
  const hipY = GROUND - frontLegDrop(knee)
  const rad = ((depth * FLY_OPEN) * Math.PI) / 180
  const gripL = {
    x: FLY_ANCHOR_L.x - Math.sin(rad) * FLY_R,
    y: FLY_ANCHOR_L.y + Math.cos(rad) * FLY_R,
  }
  const gripR = {
    x: FLY_ANCHOR_R.x + Math.sin(rad) * FLY_R,
    y: FLY_ANCHOR_R.y + Math.cos(rad) * FLY_R,
  }
  return front({
    hipX: 230,
    hipY,
    shoulderY: hipY - L.torso,
    shoulderW: 36,
    gripLX: gripL.x,
    gripLY: gripL.y,
    gripRX: gripR.x,
    gripRY: gripR.y,
    gripBend: -1,
    kneeL: knee,
    kneeR: knee,
    ringRoll: 0,
  })
}

export function hangPose(lift: number): SidePose {
  return hangSidePose(lift)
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

const ER_HIP = { x: 300, y: GROUND - 14 }
const ER_SHOULDER = tip(ER_HIP.x, ER_HIP.y, -90, L.torso)
export const ER_ELBOW = { x: ER_SHOULDER.x + 36, y: ER_SHOULDER.y - 22 }
const ER_LOW = 108
const ER_HIGH = 4

export function erPose(height: number): SidePose {
  const torso = -90
  const farm = ER_LOW + (ER_HIGH - ER_LOW) * height
  const wrist = tip(ER_ELBOW.x, ER_ELBOW.y, farm, L.farm)
  const elbow2 = { x: ER_SHOULDER.x - 41, y: GROUND - 9 }
  const wrist2 = { x: elbow2.x - 36, y: GROUND - 9 }
  return side({
    hipX: ER_HIP.x,
    hipY: ER_HIP.y,
    torso,
    uarm: ang(ER_SHOULDER.x, ER_SHOULDER.y, ER_ELBOW.x, ER_ELBOW.y),
    farm: ang(ER_ELBOW.x, ER_ELBOW.y, wrist.x, wrist.y),
    uarm2: ang(ER_SHOULDER.x, ER_SHOULDER.y, elbow2.x, elbow2.y),
    farm2: ang(elbow2.x, elbow2.y, wrist2.x, wrist2.y),
    thigh: 90,
    shin: 90,
    foot: 86,
    thigh2: 93,
    shin2: 93,
    foot2: 88,
    handBend: -8,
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
  const wrist = {
    x: hipX + (knee.x - hipX) * 0.42,
    y: hipY + (knee.y - hipY) * 0.42 - 2,
  }
  const above = ik(shoulder.x, shoulder.y, wrist.x, wrist.y, L.uarm, L.farm, -1)
  const below = ik(shoulder.x, shoulder.y, wrist.x, wrist.y, L.uarm, L.farm, 1)
  const arm = above.joint.y <= below.joint.y ? above : below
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
