import type { SignSystem } from '../data/signs'

type FingerPose = 'up' | 'spread' | 'curved' | 'hook' | 'curled' | 'crossed' | 'touchThumb'
type ThumbPose =
  | 'side'
  | 'up'
  | 'across'
  | 'tucked'
  | 'tuckT'
  | 'tuckN'
  | 'tuckM'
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
  cue: string
}

const FINGER_X = {
  index: 75,
  middle: 95,
  ring: 115,
  pinky: 133,
} as const

interface Palette {
  palm: string
  palmBorder: string
  activeFill: string
  activeStroke: string
  curledFill: string
  curledStroke: string
  nail: string
}

const PALETTES: Record<'left' | 'right', Palette> = {
  left: {
    palm: '#ccfbf1',
    palmBorder: '#0d9488',
    activeFill: '#2dd4bf',
    activeStroke: '#0f766e',
    curledFill: '#99f6e4',
    curledStroke: '#0d9488',
    nail: '#f0fdfa',
  },
  right: {
    palm: '#ffe4e6',
    palmBorder: '#e11d48',
    activeFill: '#fb7185',
    activeStroke: '#be123c',
    curledFill: '#fecdd3',
    curledStroke: '#e11d48',
    nail: '#fff1f2',
  },
}

function renderFinger(
  name: 'index' | 'middle' | 'ring' | 'pinky',
  pose: FingerPose,
  p: Palette,
) {
  const bx = FINGER_X[name]
  const by = name === 'pinky' ? 114 : name === 'ring' ? 108 : name === 'middle' ? 105 : 108
  const length = name === 'middle' ? 58 : name === 'index' ? 54 : name === 'ring' ? 50 : 40
  const spreadOffset =
    name === 'index' ? -12 : name === 'middle' ? -2 : name === 'ring' ? 8 : 16

  if (pose === 'up') {
    const ty = by - length
    return (
      <g key={name}>
        <line
          x1={bx}
          y1={by}
          x2={bx}
          y2={ty}
          stroke={p.activeStroke}
          strokeWidth={16}
          strokeLinecap="round"
        />
        <line
          x1={bx}
          y1={by}
          x2={bx}
          y2={ty}
          stroke={p.activeFill}
          strokeWidth={11.5}
          strokeLinecap="round"
        />
        {/* Fingernail & knuckle crease */}
        <rect x={bx - 3.2} y={ty - 3.5} width={6.4} height={6} rx={3} fill={p.nail} opacity={0.9} />
        <line
          x1={bx - 4}
          y1={by - length * 0.48}
          x2={bx + 4}
          y2={by - length * 0.48}
          stroke={p.activeStroke}
          strokeWidth={1.4}
          opacity={0.45}
        />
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
          stroke={p.activeStroke}
          strokeWidth={16}
          strokeLinecap="round"
        />
        <line
          x1={bx}
          y1={by}
          x2={tx}
          y2={ty}
          stroke={p.activeFill}
          strokeWidth={11.5}
          strokeLinecap="round"
        />
        <circle cx={tx} cy={ty} r={3.2} fill={p.nail} opacity={0.9} />
      </g>
    )
  }

  if (pose === 'crossed') {
    const dx = name === 'middle' ? -16 : 9
    return (
      <g key={name}>
        <path
          d={`M ${bx} ${by} Q ${bx + dx * 0.4} ${by - length * 0.5} ${bx + dx} ${by - length}`}
          fill="none"
          stroke={p.activeStroke}
          strokeWidth={16}
          strokeLinecap="round"
        />
        <path
          d={`M ${bx} ${by} Q ${bx + dx * 0.4} ${by - length * 0.5} ${bx + dx} ${by - length}`}
          fill="none"
          stroke={p.activeFill}
          strokeWidth={11.5}
          strokeLinecap="round"
        />
      </g>
    )
  }

  if (pose === 'hook') {
    return (
      <g key={name}>
        <path
          d={`M ${bx} ${by} L ${bx} ${by - 30} Q ${bx} ${by - 43} ${bx - 18} ${by - 34}`}
          fill="none"
          stroke={p.activeStroke}
          strokeWidth={16}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={`M ${bx} ${by} L ${bx} ${by - 30} Q ${bx} ${by - 43} ${bx - 18} ${by - 34}`}
          fill="none"
          stroke={p.activeFill}
          strokeWidth={11.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    )
  }

  if (pose === 'curved' || pose === 'touchThumb') {
    const tipX = pose === 'touchThumb' ? 66 : bx - 18
    const tipY = pose === 'touchThumb' ? 96 : by - 25
    const ctrlX = bx + 5
    const ctrlY = by - 46
    return (
      <g key={name}>
        <path
          d={`M ${bx} ${by} Q ${ctrlX} ${ctrlY} ${tipX} ${tipY}`}
          fill="none"
          stroke={p.activeStroke}
          strokeWidth={15}
          strokeLinecap="round"
        />
        <path
          d={`M ${bx} ${by} Q ${ctrlX} ${ctrlY} ${tipX} ${tipY}`}
          fill="none"
          stroke={p.activeFill}
          strokeWidth={10.5}
          strokeLinecap="round"
        />
      </g>
    )
  }

  // curled (clearly folded knuckle capsule)
  return (
    <g key={name}>
      <rect
        x={bx - 8.5}
        y={by - 10}
        width={17}
        height={24}
        rx={8}
        fill={p.curledFill}
        stroke={p.curledStroke}
        strokeWidth={2.4}
      />
      <line
        x1={bx - 4.5}
        y1={by + 3}
        x2={bx + 4.5}
        y2={by + 3}
        stroke={p.curledStroke}
        strokeWidth={1.6}
        opacity={0.55}
      />
    </g>
  )
}

function renderThumb(pose: ThumbPose, p: Palette) {
  const bx = 67
  const by = 140
  const isActive = pose === 'side' || pose === 'up' || pose === 'curve' || pose.startsWith('touch')

  const paths: Record<ThumbPose, string> = {
    side: `M ${bx} ${by} Q 45 129 31 104`,
    up: `M ${bx} ${by} Q 52 122 57 90`,
    across: `M ${bx} ${by} Q 83 127 114 118`,
    tucked: `M ${bx} ${by} Q 79 135 98 126`,
    tuckT: `M ${bx} ${by} Q 74 128 85 110`,
    tuckN: `M ${bx} ${by} Q 82 132 105 112`,
    tuckM: `M ${bx} ${by} Q 90 135 124 114`,
    curve: `M ${bx} ${by} Q 47 124 53 100`,
    touchIndex: `M ${bx} ${by} Q 55 116 66 96`,
    touchMiddle: `M ${bx} ${by} Q 68 118 86 102`,
    touchRing: `M ${bx} ${by} Q 76 120 104 104`,
    touchPinky: `M ${bx} ${by} Q 84 124 122 108`,
  }

  const d = paths[pose]
  return (
    <g>
      <path
        d={d}
        fill="none"
        stroke={isActive ? p.activeStroke : p.curledStroke}
        strokeWidth={16.5}
        strokeLinecap="round"
      />
      <path
        d={d}
        fill="none"
        stroke={isActive ? p.activeFill : p.curledFill}
        strokeWidth={12}
        strokeLinecap="round"
      />
    </g>
  )
}

function renderTuckedThumbTip(pose: ThumbPose, p: Palette) {
  const tipPos =
    pose === 'tuckT'
      ? { x: 75, y: 92 }
      : pose === 'tuckN'
        ? { x: 105, y: 110 }
        : pose === 'tuckM'
          ? { x: 124, y: 113 }
          : null
  if (!tipPos) return null

  return (
    <g>
      {/* Thumb tip visibly peeking out */}
      <ellipse
        cx={tipPos.x}
        cy={tipPos.y}
        rx={7.8}
        ry={11}
        fill={p.activeFill}
        stroke={p.activeStroke}
        strokeWidth={2.5}
      />
      {/* Small fingernail on peeking thumb tip */}
      <rect
        x={tipPos.x - 3.4}
        y={tipPos.y - 7.8}
        width={6.8}
        height={6}
        rx={2.8}
        fill={p.nail}
        opacity={0.95}
      />
    </g>
  )
}

function HandSVG({ spec, side }: { spec: SingleHandSpec; side: 'left' | 'right' }) {
  const p = PALETTES[side]
  const tx = spec.tx ?? 0
  const ty = spec.ty ?? 0
  const rotate = spec.rotate ?? 0
  const scale = spec.scale ?? 1
  const sx = spec.flipX ? -scale : scale

  const transform = `translate(${100 + tx}, ${105 + ty}) rotate(${rotate}) scale(${sx}, ${scale}) translate(-100, -105)`
  const thumbBehind =
    spec.thumb === 'tucked' ||
    spec.thumb === 'tuckT' ||
    spec.thumb === 'tuckN' ||
    spec.thumb === 'tuckM'

  return (
    <g transform={transform}>
      {/* Wrist */}
      <rect
        x={76}
        y={151}
        width={48}
        height={24}
        rx={10}
        fill={p.palm}
        stroke={p.palmBorder}
        strokeWidth={2.4}
        opacity={0.85}
      />

      {thumbBehind && renderThumb(spec.thumb, p)}

      {/* Palm */}
      <path
        d="M 67 112 C 65 101, 139 101, 143 114 L 139 152 C 136 164, 71 164, 67 150 Z"
        fill={p.palm}
        stroke={p.palmBorder}
        strokeWidth={2.6}
      />
      {/* Subtle palm crease */}
      <path
        d="M 79 136 Q 103 128 128 138"
        fill="none"
        stroke={p.palmBorder}
        strokeWidth={1.6}
        opacity={0.35}
        strokeLinecap="round"
      />

      {renderFinger('pinky', spec.pinky, p)}
      {renderFinger('ring', spec.ring, p)}
      {renderFinger('middle', spec.middle, p)}
      {renderFinger('index', spec.index, p)}

      {!thumbBehind && renderThumb(spec.thumb, p)}
      {renderTuckedThumbTip(spec.thumb, p)}
    </g>
  )
}

function getSignSpec(system: SignSystem, label: string): SignVisualSpec {
  if (system === 'SIBI') {
    const map: Record<string, SignVisualSpec> = {
      '0': { hands: [{ thumb: 'touchIndex', index: 'touchThumb', middle: 'curved', ring: 'curved', pinky: 'curved' }], contactPoint: { x: 66, y: 96 }, cue: 'Semua ujung jari bertemu membentuk O' },
      '1': { hands: [{ thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled' }], cue: '1 jari telunjuk tegak' },
      '2': { hands: [{ thumb: 'across', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'curled' }], cue: 'Telunjuk + tengah terbuka (V)' },
      '3': { hands: [{ thumb: 'side', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'curled' }], cue: 'Ibu jari + telunjuk + tengah' },
      '4': { hands: [{ thumb: 'across', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread' }], cue: '4 jari terbuka, ibu jari dilipat' },
      '5': { hands: [{ thumb: 'side', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread' }], cue: 'Semua 5 jari terbuka lebar' },
      '6': { hands: [{ thumb: 'touchPinky', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'curled' }], contactPoint: { x: 122, y: 108 }, cue: 'Ibu jari sentuh kelingking' },
      '7': { hands: [{ thumb: 'touchRing', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'spread' }], contactPoint: { x: 104, y: 104 }, cue: 'Ibu jari sentuh jari manis' },
      '8': { hands: [{ thumb: 'touchMiddle', index: 'spread', middle: 'curled', ring: 'spread', pinky: 'spread' }], contactPoint: { x: 86, y: 102 }, cue: 'Ibu jari sentuh jari tengah' },
      '9': { hands: [{ thumb: 'touchIndex', index: 'touchThumb', middle: 'spread', ring: 'spread', pinky: 'spread' }], contactPoint: { x: 66, y: 96 }, cue: 'Ibu jari sentuh telunjuk' },

      A: { hands: [{ thumb: 'up', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'curled' }], cue: 'Kepal 4 jari, ibu jari tegak di samping' },
      B: { hands: [{ thumb: 'across', index: 'up', middle: 'up', ring: 'up', pinky: 'up' }], cue: '4 jari rapat tegak, ibu jari lipat ke telapak' },
      C: { hands: [{ thumb: 'curve', index: 'curved', middle: 'curved', ring: 'curved', pinky: 'curved' }], cue: 'Lengkungkan jari membentuk C' },
      D: { hands: [{ thumb: 'touchMiddle', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled' }], contactPoint: { x: 86, y: 102 }, cue: 'Telunjuk tegak, ibu jari sentuh jari tengah' },
      E: { hands: [{ thumb: 'across', index: 'curved', middle: 'curved', ring: 'curved', pinky: 'curved' }], cue: 'Tekuk 4 jari di atas ibu jari' },
      F: { hands: [{ thumb: 'touchIndex', index: 'touchThumb', middle: 'spread', ring: 'spread', pinky: 'spread' }], contactPoint: { x: 66, y: 96 }, cue: 'Ibu jari + telunjuk melingkar, 3 jari tegak' },
      G: { hands: [{ thumb: 'up', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', rotate: -82 }], cue: 'Telunjuk & ibu jari arah samping' },
      H: { hands: [{ thumb: 'across', index: 'up', middle: 'up', ring: 'curled', pinky: 'curled', rotate: -82 }], cue: 'Telunjuk & tengah rapat ke samping' },
      I: { hands: [{ thumb: 'across', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'up' }], cue: 'Hanya kelingking tegak lurus' },
      J: { hands: [{ thumb: 'across', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'up', rotate: -18 }], motion: 'J', cue: 'Kelingking tegak lalu ayun melengkung ↓' },
      K: { hands: [{ thumb: 'up', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'curled' }], cue: 'Bentuk V + ibu jari di tengah' },
      L: { hands: [{ thumb: 'side', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled' }], cue: 'Telunjuk ke atas + ibu jari ke samping' },
      M: { hands: [{ thumb: 'tuckM', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'curled' }], cue: 'Ujung ibu jari menyembul di antara jari manis & kelingking' },
      N: { hands: [{ thumb: 'tuckN', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'curled' }], cue: 'Ujung ibu jari menyembul di antara jari tengah & manis' },
      O: { hands: [{ thumb: 'touchIndex', index: 'touchThumb', middle: 'touchThumb', ring: 'curved', pinky: 'curved' }], contactPoint: { x: 66, y: 96 }, cue: 'Semua ujung jari bertemu membentuk O' },
      P: { hands: [{ thumb: 'up', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'curled', rotate: 145 }], cue: 'Pose K diarahkan menunduk ke bawah' },
      Q: { hands: [{ thumb: 'side', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', rotate: 165 }], cue: 'Telunjuk & ibu jari menunjuk bawah' },
      R: { hands: [{ thumb: 'across', index: 'crossed', middle: 'crossed', ring: 'curled', pinky: 'curled' }], cue: 'Silangkan jari tengah & telunjuk' },
      S: { hands: [{ thumb: 'across', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'curled' }], cue: 'Kepal rapat, ibu jari melintang DI DEPAN jari-jari' },
      T: { hands: [{ thumb: 'tuckT', index: 'hook', middle: 'curled', ring: 'curled', pinky: 'curled' }], cue: 'Ibu jari diselip di bawah lengkungan jari telunjuk' },
      U: { hands: [{ thumb: 'across', index: 'up', middle: 'up', ring: 'curled', pinky: 'curled' }], cue: 'Telunjuk & tengah tegak rapat' },
      V: { hands: [{ thumb: 'across', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'curled' }], cue: 'Telunjuk & tengah terbuka (V)' },
      W: { hands: [{ thumb: 'across', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'curled' }], cue: '3 jari (telunjuk-manis) terbuka' },
      X: { hands: [{ thumb: 'across', index: 'hook', middle: 'curled', ring: 'curled', pinky: 'curled' }], cue: 'Telunjuk menekuk seperti kait' },
      Y: { hands: [{ thumb: 'side', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'spread' }], cue: 'Ibu jari & kelingking terbuka' },
      Z: { hands: [{ thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', rotate: 18 }], motion: 'Z', cue: 'Telunjuk gambar pola Z di udara' },
    }
    return map[label] ?? map.A
  }

  const bisindoMap: Record<string, SignVisualSpec> = {
    '0': { hands: [{ thumb: 'touchIndex', index: 'touchThumb', middle: 'curved', ring: 'curved', pinky: 'curved' }], contactPoint: { x: 66, y: 96 }, cue: 'Bentuk lingkaran O (1 tangan)' },
    '1': { hands: [{ thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled' }], cue: 'Acungkan 1 jari telunjuk' },
    '2': { hands: [{ thumb: 'across', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'curled' }], cue: 'Acungkan 2 jari' },
    '3': { hands: [{ thumb: 'across', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'curled' }], cue: 'Acungkan 3 jari' },
    '4': { hands: [{ thumb: 'across', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread' }], cue: 'Acungkan 4 jari' },
    '5': { hands: [{ thumb: 'side', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread' }], cue: 'Buka 5 jari' },
    '6': {
      hands: [
        { thumb: 'side', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread', tx: -42, scale: 0.72, flipX: true },
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: 42, scale: 0.72 },
      ],
      cue: 'Tangan 1 buka 5 + Tangan 2 acung 1',
    },
    '7': {
      hands: [
        { thumb: 'side', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread', tx: -42, scale: 0.72, flipX: true },
        { thumb: 'across', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'curled', tx: 42, scale: 0.72 },
      ],
      cue: 'Tangan 1 buka 5 + Tangan 2 acung 2',
    },
    '8': {
      hands: [
        { thumb: 'side', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread', tx: -42, scale: 0.72, flipX: true },
        { thumb: 'across', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'curled', tx: 42, scale: 0.72 },
      ],
      cue: 'Tangan 1 buka 5 + Tangan 2 acung 3',
    },
    '9': {
      hands: [
        { thumb: 'side', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread', tx: -42, scale: 0.72, flipX: true },
        { thumb: 'across', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread', tx: 42, scale: 0.72 },
      ],
      cue: 'Tangan 1 buka 5 + Tangan 2 acung 4',
    },

    A: {
      hands: [
        { thumb: 'side', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: -26, rotate: 24, scale: 0.76, flipX: true },
        { thumb: 'side', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: 26, rotate: -24, scale: 0.76 },
      ],
      contactPoint: { x: 100, y: 62 },
      cue: '2 telunjuk bertemu di atas membentuk puncak A',
    },
    B: {
      hands: [
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: -26, scale: 0.76, flipX: true },
        { thumb: 'across', index: 'curved', middle: 'curved', ring: 'curved', pinky: 'curled', tx: 22, scale: 0.76 },
      ],
      contactPoint: { x: 96, y: 92 },
      cue: 'Telunjuk tegak + 3 jari melengkung di samping',
    },
    C: { hands: [{ thumb: 'curve', index: 'curved', middle: 'curved', ring: 'curved', pinky: 'curved' }], cue: 'Lengkungkan 1 tangan bentuk C' },
    D: {
      hands: [
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: -26, scale: 0.76, flipX: true },
        { thumb: 'curve', index: 'curved', middle: 'curled', ring: 'curled', pinky: 'curled', tx: 22, scale: 0.76 },
      ],
      contactPoint: { x: 96, y: 98 },
      cue: 'Telunjuk tegak + lengkungan C membentuk D',
    },
    E: {
      hands: [
        { thumb: 'curve', index: 'curved', middle: 'curved', ring: 'curved', pinky: 'curved', tx: -26, scale: 0.74, flipX: true },
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: 30, ty: 2, rotate: -88, scale: 0.74 },
      ],
      contactPoint: { x: 100, y: 102 },
      cue: 'Tangan kiri bentuk C + telunjuk kanan sentuh tengah C',
    },
    F: {
      hands: [
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: -24, scale: 0.76, flipX: true },
        { thumb: 'across', index: 'up', middle: 'up', ring: 'curled', pinky: 'curled', tx: 28, ty: -14, rotate: -82, scale: 0.72 },
      ],
      contactPoint: { x: 96, y: 74 },
      cue: 'Telunjuk tegak + 2 jari horizontal di atas',
    },
    G: {
      hands: [
        { thumb: 'across', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'curled', tx: -4, ty: 24, scale: 0.72, flipX: true },
        { thumb: 'across', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'curled', tx: 4, ty: -18, scale: 0.72 },
      ],
      contactPoint: { x: 100, y: 106 },
      cue: '2 kepalan tangan ditumpuk',
    },
    H: {
      hands: [
        { thumb: 'side', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: -34, scale: 0.76, flipX: true },
        { thumb: 'side', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: 34, scale: 0.76 },
      ],
      contactPoint: { x: 100, y: 106 },
      cue: '2 telunjuk sejajar, ibu jari bertemu di tengah',
    },
    I: { hands: [{ thumb: 'across', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'up' }], cue: 'Kelingking tegak lurus (1 tangan)' },
    J: { hands: [{ thumb: 'across', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'up', rotate: -18 }], motion: 'J', cue: 'Kelingking tegak lalu ayun melengkung ↓' },
    K: {
      hands: [
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: -26, scale: 0.76, flipX: true },
        { thumb: 'across', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'curled', tx: 28, rotate: -48, scale: 0.74 },
      ],
      contactPoint: { x: 95, y: 88 },
      cue: 'Telunjuk tegak + pose V menempel di tengah',
    },
    L: { hands: [{ thumb: 'side', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled' }], cue: 'Telunjuk tegak + ibu jari ke samping' },
    M: {
      hands: [
        { thumb: 'side', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread', tx: -4, ty: -8, scale: 0.82 },
        { thumb: 'across', index: 'up', middle: 'up', ring: 'up', pinky: 'curled', tx: 4, ty: 20, scale: 0.74 },
      ],
      contactPoint: { x: 100, y: 112 },
      cue: '3 jari tegak ke atas menempel di depan telapak terbuka',
    },
    N: {
      hands: [
        { thumb: 'side', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread', tx: -4, ty: -8, scale: 0.82 },
        { thumb: 'across', index: 'up', middle: 'up', ring: 'curled', pinky: 'curled', tx: 4, ty: 20, scale: 0.74 },
      ],
      contactPoint: { x: 100, y: 112 },
      cue: '2 jari tegak ke atas menempel di depan telapak terbuka',
    },
    O: { hands: [{ thumb: 'touchIndex', index: 'touchThumb', middle: 'touchThumb', ring: 'curved', pinky: 'curved' }], contactPoint: { x: 66, y: 96 }, cue: 'Ujung jari bertemu membentuk O' },
    P: {
      hands: [
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: -24, scale: 0.76, flipX: true },
        { thumb: 'curve', index: 'curved', middle: 'curled', ring: 'curled', pinky: 'curled', tx: 22, ty: -18, scale: 0.72 },
      ],
      contactPoint: { x: 94, y: 74 },
      cue: 'Telunjuk tegak + lengkungan di bagian atas',
    },
    Q: {
      hands: [
        { thumb: 'touchIndex', index: 'touchThumb', middle: 'curved', ring: 'curved', pinky: 'curved', tx: -22, ty: -8, scale: 0.74, flipX: true },
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: 24, ty: 16, rotate: -38, scale: 0.72 },
      ],
      contactPoint: { x: 102, y: 112 },
      cue: 'Lingkaran O + telunjuk sentuh bagian bawah',
    },
    R: {
      hands: [{ thumb: 'touchMiddle', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled' }],
      contactPoint: { x: 86, y: 102 },
      cue: 'Menjentikkan jari (ibu jari & jari tengah bertemu)',
    },
    S: {
      hands: [
        { thumb: 'curve', index: 'curved', middle: 'curved', ring: 'curled', pinky: 'curled', tx: -10, ty: -22, scale: 0.68, flipX: true },
        { thumb: 'curve', index: 'curved', middle: 'curved', ring: 'curled', pinky: 'curled', tx: 12, ty: 22, scale: 0.68 },
      ],
      contactPoint: { x: 100, y: 100 },
      cue: '2 lengkungan C kecil ditumpuk membentuk huruf S',
    },
    T: {
      hands: [
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: -10, ty: 12, scale: 0.74, flipX: true },
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: 22, ty: -26, rotate: -88, scale: 0.74 },
      ],
      contactPoint: { x: 96, y: 70 },
      cue: 'Telunjuk tegak + telunjuk horizontal di atas',
    },
    U: {
      hands: [{ thumb: 'side', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'spread' }],
      cue: 'Ibu jari & kelingking terbuka ke atas membentuk U',
    },
    V: { hands: [{ thumb: 'across', index: 'spread', middle: 'spread', ring: 'curled', pinky: 'curled' }], cue: 'Telunjuk & tengah terbuka (V)' },
    W: {
      hands: [
        { thumb: 'side', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'spread', tx: -34, scale: 0.72, flipX: true },
        { thumb: 'side', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'spread', tx: 34, scale: 0.72 },
      ],
      contactPoint: { x: 100, y: 106 },
      cue: '2 pose U (ibu jari + kelingking), ibu jari bertemu di tengah',
    },
    X: {
      hands: [
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: -18, rotate: 34, scale: 0.76, flipX: true },
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: 18, rotate: -34, scale: 0.76 },
      ],
      contactPoint: { x: 100, y: 82 },
      cue: 'Silangkan 2 telunjuk membentuk X',
    },
    Y: {
      hands: [
        { thumb: 'side', index: 'curled', middle: 'curled', ring: 'curled', pinky: 'spread', tx: -16, ty: -14, scale: 0.72, flipX: true },
        { thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', tx: 12, ty: 24, scale: 0.72 },
      ],
      contactPoint: { x: 96, y: 112 },
      cue: 'Tangan kiri pose U + telunjuk kanan menempel di bawahnya',
    },
    Z: { hands: [{ thumb: 'across', index: 'up', middle: 'curled', ring: 'curled', pinky: 'curled', rotate: 18 }], motion: 'Z', cue: 'Telunjuk gambar pola Z di udara' },
  }

  return bisindoMap[label] ?? bisindoMap.A
}

interface SignVisualProps {
  system: SignSystem
  label: string
  className?: string
}

const BISINDO_SHARED_SINGLE_HAND = new Set(['C', 'I', 'J', 'L', 'O', 'V'])
const BISINDO_REALISTIC_JPG = new Set(['A', 'B', 'D', 'E', 'F'])

function getRealisticHandImage(system: SignSystem, label: string): string | null {
  if (system === 'SIBI') {
    if (label === 'T') return '/signs/sibi/T.jpg'
    if (/^[A-Z]$/.test(label)) return `/signs/sibi/${label}.svg`
    if (label === '0') return '/signs/sibi/O.svg'
    if (label === '2') return '/signs/sibi/V.svg'
    if (label === '6') return '/signs/sibi/W.svg'
    if (label === '9') return '/signs/sibi/F.svg'
    return null
  }
  // BISINDO realistic hand illustrations (generated / custom local images)
  if (BISINDO_REALISTIC_JPG.has(label)) {
    return `/signs/bisindo/${label}.jpg`
  }
  // BISINDO 1-hand signs that share the exact same manual handshape (per GERKATIN poster)
  if (label === 'U') return '/signs/sibi/Y.svg'
  if (BISINDO_SHARED_SINGLE_HAND.has(label)) {
    return `/signs/sibi/${label}.svg`
  }
  if (label === '0') return '/signs/sibi/O.svg'
  if (label === '2') return '/signs/sibi/V.svg'
  return null
}

export function SignVisual({ system, label, className = '' }: SignVisualProps) {
  const spec = getSignSpec(system, label)
  const realisticImg = getRealisticHandImage(system, label)

  if (realisticImg) {
    return (
      <div
        className={`relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700/80 dark:bg-slate-900 ${className}`}
      >
        <div className="relative flex flex-1 min-h-0 items-center justify-center bg-white p-3 dark:bg-slate-100">
          <img
            src={realisticImg}
            alt={`Contoh gerakan tangan ${system} untuk ${label}`}
            className="max-h-full max-w-full object-contain select-none"
            loading="lazy"
          />
          {spec.motion && (
            <span className="absolute right-2 top-2 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
              Gerak {spec.motion}
            </span>
          )}
        </div>
        <div className="border-t border-slate-200 bg-slate-50 px-2.5 py-1.5 text-center text-xs font-medium leading-snug text-slate-700 dark:border-slate-700/70 dark:bg-slate-950/90 dark:text-slate-200">
          {spec.cue}
        </div>
      </div>
    )
  }

  return (
    <div
      className={`relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-b from-slate-50 to-slate-100/80 dark:border-slate-700/80 dark:from-slate-800/80 dark:to-slate-900 ${className}`}
    >
      <div className="relative flex-1 min-h-0">
        <svg
          viewBox="0 0 200 185"
          className="h-full w-full"
          role="img"
          aria-label={`Contoh gerakan ${system} untuk ${label}`}
        >
          <defs>
            <radialGradient id="contactGlow2" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#facc15" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#facc15" stopOpacity="0" />
            </radialGradient>
            <marker
              id="motionArrow2"
              viewBox="0 0 10 10"
              refX="6"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
            </marker>
          </defs>

          {spec.hands.map((handSpec, idx) => (
            <HandSVG key={idx} spec={handSpec} side={idx === 0 ? 'left' : 'right'} />
          ))}

          {/* Contact point indicator */}
          {spec.contactPoint && (
            <g>
              <circle
                cx={spec.contactPoint.x}
                cy={spec.contactPoint.y}
                r={14}
                fill="url(#contactGlow2)"
              />
              <circle
                cx={spec.contactPoint.x}
                cy={spec.contactPoint.y}
                r={4.5}
                fill="#fef08a"
                stroke="#ca8a04"
                strokeWidth={1.5}
              />
            </g>
          )}

          {/* Animated motion path for J & Z */}
          {spec.motion === 'J' && (
            <g>
              <path
                id="pathJ"
                d="M 142 54 Q 148 106 108 118"
                fill="none"
                stroke="#f59e0b"
                strokeWidth={3.5}
                strokeDasharray="6 4"
                markerEnd="url(#motionArrow2)"
              />
              <circle r="5" fill="#fde047">
                <animateMotion dur="1.6s" repeatCount="indefinite" path="M 142 54 Q 148 106 108 118" />
              </circle>
            </g>
          )}
          {spec.motion === 'Z' && (
            <g>
              <path
                id="pathZ"
                d="M 54 46 L 122 46 L 60 98 L 128 98"
                fill="none"
                stroke="#f59e0b"
                strokeWidth={3.5}
                strokeDasharray="6 4"
                markerEnd="url(#motionArrow2)"
              />
              <circle r="5" fill="#fde047">
                <animateMotion dur="1.8s" repeatCount="indefinite" path="M 54 46 L 122 46 L 60 98 L 128 98" />
              </circle>
            </g>
          )}
        </svg>

        {spec.hands.length === 2 && (
          <div className="absolute right-2 top-2 flex items-center gap-2 rounded-lg border border-slate-200/80 bg-white/90 px-2 py-0.5 text-[10px] font-bold shadow-xs backdrop-blur-sm dark:border-slate-700 dark:bg-slate-950/80">
            <span className="flex items-center gap-1 text-teal-700 dark:text-teal-300">
              <span className="h-2 w-2 rounded-full bg-teal-500" />
              T1
            </span>
            <span className="flex items-center gap-1 text-rose-600 dark:text-rose-300">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              T2
            </span>
          </div>
        )}
      </div>

      {/* Bottom concise visual cue */}
      <div className="border-t border-slate-200 bg-white/90 px-2.5 py-1.5 text-center text-xs font-medium leading-snug text-slate-700 dark:border-slate-700/70 dark:bg-slate-950/80 dark:text-slate-200">
        {spec.cue}
      </div>
    </div>
  )
}
