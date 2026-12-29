import type { SignCategory, SignSystem } from '../data/signs'
import { matchCustomSample, type CustomSample } from './customTrainer'
import {
  dist2D,
  getFingerStates,
  getHandDirection,
  getHandScale,
  jointAngle,
  type Landmark,
} from './handGeometry'

export interface PredictionResult {
  label: string
  confidence: number
  source: 'rule' | 'custom'
}

/**
 * Rule-based classifier for SIBI (1-hand numbers 0-9 & letters A-Z).
 */
function classifySIBI(lm: Landmark[], category: SignCategory): PredictionResult | null {
  const f = getFingerStates(lm)
  const scale = getHandScale(lm)
  const dir = getHandDirection(lm)

  const dThumbIndex = dist2D(lm[4], lm[8]) / scale
  const dThumbMiddle = dist2D(lm[4], lm[12]) / scale
  const dThumbRing = dist2D(lm[4], lm[16]) / scale
  const dThumbPinky = dist2D(lm[4], lm[20]) / scale
  const dIndexMiddle = dist2D(lm[8], lm[12]) / scale
  const dThumbIndexPip = dist2D(lm[4], lm[6]) / scale
  const dThumbMiddlePip = dist2D(lm[4], lm[10]) / scale
  const dThumbRingPip = dist2D(lm[4], lm[14]) / scale
  const dThumbPinkyPip = dist2D(lm[4], lm[18]) / scale

  const isHorizontal = Math.abs(dir.dx) > Math.abs(dir.dy) * 1.05
  const isPointingDown = dir.dy > 0.35

  // ─── NUMBERS (SIBI 0-9) ───────────────────────────────────────────
  if (category === 'NUMBERS') {
    // 5: all 5 fingers open
    if (f.thumb && f.index && f.middle && f.ring && f.pinky) {
      return { label: '5', confidence: 0.95, source: 'rule' }
    }
    // 9: thumb touches index, middle+ring+pinky up
    if (!f.index && f.middle && f.ring && f.pinky && dThumbIndex < 0.62) {
      return { label: '9', confidence: 0.91, source: 'rule' }
    }
    // 8: thumb touches middle, index+ring+pinky up
    if (f.index && !f.middle && f.ring && f.pinky && dThumbMiddle < 0.65) {
      return { label: '8', confidence: 0.89, source: 'rule' }
    }
    // 7: thumb touches ring, index+middle+pinky up
    if (f.index && f.middle && !f.ring && f.pinky && dThumbRing < 0.65) {
      return { label: '7', confidence: 0.89, source: 'rule' }
    }
    // 6: thumb touches pinky, index+middle+ring up
    if (f.index && f.middle && f.ring && !f.pinky && (dThumbPinky < 0.68 || !f.thumb)) {
      return { label: '6', confidence: 0.9, source: 'rule' }
    }
    // 4: 4 fingers up, thumb folded
    if (!f.thumb && f.index && f.middle && f.ring && f.pinky) {
      return { label: '4', confidence: 0.93, source: 'rule' }
    }
    // 3: thumb + index + middle up
    if (f.thumb && f.index && f.middle && !f.ring && !f.pinky) {
      return { label: '3', confidence: 0.92, source: 'rule' }
    }
    // 2: index + middle up
    if (!f.thumb && f.index && f.middle && !f.ring && !f.pinky) {
      return { label: '2', confidence: 0.93, source: 'rule' }
    }
    // 1: index up only
    if (!f.thumb && f.index && !f.middle && !f.ring && !f.pinky) {
      return { label: '1', confidence: 0.94, source: 'rule' }
    }
    // 0: fingers curved/closed touching thumb
    if (!f.index && !f.middle && !f.ring && !f.pinky) {
      return { label: '0', confidence: 0.88, source: 'rule' }
    }
    return null
  }

  // ─── LETTERS (SIBI A-Z) ───────────────────────────────────────────
  // Downward-pointing letters: P, Q
  if (isPointingDown) {
    if (f.index && f.middle && !f.ring && !f.pinky) {
      return { label: 'P', confidence: 0.86, source: 'rule' }
    }
    if (f.index && !f.middle && !f.ring && !f.pinky) {
      return { label: 'Q', confidence: 0.86, source: 'rule' }
    }
  }

  // Horizontal letters: G, H, J (tilted pinky)
  if (isHorizontal) {
    if (f.index && f.middle && !f.ring && !f.pinky) {
      return { label: 'H', confidence: 0.88, source: 'rule' }
    }
    if (f.index && !f.middle && !f.ring && !f.pinky) {
      return { label: 'G', confidence: 0.88, source: 'rule' }
    }
    if (!f.index && !f.middle && !f.ring && f.pinky) {
      return { label: 'J', confidence: 0.82, source: 'rule' }
    }
  }

  // Y: thumb + pinky extended
  if (f.thumb && !f.index && !f.middle && !f.ring && f.pinky) {
    return { label: 'Y', confidence: 0.94, source: 'rule' }
  }

  // I: pinky only extended
  if (!f.thumb && !f.index && !f.middle && !f.ring && f.pinky) {
    return { label: 'I', confidence: 0.93, source: 'rule' }
  }

  // L: thumb + index extended
  if (f.thumb && f.index && !f.middle && !f.ring && !f.pinky) {
    return { label: 'L', confidence: 0.94, source: 'rule' }
  }

  // F: thumb touches index, middle+ring+pinky extended
  if (!f.index && f.middle && f.ring && f.pinky && dThumbIndex < 0.62) {
    return { label: 'F', confidence: 0.92, source: 'rule' }
  }

  // W: index + middle + ring extended, pinky curled
  if (f.index && f.middle && f.ring && !f.pinky) {
    return { label: 'W', confidence: 0.92, source: 'rule' }
  }

  // B (or 4 in ALL mode): 4 fingers straight up, thumb folded
  if (!f.thumb && f.index && f.middle && f.ring && f.pinky) {
    const spread =
      (dist2D(lm[8], lm[12]) + dist2D(lm[12], lm[16]) + dist2D(lm[16], lm[20])) / (3 * scale)
    if (category === 'ALL' && spread > 0.36) {
      return { label: '4', confidence: 0.89, source: 'rule' }
    }
    return { label: 'B', confidence: 0.92, source: 'rule' }
  }

  // 5 in ALL mode, or B fallback if thumb slightly out
  if (f.thumb && f.index && f.middle && f.ring && f.pinky) {
    return { label: category === 'ALL' ? '5' : 'B', confidence: 0.9, source: 'rule' }
  }

  // K, R, U, V: index + middle extended, ring + pinky curled
  if (f.index && f.middle && !f.ring && !f.pinky) {
    // K: thumb extended or touching middle finger PIP while index+middle open
    if ((f.thumb || dThumbMiddlePip < 0.48) && dIndexMiddle > 0.28) {
      return { label: 'K', confidence: 0.86, source: 'rule' }
    }
    // R: index and middle crossed
    const mcpDx = lm[5].x - lm[9].x
    const tipDx = lm[8].x - lm[12].x
    if (mcpDx * tipDx < 0 || dIndexMiddle < 0.19) {
      return { label: 'R', confidence: 0.85, source: 'rule' }
    }
    // U: index and middle straight and close together
    if (dIndexMiddle < 0.35) {
      return { label: 'U', confidence: 0.9, source: 'rule' }
    }
    // V: index and middle spread apart
    return { label: 'V', confidence: 0.93, source: 'rule' }
  }

  // D (or Z when tilted diagonally / 1 in ALL mode): index only up
  if (!f.thumb && f.index && !f.middle && !f.ring && !f.pinky) {
    const indexTilt = Math.abs(lm[8].x - lm[5].x) / scale
    if (indexTilt > 0.48 && category === 'LETTERS') {
      return { label: 'Z', confidence: 0.8, source: 'rule' }
    }
    if (dThumbMiddle < 0.56) {
      return { label: 'D', confidence: 0.91, source: 'rule' }
    }
    return { label: category === 'ALL' ? '1' : 'D', confidence: 0.88, source: 'rule' }
  }

  // X: index finger hooked (curved), others curled
  if (!f.index && f.indexCurved && !f.middle && !f.ring && !f.pinky) {
    const idxPip = jointAngle(lm[5], lm[6], lm[7])
    const idxTipHigher = lm[7].y < lm[11].y - 0.08 * scale
    if (idxTipHigher && idxPip > 55 && idxPip < 145) {
      return { label: 'X', confidence: 0.85, source: 'rule' }
    }
  }

  // Closed or curved hand: O, C, A, T, N, M, E, S
  if (!f.index && !f.middle && !f.ring && !f.pinky) {
    const indexPipAngle = jointAngle(lm[5], lm[6], lm[7])
    const middlePipAngle = jointAngle(lm[9], lm[10], lm[11])

    // O: fingertips meeting thumb in circle
    if (dThumbIndex < 0.4 && dThumbMiddle < 0.52 && indexPipAngle > 75) {
      return { label: 'O', confidence: 0.89, source: 'rule' }
    }

    // C: curved hand with visible C-opening between thumb and index
    if (
      dThumbIndex >= 0.4 &&
      dThumbIndex < 1.15 &&
      indexPipAngle > 80 &&
      middlePipAngle > 80
    ) {
      return { label: 'C', confidence: 0.87, source: 'rule' }
    }

    // A: thumb resting upright beside index finger
    const thumbBesideIndex = lm[4].y < lm[6].y + 0.06 * scale && dThumbIndexPip < 0.62
    if (thumbBesideIndex && (f.thumb || f.thumbHalf)) {
      return { label: 'A', confidence: 0.88, source: 'rule' }
    }

    // T: thumb tucked between index & middle
    if (dThumbIndexPip < 0.42 && dThumbMiddlePip < 0.42 && lm[4].y <= lm[10].y + 0.08 * scale) {
      return { label: 'T', confidence: 0.8, source: 'rule' }
    }

    // M: thumb tucked deep near pinky/ring
    if (dThumbPinkyPip < 0.44 && lm[4].y > lm[6].y) {
      return { label: 'M', confidence: 0.78, source: 'rule' }
    }

    // N: thumb tucked under index & middle (near ring PIP)
    if (dThumbRingPip < 0.44 && lm[4].y > lm[6].y) {
      return { label: 'N', confidence: 0.78, source: 'rule' }
    }

    // E: fingertips curled above folded thumb
    if (lm[4].y > lm[8].y && lm[4].y > lm[12].y) {
      return { label: 'E', confidence: 0.82, source: 'rule' }
    }

    // S: tight fist with thumb across front
    return { label: 'S', confidence: 0.84, source: 'rule' }
  }

  return null
}

