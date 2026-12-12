import {
  applyFrontBar,
  applySideBar,
  frontJoints,
  ik,
  sideJoints,
  tip,
  type FrontJoints,
} from './kinematics.ts'
import { L, type FrontPose, type Gear, type Plant, type Pose, type Pt, type SidePose } from './types.ts'

type Props = {
  pose: Pose
  gear: Gear[]
  plants?: { near?: Plant; far?: Plant }
  gaze: 'face' | 'level' | 'front'
  sway: number
  seconds: number
}

function bone(a: Pt, b: Pt, width: number, color: string) {
  return (
    <line
      x1={a.x}
      y1={a.y}
      x2={b.x}
      y2={b.y}
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
    />
  )
}

function joint(p: Pt, key: string) {
  return <circle key={key} cx={p.x} cy={p.y} r={3.1} fill="var(--joint)" stroke="var(--fig)" strokeWidth={1.5} />
}

function Kettlebell({ at, size = 1, tag }: { at: Pt; size?: number; tag?: string }) {
  const r = 11 * size
  return (
    <g>
      <path
        d={`M ${at.x - r * 0.72} ${at.y + 1} q ${r * 0.72} ${-r * 1.45} ${r * 1.44} 0`}
        fill="none"
        stroke="var(--gear)"
        strokeWidth={3}
        strokeLinecap="round"
      />
      <circle cx={at.x} cy={at.y + r + 3} r={r} fill="var(--gear)" />
      <circle cx={at.x} cy={at.y + r + 3} r={r * 0.36} fill="none" stroke="var(--gear-deep)" strokeWidth={2} />
      {tag ? (
        <text
          x={at.x + r + 8}
          y={at.y + r + 6}
          fill="var(--muted)"
          fontSize="12"
          fontFamily="Outfit, sans-serif"
        >
          {tag}
        </text>
      ) : null}
    </g>
  )
}

function FrontDumbbell({ at, size = 1 }: { at: Pt; size?: number }) {
  const w = 15 * size
  const h = 11 * size
  return (
    <g>
      <line x1={at.x - w} y1={at.y} x2={at.x + w} y2={at.y} stroke="var(--gear)" strokeWidth={3} strokeLinecap="round" />
      <rect x={at.x - w - 5} y={at.y - h / 2} width={6} height={h} rx={1.5} fill="var(--gear-deep)" />
      <rect x={at.x + w - 1} y={at.y - h / 2} width={6} height={h} rx={1.5} fill="var(--gear-deep)" />
    </g>
  )
}

function SidePlate({ at, size = 1, tag }: { at: Pt; size?: number; tag?: string }) {
  const r = 8.5 * size
  return (
    <g>
      <circle cx={at.x} cy={at.y} r={r} fill="var(--gear)" />
      <circle cx={at.x} cy={at.y} r={r * 0.38} fill="var(--gear-deep)" />
      {tag ? (
        <text x={at.x + r + 6} y={at.y + 4} fill="var(--muted)" fontSize="12" fontFamily="Outfit, sans-serif">
          {tag}
        </text>
      ) : null}
    </g>
  )
}

function Ring({ at, roll, anchor }: { at: Pt; roll: number; anchor: Pt }) {
  const cx = at.x
  const cy = at.y - 7
  return (
    <g>
      <line x1={anchor.x} y1={anchor.y} x2={cx} y2={cy - 12} stroke="var(--gear-deep)" strokeWidth={2.2} />
      <ellipse
        cx={cx}
        cy={cy}
        rx={10}
        ry={14}
        fill="none"
        stroke="var(--gear)"
        strokeWidth={3.4}
        transform={`rotate(${roll} ${cx} ${cy})`}
      />
    </g>
  )
}

function plantLeg(hip: Pt, plant: Plant) {
  const solved = ik(hip.x, hip.y, plant.x, plant.y, L.thigh, L.shin, plant.bend)
  return {
    knee: solved.joint,
    ankle: solved.end,
    toe: tip(solved.end.x, solved.end.y, 90, L.foot),
    heel: tip(solved.end.x, solved.end.y, 270, 8),
  }
}

