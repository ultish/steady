import { sideJoints } from './kinematics.ts'
import {
  GROUND_Y,
  HANG_BAR,
  PULL_BAR,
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

function tempo(
  id: string,
  label: string,
  top: Pose,
  bottom: Pose,
  gear: Gear[],
  gaze: Gaze,
  caption: string,
  plants?: AnimPart['plants'],
): AnimPart {
  return {
    id,
    label,
    phases: [LOWER, PAUSE, LIFT],
    from: [top, bottom, bottom],
    to: [bottom, bottom, top],
    gear,
    plants,
    gaze,
    sway: 0,
    caption,
  }
}

const FEET = {
  near: { x: 246, y: GROUND_Y, bend: -1 },
  far: { x: 230, y: GROUND_Y, bend: -1 },
}

function ringsBetween(a: SidePose, b: SidePose, lift: number): Gear {
  const left = sideJoints(a, 'face')
  const right = sideJoints(b, 'face')
  return {
    type: 'rings',
    anchorY: Math.min(left.wrist.y, left.wrist2.y, right.wrist.y, right.wrist2.y) - lift,
    anchorNear: (left.wrist.x + right.wrist.x) / 2,
    anchorFar: (left.wrist2.x + right.wrist2.x) / 2,
  }
}

const floor = { type: 'floor', y: GROUND_Y } as const

const pushTop = pushupPose(0)
const pushBot = pushupPose(1)
const rowTop = rowPose(1)
const rowBot = rowPose(0)
const faceTop = facePullPose(1)
const faceBot = facePullPose(0)
const curlTop = curlPose(1)
const curlBot = curlPose(0)
const flyIn = flyPose(0)
const flyOut = flyPose(1)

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
      gear: [
        { type: 'bar', x1: HANG_BAR.x1, x2: HANG_BAR.x2, y: HANG_BAR.y, grip: 'over', live: { gripX: 230, gripY: HANG_BAR.gripY, bend: 1 } },
      ],
      gaze: 'front',
      sway: 7,
      caption: 'Gaze stays level. Shoulders relax away from the ears.',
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
      gear: [
        { type: 'bar', x1: HANG_BAR.x1, x2: HANG_BAR.x2, y: HANG_BAR.y, grip: 'over', live: { gripX: 230, gripY: HANG_BAR.gripY, bend: 1 } },
      ],
      gaze: 'front',
      sway: 2,
      caption: 'Elbows stay straight. The body rises as the shoulder blades drop.',
    },
    {
      id: 'circles',
      label: 'Shoulder circles',
      phases: [
        { key: 'raise', label: 'Raise', seconds: 2, hint: '' },
        { key: 'pause', label: 'Pause', seconds: 1, hint: '1s' },
        { key: 'lower', label: 'Lower', seconds: 2, hint: '' },
      ],
      from: [circlePose(18, 0.82), circlePose(180, 0.35), circlePose(180, 0.35)],
      to: [circlePose(180, 0.35), circlePose(180, 0.35), circlePose(378, 0.82)],
      gear: [floor, { type: 'dumbbell', hand: 'both', size: 0.72, tag: '2 kg' }],
      gaze: 'front',
      sway: 0,
      caption: 'Arms circle. The head does not tip back to follow them.',
    },
  ],
  'squat-hinge': [
    tempo('squat', 'Squats', squatPose(0), squatPose(1), [floor], 'face', 'Heels stay down. Chest and chin travel together.', FEET),
    tempo('hinge', 'Hip hinges', hingePose(0), hingePose(1), [floor], 'face', 'Hips go back. Gaze follows the chest toward the floor, not up.', {
      near: { x: 250, y: GROUND_Y, bend: -1 },
      far: { x: 232, y: GROUND_Y, bend: -1 },
    }),
  ],
  'ring-pushup': [
    tempo(
      'main',
      'Ring push-up',
      pushTop,
      pushBot,
      [floor, ringsBetween(pushTop, pushBot, 110)],
      'face',
      'Lower between the rings, then turn them slightly out at the top.',
    ),
  ],
  'chin-up': [
    tempo(
      'main',
      'Chin-up',
      pullPose(1, 'chin'),
      pullPose(0, 'chin'),
      [{ type: 'bar', x1: PULL_BAR.x1, x2: PULL_BAR.x2, y: PULL_BAR.y, grip: 'under' }],
      'level',
      'Palms face you. Stop with the head still under the bar.',
    ),
  ],
  'split-squat': [
    tempo(
      'main',
      'Split squat',
      splitPose(0),
      splitPose(1),
      [
        floor,
        { type: 'couch', x: 78, y: 236, w: 128, h: 82 },
        { type: 'kettlebell', hand: 'near', size: 1, tag: '12 kg' },
      ],
      'face',
      'Back foot on the couch. Eyes stay on the floor ahead.',
      {
        near: { x: 292, y: GROUND_Y, bend: -1 },
        far: { x: 160, y: 236, bend: 1 },
      },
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
      from: [faceBot, faceTop, faceTop],
      to: [faceTop, faceTop, faceBot],
      gear: [floor, ringsBetween(faceTop, faceBot, 70)],
      gaze: 'face',
      sway: 0,
      caption: 'Elbows high, hands toward the forehead. Chin does not tilt up.',
    },
  ],
  'ring-curl': [
    tempo(
      'main',
      'Ring curl',
      curlTop,
      curlBot,
      [floor, ringsBetween(curlTop, curlBot, 78)],
      'level',
      'Elbows stay high. Only the elbow bends.',
    ),
  ],
  'calf-raise': [
    tempo(
      'main',
      'Calf raise',
      calfPose(1),
      calfPose(0),
      [
        floor,
        { type: 'post', x: 150, y: GROUND_Y, h: 168 },
        { type: 'kettlebell', hand: 'far', size: 0.82, tag: '8 kg' },
      ],
      'level',
      '3 seconds down into the Achilles stretch, then pause.',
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
      from: [rowBot, rowTop, rowTop],
      to: [rowTop, rowTop, rowBot],
      gear: [floor, ringsBetween(rowTop, rowBot, 86)],
      gaze: 'face',
      sway: 0,
      caption: 'Pause at the ribs. Neck stays with the chest — don’t look up.',
    },
  ],
  'single-rdl': [
    tempo(
      'main',
      'Single-leg RDL',
      rdlPose(0),
      rdlPose(1),
      [floor, { type: 'kettlebell', hand: 'far', size: 1, tag: '12 kg' }],
      'face',
      'Opposite hand holds the bell. Head stays in line with the spine.',
      { near: { x: 268, y: GROUND_Y, bend: -1 } },
    ),
  ],
  'ring-fly': [
    tempo(
      'main',
      'Ring fly',
      flyIn,
      flyOut,
      [floor, { type: 'rings-front', anchorY: 78, left: 150, right: 310 }],
      'front',
      'Waist-height rings, a soft elbow, and a slow open.',
    ),
  ],
  'goblet-squat': [
    tempo(
      'main',
      'Goblet squat',
      gobletPose(0),
      gobletPose(1),
      [floor, { type: 'kettlebell', hand: 'goblet', size: 1, tag: '12 kg' }],
      'face',
      '3 seconds down, 1 second at the bottom. Chin stays tucked.',
      FEET,
    ),
  ],
  'pull-up': [
    tempo(
      'main',
      'Pull-up',
      pullPose(1, 'pull'),
      pullPose(0, 'pull'),
      [{ type: 'bar', x1: PULL_BAR.x1, x2: PULL_BAR.x2, y: PULL_BAR.y, grip: 'over' }],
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
      gear: [{ type: 'bar', x1: PULL_BAR.x1, x2: PULL_BAR.x2, y: PULL_BAR.y, grip: 'over' }],
      gaze: 'level',
      sway: 0,
      caption: 'Step or jump to the top, then lower for 5 controlled seconds.',
    },
  ],
  'cuff-wrist': [
    tempo(
      'rotate',
      'External rotation',
      erPose(1),
      erPose(0),
      [{ type: 'floor', y: 268 }, { type: 'pillow' }, { type: 'dumbbell', hand: 'near', size: 0.7, tag: '2 kg' }],
      'face',
      'Elbow stays pinned. Head rests in line with the spine.',
    ),
    tempo(
      'wrist',
      'Wrist curl',
      wristPose(1),
      wristPose(0),
      [
        floor,
        { type: 'couch', x: 96, y: 228, w: 150, h: 90 },
        { type: 'dumbbell', hand: 'near', size: 0.85, tag: '4 kg' },
      ],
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
