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
  indexHalf: boolean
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
 * Used to normalize all distance thresholds so detection works at any distance from camera.
 */
export function getHandScale(lm: Landmark[]): number {
  return Math.max(dist2D(lm[0], lm[9]), 0.001)
}

/**
 * Angle at joint B formed by A-B-C in degrees (0..180).
 * ~180 means straight finger, <110 means curled.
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

  // Thumb: extended if tip (4) is far from pinky MCP (17) and index MCP (5), and relatively straight
  const thumbAngle = jointAngle(lm[2], lm[3], lm[4])
  const thumbToPinkyMcp = dist2D(lm[4], lm[17]) / scale
  const thumbToIndexMcp = dist2D(lm[4], lm[5]) / scale
  const thumb = thumbAngle > 142 && thumbToPinkyMcp > 0.95 && thumbToIndexMcp > 0.52
  const thumbHalf = !thumb && thumbToIndexMcp > 0.35

  // Other 4 fingers: compare tip-to-wrist vs pip-to-wrist AND PIP joint angle
  const checkFinger = (mcp: number, pip: number, dip: number, tip: number) => {
    const pipAngle = jointAngle(lm[mcp], lm[pip], lm[dip])
    const dipAngle = jointAngle(lm[pip], lm[dip], lm[tip])
    const tipDist = dist2D(lm[tip], wrist)
    const pipDist = dist2D(lm[pip], wrist)
    const isExtended = tipDist > pipDist * 1.12 && pipAngle > 148 && dipAngle > 145
    const isHalf = !isExtended && pipAngle > 95 && pipAngle <= 152 && tipDist > pipDist * 0.92
    return { isExtended, isHalf }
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

  return {
    thumb,
    index: idx.isExtended,
    middle: mid.isExtended,
    ring: rng.isExtended,
    pinky: pnk.isExtended,
    thumbHalf,
    indexHalf: idx.isHalf,
    extendedCount,
  }
}

/**
 * Returns palm orientation vector from wrist(0) to middle MCP(9).
 * dx, dy normalized. Note: in image coords, y increases downwards.
 */
export function getHandDirection(lm: Landmark[]): { dx: number; dy: number } {
  const dx = lm[9].x - lm[0].x
  const dy = lm[9].y - lm[0].y
  const len = Math.max(Math.hypot(dx, dy), 0.001)
  return { dx: dx / len, dy: dy / len }
}

/**
 * Normalized feature vector for KNN calibration.
 * Supports 1 hand (63 floats) or 2 hands (126 floats + 2 relative offset floats).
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

  // Sort 2 hands left-to-right by wrist x for consistency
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