function SideBody({
  pose,
  gear,
  gaze,
  plants,
}: {
  pose: SidePose
  gear: Gear[]
  gaze: Props['gaze']
  plants?: Props['plants']
}) {
  let joints = sideJoints(pose, gaze)
  if (plants?.near) {
    const leg = plantLeg(joints.hip, plants.near)
    joints = { ...joints, knee: leg.knee, ankle: leg.ankle, toe: leg.toe, heel: leg.heel }
  }
  if (plants?.far) {
    const leg = plantLeg(joints.hip, plants.far)
    joints = { ...joints, knee2: leg.knee, ankle2: leg.ankle, toe2: leg.toe }
  }
  const bar = gear.find((item) => item.type === 'bar')
  if (bar?.type === 'bar' && bar.live) {
    joints = applySideBar(joints, bar.live.gripX, bar.live.gripY, bar.live.bend)
  }
  const floorY = gear.find((item) => item.type === 'floor')
  const rings = gear.find((item) => item.type === 'rings')
  return (
    <g>
      {floorY?.type === 'floor' ? (
        <g>
          <line x1={-40} y1={floorY.y} x2={640} y2={floorY.y} stroke="var(--floor)" strokeWidth={3} strokeLinecap="round" />
          <ellipse cx={(joints.ankle.x + joints.ankle2.x) / 2} cy={floorY.y} rx={42} ry={5} fill="var(--floor)" />
        </g>
      ) : null}
      {gear.map((item, index) => {
        if (item.type === 'couch') {
          return (
            <g key={index}>
              <rect x={item.x} y={item.y} width={item.w} height={item.h} rx={12} fill="var(--couch)" />
              <rect x={item.x + 8} y={item.y + 8} width={item.w - 16} height={16} rx={7} fill="var(--couch-top)" />
              <rect x={item.x + 12} y={item.y + item.h} width={8} height={16} rx={2} fill="var(--couch)" />
              <rect x={item.x + item.w - 20} y={item.y + item.h} width={8} height={16} rx={2} fill="var(--couch)" />
            </g>
          )
        }
        if (item.type === 'post') {
          return (
            <g key={index}>
              <line x1={item.x} y1={item.y} x2={item.x} y2={item.y - item.h} stroke="var(--fig-far)" strokeWidth={7} strokeLinecap="round" />
              <circle cx={item.x} cy={item.y - item.h} r={5} fill="var(--fig-far)" />
            </g>
          )
        }
        if (item.type === 'pillow') {
          return (
            <ellipse
              key={index}
              cx={joints.head.x - 8}
              cy={joints.head.y + 10}
              rx={26}
              ry={12}
              fill="var(--couch-top)"
            />
          )
        }
        return null
      })}
      {rings?.type === 'rings' ? (
        <g opacity={0.9}>
          <Ring at={joints.wrist2} roll={pose.ringRoll * 0.6} anchor={{ x: rings.anchorFar, y: rings.anchorY }} />
        </g>
      ) : null}
      {bone(joints.hip, joints.knee2, 12, 'var(--fig-far)')}
      {bone(joints.knee2, joints.ankle2, 9, 'var(--fig-far)')}
      {bone(joints.ankle2, joints.toe2, 7, 'var(--fig-far)')}
      {bone(joints.shoulder, joints.elbow2, 8, 'var(--fig-far)')}
      {bone(joints.elbow2, joints.wrist2, 6.5, 'var(--fig-far)')}
      {bone(joints.hip, joints.shoulder, 18, 'var(--fig)')}
      {bone(joints.shoulder, joints.head, 8, 'var(--fig)')}
      <circle cx={joints.head.x} cy={joints.head.y} r={L.head} fill="var(--fig)" />
      <circle
        cx={joints.head.x - joints.face.x * 9}
        cy={joints.head.y - joints.face.y * 3}
        r={4.2}
        fill="var(--fig)"
      />
      {bone(joints.hip, joints.knee, 14, 'var(--fig)')}
      {bone(joints.knee, joints.ankle, 10, 'var(--fig)')}
      {bone(joints.heel, joints.toe, 8, 'var(--fig)')}
      {bone(joints.shoulder, joints.elbow, 10, 'var(--fig)')}
      {bone(joints.elbow, joints.wrist, 7.5, 'var(--fig)')}
      {bone(joints.wrist, joints.hand, 6, 'var(--fig)')}
      {bar?.type === 'bar' ? (
        <g>
          <line x1={bar.x1} y1={bar.y + 4} x2={bar.x1} y2={bar.y + 86} stroke="var(--fig-far)" strokeWidth={5} strokeLinecap="round" />
          <line x1={bar.x2} y1={bar.y + 4} x2={bar.x2} y2={bar.y + 86} stroke="var(--fig-far)" strokeWidth={5} strokeLinecap="round" />
          <rect x={bar.x1} y={bar.y} width={bar.x2 - bar.x1} height={9} rx={4.5} fill="var(--gear-deep)" />
        </g>
      ) : null}
      {rings?.type === 'rings' ? (
        <Ring at={joints.wrist} roll={pose.ringRoll} anchor={{ x: rings.anchorNear, y: rings.anchorY }} />
      ) : null}
      <circle cx={joints.eye.x} cy={joints.eye.y} r={2.5} fill="var(--joint)" />
      <circle cx={joints.eye.x + joints.face.x} cy={joints.eye.y + joints.face.y} r={1.15} fill="var(--fig)" />
      <line
        x1={joints.eye.x}
        y1={joints.eye.y}
        x2={joints.gazeEnd.x}
        y2={joints.gazeEnd.y}
        stroke="var(--gaze)"
        strokeWidth={1.7}
        strokeLinecap="round"
      />
      {gear.map((item, index) => {
        if (item.type === 'kettlebell') {
          const at = item.hand === 'far' ? joints.wrist2 : item.hand === 'goblet' ? joints.chest : joints.hand
          return <Kettlebell key={index} at={at} size={item.size} tag={item.tag} />
        }
        if (item.type === 'dumbbell') {
          const at = item.hand === 'far' ? joints.hand2 : joints.hand
          return <SidePlate key={index} at={at} size={item.size} tag={item.tag} />
        }
        return null
      })}
      {[joints.shoulder, joints.elbow, joints.hip, joints.knee, joints.wrist].map((point, index) =>
        joint(point, `j${index}`),
      )}
    </g>
  )
}

