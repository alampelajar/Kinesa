import type { SignSystem } from '../data/signs'

type FingerPose = 'up' | 'spread' | 'curved' | 'hook' | 'curled' | 'crossed' | 'touchThumb'
type ThumbPose =
  | 'side'
  | 'up'
  | 'across'
  | 'tucked'
  | 'curve'
  | 'touchIndex'
  | 'touchMiddle'
  | 'touchRing'
  | 'touchPinky'

interface SingleHandSpec {
  thumb: ThumbPose
  index: FingerPose
  middle: FingerPose
  ring: FingerPose
  pinky: FingerPose
  rotate?: number
  tx?: number
  ty?: number
  scale?: number
  flipX?: boolean
}

interface SignVisualSpec {
  hands: SingleHandSpec[]
  contactPoint?: { x: number; y: number }
  motion?: 'J' | 'Z'
}

const FINGER_X = {
  index: 76,
  middle: 96,
  ring: 116,
  pinky: 134,
} as const

function renderFinger(
  name: 'index' | 'middle' | 'ring' | 'pinky',
  pose: FingerPose,
  stroke: string,
  fill: string,
) {
  const bx = FINGER_X[name]
  const by = name === 'pinky' ? 114 : name === 'ring' ? 108 : name === 'middle' ? 105 : 108
  const length = name === 'middle' ? 56 : name === 'index' ? 52 : name === 'ring' ? 49 : 39
  const spreadOffset =
    name === 'index' ? -11 : name === 'middle' ? -2 : name === 'ring' ? 7 : 15

  if (pose === 'up') {
    return (
      <g key={name}>
        <line
          x1={bx}
          y1={by}
          x2={bx}
          y2={by - length}
          stroke={stroke}
          strokeWidth={13}
          strokeLinecap="round"
        />
        <line
          x1={bx}
          y1={by}
          x2={bx}
          y2={by - length}
          stroke={fill}
          strokeWidth={9}
          strokeLinecap="round"
        />
        <circle cx={bx} cy={by - length * 0.52} r={2.2} fill={stroke} opacity={0.45} />
      </g>
    )
  }

  if (pose === 'spread') {
    const tx = bx + spreadOffset
    const ty = by - length + Math.abs(spreadOffset) * 0.25
    return (
      <g key={name}>
        <line
          x1={bx}
          y1={by}
          x2={tx}
          y2={ty}
          stroke={stroke}
          strokeWidth={13}
          strokeLinecap="round"
        />
        <line
          x1={bx}
          y1={by}
          x2={tx}
          y2={ty}
          stroke={fill}
          strokeWidth={9}
          strokeLinecap="round"
        />
      </g>
    )
  }

  if (pose === 'crossed') {
    const dx = name === 'middle' ? -15 : 8
    return (
      <g key={name}>
        <path
          d={`M ${bx} ${by} Q ${bx + dx * 0.4} ${by - length * 0.5} ${bx + dx} ${by - length}`}
          fill="none"
          stroke={stroke}
          strokeWidth={13}
          strokeLinecap="round"
        />
        <path
          d={`M ${bx} ${by} Q ${bx + dx * 0.4} ${by - length * 0.5} ${bx + dx} ${by - length}`}
          fill="none"
          stroke={fill}
          strokeWidth={9}
          strokeLinecap="round"
        />
      </g>
    )
  }

  if (pose === 'hook') {
    return (
      <g key={name}>
        <path
          d={`M ${bx} ${by} L ${bx} ${by - 28} Q ${bx} ${by - 40} ${bx - 16} ${by - 32}`}
          fill="none"
          stroke={stroke}
          strokeWidth={13}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={`M ${bx} ${by} L ${bx} ${by - 28} Q ${bx} ${by - 40} ${bx - 16} ${by - 32}`}
          fill="none"
          stroke={fill}
          strokeWidth={9}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    )
  }

  if (pose === 'curved' || pose === 'touchThumb') {
    const tipX = pose === 'touchThumb' ? 66 : bx - 18
    const tipY = pose === 'touchThumb' ? 96 : by - 26
    const ctrlX = bx + 4
    const ctrlY = by - 44
    return (
      <g key={name}>
        <path
          d={`M ${bx} ${by} Q ${ctrlX} ${ctrlY} ${tipX} ${tipY}`}
          fill="none"
          stroke={stroke}
          strokeWidth={12.5}
          strokeLinecap="round"
        />
        <path
          d={`M ${bx} ${by} Q ${ctrlX} ${ctrlY} ${tipX} ${tipY}`}
          fill="none"
          stroke={fill}
          strokeWidth={8.5}
          strokeLinecap="round"
        />
      </g>
    )
  }

  // curled (folded knuckle on palm)
  return (
    <g key={name}>
      <rect
        x={bx - 7.5}
        y={by - 10}
        width={15}
        height={24}
        rx={7}
        fill={fill}
        stroke={stroke}
        strokeWidth={2.2}
      />
    </g>
  )
}

