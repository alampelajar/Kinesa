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

  const isHorizontal = Math.abs(dir.dx) > Math.abs(dir.dy) * 1.15
  const isPointingDown = dir.dy > 0.45

  // ─── NUMBERS (SIBI 0-9) ───────────────────────────────────────────
  if (category === 'NUMBERS') {
    // 5: all 5 fingers open
    if (f.thumb && f.index && f.middle && f.ring && f.pinky) {
      return { label: '5', confidence: 0.94, source: 'rule' }
    }
    // 4: 4 fingers up, thumb folded
    if (!f.thumb && f.index && f.middle && f.ring && f.pinky) {
      return { label: '4', confidence: 0.92, source: 'rule' }
    }
    // 9: thumb touches index, middle+ring+pinky up
    if (!f.index && f.middle && f.ring && f.pinky && dThumbIndex < 0.42) {
      return { label: '9', confidence: 0.9, source: 'rule' }
    }
    // 8: thumb touches middle, index+ring+pinky up
    if (f.index && !f.middle && f.ring && f.pinky && dThumbMiddle < 0.48) {
      return { label: '8', confidence: 0.88, source: 'rule' }
    }
    // 7: thumb touches ring, index+middle+pinky up
    if (f.index && f.middle && !f.ring && f.pinky && dThumbRing < 0.48) {
      return { label: '7', confidence: 0.88, source: 'rule' }
    }
    // 6: thumb touches pinky, index+middle+ring up
    if (f.index && f.middle && f.ring && !f.pinky && (dThumbPinky < 0.55 || !f.thumb)) {
      return { label: '6', confidence: 0.88, source: 'rule' }
    }
    // 3: thumb + index + middle up
    if (f.thumb && f.index && f.middle && !f.ring && !f.pinky) {
      return { label: '3', confidence: 0.9, source: 'rule' }
    }
    // 2: index + middle up
    if (!f.thumb && f.index && f.middle && !f.ring && !f.pinky) {
      return { label: '2', confidence: 0.92, source: 'rule' }
    }
    // 1: index up only
    if (!f.thumb && f.index && !f.middle && !f.ring && !f.pinky) {
      return { label: '1', confidence: 0.93, source: 'rule' }
    }
    // 0: all fingertips touching thumb in O shape
    if (!f.index && !f.middle && !f.ring && !f.pinky && dThumbIndex < 0.48) {
      return { label: '0', confidence: 0.87, source: 'rule' }
    }
    return null
  }

  // ─── LETTERS (SIBI A-Z) ───────────────────────────────────────────
  // Also allow numbers 3, 4, 5 when category === 'ALL' if distinct
  // Downward-pointing letters: P, Q
  if (isPointingDown) {
    if (f.index && f.middle && !f.ring && !f.pinky) {
      return { label: 'P', confidence: 0.84, source: 'rule' }
    }
    if (f.index && !f.middle && !f.ring && !f.pinky) {
      return { label: 'Q', confidence: 0.84, source: 'rule' }
    }
  }

  // Horizontal letters: G, H
  if (isHorizontal) {
    if (f.index && f.middle && !f.ring && !f.pinky && dIndexMiddle < 0.35) {
      return { label: 'H', confidence: 0.86, source: 'rule' }
    }
    if (f.index && !f.middle && !f.ring && !f.pinky) {
      return { label: 'G', confidence: 0.86, source: 'rule' }
    }
  }

  // Y: thumb + pinky extended, middle 3 curled
  if (f.thumb && !f.index && !f.middle && !f.ring && f.pinky) {
    return { label: 'Y', confidence: 0.93, source: 'rule' }
  }

  // I: pinky only extended
  if (!f.thumb && !f.index && !f.middle && !f.ring && f.pinky) {
    return { label: 'I', confidence: 0.92, source: 'rule' }
  }

  // L: thumb + index extended at ~90 deg
  if (f.thumb && f.index && !f.middle && !f.ring && !f.pinky) {
    return { label: 'L', confidence: 0.93, source: 'rule' }
  }

  // F: thumb touches index, middle+ring+pinky extended
  if (!f.index && f.middle && f.ring && f.pinky && dThumbIndex < 0.45) {
    return { label: 'F', confidence: 0.91, source: 'rule' }
  }

  // W: index + middle + ring extended, pinky & thumb curled
  if (!f.thumb && f.index && f.middle && f.ring && !f.pinky) {
    return { label: 'W', confidence: 0.91, source: 'rule' }
  }

  // B: 4 fingers straight up together, thumb tucked across palm
  if (!f.thumb && f.index && f.middle && f.ring && f.pinky) {
    const spread = (dist2D(lm[8], lm[12]) + dist2D(lm[12], lm[16]) + dist2D(lm[16], lm[20])) / (3 * scale)
    if (category === 'ALL' && spread > 0.34) {
      return { label: '4', confidence: 0.88, source: 'rule' }
    }
    return { label: 'B', confidence: 0.9, source: 'rule' }
  }

  // 5 (only in ALL mode if all 5 fingers wide open)
  if (category === 'ALL' && f.thumb && f.index && f.middle && f.ring && f.pinky) {
    return { label: '5', confidence: 0.92, source: 'rule' }
  }

  // K, R, U, V: index + middle extended, ring + pinky curled
  if (f.index && f.middle && !f.ring && !f.pinky) {
    // Check if thumb is placed between/against middle finger (K)
    if (f.thumb && dThumbMiddlePip < 0.45) {
      return { label: 'K', confidence: 0.85, source: 'rule' }
    }
    // Check if index and middle are crossed (R): very tight tips & slight x-swap relative to MCPs
    const mcpDx = lm[5].x - lm[9].x
    const tipDx = lm[8].x - lm[12].x
    if (mcpDx * tipDx < 0 || dIndexMiddle < 0.16) {
      return { label: 'R', confidence: 0.84, source: 'rule' }
    }
    // U: index and middle close together
    if (dIndexMiddle < 0.32) {
      return { label: 'U', confidence: 0.89, source: 'rule' }
    }
    // V: index and middle spread apart
    return { label: 'V', confidence: 0.92, source: 'rule' }
  }

  // D vs 1: index up only, middle+ring+pinky curled
  if (!f.thumb && f.index && !f.middle && !f.ring && !f.pinky) {
    if (dThumbMiddle < 0.48) {
      return { label: 'D', confidence: 0.89, source: 'rule' }
    }
    return { label: category === 'ALL' ? '1' : 'D', confidence: 0.86, source: 'rule' }
  }

  // X: index finger hooked (half-curled), others curled
  if (!f.thumb && f.indexHalf && !f.middle && !f.ring && !f.pinky) {
    const idxPip = jointAngle(lm[5], lm[6], lm[7])
    if (idxPip > 65 && idxPip < 145) {
      return { label: 'X', confidence: 0.82, source: 'rule' }
    }
  }

  // C and O: curved fingers, none fully straight
  if (!f.index && !f.middle && !f.ring && !f.pinky) {
    const indexPipAngle = jointAngle(lm[5], lm[6], lm[7])
    // O: fingertips touching thumb
    if (dThumbIndex < 0.36 && dThumbMiddle < 0.46) {
      return { label: 'O', confidence: 0.88, source: 'rule' }
    }
    // C: curved hand with clear gap between thumb and index
    if (dThumbIndex >= 0.36 && dThumbIndex < 0.98 && indexPipAngle > 85 && indexPipAngle < 155) {
      return { label: 'C', confidence: 0.86, source: 'rule' }
    }

    // Closed-fist letters: A, E, S, T, N, M
    // A: thumb resting upright along side of index finger
    const thumbTipAboveIndexPip = lm[4].y < lm[6].y + 0.03 * scale
    if (thumbTipAboveIndexPip && dThumbIndexPip < 0.55 && f.thumbHalf) {
      return { label: 'A', confidence: 0.86, source: 'rule' }
    }
    // T: thumb tucked between index & middle
    if (dThumbIndexPip < 0.38 && dThumbMiddlePip < 0.38) {
      return { label: 'T', confidence: 0.78, source: 'rule' }
    }
    // N: thumb tucked under index & middle (near ring PIP)
    if (dThumbRingPip < 0.36 && lm[4].y > lm[6].y) {
      return { label: 'N', confidence: 0.76, source: 'rule' }
    }
    // E: fingers curled tightly with thumb tucked below fingertips
    if (lm[4].y > lm[8].y && lm[4].y > lm[12].y) {
      return { label: 'E', confidence: 0.8, source: 'rule' }
    }
    // S: fist with thumb across front of fingers
    return { label: 'S', confidence: 0.82, source: 'rule' }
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
      if (fiveHand && otherHand && palmsDist > 0.75) {
        const otherCount =
          (otherHand.index ? 1 : 0) +
          (otherHand.middle ? 1 : 0) +
          (otherHand.ring ? 1 : 0) +
          (otherHand.pinky ? 1 : 0)
        if (otherCount >= 1 && otherCount <= 4) {
          return { label: String(5 + otherCount), confidence: 0.92, source: 'rule' }
        }
      }
      if (category === 'NUMBERS') return null
    }

    // ─── 2-HAND BISINDO LETTERS ─────────────────────────────────────
    const onlyIndex1 = f1.index && !f1.middle && !f1.ring && !f1.pinky
    const onlyIndex2 = f2.index && !f2.middle && !f2.ring && !f2.pinky

    // A: both index fingers touching at top + thumbs touching below
    if (onlyIndex1 && onlyIndex2 && indexTipsDist < 0.45 && thumbTipsDist < 0.65) {
      return { label: 'A', confidence: 0.9, source: 'rule' }
    }

    // H: both index fingers upright & separated, thumbs meeting in the middle
    if (onlyIndex1 && onlyIndex2 && indexTipsDist >= 0.45 && thumbTipsDist < 0.5) {
      return { label: 'H', confidence: 0.87, source: 'rule' }
    }

    // T: one index upright, other index horizontal touching its tip
    const dir1 = getHandDirection(h1)
    const dir2 = getHandDirection(h2)
    const h1Horiz = Math.abs(dir1.dx) > Math.abs(dir1.dy)
    const h2Horiz = Math.abs(dir2.dx) > Math.abs(dir2.dy)
    if (onlyIndex1 && onlyIndex2 && (h1Horiz !== h2Horiz)) {
      const tipToOtherIndex = Math.min(dist2D(h1[8], h2[7]), dist2D(h2[8], h1[7])) / avgScale
      if (tipToOtherIndex < 0.55) {
        return { label: 'T', confidence: 0.86, source: 'rule' }
      }
    }

    // X: both index fingers crossed near middle joints (PIP)
    const indexPipDist = dist2D(h1[6], h2[6]) / avgScale
    if (onlyIndex1 && onlyIndex2 && indexPipDist < 0.45 && indexTipsDist > 0.3) {
      return { label: 'X', confidence: 0.88, source: 'rule' }
    }

    // G: both hands closed fists stacked/touching
    if (f1.extendedCount === 0 && f2.extendedCount === 0 && palmsDist < 0.95) {
      return { label: 'G', confidence: 0.85, source: 'rule' }
    }

    // W: both hands showing 2-3 fingers open and thumbs/indexes meeting
    if (f1.index && f1.middle && f2.index && f2.middle && thumbTipsDist < 0.65) {
      return { label: 'W', confidence: 0.86, source: 'rule' }
    }

    // Y: one hand V (index+middle), other hand index touching its base
    const isV1 = f1.index && f1.middle && !f1.ring && !f1.pinky
    const isV2 = f2.index && f2.middle && !f2.ring && !f2.pinky
    if ((isV1 && onlyIndex2) || (isV2 && onlyIndex1)) {
      const touchDist = isV1 ? dist2D(h2[8], h1[9]) / avgScale : dist2D(h1[8], h2[9]) / avgScale
      if (touchDist < 0.65) {
        return { label: 'Y', confidence: 0.84, source: 'rule' }
      }
    }

    // K: one index upright, other hand V (index+middle) touching side of upright index
    if ((isV1 && onlyIndex2) || (isV2 && onlyIndex1)) {
      const touchSide = isV1 ? dist2D(h1[8], h2[6]) / avgScale : dist2D(h2[8], h1[6]) / avgScale
      if (touchSide < 0.55) {
        return { label: 'K', confidence: 0.83, source: 'rule' }
      }
    }

    // M: 3 fingers (index+middle+ring) touching other open palm
    const three1 = f1.index && f1.middle && f1.ring && !f1.pinky
    const three2 = f2.index && f2.middle && f2.ring && !f2.pinky
    if ((three1 && f2.extendedCount >= 4) || (three2 && f1.extendedCount >= 4)) {
      if (palmsDist < 1.1) {
        return { label: 'M', confidence: 0.85, source: 'rule' }
      }
    }

    // N: 2 fingers (index+middle) touching other open palm
    if ((isV1 && f2.extendedCount >= 4) || (isV2 && f1.extendedCount >= 4)) {
      if (palmsDist < 1.1) {
        return { label: 'N', confidence: 0.84, source: 'rule' }
      }
    }

    // B: one index upright + other hand 3-4 fingers touching side
    if ((onlyIndex1 && f2.index && f2.middle && f2.ring) || (onlyIndex2 && f1.index && f1.middle && f1.ring)) {
      if (palmsDist < 1.0) {
        return { label: 'B', confidence: 0.82, source: 'rule' }
      }
    }

    // D / P: one index upright + other hand curved C/O touching side
    const curved1 = !f1.index && !f1.middle && !f1.ring && !f1.pinky
    const curved2 = !f2.index && !f2.middle && !f2.ring && !f2.pinky
    if ((onlyIndex1 && curved2) || (onlyIndex2 && curved1)) {
      if (palmsDist < 1.0) {
        return { label: 'D', confidence: 0.82, source: 'rule' }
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
    const isHorizontal = Math.abs(dir.dx) > Math.abs(dir.dy) * 1.1

    if (category === 'NUMBERS') {
      if (f.thumb && f.index && f.middle && f.ring && f.pinky) return { label: '5', confidence: 0.95, source: 'rule' }
      if (!f.thumb && f.index && f.middle && f.ring && f.pinky) return { label: '4', confidence: 0.93, source: 'rule' }
      if ((f.index && f.middle && f.ring && !f.pinky) || (f.thumb && f.index && f.middle && !f.ring && !f.pinky)) {
        return { label: '3', confidence: 0.91, source: 'rule' }
      }
      if (!f.thumb && f.index && f.middle && !f.ring && !f.pinky) return { label: '2', confidence: 0.93, source: 'rule' }
      if (!f.thumb && f.index && !f.middle && !f.ring && !f.pinky) return { label: '1', confidence: 0.94, source: 'rule' }
      if (!f.index && !f.middle && !f.ring && !f.pinky && dThumbIndex < 0.48) return { label: '0', confidence: 0.88, source: 'rule' }
      return null
    }

    // E in BISINDO: 3 fingers horizontal sideways
    if (isHorizontal && f.index && f.middle && f.ring && !f.pinky) {
      return { label: 'E', confidence: 0.88, source: 'rule' }
    }
    // I: pinky up
    if (!f.thumb && !f.index && !f.middle && !f.ring && f.pinky) {
      return { label: 'I', confidence: 0.92, source: 'rule' }
    }
    // L: thumb + index
    if (f.thumb && f.index && !f.middle && !f.ring && !f.pinky) {
      return { label: 'L', confidence: 0.93, source: 'rule' }
    }
    // R / U / V
    if (f.index && f.middle && !f.ring && !f.pinky) {
      const mcpDx = lm[5].x - lm[9].x
      const tipDx = lm[8].x - lm[12].x
      if (mcpDx * tipDx < 0 || dIndexMiddle < 0.16) return { label: 'R', confidence: 0.84, source: 'rule' }
      if (dIndexMiddle < 0.34) return { label: 'U', confidence: 0.88, source: 'rule' }
      return { label: 'V', confidence: 0.92, source: 'rule' }
    }
    // O and C
    if (!f.index && !f.middle && !f.ring && !f.pinky) {
      if (dThumbIndex < 0.38) return { label: 'O', confidence: 0.88, source: 'rule' }
      if (dThumbIndex >= 0.38 && dThumbIndex < 0.98) return { label: 'C', confidence: 0.86, source: 'rule' }
    }
    // In ALL mode, also recognize clear numbers 1, 4, 5
    if (category === 'ALL') {
      if (f.thumb && f.index && f.middle && f.ring && f.pinky) return { label: '5', confidence: 0.93, source: 'rule' }
      if (!f.thumb && f.index && f.middle && f.ring && f.pinky) return { label: '4', confidence: 0.9, source: 'rule' }
      if (!f.thumb && f.index && !f.middle && !f.ring && !f.pinky) return { label: '1', confidence: 0.9, source: 'rule' }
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
  if (customMatch && customMatch.confidence >= 0.72) {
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

  constructor(windowSize = 8) {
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

    // Require at least 50% agreement across the window
    if (!bestLabel || bestCount < Math.ceil(this.windowSize * 0.5)) {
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
