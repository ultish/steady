import { ang, ik, tip } from './kinematics.ts'
import { L, TUCK, type FrontPose, type SidePose } from './types.ts'

const GROUND = 318

/**
 * Knee/elbow bend sign. -1 puts a downward leg's knee toward +x
 * (the direction the side-view figure faces).
 */
const FWD = -1

function side(p: Partial<SidePose> & Pick<SidePose, 'hipX' | 'hipY' | 'torso'>): SidePose {
  return {
    kind: 'side',
    hipX: p.hipX,
    hipY: p.hipY,
    torso: p.torso,
    neck: p.torso + TUCK,
    uarm: p.uarm ?? 166,
    farm: p.farm ?? 172,
    uarm2: p.uarm2 ?? 174,
    farm2: p.farm2 ?? 178,
    thigh: p.thigh ?? 176,
    shin: p.shin ?? 180,
    foot: p.foot ?? 90,
    thigh2: p.thigh2 ?? 186,
    shin2: p.shin2 ?? 182,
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
    elbL: p.elbL ?? 8,
    elbR: p.elbR ?? 8,
    twistL: p.twistL ?? 0,
    twistR: p.twistR ?? 0,
    forwardL: p.forwardL ?? 0.15,
    forwardR: p.forwardR ?? 0.15,
    legOutL: p.legOutL ?? 6,
    legOutR: p.legOutR ?? 6,
    kneeL: p.kneeL ?? 4,
    kneeR: p.kneeR ?? 4,
    ringRoll: p.ringRoll ?? 0,
    handBend: p.handBend ?? 0,
  }
}

export function squatPose(depth: number): SidePose {
  const ankleX = 236
  const ankleY = GROUND
  const hipX = 214 - depth * 10
  const hipY = 214 + depth * 52
  const torso = 6 + depth * 18
  const near = ik(hipX, hipY, ankleX, ankleY, L.thigh, L.shin, FWD)
  const far = ik(hipX, hipY, ankleX - 14, ankleY, L.thigh, L.shin, FWD)
  const uarm = 150 - depth * 78
  const farm = uarm + 12
  return side({
    hipX,
    hipY,
    torso,
    uarm,
    farm,
    uarm2: uarm + 8,
    farm2: farm + 6,
    thigh: near.a1,
    shin: near.a2,
    foot: 92,
    thigh2: far.a1,
    shin2: far.a2,
    foot2: 94,
  })
}

export function hingePose(depth: number): SidePose {
  const ankleX = 248
  const ankleY = GROUND
  const hipX = 220 - depth * 22
  const hipY = 224 + depth * 8
  const torso = 4 + depth * 68
  const near = ik(hipX, hipY, ankleX, ankleY, L.thigh, L.shin, FWD)
  const far = ik(hipX, hipY, ankleX - 16, ankleY, L.thigh, L.shin, FWD)
  const uarm = 168 + depth * 6
  return side({
    hipX,
    hipY,
    torso,
    uarm,
    farm: uarm + 2,
    uarm2: uarm + 5,
    farm2: uarm + 6,
    thigh: near.a1,
    shin: near.a2,
    foot: 90,
    thigh2: far.a1,
    shin2: far.a2,
    foot2: 92,
  })
}

export function pushupPose(depth: number): SidePose {
  const torso = 68
  const hipX = 132
  const hipY = 236 + depth * 34
  const shoulder = tip(hipX, hipY, torso, L.torso)
  const handX = shoulder.x + 8 + depth * 20
  const handY = Math.min(GROUND - 6, shoulder.y + 78 - depth * 6)
  const near = ik(shoulder.x, shoulder.y, handX, handY, L.uarm, L.farm, 1)
  const far = ik(shoulder.x - 2, shoulder.y, handX - 16, handY - 4, L.uarm, L.farm, 1)
  const leg = torso + 180
  const knee = tip(hipX, hipY, leg, L.thigh)
  const ankle = tip(knee.x, knee.y, leg, L.shin)
  return side({
    hipX,
    hipY,
    torso,
    uarm: near.a1,
    farm: near.a2,
    uarm2: far.a1,
    farm2: far.a2,
    thigh: leg,
    shin: leg,
    foot: ang(ankle.x, ankle.y, ankle.x - 10, GROUND),
    thigh2: leg + 2,
    shin2: leg + 1,
    foot2: ang(ankle.x + 6, ankle.y, ankle.x - 4, GROUND),
    ringRoll: (1 - depth) * 28,
  })
}

