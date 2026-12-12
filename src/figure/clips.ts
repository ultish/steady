import { lerpPose, lockNeck } from './kinematics.ts'
import {
  BAR,
  BAR_GRIP,
  BAR_GRIP_FAR,
  CALF_POST,
  CURL_ANCHOR,
  CURL_ANCHOR_FAR,
  CURL_GRIP,
  CURL_GRIP_FAR,
  ER_ELBOW,
  FLY_ANCHOR_L,
  FLY_ANCHOR_R,
  FP_ANCHOR,
  FP_ANCHOR_FAR,
  FP_GRIP,
  FP_GRIP_FAR,
  GROUND_Y,
  PUSH_ANCHOR,
  PUSH_ANCHOR_FAR,
  PUSH_GRIP,
  PUSH_GRIP_FAR,
  PUSH_TOE,
  PUSH_TOE_FAR,
  ROW_ANCHOR,
  ROW_ANCHOR_FAR,
  ROW_GRIP,
  ROW_GRIP_FAR,
  SEAT,
  SPLIT_COUCH,
  calfPose,
  circlePose,
  curlPose,
  erPose,
  facePullPose,
  flyPose,
  gobletPose,
  hangPose,
  hingePose,
  pullPose,
  pushupPose,
  rdlPose,
  rowPose,
  splitPose,
  squatPose,
  wristPose,
} from './poses.ts'
import type { AnimPart, Gaze, Gear, PhaseDef, Pose } from './types.ts'

const LOWER: PhaseDef = { key: 'lower', label: 'Lower', seconds: 3, hint: '3s' }
const PAUSE: PhaseDef = { key: 'pause', label: 'Pause', seconds: 1, hint: '1s' }
const LIFT: PhaseDef = { key: 'lift', label: 'Lift', seconds: 1, hint: '' }

const floor = { type: 'floor', y: GROUND_Y } as const

function depthOf(phase: number, t: number) {
  return phase === 0 ? t : phase === 1 ? 1 : 1 - t
}

function tempo(
  id: string,
  label: string,
  at: (depth: number) => Pose,
  gear: Gear[],
  gaze: Gaze,
  caption: string,
  plants?: AnimPart['plants'],
): AnimPart {
  return {
    id,
    label,
    phases: [LOWER, PAUSE, LIFT],
    from: [at(0), at(1), at(1)],
    to: [at(1), at(1), at(0)],
    gear,
    plants,
    gaze,
    sway: 0,
    caption,
    sample: (phase, t) => at(depthOf(phase, t)),
  }
}

const pushRings: Gear = {
  type: 'rings',
  anchorY: PUSH_ANCHOR.y,
  anchorNear: PUSH_ANCHOR.x,
  anchorFar: PUSH_ANCHOR_FAR.x,
  live: { x: PUSH_GRIP.x, y: PUSH_GRIP.y, x2: PUSH_GRIP_FAR.x, y2: PUSH_GRIP_FAR.y, bend: 1 },
}

const rowRings: Gear = {
  type: 'rings',
  anchorY: ROW_ANCHOR.y,
  anchorNear: ROW_ANCHOR.x,
  anchorFar: ROW_ANCHOR_FAR.x,
  live: { x: ROW_GRIP.x, y: ROW_GRIP.y, x2: ROW_GRIP_FAR.x, y2: ROW_GRIP_FAR.y, bend: 1 },
}

const curlRings: Gear = {
  type: 'rings',
  anchorY: CURL_ANCHOR.y,
  anchorNear: CURL_ANCHOR.x,
  anchorFar: CURL_ANCHOR_FAR.x,
  live: { x: CURL_GRIP.x, y: CURL_GRIP.y, x2: CURL_GRIP_FAR.x, y2: CURL_GRIP_FAR.y, bend: 1 },
}

const faceRings: Gear = {
  type: 'rings',
  anchorY: FP_ANCHOR.y,
  anchorNear: FP_ANCHOR.x,
  anchorFar: FP_ANCHOR_FAR.x,
  live: { x: FP_GRIP.x, y: FP_GRIP.y, x2: FP_GRIP_FAR.x, y2: FP_GRIP_FAR.y, bend: -1 },
}

function sideBar(grip: 'over' | 'under', bend: number): Gear {
  return {
    type: 'bar',
    x1: BAR.x - 28,
    x2: BAR.x + 34,
    y: BAR.y,
    grip,
    side: { x: BAR.x, y: BAR.y },
    live: {
      gripX: BAR_GRIP.x,
      gripY: BAR_GRIP.y,
      gripX2: BAR_GRIP_FAR.x,
      gripY2: BAR_GRIP_FAR.y,
      bend,
    },
  }
}

