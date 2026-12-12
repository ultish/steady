export type Pt = { x: number; y: number }

/** World angle in degrees. 0 points up, clockwise is positive. */
export type SidePose = {
  kind: 'side'
  hipX: number
  hipY: number
  torso: number
  neck: number
  uarm: number
  farm: number
  uarm2: number
  farm2: number
  thigh: number
  shin: number
  foot: number
  thigh2: number
  shin2: number
  foot2: number
  ringRoll: number
  handBend: number
}

export type FrontPose = {
  kind: 'front'
  hipX: number
  hipY: number
  shoulderY: number
  shoulderW: number
  neckTilt: number
  abdL: number
  abdR: number
  elbL: number
  elbR: number
  twistL: number
  twistR: number
  forwardL: number
  forwardR: number
  legOutL: number
  legOutR: number
  kneeL: number
  kneeR: number
  ringRoll: number
  handBend: number
  /** Wrist targets for moves whose hands travel, such as the ring fly. */
  gripLX?: number
  gripLY?: number
  gripRX?: number
  gripRY?: number
  gripBend?: number
}

export type Pose = SidePose | FrontPose

export type Gear =
  | { type: 'floor'; y: number }
  | {
      type: 'bar'
      x1: number
      x2: number
      y: number
      grip?: 'over' | 'under'
      /** Side view: the bar runs into the page, so this is the end-cap at the grip. */
      side?: { x: number; y: number }
      live?: { gripX: number; gripY: number; gripX2?: number; gripY2?: number; bend: number }
    }
  | {
      type: 'rings'
      anchorY: number
      anchorNear: number
      anchorFar: number
      /** Fixed grips. Arms are re-solved every frame so the hands stay on the rings. */
      live?: { x: number; y: number; x2: number; y2: number; bend: number }
    }
  | { type: 'rings-front'; anchorY: number; left: number; right: number }
  | { type: 'kettlebell'; hand: 'near' | 'far' | 'goblet'; size?: number; tag?: string }
  | { type: 'dumbbell'; hand: 'near' | 'far' | 'both'; size?: number; tag?: string }
  | { type: 'couch'; x: number; y: number; w: number; h: number }
  | { type: 'post'; x: number; y: number; h: number }
  | { type: 'pillow' }
  | { type: 'arc'; x: number; y: number; r: number; from: number; to: number }

export type PhaseDef = {
  key: string
  label: string
  seconds: number
  hint: string
}

export type Gaze = 'face' | 'level' | 'front'

export type Plant = { x: number; y: number; bend: number; foot?: number }

export type ToePlant = { x: number; y: number }

export type AnimPart = {
  id: string
  label: string
  phases: PhaseDef[]
  from: Pose[]
  to: Pose[]
  gear: Gear[]
  plants?: { near?: Plant; far?: Plant; toe?: ToePlant; toe2?: ToePlant }
  gaze: Gaze
  sway: number
  caption: string
  /** Exact pose for this phase. Used instead of blending the endpoint poses. */
  sample?: (phase: number, t: number) => Pose
}

export const L = {
  torso: 70,
  neck: 13,
  head: 14,
  uarm: 42,
  farm: 38,
  thigh: 54,
  shin: 52,
  foot: 22,
}

/** Gentle chin tuck added to the torso angle. The figure never looks up past this. */
export const TUCK = 9