export const PULL_BAR = { x1: 70, x2: 400, y: 40, gripX: 230, gripY: 50 }

export function pullPose(height: number, style: 'chin' | 'pull'): SidePose {
  const { gripX, gripY } = PULL_BAR
  const shoulderY = 122 - height * 30
  const hipX = 206
  const hipY = shoulderY + L.torso
  const torso = 0
  const shoulder = tip(hipX, hipY, torso, L.torso)
  // Chin-ups keep the elbows in front. Pull-ups send them slightly behind. 
  const bend = style === 'chin' ? 1 : -1
  const near = ik(shoulder.x, shoulder.y, gripX, gripY, L.uarm, L.farm, bend)
  const far = ik(shoulder.x - 6, shoulder.y, gripX - 16, gripY, L.uarm, L.farm, bend)
  const thigh = 176 - height * 24
  const shin = 178 + height * 18
  return side({
    hipX,
    hipY,
    torso,
    uarm: near.a1,
    farm: near.a2,
    uarm2: far.a1,
    farm2: far.a2,
    thigh,
    shin,
    foot: 70 - height * 20,
    thigh2: thigh + 8,
    shin2: shin - 6,
    foot2: 74 - height * 16,
  })
}

export function splitPose(depth: number): SidePose {
  const front = { x: 286, y: GROUND }
  const rear = { x: 168, y: 236 }
  const hipX = 236 + depth * 10
  const hipY = 214 + depth * 46
  const torso = 6 + depth * 8
  const lead = ik(hipX, hipY, front.x, front.y, L.thigh, L.shin, FWD)
  const back = ik(hipX, hipY, rear.x, rear.y, L.thigh, L.shin, -FWD)
  const uarm = 130 + depth * 6
  return side({
    hipX,
    hipY,
    torso,
    uarm,
    farm: uarm + 4,
    uarm2: 188,
    farm2: 192,
    thigh: lead.a1,
    shin: lead.a2,
    foot: 92,
    thigh2: back.a1,
    shin2: back.a2,
    foot2: ang(rear.x, rear.y, rear.x + 18, rear.y + 2),
  })
}

export function facePullPose(depth: number): SidePose {
  const hipX = 196
  const hipY = 250
  const torso = -16 - depth * 4
  const shoulder = tip(hipX, hipY, torso, L.torso)
  const head = tip(shoulder.x, shoulder.y, torso + TUCK, 26)
  const extended = { x: shoulder.x + 78, y: shoulder.y - 6 }
  const forehead = { x: head.x + 20, y: head.y + 2 }
  const hand = {
    x: extended.x + (forehead.x - extended.x) * depth,
    y: extended.y + (forehead.y - extended.y) * depth,
  }
  const near = ik(shoulder.x, shoulder.y, hand.x, hand.y, L.uarm, L.farm, -1)
  const far = ik(shoulder.x, shoulder.y - 3, hand.x - 8, hand.y - 8, L.uarm, L.farm, -1)
  const frontAnkle = { x: 292, y: GROUND }
  const backAnkle = { x: 210, y: GROUND }
  const lead = ik(hipX, hipY, frontAnkle.x, frontAnkle.y, L.thigh, L.shin, FWD)
  const back = ik(hipX, hipY, backAnkle.x, backAnkle.y, L.thigh, L.shin, FWD)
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
  const hipX = 196 + depth * 10
  const hipY = 248
  const torso = -32 + depth * 22
  const shoulder = tip(hipX, hipY, torso, L.torso)
  const elbowDir = 52
  const elbow = tip(shoulder.x, shoulder.y, elbowDir, L.uarm)
  const straight = tip(elbow.x, elbow.y, elbowDir - 8, L.farm)
  const flexed = tip(elbow.x, elbow.y, elbowDir + 125, L.farm)
  const wrist = {
    x: straight.x + (flexed.x - straight.x) * depth,
    y: straight.y + (flexed.y - straight.y) * depth,
  }
  const elbow2 = tip(shoulder.x, shoulder.y - 3, elbowDir + 6, L.uarm)
  const straight2 = tip(elbow2.x, elbow2.y, elbowDir - 2, L.farm)
  const flexed2 = tip(elbow2.x, elbow2.y, elbowDir + 132, L.farm)
  const wrist2 = {
    x: straight2.x + (flexed2.x - straight2.x) * depth,
    y: straight2.y + (flexed2.y - straight2.y) * depth,
  }
  const foot = { x: 300, y: GROUND }
  const foot2 = { x: 276, y: GROUND }
  const near = ik(hipX, hipY, foot.x, foot.y, L.thigh, L.shin, FWD)
  const far = ik(hipX, hipY, foot2.x, foot2.y, L.thigh, L.shin, FWD)
  return side({
    hipX,
    hipY,
    torso,
    uarm: ang(shoulder.x, shoulder.y, elbow.x, elbow.y),
    farm: ang(elbow.x, elbow.y, wrist.x, wrist.y),
    uarm2: ang(shoulder.x, shoulder.y, elbow2.x, elbow2.y),
    farm2: ang(elbow2.x, elbow2.y, wrist2.x, wrist2.y),
    thigh: near.a1,
    shin: near.a2,
    foot: 88,
    thigh2: far.a1,
    shin2: far.a2,
    foot2: 90,
  })
}