const CLIPS: Record<string, AnimPart[]> = {
  'dead-hang': [
    {
      id: 'main',
      label: 'Dead hang',
      phases: [
        { key: 'settle', label: 'Settle', seconds: 1, hint: '' },
        { key: 'hang', label: 'Hang', seconds: 3, hint: '3s' },
        { key: 'breathe', label: 'Breathe', seconds: 1, hint: '' },
      ],
      from: [hangPose(0.35), hangPose(0), hangPose(0)],
      to: [hangPose(0), hangPose(0), hangPose(0)],
      gear: [floor, sideBar('over', 1)],
      gaze: 'level',
      sway: 4,
      caption: 'Gaze stays level. Shoulders relax away from the ears.',
      sample: (phase, t) => hangPose(phase === 0 ? 0.35 * (1 - t) : 0),
    },
  ],
  'scap-circles': [
    {
      id: 'scap',
      label: 'Scapular pulls',
      phases: [
        { key: 'hang', label: 'Hang', seconds: 1.2, hint: '' },
        { key: 'squeeze', label: 'Squeeze', seconds: 1.6, hint: '' },
        { key: 'release', label: 'Release', seconds: 1.6, hint: '' },
      ],
      from: [hangPose(0), hangPose(0), hangPose(1)],
      to: [hangPose(0), hangPose(1), hangPose(0)],
      gear: [floor, sideBar('over', 1)],
      gaze: 'level',
      sway: 1,
      caption: 'Elbows stay straight. The body rises as the shoulder blades drop.',
      sample: (phase, t) => hangPose(phase === 0 ? 0 : phase === 1 ? t : 1 - t),
    },
    {
      id: 'circles',
      label: 'Shoulder circles',
      phases: [
        { key: 'raise', label: 'Raise', seconds: 2, hint: '' },
        { key: 'pause', label: 'Pause', seconds: 1, hint: '1s' },
        { key: 'lower', label: 'Lower', seconds: 2, hint: '' },
      ],
      from: [circlePose(16), circlePose(180), circlePose(180)],
      to: [circlePose(180), circlePose(180), circlePose(380)],
      gear: [floor, { type: 'dumbbell', hand: 'both', size: 0.72, tag: '2 kg' }],
      gaze: 'front',
      sway: 0,
      caption: 'Arms circle. The head does not tip back to follow them.',
      sample: (phase, t) => {
        const abd = phase === 0 ? 16 + 164 * t : phase === 1 ? 180 : 180 + 200 * t
        return circlePose(abd)
      },
    },
  ],
  'squat-hinge': [
    tempo('squat', 'Squats', squatPose, [floor], 'face', 'Heels stay down. Chest and chin travel together.'),
    tempo(
      'hinge',
      'Hip hinges',
      hingePose,
      [floor],
      'face',
      'Hips go back. Gaze follows the chest toward the floor, not up.',
    ),
  ],
  'ring-pushup': [
    tempo(
      'main',
      'Ring push-up',
      pushupPose,
      [floor, pushRings],
      'face',
      'Lower between the rings, then turn them slightly out at the top.',
      { toe: PUSH_TOE, toe2: PUSH_TOE_FAR },
    ),
  ],
  'chin-up': [
    tempo(
      'main',
      'Chin-up',
      (depth) => pullPose(1 - depth, 'chin'),
      [floor, sideBar('under', 1)],
      'level',
      'Palms face you. Stop with the head still under the bar.',
    ),
  ],
  'split-squat': [
    tempo(
      'main',
      'Split squat',
      splitPose,
      [floor, { type: 'couch', ...SPLIT_COUCH }, { type: 'kettlebell', hand: 'near', size: 1, tag: '12 kg' }],
      'face',
      'Back foot on the couch. The kettlebell hangs at your side.',
    ),
  ],
  'face-pull': [
    {
      id: 'main',
      label: 'Face pull',
      phases: [
        { key: 'pull', label: 'Pull', seconds: 1, hint: '' },
        { key: 'pause', label: 'Pause', seconds: 1, hint: '1s' },
        { key: 'lower', label: 'Lower', seconds: 3, hint: '3s' },
      ],
      from: [facePullPose(0), facePullPose(1), facePullPose(1)],
      to: [facePullPose(1), facePullPose(1), facePullPose(0)],
      gear: [floor, faceRings],
      gaze: 'face',
      sway: 0,
      caption: 'Elbows travel back to ear height. Hands finish beside the forehead.',
      sample: (phase, t) => facePullPose(depthOf(phase, t)),
    },
  ],
  'ring-curl': [
    tempo(
      'main',
      'Ring curl',
      (depth) => curlPose(1 - depth),
      [floor, curlRings],
      'level',
      'Elbows stay high while the body pivots up toward the rings.',
    ),
  ],
  'calf-raise': [
    tempo(
      'main',
      'Calf raise',
      (depth) => calfPose(1 - depth),
      [floor, { type: 'post', ...CALF_POST }, { type: 'kettlebell', hand: 'near', size: 0.82, tag: '8 kg' }],
      'level',
      '3 seconds down into the heel, then pause.',
    ),
  ],
  'ring-row': [
    {
      id: 'main',
      label: 'Ring row',
      phases: [
        { key: 'pull', label: 'Pull', seconds: 1, hint: '' },
        { key: 'pause', label: 'Pause', seconds: 1, hint: '1s' },
        { key: 'lower', label: 'Lower', seconds: 3, hint: '3s' },
      ],
      from: [rowPose(0), rowPose(1), rowPose(1)],
      to: [rowPose(1), rowPose(1), rowPose(0)],
      gear: [floor, rowRings],
      gaze: 'face',
      sway: 0,
      caption: 'Pause at the ribs. Neck stays with the chest — don’t look up.',
      sample: (phase, t) => rowPose(depthOf(phase, t)),
    },
  ],
  'single-rdl': [
    tempo(
      'main',
      'Single-leg RDL',
      rdlPose,
      [floor, { type: 'kettlebell', hand: 'far', size: 1, tag: '12 kg' }],
      'face',
      'Opposite hand holds the bell. Head stays in line with the spine.',
    ),
  ],
  'ring-fly': [
    tempo(
      'main',
      'Ring fly',
      flyPose,
      [floor, { type: 'rings-front', anchorY: FLY_ANCHOR_L.y, left: FLY_ANCHOR_L.x, right: FLY_ANCHOR_R.x }],
      'front',
      'Shoulder-width anchors. Arms stay long as the rings open to the sides.',
    ),
  ],
  'goblet-squat': [
    tempo(
      'main',
      'Goblet squat',
      gobletPose,
      [floor, { type: 'kettlebell', hand: 'goblet', size: 1, tag: '12 kg' }],
      'face',
      '3 seconds down, 1 second at the bottom. Chin stays tucked.',
    ),
  ],
  'pull-up': [
    tempo(
      'main',
      'Pull-up',
      (depth) => pullPose(1 - depth, 'pull'),
      [floor, sideBar('over', -1)],
      'level',
      'Palms away. Elbows travel slightly back. Stop with the head under the bar.',
    ),
    {
      id: 'negative',
      label: 'Slow negative',
      phases: [
        { key: 'step', label: 'Step up', seconds: 0.8, hint: '' },
        { key: 'lower', label: 'Lower', seconds: 5, hint: '5s' },
        { key: 'pause', label: 'Pause', seconds: 1, hint: '1s' },
      ],
      from: [pullPose(0, 'pull'), pullPose(1, 'pull'), pullPose(0, 'pull')],
      to: [pullPose(1, 'pull'), pullPose(0, 'pull'), pullPose(0, 'pull')],
      gear: [floor, sideBar('over', -1)],
      gaze: 'level',
      sway: 0,
      caption: 'Step or jump to the top, then lower for 5 controlled seconds.',
      sample: (phase, t) => pullPose(phase === 0 ? t : phase === 1 ? 1 - t : 0, 'pull'),
    },
  ],
  'cuff-wrist': [
    tempo(
      'rotate',
      'External rotation',
      (depth) => erPose(1 - depth),
      [
        { type: 'floor', y: GROUND_Y },
        { type: 'pillow' },
        { type: 'dumbbell', hand: 'near', size: 0.7, tag: '2 kg' },
        { type: 'arc', x: ER_ELBOW.x, y: ER_ELBOW.y, r: 30, from: 108, to: 4 },
      ],
      'face',
      'Elbow stays pinned. Head rests in line with the spine.',
    ),
    tempo(
      'wrist',
      'Wrist curl',
      (depth) => wristPose(1 - depth),
      [floor, { type: 'couch', ...SEAT }, { type: 'dumbbell', hand: 'near', size: 0.85, tag: '4 kg' }],
      'level',
      'Forearm stays on the thigh. Only the wrist moves, slowly down.',
    ),
  ],
}

