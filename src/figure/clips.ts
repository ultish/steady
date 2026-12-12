import { lerpPose, lockNeck, sideJoints } from './kinematics.ts'
import {
  CALF_POST,
  GROUND_Y,
  HANG_BAR,
  PULL_BAR,
  PUSH_GRIP,
  PUSH_GRIP_FAR,
  PUSH_TOE,
  PUSH_TOE_FAR,
  ROW_GRIP,
  ROW_GRIP_FAR,
  ROW_TOE,
  ROW_TOE_FAR,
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
import type { AnimPart, Gaze, Gear, PhaseDef, Pose, SidePose } from './types.ts'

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

function movingRings(start: SidePose, end: SidePose, anchorY: number): Gear {
  const a = sideJoints(start, 'face')
  const b = sideJoints(end, 'face')
  return {
    type: 'rings',
    anchorY,
    anchorNear: (a.wrist.x + b.wrist.x) / 2,
    anchorFar: (a.wrist2.x + b.wrist2.x) / 2,
  }
}

const pushRings: Gear = {
  type: 'rings',
  anchorY: 24,
  anchorNear: PUSH_GRIP.x,
  anchorFar: PUSH_GRIP_FAR.x,
  live: { x: PUSH_GRIP.x, y: PUSH_GRIP.y, x2: PUSH_GRIP_FAR.x, y2: PUSH_GRIP_FAR.y, bend: 1 },
}

const rowRings: Gear = {
  type: 'rings',
  anchorY: 18,
  anchorNear: ROW_GRIP.x,
  anchorFar: ROW_GRIP_FAR.x,
  live: { x: ROW_GRIP.x, y: ROW_GRIP.y, x2: ROW_GRIP_FAR.x, y2: ROW_GRIP_FAR.y, bend: -1 },
}

const hangBar: Gear = {
  type: 'bar',
  x1: HANG_BAR.x1,
  x2: HANG_BAR.x2,
  y: HANG_BAR.y,
  grip: 'over',
  live: { gripX: 230, gripY: HANG_BAR.gripY, bend: 1 },
}

function pullBar(grip: 'over' | 'under', bend: number): Gear {
  return {
    type: 'bar',
    x1: PULL_BAR.x1,
    x2: PULL_BAR.x2,
    y: PULL_BAR.y,
    grip,
    live: { gripX: PULL_BAR.gripX, gripY: PULL_BAR.gripY, bend },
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
      gear: [hangBar],
      gaze: 'front',
      sway: 6,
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
      gear: [hangBar],
      gaze: 'front',
      sway: 2,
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
      [pullBar('under', 1)],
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
      gear: [floor, movingRings(facePullPose(0), facePullPose(1), 36)],
      gaze: 'face',
      sway: 0,
      caption: 'Elbows high, hands toward the forehead. Chin does not tilt up.',
      sample: (phase, t) => facePullPose(depthOf(phase, t)),
    },
  ],
  'ring-curl': [
    tempo(
      'main',
      'Ring curl',
      (depth) => curlPose(1 - depth),
      [floor, movingRings(curlPose(0), curlPose(1), 28)],
      'level',
      'Elbows stay high. Only the elbow bends.',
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
      plants: { toe: ROW_TOE, toe2: ROW_TOE_FAR },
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
      [floor, { type: 'rings-front', anchorY: 42, left: 130, right: 330 }],
      'front',
      'Waist-height rings, a soft elbow, and a slow open.',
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
      [pullBar('over', -1)],
      'level',
      'Palms away. Stop before the chin reaches past the bar.',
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
      gear: [pullBar('over', -1)],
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
      [{ type: 'floor', y: GROUND_Y }, { type: 'pillow' }, { type: 'dumbbell', hand: 'near', size: 0.7, tag: '2 kg' }],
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
