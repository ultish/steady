import { resolveFrontJoints, resolveSideJoints, ringHang, RING_RX, RING_RY, type FrontJoints } from './kinematics.ts'
import { L, type FrontPose, type Gear, type Plant, type Pose, type Pt, type SidePose, type ToePlant } from './types.ts'

type Props = {
  pose: Pose
  gear: Gear[]
  plants?: { near?: Plant; far?: Plant; toe?: ToePlant; toe2?: ToePlant }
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

function Ring({ grip, roll, anchor }: { grip: Pt; roll: number; anchor: Pt }) {
  const { center, top, tilt } = ringHang(grip, anchor)
  return (
    <g>
      <line x1={anchor.x} y1={anchor.y} x2={top.x} y2={top.y} stroke="var(--gear-deep)" strokeWidth={2.2} />
      <ellipse
        cx={center.x}
        cy={center.y}
        rx={RING_RX}
        ry={RING_RY}
        fill="none"
        stroke="var(--gear)"
        strokeWidth={3.3}
        transform={`rotate(${tilt + roll} ${center.x} ${center.y})`}
      />
    </g>
  )
}

function SideBarFrame({ x, y }: { x: number; y: number }) {
  const post = x + 36
  return (
    <g>
      <line x1={post} y1={y - 78} x2={post} y2={y + 4} stroke="var(--fig-far)" strokeWidth={7} strokeLinecap="round" />
      <line x1={post - 2} y1={y} x2={x + 9} y2={y} stroke="var(--gear-deep)" strokeWidth={6} strokeLinecap="round" />
      <circle cx={post} cy={y - 78} r={4} fill="var(--fig-far)" />
    </g>
  )
}

function SideBarCap({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={9} fill="var(--gear)" stroke="var(--gear-deep)" strokeWidth={2.4} />
      <circle cx={x} cy={y} r={3.2} fill="var(--gear-deep)" />
    </g>
  )
}

function swingArc(x: number, y: number, r: number, fromDeg: number, toDeg: number) {
  const polar = (deg: number) => {
    const a = (deg * Math.PI) / 180
    return { x: x + Math.sin(a) * r, y: y - Math.cos(a) * r }
  }
  const start = polar(fromDeg)
  const end = polar(toDeg)
  let delta = toDeg - fromDeg
  while (delta <= -180) delta += 360
  while (delta > 180) delta -= 360
  const large = Math.abs(delta) > 180 ? 1 : 0
  const sweep = delta > 0 ? 1 : 0
  const tipA = (toDeg * Math.PI) / 180
  const arrow = polar(toDeg)
  const back = {
    x: arrow.x - Math.sin(tipA) * 7 + Math.cos(tipA) * 4,
    y: arrow.y + Math.cos(tipA) * 7 + Math.sin(tipA) * 4,
  }
  return { d: `M ${start.x} ${start.y} A ${r} ${r} 0 ${large} ${sweep} ${end.x} ${end.y}`, arrow, back }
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
  const joints = resolveSideJoints(pose, gear, plants, gaze)
  const bar = gear.find((item) => item.type === 'bar')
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
      {bar?.type === 'bar' && bar.side ? <SideBarFrame x={bar.side.x} y={bar.side.y} /> : null}
      {rings?.type === 'rings' ? (
        <g opacity={0.9}>
          <Ring grip={joints.wrist2} roll={pose.ringRoll * 0.45} anchor={{ x: rings.anchorFar, y: rings.anchorY }} />
        </g>
      ) : null}
      {bone(joints.hip, joints.knee2, 12, 'var(--fig-far)')}
      {bone(joints.knee2, joints.ankle2, 9, 'var(--fig-far)')}
      {bone(joints.heel2, joints.toe2, 7, 'var(--fig-far)')}
      {bone(joints.shoulder, joints.elbow2, 8, 'var(--fig-far)')}
      {bone(joints.elbow2, joints.wrist2, 6.5, 'var(--fig-far)')}
      {bar?.type === 'bar' || rings?.type === 'rings' ? bone(joints.wrist2, joints.hand2, 5, 'var(--fig-far)') : null}
      {bone(joints.hip, joints.shoulder, 18, 'var(--fig)')}
      {bone(joints.shoulder, joints.head, 8, 'var(--fig)')}
      {bone(joints.hip, joints.knee, 14, 'var(--fig)')}
      {bone(joints.knee, joints.ankle, 10, 'var(--fig)')}
      {bone(joints.heel, joints.toe, 8, 'var(--fig)')}
      {bone(joints.shoulder, joints.elbow, 10, 'var(--fig)')}
      {bone(joints.elbow, joints.wrist, 7.5, 'var(--fig)')}
      <circle cx={joints.head.x} cy={joints.head.y} r={L.head} fill="var(--fig)" />
      <circle
        cx={joints.head.x - joints.face.x * 9}
        cy={joints.head.y - joints.face.y * 3}
        r={4.2}
        fill="var(--fig)"
      />
      {rings?.type === 'rings' ? (
        <Ring grip={joints.wrist} roll={pose.ringRoll} anchor={{ x: rings.anchorNear, y: rings.anchorY }} />
      ) : null}
      {bar?.type === 'bar' && bar.side ? <SideBarCap x={bar.side.x} y={bar.side.y} /> : null}
      {bone(joints.wrist, joints.hand, 6, 'var(--fig)')}
      <circle cx={joints.eye.x} cy={joints.eye.y} r={2.5} fill="var(--joint)" />
      <circle cx={joints.eye.x + joints.face.x} cy={joints.eye.y + joints.face.y} r={1.15} fill="var(--fig)" />
      <line
        x1={joints.eye.x}
        y1={joints.eye.y}
        x2={joints.gazeEnd.x}
        y2={joints.gazeEnd.y}
        stroke="var(--gaze)"
        strokeWidth={1.5}
        strokeLinecap="round"
        opacity={0.75}
      />
      {gear.map((item, index) => {
        if (item.type === 'arc') {
          const arc = swingArc(item.x, item.y, item.r, item.from, item.to)
          return (
            <g key={index} opacity={0.8}>
              <path d={arc.d} fill="none" stroke="var(--gaze)" strokeWidth={1.6} strokeLinecap="round" />
              <line x1={arc.back.x} y1={arc.back.y} x2={arc.arrow.x} y2={arc.arrow.y} stroke="var(--gaze)" strokeWidth={1.6} strokeLinecap="round" />
            </g>
          )
        }
        if (item.type === 'kettlebell') {
          const at = item.hand === 'far' ? joints.wrist2 : joints.hand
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
  const joints: FrontJoints = resolveFrontJoints(pose, gear)
  const bar = gear.find((item) => item.type === 'bar')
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
          <Ring grip={joints.wristL} roll={-pose.ringRoll} anchor={{ x: rings.left, y: rings.anchorY }} />
          <Ring grip={joints.wristR} roll={pose.ringRoll} anchor={{ x: rings.right, y: rings.anchorY }} />
        </g>
      ) : null}
      {bone(joints.hipL, joints.kneeL, 13, 'var(--fig)')}
      {bone(joints.kneeL, joints.ankleL, 9, 'var(--fig)')}
      {bone({ x: joints.ankleL.x - 5, y: joints.ankleL.y }, { x: joints.ankleL.x + 12, y: joints.ankleL.y }, 7, 'var(--fig)')}
      {bone(joints.hipR, joints.kneeR, 13, 'var(--fig)')}
      {bone(joints.kneeR, joints.ankleR, 9, 'var(--fig)')}
      {bone({ x: joints.ankleR.x - 12, y: joints.ankleR.y }, { x: joints.ankleR.x + 5, y: joints.ankleR.y }, 7, 'var(--fig)')}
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
        x1={joints.head.x - 11}
        y1={joints.head.y - 1}
        x2={joints.head.x - 7}
        y2={joints.head.y - 1}
        stroke="var(--gaze)"
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <line
        x1={joints.head.x + 7}
        y1={joints.head.y - 1}
        x2={joints.head.x + 11}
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
