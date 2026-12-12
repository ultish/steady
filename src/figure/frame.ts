import { resolveFrontJoints, resolveSideJoints, type FrontJoints, type SideJoints } from './kinematics.ts'
import { poseAtCycle } from './clips.ts'
import type { AnimPart, Pt } from './types.ts'

function sidePoints(joints: SideJoints): Pt[] {
  return [
    joints.hip,
    joints.shoulder,
    joints.head,
    joints.elbow,
    joints.wrist,
    joints.hand,
    joints.elbow2,
    joints.wrist2,
    joints.knee,
    joints.ankle,
    joints.toe,
    joints.heel,
    joints.knee2,
    joints.ankle2,
    joints.toe2,
    joints.heel2,
    joints.eye,
    joints.gazeEnd,
  ]
}

function frontPoints(joints: FrontJoints): Pt[] {
  return [
    joints.hipL,
    joints.hipR,
    joints.shoulderL,
    joints.shoulderR,
    joints.head,
    joints.elbowL,
    joints.wristL,
    joints.elbowR,
    joints.wristR,
    joints.kneeL,
    joints.ankleL,
    joints.kneeR,
    joints.ankleR,
  ]
}

function addGear(part: AnimPart, add: (p: Pt) => void) {
  for (const item of part.gear) {
    if (item.type === 'bar') {
      if (item.side) {
        add({ x: item.side.x - 24, y: item.side.y - 86 })
        add({ x: item.side.x + 48, y: item.side.y + 14 })
      } else {
        add({ x: item.x1, y: item.y - 8 })
        add({ x: item.x2, y: item.y + 92 })
      }
    } else if (item.type === 'floor') {
      add({ x: 40, y: item.y })
      add({ x: 420, y: item.y })
    } else if (item.type === 'couch') {
      add({ x: item.x, y: item.y })
      add({ x: item.x + item.w, y: item.y + item.h + 18 })
    } else if (item.type === 'rings') {
      add({ x: item.anchorNear, y: item.anchorY })
      add({ x: item.anchorFar, y: item.anchorY })
      if (item.live) {
        add({ x: item.live.x, y: item.live.y })
        add({ x: item.live.x2, y: item.live.y2 })
      }
    } else if (item.type === 'rings-front') {
      add({ x: item.left, y: item.anchorY })
      add({ x: item.right, y: item.anchorY })
    } else if (item.type === 'arc') {
      add({ x: item.x - item.r, y: item.y - item.r })
      add({ x: item.x + item.r, y: item.y + item.r })
    } else if (item.type === 'post') {
      add({ x: item.x - 8, y: item.y })
      add({ x: item.x + 8, y: item.y - item.h })
    }
  }
  if (part.plants?.near) add(part.plants.near)
  if (part.plants?.far) add(part.plants.far)
  if (part.plants?.toe) add(part.plants.toe)
  if (part.plants?.toe2) add(part.plants.toe2)
}

export function viewBoxFor(part: AnimPart): string {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  const add = (point: Pt) => {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return
    minX = Math.min(minX, point.x)
    minY = Math.min(minY, point.y)
    maxX = Math.max(maxX, point.x)
    maxY = Math.max(maxY, point.y)
  }
  for (const fraction of [0, 0.18, 0.36, 0.5, 0.68, 0.84, 1]) {
    const pose = poseAtCycle(part, fraction)
    const points =
      pose.kind === 'side'
        ? sidePoints(resolveSideJoints(pose, part.gear, part.plants, part.gaze))
        : frontPoints(resolveFrontJoints(pose, part.gear))
    for (const point of points) add(point)
  }
  addGear(part, add)
  if (!Number.isFinite(minX)) return '0 0 460 360'
  const padX = 56
  const padY = 48
  return `${minX - padX} ${minY - padY} ${Math.max(180, maxX - minX + padX * 2)} ${Math.max(180, maxY - minY + padY * 2)}`
}
