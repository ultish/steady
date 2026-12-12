import { allPoints, lerpPose, lockNeck } from './kinematics.ts'
import type { AnimPart, Gear, Pt } from './types.ts'

function addGear(gear: Gear[], add: (p: Pt) => void) {
  for (const item of gear) {
    if (item.type === 'bar') {
      add({ x: item.x1, y: item.y - 8 })
      add({ x: item.x2, y: item.y + 8 })
    } else if (item.type === 'couch') {
      add({ x: item.x, y: item.y })
      add({ x: item.x + item.w, y: item.y + item.h + 18 })
    } else if (item.type === 'rings') {
      add({ x: item.anchorNear, y: item.anchorY })
      add({ x: item.anchorFar, y: item.anchorY })
    } else if (item.type === 'rings-front') {
      add({ x: item.left, y: item.anchorY })
      add({ x: item.right, y: item.anchorY })
    } else if (item.type === 'post') {
      add({ x: item.x - 8, y: item.y })
      add({ x: item.x + 8, y: item.y - item.h })
    }
  }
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
  part.phases.forEach((_, index) => {
    const from = part.from[index]
    const to = part.to[index]
    if (!from || !to) return
    for (const amount of [0, 0.35, 0.7, 1]) {
      const pose = lockNeck(lerpPose(from, to, amount))
      for (const point of allPoints(pose, part.gaze)) add(point)
    }
  })
  addGear(part.gear, add)
  if (part.plants?.near) add(part.plants.near)
  if (part.plants?.far) add(part.plants.far)
  if (!Number.isFinite(minX)) return '0 0 460 360'
  const padX = 52
  const padY = 46
  return `${minX - padX} ${minY - padY} ${Math.max(180, maxX - minX + padX * 2)} ${Math.max(180, maxY - minY + padY * 2)}`
}