function FrontBody({ pose, gear }: { pose: FrontPose; gear: Gear[] }) {
  let joints: FrontJoints = frontJoints(pose)
  const bar = gear.find((item) => item.type === 'bar')
  if (bar?.type === 'bar' && bar.live) joints = applyFrontBar(joints, bar.live.gripY, bar.live.bend)
  const floorGear = gear.find((item) => item.type === 'floor')
  const rings = gear.find((item) => item.type === 'rings-front')
  const cx = pose.hipX
  return (
    <g>
      {floorGear?.type === 'floor' ? (
        <g>
          <line x1={-40} y1={floorGear.y} x2={640} y2={floorGear.y} stroke="var(--floor)" strokeWidth={3} strokeLinecap="round" />
          <ellipse cx={cx} cy={floorGear.y} rx={48} ry={5} fill="var(--floor)" />
        </g>
      ) : null}
      {bar?.type === 'bar' ? (
        <g>
          <line x1={bar.x1} y1={bar.y + 4} x2={bar.x1} y2={bar.y + 92} stroke="var(--fig-far)" strokeWidth={5} strokeLinecap="round" />
          <line x1={bar.x2} y1={bar.y + 4} x2={bar.x2} y2={bar.y + 92} stroke="var(--fig-far)" strokeWidth={5} strokeLinecap="round" />
          <rect x={bar.x1} y={bar.y} width={bar.x2 - bar.x1} height={9} rx={4.5} fill="var(--gear-deep)" />
        </g>
      ) : null}
      {rings?.type === 'rings-front' ? (
        <g>
          <Ring at={joints.wristL} roll={-pose.ringRoll} anchor={{ x: rings.left, y: rings.anchorY }} />
          <Ring at={joints.wristR} roll={pose.ringRoll} anchor={{ x: rings.right, y: rings.anchorY }} />
        </g>
      ) : null}
      {bone(joints.hipL, joints.kneeL, 13, 'var(--fig)')}
      {bone(joints.kneeL, joints.ankleL, 9, 'var(--fig)')}
      {bone(joints.hipR, joints.kneeR, 13, 'var(--fig)')}
      {bone(joints.kneeR, joints.ankleR, 9, 'var(--fig)')}
      {bone({ x: cx, y: pose.hipY }, { x: cx, y: pose.shoulderY }, 20, 'var(--fig)')}
      {bone(joints.shoulderL, joints.shoulderR, 16, 'var(--fig)')}
      {bone({ x: cx, y: pose.shoulderY }, joints.head, 8, 'var(--fig)')}
      <circle cx={joints.head.x} cy={joints.head.y} r={L.head} fill="var(--fig)" />
      {pose.abdL > 150 ? (
        <path
          d={`M ${cx - 16} ${pose.shoulderY + 16} l ${10 - (36 - pose.shoulderW) * 0.15} 7 l ${10 - (36 - pose.shoulderW) * 0.15} -7`}
          fill="none"
          stroke="var(--joint)"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : null}
      {bone(joints.shoulderL, joints.elbowL, 9, 'var(--fig)')}
      {bone(joints.elbowL, joints.wristL, 7, 'var(--fig)')}
      {bone(joints.shoulderR, joints.elbowR, 9, 'var(--fig)')}
      {bone(joints.elbowR, joints.wristR, 7, 'var(--fig)')}
      <circle cx={joints.head.x - 5} cy={joints.head.y - 1} r={1.7} fill="var(--joint)" />
      <circle cx={joints.head.x + 5} cy={joints.head.y - 1} r={1.7} fill="var(--joint)" />
      <line
        x1={joints.head.x - 18}
        y1={joints.head.y - 1}
        x2={joints.head.x - 8}
        y2={joints.head.y - 1}
        stroke="var(--gaze)"
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <line
        x1={joints.head.x + 8}
        y1={joints.head.y - 1}
        x2={joints.head.x + 18}
        y2={joints.head.y - 1}
        stroke="var(--gaze)"
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      {gear.map((item, index) => {
        if (item.type !== 'dumbbell') return null
        if (item.hand === 'both') {
          return (
            <g key={index}>
              <FrontDumbbell at={joints.wristL} size={item.size} />
              <FrontDumbbell at={joints.wristR} size={item.size} />
              {item.tag ? (
                <text x={joints.wristR.x + 22} y={joints.wristR.y - 8} fill="var(--muted)" fontSize="12" fontFamily="Outfit, sans-serif">
                  {item.tag}
                </text>
              ) : null}
            </g>
          )
        }
        return <FrontDumbbell key={index} at={item.hand === 'far' ? joints.wristL : joints.wristR} size={item.size} />
      })}
      {[joints.shoulderL, joints.shoulderR, joints.elbowL, joints.elbowR, joints.hipL, joints.kneeL].map((point, index) =>
        joint(point, `f${index}`),
      )}
    </g>
  )
}

export function Figure({ pose, gear, plants, gaze, sway, seconds }: Props) {
  const swayX = Math.sin(seconds * 1.35) * sway
  const moved: Pose =
    pose.kind === 'side'
      ? { ...pose, hipX: pose.hipX + swayX, neck: pose.torso + 9 }
      : { ...pose, hipX: pose.hipX + swayX, neckTilt: 9 }
  return (
    <g>
      {moved.kind === 'side' ? (
        <SideBody pose={moved} gear={gear} gaze={gaze} plants={plants} />
      ) : (
        <FrontBody pose={moved} gear={gear} />
      )}
    </g>
  )
}