function renderThumb(pose: ThumbPose, stroke: string, fill: string) {
  const bx = 68
  const by = 140

  const paths: Record<ThumbPose, string> = {
    side: `M ${bx} ${by} Q 46 130 34 106`,
    up: `M ${bx} ${by} Q 54 124 58 92`,
    across: `M ${bx} ${by} Q 82 126 112 118`,
    tucked: `M ${bx} ${by} Q 78 134 96 126`,
    curve: `M ${bx} ${by} Q 48 124 54 102`,
    touchIndex: `M ${bx} ${by} Q 56 116 66 96`,
    touchMiddle: `M ${bx} ${by} Q 68 118 86 102`,
    touchRing: `M ${bx} ${by} Q 76 120 104 104`,
    touchPinky: `M ${bx} ${by} Q 84 124 122 108`,
  }

  const d = paths[pose]
  return (
    <g>
      <path d={d} fill="none" stroke={stroke} strokeWidth={13.5} strokeLinecap="round" />
      <path d={d} fill="none" stroke={fill} strokeWidth={9.5} strokeLinecap="round" />
    </g>
  )
}

function HandSVG({
  spec,
  accent,
}: {
  spec: SingleHandSpec
  accent: 'cyan' | 'pink'
}) {
  const stroke = accent === 'cyan' ? '#22d3ee' : '#f472b6'
  const fill = accent === 'cyan' ? '#0e3a4a' : '#4a1535'
  const palmFill = accent === 'cyan' ? '#134e63' : '#5e1b44'

  const tx = spec.tx ?? 0
  const ty = spec.ty ?? 0
  const rotate = spec.rotate ?? 0
  const scale = spec.scale ?? 1
  const sx = spec.flipX ? -scale : scale

  const transform = `translate(${100 + tx}, ${105 + ty}) rotate(${rotate}) scale(${sx}, ${scale}) translate(-100, -105)`

  // Render thumb behind fingers if tucked, otherwise in front
  const thumbBehind = spec.thumb === 'tucked'

  return (
    <g transform={transform}>
      {/* Wrist */}
      <rect
        x={76}
        y={152}
        width={48}
        height={24}
        rx={10}
        fill={fill}
        stroke={stroke}
        strokeWidth={2}
        opacity={0.7}
      />

      {thumbBehind && renderThumb(spec.thumb, stroke, fill)}

      {/* Palm */}
      <path
        d="M 68 112 C 66 102, 138 102, 142 114 L 138 152 C 136 164, 72 164, 68 150 Z"
        fill={palmFill}
        stroke={stroke}
        strokeWidth={2.4}
      />

      {/* Fingers */}
      {renderFinger('pinky', spec.pinky, stroke, fill)}
      {renderFinger('ring', spec.ring, stroke, fill)}
      {renderFinger('middle', spec.middle, stroke, fill)}
      {renderFinger('index', spec.index, stroke, fill)}

      {!thumbBehind && renderThumb(spec.thumb, stroke, fill)}
    </g>
  )
}

