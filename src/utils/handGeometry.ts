export interface Landmark {
  x: number
  y: number
  z: number
}

export interface FingerStates {
  thumb: boolean
  index: boolean
  middle: boolean
  ring: boolean
  pinky: boolean
  thumbHalf: boolean
  indexCurved: boolean
  fingersCurved: boolean
  extendedCount: number
}

export function dist2D(a: Landmark, b: Landmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

export function dist3D(a: Landmark, b: Landmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y, (a.z - b.z) * 0.5)
}

/**
 * Hand scale = distance from wrist (0) to middle finger MCP (9).
 * Normalizes all thresholds regardless of hand distance from webcam.
 */
export function getHandScale(lm: Landmark[]): number {
  return Math.max(dist2D(lm[0], lm[9]), 0.001)
}

/**
 * Angle at joint B formed by A-B-C in degrees (0..180).
 */
export function jointAngle(a: Landmark, b: Landmark, c: Landmark): number {
  const bax = a.x - b.x
  const bay = a.y - b.y
  const bcx = c.x - b.x
  const bcy = c.y - b.y
  const dot = bax * bcx + bay * bcy
  const mag = Math.hypot(bax, bay) * Math.hypot(bcx, bcy)
  if (mag < 1e-6) return 180
  const cos = Math.max(-1, Math.min(1, dot / mag))
  return (Math.acos(cos) * 180) / Math.PI
}

export function getFingerStates(lm: Landmark[]): FingerStates {
  const scale = getHandScale(lm)
  const wrist = lm[0]

  // Thumb: compare tip (4) vs IP (3) distance from pinky MCP (17) & index MCP (5)
  const thumbAngle = jointAngle(lm[2], lm[3], lm[4])
  const thumbTipToPinky = dist2D(lm[4], lm[17]) / scale
  const thumbIpToPinky = dist2D(lm[3], lm[17]) / scale
  const thumbToIndexMcp = dist2D(lm[4], lm[5]) / scale

  const thumb =
    thumbAngle > 130 &&
    thumbTipToPinky > thumbIpToPinky * 1.04 &&
    thumbTipToPinky > 0.85 &&
    thumbToIndexMcp > 0.42

  const thumbHalf = !thumb && thumbToIndexMcp > 0.3

  // Other 4 fingers: tolerant to webcam foreshortening
  const checkFinger = (mcp: number, pip: number, dip: number, tip: number) => {
    const pipAngle = jointAngle(lm[mcp], lm[pip], lm[dip])
    const dipAngle = jointAngle(lm[pip], lm[dip], lm[tip])
    const tipDist = dist2D(lm[tip], wrist)
    const pipDist = dist2D(lm[pip], wrist)
    const mcpDist = dist2D(lm[mcp], wrist)

    const isExtended =
      (tipDist > pipDist * 1.05 && pipAngle > 132 && dipAngle > 125) ||
      (tipDist > mcpDist * 1.48 && pipAngle > 122)

    const isCurved =
      !isExtended && pipAngle > 72 && pipAngle <= 145 && tipDist > mcpDist * 0.9

    return { isExtended, isCurved }
  }

  const idx = checkFinger(5, 6, 7, 8)
  const mid = checkFinger(9, 10, 11, 12)
  const rng = checkFinger(13, 14, 15, 16)
  const pnk = checkFinger(17, 18, 19, 20)

  const extendedCount =
    (thumb ? 1 : 0) +
    (idx.isExtended ? 1 : 0) +
    (mid.isExtended ? 1 : 0) +
    (rng.isExtended ? 1 : 0) +
    (pnk.isExtended ? 1 : 0)

  const fingersCurved =
    !idx.isExtended &&
    !mid.isExtended &&
    !rng.isExtended &&
    !pnk.isExtended &&
    (idx.isCurved || mid.isCurved)

  return {
    thumb,
    index: idx.isExtended,
    middle: mid.isExtended,
    ring: rng.isExtended,
    pinky: pnk.isExtended,
    thumbHalf,
    indexCurved: idx.isCurved,
    fingersCurved,
    extendedCount,
  }
}

/**
 * Palm orientation vector from wrist(0) to middle MCP(9).
 */
export function getHandDirection(lm: Landmark[]): { dx: number; dy: number } {
  const dx = lm[9].x - lm[0].x
  const dy = lm[9].y - lm[0].y
  const len = Math.max(Math.hypot(dx, dy), 0.001)
  return { dx: dx / len, dy: dy / len }
}

/**
 * Normalized feature vector for KNN calibration (1 or 2 hands).
 */
export function extractFeatureVector(hands: Landmark[][]): number[] {
  const normalizeSingle = (lm: Landmark[]): number[] => {
    const origin = lm[0]
    const scale = getHandScale(lm)
    const vec: number[] = []
    for (let i = 0; i < 21; i++) {
      vec.push((lm[i].x - origin.x) / scale)
      vec.push((lm[i].y - origin.y) / scale)
      vec.push((lm[i].z - origin.z) / scale)
    }
    return vec
  }

  if (hands.length === 1) {
    return normalizeSingle(hands[0])
  }

  const sorted = [...hands].sort((a, b) => a[0].x - b[0].x)
  const scale = (getHandScale(sorted[0]) + getHandScale(sorted[1])) / 2
  const relX = (sorted[1][0].x - sorted[0][0].x) / scale
  const relY = (sorted[1][0].y - sorted[0][0].y) / scale

  return [...normalizeSingle(sorted[0]), ...normalizeSingle(sorted[1]), relX, relY]
}

export function featureDistance(a: number[], b: number[]): number {
  if (a.length !== b.length) return Number.POSITIVE_INFINITY
  let sum = 0
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i]
    sum += d * d
  }
  return Math.sqrt(sum / a.length)
}