/**
 * Rule-based classifier for BISINDO (supports BOTH 1-hand and 2-hand letters & numbers).
 */
function classifyBISINDO(hands: Landmark[][], category: SignCategory): PredictionResult | null {
  // ─── 2 HANDS DETECTED ─────────────────────────────────────────────
  if (hands.length === 2) {
    const [h1, h2] = [...hands].sort((a, b) => a[0].x - b[0].x)
    const f1 = getFingerStates(h1)
    const f2 = getFingerStates(h2)
    const s1 = getHandScale(h1)
    const s2 = getHandScale(h2)
    const avgScale = (s1 + s2) / 2

    const indexTipsDist = dist2D(h1[8], h2[8]) / avgScale
    const thumbTipsDist = dist2D(h1[4], h2[4]) / avgScale
    const palmsDist = dist2D(h1[9], h2[9]) / avgScale

    // Numbers 6-9 in BISINDO: 1 hand open (5 fingers) + other hand 1..4 fingers
    if (category === 'NUMBERS' || category === 'ALL') {
      const fiveHand = f1.extendedCount === 5 ? f1 : f2.extendedCount === 5 ? f2 : null
      const otherHand = fiveHand === f1 ? f2 : fiveHand === f2 ? f1 : null
      if (fiveHand && otherHand && palmsDist > 0.65) {
        const otherCount =
          (otherHand.index ? 1 : 0) +
          (otherHand.middle ? 1 : 0) +
          (otherHand.ring ? 1 : 0) +
          (otherHand.pinky ? 1 : 0)
        if (otherCount >= 1 && otherCount <= 4) {
          return { label: String(5 + otherCount), confidence: 0.93, source: 'rule' }
        }
      }
      if (category === 'NUMBERS') return null
    }

    // ─── 2-HAND BISINDO LETTERS ─────────────────────────────────────
    const onlyIndex1 = f1.index && !f1.middle && !f1.ring && !f1.pinky
    const onlyIndex2 = f2.index && !f2.middle && !f2.ring && !f2.pinky
    const twoFingers1 = f1.index && f1.middle && !f1.ring && !f1.pinky
    const twoFingers2 = f2.index && f2.middle && !f2.ring && !f2.pinky
    const threeFingers1 = f1.index && f1.middle && f1.ring && !f1.pinky
    const threeFingers2 = f2.index && f2.middle && f2.ring && !f2.pinky
    const closedOrCurved1 = !f1.index && !f1.middle && !f1.ring && !f1.pinky
    const closedOrCurved2 = !f2.index && !f2.middle && !f2.ring && !f2.pinky

    const dir1 = getHandDirection(h1)
    const dir2 = getHandDirection(h2)
    const h1Horiz = Math.abs(dir1.dx) > Math.abs(dir1.dy)
    const h2Horiz = Math.abs(dir2.dx) > Math.abs(dir2.dy)

    // A: both index fingertips meeting at top + thumbs close below
    if (onlyIndex1 && onlyIndex2 && indexTipsDist < 0.55 && thumbTipsDist < 0.8) {
      return { label: 'A', confidence: 0.91, source: 'rule' }
    }

    // H: both index fingers upright & separated, thumbs meeting in the middle
    if (onlyIndex1 && onlyIndex2 && indexTipsDist >= 0.5 && thumbTipsDist < 0.6) {
      return { label: 'H', confidence: 0.88, source: 'rule' }
    }

    // T: one index upright, other index horizontal touching its tip
    if (onlyIndex1 && onlyIndex2 && h1Horiz !== h2Horiz) {
      const tipToOther = Math.min(dist2D(h1[8], h2[7]), dist2D(h2[8], h1[7])) / avgScale
      if (tipToOther < 0.68) {
        return { label: 'T', confidence: 0.88, source: 'rule' }
      }
    }

    // X: both index fingers crossed near middle joints (PIP)
    const indexPipDist = dist2D(h1[6], h2[6]) / avgScale
    if (onlyIndex1 && onlyIndex2 && indexPipDist < 0.58) {
      return { label: 'X', confidence: 0.89, source: 'rule' }
    }

    // S: both index fingers hooked/curved interlocking
    if (f1.indexCurved && f2.indexCurved && !f1.middle && !f2.middle && indexTipsDist < 0.65) {
      return { label: 'S', confidence: 0.85, source: 'rule' }
    }

    // G: both hands closed fists stacked/touching
    if (closedOrCurved1 && closedOrCurved2 && palmsDist < 1.15) {
      return { label: 'G', confidence: 0.86, source: 'rule' }
    }

    // W: both hands showing 2-3 fingers open and thumbs/indexes meeting
    if (f1.index && f1.middle && f2.index && f2.middle && thumbTipsDist < 0.78) {
      return { label: 'W', confidence: 0.87, source: 'rule' }
    }

    // F, K, Y: one hand 2 fingers (index+middle), other hand 1 index finger
    if ((twoFingers1 && onlyIndex2) || (twoFingers2 && onlyIndex1)) {
      const vHand = twoFingers1 ? h1 : h2
      const iHand = twoFingers1 ? h2 : h1
      const vHoriz = twoFingers1 ? h1Horiz : h2Horiz

      // F: 2 fingers horizontal touching top of upright index
      if (vHoriz && dist2D(vHand[8], iHand[8]) / avgScale < 0.75) {
        return { label: 'F', confidence: 0.85, source: 'rule' }
      }
      // Y: index touching bottom/base of V-hand
      if (dist2D(iHand[8], vHand[9]) / avgScale < 0.72 && iHand[8].y > vHand[8].y) {
        return { label: 'Y', confidence: 0.85, source: 'rule' }
      }
      // K: V-hand touching side/middle of upright index
      return { label: 'K', confidence: 0.84, source: 'rule' }
    }

    // M: 3 fingers touching other open palm (4-5 fingers)
    if ((threeFingers1 && f2.extendedCount >= 4) || (threeFingers2 && f1.extendedCount >= 4)) {
      if (palmsDist < 1.25) {
        return { label: 'M', confidence: 0.86, source: 'rule' }
      }
    }

    // N: 2 fingers touching other open palm (4-5 fingers)
    if ((twoFingers1 && f2.extendedCount >= 4) || (twoFingers2 && f1.extendedCount >= 4)) {
      if (palmsDist < 1.25) {
        return { label: 'N', confidence: 0.85, source: 'rule' }
      }
    }

    // B: one index upright + other hand 3-4 fingers touching side
    if ((onlyIndex1 && f2.index && f2.middle && f2.ring) || (onlyIndex2 && f1.index && f1.middle && f1.ring)) {
      if (palmsDist < 1.2) {
        return { label: 'B', confidence: 0.84, source: 'rule' }
      }
    }

    // P, D, Q: one index upright + other hand curved/O
    if ((onlyIndex1 && closedOrCurved2) || (onlyIndex2 && closedOrCurved1)) {
      const iHand = onlyIndex1 ? h1 : h2
      const cHand = onlyIndex1 ? h2 : h1
      const cScale = onlyIndex1 ? s2 : s1
      const cThumbIndex = dist2D(cHand[4], cHand[8]) / cScale

      if (palmsDist < 1.25) {
        // Q: index touching bottom of O-hand
        if (cThumbIndex < 0.45 && iHand[8].y > cHand[9].y) {
          return { label: 'Q', confidence: 0.83, source: 'rule' }
        }
        // P: curved hand touching near top tip of upright index
        if (dist2D(cHand[8], iHand[8]) / avgScale < 0.65 && cHand[9].y < iHand[5].y) {
          return { label: 'P', confidence: 0.84, source: 'rule' }
        }
        // D: curved hand forming D-belly beside upright index
        return { label: 'D', confidence: 0.84, source: 'rule' }
      }
    }

    return null
  }

  // ─── 1 HAND DETECTED (BISINDO 0-5 & 1-hand letters) ──────────────
  if (hands.length === 1) {
    const lm = hands[0]
    const f = getFingerStates(lm)
    const scale = getHandScale(lm)
    const dir = getHandDirection(lm)
    const dThumbIndex = dist2D(lm[4], lm[8]) / scale
    const dIndexMiddle = dist2D(lm[8], lm[12]) / scale
    const isHorizontal = Math.abs(dir.dx) > Math.abs(dir.dy) * 1.02

    if (category === 'NUMBERS') {
      if (f.thumb && f.index && f.middle && f.ring && f.pinky) return { label: '5', confidence: 0.95, source: 'rule' }
      if (!f.thumb && f.index && f.middle && f.ring && f.pinky) return { label: '4', confidence: 0.94, source: 'rule' }
      if ((f.index && f.middle && f.ring && !f.pinky) || (f.thumb && f.index && f.middle && !f.ring && !f.pinky)) {
        return { label: '3', confidence: 0.92, source: 'rule' }
      }
      if (!f.thumb && f.index && f.middle && !f.ring && !f.pinky) return { label: '2', confidence: 0.94, source: 'rule' }
      if (!f.thumb && f.index && !f.middle && !f.ring && !f.pinky) return { label: '1', confidence: 0.95, source: 'rule' }
      if (!f.index && !f.middle && !f.ring && !f.pinky) return { label: '0', confidence: 0.88, source: 'rule' }
      return null
    }

    // E in BISINDO: 3 fingers horizontal sideways
    if (isHorizontal && f.index && f.middle && f.ring && !f.pinky) {
      return { label: 'E', confidence: 0.89, source: 'rule' }
    }
    // J: pinky tilted sideways
    if (isHorizontal && !f.index && !f.middle && !f.ring && f.pinky) {
      return { label: 'J', confidence: 0.83, source: 'rule' }
    }
    // I: pinky up
    if (!f.thumb && !f.index && !f.middle && !f.ring && f.pinky) {
      return { label: 'I', confidence: 0.93, source: 'rule' }
    }
    // L: thumb + index
    if (f.thumb && f.index && !f.middle && !f.ring && !f.pinky) {
      return { label: 'L', confidence: 0.94, source: 'rule' }
    }
    // R / U / V
    if (f.index && f.middle && !f.ring && !f.pinky) {
      const mcpDx = lm[5].x - lm[9].x
      const tipDx = lm[8].x - lm[12].x
      if (mcpDx * tipDx < 0 || dIndexMiddle < 0.19) return { label: 'R', confidence: 0.85, source: 'rule' }
      if (dIndexMiddle < 0.36) return { label: 'U', confidence: 0.89, source: 'rule' }
      return { label: 'V', confidence: 0.93, source: 'rule' }
    }
    // Z: single index tilted diagonally
    if (!f.thumb && f.index && !f.middle && !f.ring && !f.pinky) {
      const indexTilt = Math.abs(lm[8].x - lm[5].x) / scale
      if (indexTilt > 0.45 && category === 'LETTERS') {
        return { label: 'Z', confidence: 0.8, source: 'rule' }
      }
      if (category === 'ALL') return { label: '1', confidence: 0.91, source: 'rule' }
    }
    // O and C
    if (!f.index && !f.middle && !f.ring && !f.pinky) {
      if (dThumbIndex < 0.42) return { label: 'O', confidence: 0.89, source: 'rule' }
      if (dThumbIndex >= 0.42 && dThumbIndex < 1.15) return { label: 'C', confidence: 0.87, source: 'rule' }
    }
    // In ALL mode, also recognize clear numbers 4, 5
    if (category === 'ALL') {
      if (f.thumb && f.index && f.middle && f.ring && f.pinky) return { label: '5', confidence: 0.93, source: 'rule' }
      if (!f.thumb && f.index && f.middle && f.ring && f.pinky) return { label: '4', confidence: 0.91, source: 'rule' }
    }
  }

  return null
}