export function calfPose(height: number): SidePose {
  const toeX = 250
  const toeY = GROUND
  const hipX = 228
  const hipY = 212 - height * 18
  const ankleX = toeX - 18 + height * 8
  const ankleY = toeY - 6 - height * 16
  const stance = ik(hipX, hipY, ankleX, ankleY, L.thigh, L.shin, FWD)
  const shoulder = tip(hipX, hipY, 0, L.torso)
  const postHand = { x: 156, y: shoulder.y + 18 }
  const support = ik(shoulder.x, shoulder.y, postHand.x, postHand.y, L.uarm, L.farm, FWD)
  return side({
    hipX,
    hipY,
    torso: 0,
    uarm: support.a1,
    farm: support.a2,
    uarm2: 164,
    farm2: 170,
    thigh: stance.a1,
    shin: stance.a2,
    foot: ang(ankleX, ankleY, toeX, toeY),
    thigh2: 206 + height * 6,
    shin2: 168,
    foot2: 40,
  })
}

export function rowPose(depth: number): SidePose {
  const heel = { x: 96, y: GROUND - 2 }
  const body = 70 - depth * 6
  const hip = tip(heel.x, heel.y, body, 108)
  const shoulder = tip(hip.x, hip.y, body, L.torso)
  const ribs = tip(hip.x, hip.y, body, L.torso * 0.42)
  const extended = tip(shoulder.x, shoulder.y, body - 70, 76)
  const hand = {
    x: extended.x + (ribs.x + 6 - extended.x) * depth,
    y: extended.y + (ribs.y + 8 - extended.y) * depth,
  }
  const near = ik(shoulder.x, shoulder.y, hand.x, hand.y, L.uarm, L.farm, 1)
  const far = ik(shoulder.x, shoulder.y - 3, hand.x - 10, hand.y - 6, L.uarm, L.farm, 1)
  const thigh = ang(hip.x, hip.y, heel.x, heel.y)
  return side({
    hipX: hip.x,
    hipY: hip.y,
    torso: body,
    uarm: near.a1,
    farm: near.a2,
    uarm2: far.a1,
    farm2: far.a2,
    thigh,
    shin: thigh,
    foot: -16,
    thigh2: thigh + 3,
    shin2: thigh + 3,
    foot2: -12,
  })
}

export function rdlPose(depth: number): SidePose {
  const ankle = { x: 268, y: GROUND }
  const hipX = 242 - depth * 22
  const hipY = 226 + depth * 4
  const torso = depth * 70
  const stance = ik(hipX, hipY, ankle.x, ankle.y, L.thigh, L.shin, FWD)
  const back = torso + 180
  const shoulder = tip(hipX, hipY, torso, L.torso)
  const balance = ik(shoulder.x, shoulder.y, shoulder.x + 36, shoulder.y + 8 + depth * 10, L.uarm, L.farm, FWD)
  return side({
    hipX,
    hipY,
    torso,
    uarm: balance.a1,
    farm: balance.a2,
    uarm2: 150 + depth * 28,
    farm2: 160 + depth * 22,
    thigh: stance.a1,
    shin: stance.a2,
    foot: 90,
    thigh2: back - depth * 4,
    shin2: back,
    foot2: back + 70,
  })
}