function getSignSpec(system: SignSystem, label: string): SignVisualSpec {
  // ─── SIBI (1 Hand) ────────────────────────────────────────────────
  if (system === 'SIBI') {
    const map: Record<string, SignVisualSpec> = {
      '0': { hands: [{ thumb: 'touchIndex', index: 'touchThumb', middle: 'curved', ring: 'curved', pinky: 'curved' }], contactPoint: { x: 66, y: 96 } },
      '1': { hands: [{ thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled' }] },
      '2': { hands: [{ thumb: 'across', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'curled' }] },
      '3': { hands: [{ thumb: 'side', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'curled' }] },
      '4': { hands: [{ thumb: 'across', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread' }] },
      '5': { hands: [{ thumb: 'side', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread' }] },
      '6': { hands: [{ thumb: 'touchPinky', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'curled' }], contactPoint: { x: 122, y: 108 } },
      '7': { hands: [{ thumb: 'touchRing', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'spread' }], contactPoint: { x: 104, y: 104 } },
      '8': { hands: [{ thumb: 'touchMiddle', index: 'spread', middle: 'curled', ring: 'spread', pinky: 'spread' }], contactPoint: { x: 86, y: 102 } },
      '9': { hands: [{ thumb: 'touchIndex', index: 'touchThumb', middle: 'spread', ring: 'spread', pinky: 'spread' }], contactPoint: { x: 66, y: 96 } },

      A: { hands: [{ thumb: 'up', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'curled' }] },
      B: { hands: [{ thumb: 'across', index: 'up', middle: 'up', ring: 'up', pinky: 'up' }] },
      C: { hands: [{ thumb: 'curve', index: 'curved', middle: 'curved', ring: 'curved', pinky: 'curved' }] },
      D: { hands: [{ thumb: 'touchMiddle', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled' }], contactPoint: { x: 86, y: 102 } },
      E: { hands: [{ thumb: 'across', index: 'curved', middle: 'curved', ring: 'curved', pinky: 'curved' }] },
      F: { hands: [{ thumb: 'touchIndex', index: 'touchThumb', middle: 'spread', ring: 'spread', pinky: 'spread' }], contactPoint: { x: 66, y: 96 } },
      G: { hands: [{ thumb: 'up', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', rotate: -82 }] },
      H: { hands: [{ thumb: 'across', index: 'up', middle: 'up', ring: 'curled', pinky: 'curled', rotate: -82 }] },
      I: { hands: [{ thumb: 'across', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'up' }] },
      J: { hands: [{ thumb: 'across', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'up', rotate: -18 }], motion: 'J' },
      K: { hands: [{ thumb: 'up', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'curled' }] },
      L: { hands: [{ thumb: 'side', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled' }] },
      M: { hands: [{ thumb: 'tucked', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'curled' }] },
      N: { hands: [{ thumb: 'tucked', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'curled' }] },
      O: { hands: [{ thumb: 'touchIndex', index: 'touchThumb', middle: 'touchThumb', ring: 'curved', pinky: 'curved' }], contactPoint: { x: 66, y: 96 } },
      P: { hands: [{ thumb: 'up', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'curled', rotate: 145 }] },
      Q: { hands: [{ thumb: 'side', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', rotate: 165 }] },
      R: { hands: [{ thumb: 'across', index: 'crossed', middle: 'crossed', ring: 'curled', pinky: 'curled' }] },
      S: { hands: [{ thumb: 'across', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'curled' }] },
      T: { hands: [{ thumb: 'touchIndex', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'curled' }] },
      U: { hands: [{ thumb: 'across', index: 'up', middle: 'up', ring: 'curled', pinky: 'curled' }] },
      V: { hands: [{ thumb: 'across', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'curled' }] },
      W: { hands: [{ thumb: 'across', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'curled' }] },
      X: { hands: [{ thumb: 'across', index: 'hook', middle: 'curled', ring: 'curled', pinky: 'curled' }] },
      Y: { hands: [{ thumb: 'side', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'spread' }] },
      Z: { hands: [{ thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', rotate: 18 }], motion: 'Z' },
    }
    return map[label] ?? map.A
  }

  // ─── BISINDO (1 & 2 Hands) ────────────────────────────────────────
  const bisindoMap: Record<string, SignVisualSpec> = {
    '0': { hands: [{ thumb: 'touchIndex', index: 'touchThumb', middle: 'curved', ring: 'curved', pinky: 'curved' }], contactPoint: { x: 66, y: 96 } },
    '1': { hands: [{ thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled' }] },
    '2': { hands: [{ thumb: 'across', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'curled' }] },
    '3': { hands: [{ thumb: 'across', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'curled' }] },
    '4': { hands: [{ thumb: 'across', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread' }] },
    '5': { hands: [{ thumb: 'side', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread' }] },
    '6': {
      hands: [
        { thumb: 'side', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread', tx: -42, scale: 0.72, flipX: true },
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: 42, scale: 0.72 },
      ],
    },
    '7': {
      hands: [
        { thumb: 'side', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread', tx: -42, scale: 0.72, flipX: true },
        { thumb: 'across', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'curled', tx: 42, scale: 0.72 },
      ],
    },
    '8': {
      hands: [
        { thumb: 'side', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread', tx: -42, scale: 0.72, flipX: true },
        { thumb: 'across', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'curled', tx: 42, scale: 0.72 },
      ],
    },
    '9': {
      hands: [
        { thumb: 'side', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread', tx: -42, scale: 0.72, flipX: true },
        { thumb: 'across', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread', tx: 42, scale: 0.72 },
      ],
    },

    A: {
      hands: [
        { thumb: 'side', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: -26, rotate: 24, scale: 0.76, flipX: true },
        { thumb: 'side', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: 26, rotate: -24, scale: 0.76 },
      ],
      contactPoint: { x: 100, y: 62 },
    },
    B: {
      hands: [
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: -26, scale: 0.76, flipX: true },
        { thumb: 'across', index: 'curved', middle: 'curved', ring: 'curved', pinky: 'curled', tx: 22, scale: 0.76 },
      ],
      contactPoint: { x: 96, y: 92 },
    },
    C: { hands: [{ thumb: 'curve', index: 'curved', middle: 'curved', ring: 'curved', pinky: 'curved' }] },
    D: {
      hands: [
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: -26, scale: 0.76, flipX: true },
        { thumb: 'curve', index: 'curved', middle: 'curled', ring: 'curled', pinky: 'curled', tx: 22, scale: 0.76 },
      ],
      contactPoint: { x: 96, y: 98 },
    },
    E: { hands: [{ thumb: 'across', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'curled', rotate: -86 }] },
    F: {
      hands: [
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: -24, scale: 0.76, flipX: true },
        { thumb: 'across', index: 'up', middle: 'up', ring: 'curled', pinky: 'curled', tx: 28, ty: -14, rotate: -82, scale: 0.72 },
      ],
      contactPoint: { x: 96, y: 74 },
    },
    G: {
      hands: [
        { thumb: 'across', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'curled', tx: -4, ty: 24, scale: 0.72, flipX: true },
        { thumb: 'across', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'curled', tx: 4, ty: -18, scale: 0.72 },
      ],
      contactPoint: { x: 100, y: 106 },
    },
    H: {
      hands: [
        { thumb: 'side', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: -34, scale: 0.76, flipX: true },
        { thumb: 'side', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: 34, scale: 0.76 },
      ],
      contactPoint: { x: 100, y: 106 },
    },
    I: { hands: [{ thumb: 'across', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'up' }] },
    J: { hands: [{ thumb: 'across', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'up', rotate: -18 }], motion: 'J' },
    K: {
      hands: [
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: -26, scale: 0.76, flipX: true },
        { thumb: 'across', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'curled', tx: 28, rotate: -48, scale: 0.74 },
      ],
      contactPoint: { x: 95, y: 88 },
    },
    L: { hands: [{ thumb: 'side', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled' }] },
    M: {
      hands: [
        { thumb: 'side', index: 'up', middle: 'up', ring: 'up', pinky: 'up', tx: -24, ty: 18, rotate: 68, scale: 0.72, flipX: true },
        { thumb: 'across', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'curled', tx: 16, ty: -18, rotate: 165, scale: 0.72 },
      ],
      contactPoint: { x: 96, y: 108 },
    },
    N: {
      hands: [
        { thumb: 'side', index: 'up', middle: 'up', ring: 'up', pinky: 'up', tx: -24, ty: 18, rotate: 68, scale: 0.72, flipX: true },
        { thumb: 'across', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'curled', tx: 16, ty: -18, rotate: 165, scale: 0.72 },
      ],
      contactPoint: { x: 96, y: 108 },
    },
    O: { hands: [{ thumb: 'touchIndex', index: 'touchThumb', middle: 'touchThumb', ring: 'curved', pinky: 'curved' }], contactPoint: { x: 66, y: 96 } },
    P: {
      hands: [
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: -24, scale: 0.76, flipX: true },
        { thumb: 'curve', index: 'curved', middle: 'curled', ring: 'curled', pinky: 'curled', tx: 22, ty: -18, scale: 0.72 },
      ],
      contactPoint: { x: 94, y: 74 },
    },
    Q: {
      hands: [
        { thumb: 'touchIndex', index: 'touchThumb', middle: 'curved', ring: 'curved', pinky: 'curved', tx: -22, ty: -8, scale: 0.74, flipX: true },
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: 24, ty: 16, rotate: -38, scale: 0.72 },
      ],
      contactPoint: { x: 102, y: 112 },
    },
    R: { hands: [{ thumb: 'across', index: 'crossed', middle: 'crossed', ring: 'curled', pinky: 'curled' }] },
    S: {
      hands: [
        { thumb: 'across', index: 'hook', middle: 'curled', ring: 'curled', pinky: 'curled', tx: -20, rotate: 18, scale: 0.76, flipX: true },
        { thumb: 'across', index: 'hook', middle: 'curled', ring: 'curled', pinky: 'curled', tx: 20, rotate: -18, scale: 0.76 },
      ],
      contactPoint: { x: 100, y: 84 },
    },
    T: {
      hands: [
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: -10, ty: 12, scale: 0.74, flipX: true },
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: 22, ty: -26, rotate: -88, scale: 0.74 },
      ],
      contactPoint: { x: 96, y: 70 },
    },
    U: { hands: [{ thumb: 'across', index: 'up', middle: 'up', ring: 'curled', pinky: 'curled' }] },
    V: { hands: [{ thumb: 'across', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'curled' }] },
    W: {
      hands: [
        { thumb: 'side', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'curled', tx: -28, rotate: -14, scale: 0.74, flipX: true },
        { thumb: 'side', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'curled', tx: 28, rotate: 14, scale: 0.74 },
      ],
      contactPoint: { x: 100, y: 104 },
    },
    X: {
      hands: [
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: -18, rotate: 34, scale: 0.76, flipX: true },
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: 18, rotate: -34, scale: 0.76 },
      ],
      contactPoint: { x: 100, y: 82 },
    },
    Y: {
      hands: [
        { thumb: 'across', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'curled', tx: -20, ty: -10, scale: 0.74, flipX: true },
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: 22, ty: 18, rotate: -26, scale: 0.72 },
      ],
      contactPoint: { x: 98, y: 102 },
    },
    Z: { hands: [{ thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', rotate: 18 }], motion: 'Z' },
  }

  return bisindoMap[label] ?? bisindoMap.A
}

interface SignVisualProps {
  system: SignSystem
  label: string
  className?: string
}

export function SignVisual({ system, label, className = '' }: SignVisualProps) {
  const spec = getSignSpec(system, label)

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950 ${className}`}
    >
      {/* Subtle grid background */}
      <svg
        viewBox="0 0 200 190"
        className="h-full w-full"
        role="img"
        aria-label={`Contoh gerakan ${system} untuk ${label}`}
      >
        <defs>
          <radialGradient id="contactGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
          </radialGradient>
          <marker
            id="motionArrow"
            viewBox="0 0 10 10"
            refX="6"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#c084fc" />
          </marker>
        </defs>

        {spec.hands.map((handSpec, idx) => (
          <HandSVG key={idx} spec={handSpec} accent={idx === 0 ? 'cyan' : 'pink'} />
        ))}

        {/* Contact point indicator */}
        {spec.contactPoint && (
          <g>
            <circle
              cx={spec.contactPoint.x}
              cy={spec.contactPoint.y}
              r={13}
              fill="url(#contactGlow)"
            />
            <circle
              cx={spec.contactPoint.x}
              cy={spec.contactPoint.y}
              r={4}
              fill="#fde68a"
            />
          </g>
        )}

        {/* Motion arrow for dynamic letters J & Z */}
        {spec.motion === 'J' && (
          <path
            d="M 140 58 Q 146 105 112 118"
            fill="none"
            stroke="#c084fc"
            strokeWidth={3}
            strokeDasharray="5 4"
            markerEnd="url(#motionArrow)"
          />
        )}
        {spec.motion === 'Z' && (
          <path
            d="M 55 48 L 118 48 L 62 96 L 126 96"
            fill="none"
            stroke="#c084fc"
            strokeWidth={3}
            strokeDasharray="5 4"
            markerEnd="url(#motionArrow)"
          />
        )}
      </svg>

      {/* Legend badge for 2 hands */}
      {spec.hands.length === 2 && (
        <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-center gap-3 rounded-lg bg-slate-950/80 px-2 py-0.5 text-[10px] backdrop-blur-sm">
          <span className="flex items-center gap-1 text-cyan-300">
            <span className="h-2 w-2 rounded-full bg-cyan-400" />
            Tangan 1
          </span>
          <span className="flex items-center gap-1 text-pink-300">
            <span className="h-2 w-2 rounded-full bg-pink-400" />
            Tangan 2
          </span>
        </div>
      )}
    </div>
  )
}