/**
 * Main hybrid classifier: checks user-calibrated KNN samples first,
 * then falls back to geometric rule-based classifier.
 */
export function classifyHands(
  hands: Landmark[][],
  system: SignSystem,
  category: SignCategory,
  customSamples: CustomSample[],
): PredictionResult | null {
  if (hands.length === 0) return null

  const customMatch = matchCustomSample(hands, system, category, customSamples)
  if (customMatch && customMatch.confidence >= 0.68) {
    return customMatch
  }

  if (system === 'SIBI') {
    return classifySIBI(hands[0], category)
  }

  return classifyBISINDO(hands, category)
}

/**
 * Sliding-window frame smoother so detected sign doesn't flicker.
 */
export class PredictionSmoother {
  private history: (PredictionResult | null)[] = []
  private readonly windowSize: number

  constructor(windowSize = 6) {
    this.windowSize = windowSize
  }

  push(pred: PredictionResult | null): PredictionResult | null {
    this.history.push(pred)
    if (this.history.length > this.windowSize) {
      this.history.shift()
    }

    const counts = new Map<string, { count: number; confSum: number; source: 'rule' | 'custom' }>()
    for (const item of this.history) {
      if (!item) continue
      const entry = counts.get(item.label) ?? { count: 0, confSum: 0, source: item.source }
      entry.count += 1
      entry.confSum += item.confidence
      if (item.source === 'custom') entry.source = 'custom'
      counts.set(item.label, entry)
    }

    let bestLabel: string | null = null
    let bestCount = 0
    let bestConf = 0
    let bestSource: 'rule' | 'custom' = 'rule'

    for (const [label, data] of counts.entries()) {
      if (data.count > bestCount) {
        bestLabel = label
        bestCount = data.count
        bestConf = data.confSum / data.count
        bestSource = data.source
      }
    }

    if (!bestLabel || bestCount < Math.ceil(this.windowSize * 0.45)) {
      return null
    }

    return {
      label: bestLabel,
      confidence: bestConf,
      source: bestSource,
    }
  }

  reset(): void {
    this.history = []
  }
}