export function gobletPose(depth: number): SidePose {
  const base = squatPose(depth)
  const shoulder = tip(base.hipX, base.hipY, base.torso, L.torso)
  const chest = tip(shoulder.x, shoulder.y, base.torso + 50, 24)
  const near = ik(shoulder.x, shoulder.y, chest.x + 4, chest.y + 6, L.uarm, L.farm, 1)
  const far = ik(shoulder.x, shoulder.y - 2, chest.x - 6, chest.y + 8, L.uarm, L.farm, 1)
  return {
    ...base,
    uarm: near.a1,
    farm: near.a2,
    uarm2: far.a1,
    farm2: far.a2,
  }
}

export function flyPose(depth: number): FrontPose {
  return front({
    hipX: 230,
    hipY: 236,
    shoulderY: 164,
    abdL: 42 + depth * 78,
    abdR: 42 + depth * 78,
    elbL: 24,
    elbR: 24,
    forwardL: 0.92 - depth * 0.58,
    forwardR: 0.92 - depth * 0.58,
    kneeL: 5,
    kneeR: 5,
    ringRoll: depth * 18,
  })
}

export function hangPose(lift: number): FrontPose {
  return front({
    hipX: 230,
    hipY: 226 - lift * 12,
    shoulderY: 142 - lift * 12,
    shoulderW: 40 - lift * 4,
    abdL: 176,
    abdR: 176,
    elbL: 6,
    elbR: 6,
    forwardL: 0.05,
    forwardR: 0.05,
    kneeL: 10,
    kneeR: 12,
    legOutL: 5,
    legOutR: 7,
  })
}

export function circlePose(abd: number, forward: number): FrontPose {
  return front({
    hipX: 230,
    hipY: 228,
    shoulderY: 156,
    abdL: abd,
    abdR: abd,
    elbL: 10,
    elbR: 10,
    forwardL: forward,
    forwardR: forward,
    kneeL: 3,
    kneeR: 3,
    legOutL: 8,
    legOutR: 8,
  })
}

export function erPose(height: number): SidePose {
  const hipX = 292
  const hipY = 246
  const torso = -90
  const shoulder = tip(hipX, hipY, torso, L.torso)
  const uarm = 68
  const elbow = tip(shoulder.x, shoulder.y, uarm, L.uarm)
  const farm = 88 - height * 84
  const wrist = tip(elbow.x, elbow.y, farm, L.farm)
  return side({
    hipX,
    hipY,
    torso,
    uarm: ang(shoulder.x, shoulder.y, elbow.x, elbow.y),
    farm: ang(elbow.x, elbow.y, wrist.x, wrist.y),
    uarm2: 96,
    farm2: 110,
    thigh: 86,
    shin: 92,
    foot: 80,
    thigh2: 94,
    shin2: 98,
    foot2: 84,
    handBend: -8,
  })
}

export function wristPose(curl: number): SidePose {
  const hipX = 176
  const hipY = 228
  const torso = -8
  const ankle = { x: 236, y: GROUND }
  const leg = ik(hipX, hipY, ankle.x, ankle.y, L.thigh, L.shin, FWD)
  const leg2 = ik(hipX, hipY, ankle.x - 16, ankle.y, L.thigh, L.shin, FWD)
  const shoulder = tip(hipX, hipY, torso, L.torso)
  const knee = tip(hipX, hipY, leg.a1, L.thigh)
  const arm = ik(shoulder.x, shoulder.y, knee.x + 16, knee.y - 10, L.uarm, L.farm, 1)
  return side({
    hipX,
    hipY,
    torso,
    uarm: arm.a1,
    farm: arm.a2,
    uarm2: 156,
    farm2: 168,
    thigh: leg.a1,
    shin: leg.a2,
    foot: 92,
    thigh2: leg2.a1,
    shin2: leg2.a2,
    foot2: 94,
    handBend: -30 + curl * 62,
  })
}

export const GROUND_Y = GROUND
export const HANG_BAR = { x1: 60, x2: 400, y: 56, gripY: 66 }