export function partsFor(exerciseId: string): AnimPart[] {
  return CLIPS[exerciseId] ?? []
}

export function partById(exerciseId: string, partId: string): AnimPart | undefined {
  const parts = partsFor(exerciseId)
  return parts.find((part) => part.id === partId) ?? parts[0]
}

export function poseInPhase(part: AnimPart, phase: number, t: number): Pose {
  const clamped = Math.min(1, Math.max(0, t))
  const index = Math.min(part.phases.length - 1, Math.max(0, phase))
  const raw = part.sample
    ? part.sample(index, clamped)
    : lerpPose(part.from[index] ?? part.from[0]!, part.to[index] ?? part.to[0]!, clamped)
  return lockNeck(raw)
}

export function poseAtCycle(part: AnimPart, fraction: number): Pose {
  const total = part.phases.reduce((sum, phase) => sum + phase.seconds, 0) || 1
  if (fraction >= 1) return poseInPhase(part, part.phases.length - 1, 1)
  let time = Math.min(Math.max(fraction, 0), 0.9999) * total
  for (let index = 0; index < part.phases.length; index++) {
    const duration = part.phases[index]?.seconds || 1
    if (time <= duration || index === part.phases.length - 1) {
      return poseInPhase(part, index, duration === 0 ? 0 : time / duration)
    }
    time -= duration
  }
  return poseInPhase(part, 0, 0)
}

export const CLIP_IDS = Object.keys(CLIPS)
