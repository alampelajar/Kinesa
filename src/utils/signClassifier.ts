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
 * Tracks fingertip trajectory across recent frames to distinguish
 * dynamic letters (J with pinky motion, Z with index motion) from static I / D.
 */
class MotionTracker {
  private pinkyTrail: { x: number; y: number; t: number }[] = []
  private indexTrail: { x: number; y: number; t: number }[] = []
  private latchedLabel: { label: string; until: number } | null = null

  reset() {
    this.pinkyTrail = []
    this.indexTrail = []
    this.latchedLabel = null
  }

  checkDynamic(lm: Landmark[], category: SignCategory): PredictionResult | null {
    if (category === 'NUMBERS') return null

    const now = performance.now()
    if (this.latchedLabel && now < this.latchedLabel.until) {
      return { label: this.latchedLabel.label, confidence: 0.9, source: 'rule' }
    }

    const f = getFingerStates(lm)
    const scale = getHandScale(lm)
    const maxAge = 750 // ms

    // Track pinky for J (only pinky extended)
    if (!f.index && !f.middle && !f.ring && f.pinky) {
      this.pinkyTrail.push({ x: lm[20].x, y: lm[20].y, t: now })
      this.pinkyTrail = this.pinkyTrail.filter((p) => now - p.t <= maxAge)

      if (this.pinkyTrail.length >= 5) {
        const first = this.pinkyTrail[0]
        const last = this.pinkyTrail[this.pinkyTrail.length - 1]
        const dx = Math.abs(last.x - first.x) / scale
        const dy = Math.abs(last.y - first.y) / scale
        const totalMove = Math.hypot(dx, dy)

        // Any clear curved/sweeping motion of pinky triggers J
        if (totalMove > 0.36 && (dy > 0.16 || dx > 0.25)) {
          this.latchedLabel = { label: 'J', until: now + 900 }
          this.pinkyTrail = []
          return { label: 'J', confidence: 0.9, source: 'rule' }
        }
      }
    } else {
      this.pinkyTrail = []
    }

    // Track index for Z (only index extended)
    if (!f.thumb && f.index && !f.middle && !f.ring && !f.pinky) {
      this.indexTrail.push({ x: lm[8].x, y: lm[8].y, t: now })
      this.indexTrail = this.indexTrail.filter((p) => now - p.t <= maxAge)

      if (this.indexTrail.length >= 6) {
        let minX = Infinity
        let maxX = -Infinity
        let minY = Infinity
        let maxY = -Infinity
        for (const p of this.indexTrail) {
          if (p.x < minX) minX = p.x
          if (p.x > maxX) maxX = p.x
          if (p.y < minY) minY = p.y
          if (p.y > maxY) maxY = p.y
        }
        const spanX = (maxX - minX) / scale
        const spanY = (maxY - minY) / scale

        if (spanX > 0.48 && spanY > 0.2) {
          this.latchedLabel = { label: 'Z', until: now + 900 }
          this.indexTrail = []
          return { label: 'Z', confidence: 0.88, source: 'rule' }
        }
      }
    } else {
      this.indexTrail = []
    }

    return null
  }
}

const motionTracker = new MotionTracker()

export function resetMotionTracker(): void {
  motionTracker.reset()
}

/**
 * Rule-based classifier for SIBI (1-hand numbers 0-9 & letters A-Z).
 */
function classifySIBI(lm: Landmark[], category: SignCategory): PredictionResult | null {
  // Check dynamic J / Z motion first
  const dynamicPred = motionTracker.checkDynamic(lm, category)
  if (dynamicPred) return dynamicPred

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
  const dThumbPinkyPip = dist2D(lm[4], lm[18]) / scale

  const isHorizontal = Math.abs(dir.dx) > Math.abs(dir.dy) * 1.02
  const isTiltedForJ = Math.abs(dir.dx) > Math.abs(dir.dy) * 0.65 || dir.dy > 0.15
  const isPointingDown = dir.dy > 0.25

  // ─── NUMBERS (SIBI 0-9) ───────────────────────────────────────────
  if (category === 'NUMBERS') {
    if (f.thumb && f.index && f.middle && f.ring && f.pinky) {
      return { label: '5', confidence: 0.95, source: 'rule' }
    }
    if (!f.index && f.middle && f.ring && f.pinky && dThumbIndex < 0.62) {
      return { label: '9', confidence: 0.91, source: 'rule' }
    }
    if (f.index && !f.middle && f.ring && f.pinky && dThumbMiddle < 0.65) {
      return { label: '8', confidence: 0.89, source: 'rule' }
    }
    if (f.index && f.middle && !f.ring && f.pinky && dThumbRing < 0.65) {
      return { label: '7', confidence: 0.89, source: 'rule' }
    }
    if (f.index && f.middle && f.ring && !f.pinky && (dThumbPinky < 0.68 || !f.thumb)) {
      return { label: '6', confidence: 0.9, source: 'rule' }
    }
    if (!f.thumb && f.index && f.middle && f.ring && f.pinky) {
      return { label: '4', confidence: 0.93, source: 'rule' }
    }
    if (f.thumb && f.index && f.middle && !f.ring && !f.pinky) {
      return { label: '3', confidence: 0.92, source: 'rule' }
    }
    if (!f.thumb && f.index && f.middle && !f.ring && !f.pinky) {
      return { label: '2', confidence: 0.93, source: 'rule' }
    }
    if (!f.thumb && f.index && !f.middle && !f.ring && !f.pinky) {
      return { label: '1', confidence: 0.94, source: 'rule' }
    }
    if (!f.index && !f.middle && !f.ring && !f.pinky) {
      return { label: '0', confidence: 0.88, source: 'rule' }
    }
    return null
  }

  // ─── LETTERS (SIBI A-Z) ───────────────────────────────────────────
  if (isPointingDown) {
    if (f.index && f.middle && !f.ring && !f.pinky) {
      return { label: 'P', confidence: 0.86, source: 'rule' }
    }
    if (f.index && !f.middle && !f.ring && !f.pinky) {
      return { label: 'Q', confidence: 0.86, source: 'rule' }
    }
  }

  if (isHorizontal) {
    if (f.index && f.middle && !f.ring && !f.pinky) {
      return { label: 'H', confidence: 0.88, source: 'rule' }
    }
    if (f.index && !f.middle && !f.ring && !f.pinky) {
      return { label: 'G', confidence: 0.88, source: 'rule' }
    }
  }

  // J vs I: if pinky only extended, tilted/pointing sideways-down = J, upright = I
  if (!f.thumb && !f.index && !f.middle && !f.ring && f.pinky) {
    if (isTiltedForJ) {
      return { label: 'J', confidence: 0.86, source: 'rule' }
    }
    return { label: 'I', confidence: 0.93, source: 'rule' }
  }

  // Y: thumb + pinky extended
  if (f.thumb && !f.index && !f.middle && !f.ring && f.pinky) {
    return { label: 'Y', confidence: 0.94, source: 'rule' }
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

  // B (or 4 in ALL mode)
  if (!f.thumb && f.index && f.middle && f.ring && f.pinky) {
    const spread =
      (dist2D(lm[8], lm[12]) + dist2D(lm[12], lm[16]) + dist2D(lm[16], lm[20])) / (3 * scale)
    if (category === 'ALL' && spread > 0.36) {
      return { label: '4', confidence: 0.89, source: 'rule' }
    }
    return { label: 'B', confidence: 0.92, source: 'rule' }
  }

  if (f.thumb && f.index && f.middle && f.ring && f.pinky) {
    return { label: category === 'ALL' ? '5' : 'B', confidence: 0.9, source: 'rule' }
  }

  // K, R, U, V
  if (f.index && f.middle && !f.ring && !f.pinky) {
    // K: thumb resting up between/against middle finger while index & middle are spread
    const thumbHighBetween = lm[4].y < lm[9].y + 0.08 * scale && dThumbMiddlePip < 0.54
    if ((f.thumb || thumbHighBetween) && dIndexMiddle > 0.26) {
      return { label: 'K', confidence: 0.88, source: 'rule' }
    }
    const mcpDx = lm[5].x - lm[9].x
    const tipDx = lm[8].x - lm[12].x
    if (mcpDx * tipDx < 0 || dIndexMiddle < 0.18) {
      return { label: 'R', confidence: 0.86, source: 'rule' }
    }
    if (dIndexMiddle < 0.34) {
      return { label: 'U', confidence: 0.91, source: 'rule' }
    }
    return { label: 'V', confidence: 0.93, source: 'rule' }
  }

  // D / Z / 1
  if (!f.thumb && f.index && !f.middle && !f.ring && !f.pinky) {
    const indexTilt = Math.abs(lm[8].x - lm[5].x) / scale
    if (indexTilt > 0.68 && category === 'LETTERS') {
      return { label: 'Z', confidence: 0.82, source: 'rule' }
    }
    if (dThumbMiddle < 0.6) {
      return { label: 'D', confidence: 0.92, source: 'rule' }
    }
    return { label: category === 'ALL' ? '1' : 'D', confidence: 0.89, source: 'rule' }
  }

  // T (thumb tucked under curved index) vs X (empty hooked index finger)
  if (!f.index && f.indexCurved && !f.middle && !f.ring && !f.pinky) {
    const idxPip = jointAngle(lm[5], lm[6], lm[7])
    const idxTipHigher = lm[7].y < lm[11].y - 0.06 * scale
    const dThumbIndexDip = dist2D(lm[4], lm[7]) / scale

    // T: thumb tip sits directly inside/under the curved index arch
    const thumbInsideIndexArch =
      (dThumbIndexDip < 0.44 || dThumbIndex < 0.46 || dThumbIndexPip < 0.44) &&
      lm[4].y < lm[10].y + 0.08 * scale

    if (thumbInsideIndexArch) {
      return { label: 'T', confidence: 0.9, source: 'rule' }
    }

    // X: index finger hooked in the air with thumb folded away below
    if (idxTipHigher && idxPip > 55 && idxPip < 145) {
      return { label: 'X', confidence: 0.86, source: 'rule' }
    }
  }

  // Closed or curved hand: O, C, A, E, S, T, N, M
  if (!f.index && !f.middle && !f.ring && !f.pinky) {
    const indexPipAngle = jointAngle(lm[5], lm[6], lm[7])
    const middlePipAngle = jointAngle(lm[9], lm[10], lm[11])

    // O: fingertips meeting thumb in a clear circle
    if (dThumbIndex < 0.38 && dThumbMiddle < 0.5 && indexPipAngle > 78 && middlePipAngle > 75) {
      return { label: 'O', confidence: 0.89, source: 'rule' }
    }

    // C: curved hand with visible C-opening between thumb and index
    if (
      dThumbIndex >= 0.38 &&
      dThumbIndex < 1.15 &&
      indexPipAngle > 82 &&
      middlePipAngle > 82
    ) {
      return { label: 'C', confidence: 0.87, source: 'rule' }
    }

    // Project thumb tip (4) along the knuckle line from index MCP (5) -> pinky MCP (17)
    // Works identically for left & right hand!
    // < 0.08: outside index (A)
    // 0.08..0.42: between index & middle (T)
    // 0.42..0.74: between middle & ring (N)
    // >= 0.74: between ring & pinky (M)
    const vx = lm[17].x - lm[5].x
    const vy = lm[17].y - lm[5].y
    const vLenSq = Math.max(vx * vx + vy * vy, 1e-5)
    const thumbSlot = ((lm[4].x - lm[5].x) * vx + (lm[4].y - lm[5].y) * vy) / vLenSq

    // A: thumb upright beside the outer side of index finger
    const thumbBesideIndex = lm[4].y < lm[6].y + 0.1 * scale && dThumbIndexPip < 0.68
    if (thumbSlot < 0.08 && thumbBesideIndex && (f.thumb || f.thumbHalf)) {
      return { label: 'A', confidence: 0.89, source: 'rule' }
    }

    // Thumb vector from MCP(2) -> Tip(4) to distinguish upward tucked thumb (T) vs horizontal across thumb (S)
    const thumbDx = Math.abs(lm[4].x - lm[2].x)
    const thumbDy = lm[2].y - lm[4].y // positive when thumb points UP
    const thumbPointingUp = thumbDy > 0 && thumbDy >= thumbDx * 0.6

    // T: check BEFORE S! Thumb tucked between index & middle, pointing upward/peeking between PIP joints
    if (
      thumbSlot >= 0.06 &&
      thumbSlot <= 0.46 &&
      thumbPointingUp &&
      lm[4].y <= Math.max(lm[6].y, lm[10].y) + 0.1 * scale
    ) {
      return { label: 'T', confidence: 0.87, source: 'rule' }
    }

    // E: all fingertips curled ABOVE the folded thumb (clear vertical gap)
    const avgTipsY = (lm[8].y + lm[12].y + lm[16].y) / 3
    if (lm[4].y > avgTipsY + 0.14 * scale && lm[4].y > lm[6].y + 0.16 * scale) {
      return { label: 'E', confidence: 0.85, source: 'rule' }
    }

    // Check if thumb is clearly horizontal/across IN FRONT of curled fingers (S)
    const avgFingerFrontZ = (lm[6].z + lm[10].z + lm[14].z) / 3
    const thumbInFront = lm[4].z < avgFingerFrontZ - 0.022
    const thumbAngle = jointAngle(lm[2], lm[3], lm[4])
    const thumbHorizontalAcross = thumbDx > Math.abs(thumbDy) * 1.15 && thumbAngle > 140

    // S: fist with thumb horizontal across the front of curled fingers
    if (
      (thumbHorizontalAcross || (thumbInFront && !thumbPointingUp)) &&
      thumbSlot >= 0.28 &&
      thumbSlot <= 0.82 &&
      lm[4].y > lm[6].y - 0.05 * scale
    ) {
      return { label: 'S', confidence: 0.87, source: 'rule' }
    }

    // M: thumb tucked under 3 fingers (slot near ring-pinky gap)
    if (thumbSlot >= 0.72 || dThumbPinkyPip < 0.36) {
      return { label: 'M', confidence: 0.84, source: 'rule' }
    }

    // N: thumb tucked under 2 fingers (slot near middle-ring gap)
    if (thumbSlot >= 0.44 && thumbSlot < 0.72) {
      return { label: 'N', confidence: 0.84, source: 'rule' }
    }

    // Secondary T fallback when thumb tip sits cleanly in index-middle gap
    if (thumbSlot >= 0.06 && thumbSlot < 0.44) {
      return { label: 'T', confidence: 0.82, source: 'rule' }
    }

    // Fallback to S for tight fist
    return { label: 'S', confidence: 0.8, source: 'rule' }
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

    // ─── 2-HAND BISINDO LETTERS (GERKATIN standard) ─────────────────
    const onlyIndex1 = f1.index && !f1.middle && !f1.ring && !f1.pinky
    const onlyIndex2 = f2.index && !f2.middle && !f2.ring && !f2.pinky
    const twoFingers1 = f1.index && f1.middle && !f1.ring && !f1.pinky
    const twoFingers2 = f2.index && f2.middle && !f2.ring && !f2.pinky
    const threeFingers1 = f1.index && f1.middle && f1.ring && !f1.pinky
    const threeFingers2 = f2.index && f2.middle && f2.ring && !f2.pinky
    const openPalm1 = f1.index && f1.middle && f1.ring && f1.pinky
    const openPalm2 = f2.index && f2.middle && f2.ring && f2.pinky
    const uShape1 = f1.thumb && !f1.index && !f1.middle && !f1.ring && f1.pinky
    const uShape2 = f2.thumb && !f2.index && !f2.middle && !f2.ring && f2.pinky
    const closedOrCurved1 = !f1.index && !f1.middle && !f1.ring && !f1.pinky
    const closedOrCurved2 = !f2.index && !f2.middle && !f2.ring && !f2.pinky

    const dir1 = getHandDirection(h1)
    const dir2 = getHandDirection(h2)
    const h1Horiz = Math.abs(dir1.dx) > Math.abs(dir1.dy)
    const h2Horiz = Math.abs(dir2.dx) > Math.abs(dir2.dy)

    // W: BOTH hands in U-shape (thumb + pinky open) with thumbs meeting in center!
    if (uShape1 && uShape2 && thumbTipsDist < 0.85) {
      return { label: 'W', confidence: 0.93, source: 'rule' }
    }

    // Y: one hand in U-shape (thumb + pinky open), other hand index touching below/middle
    if ((uShape1 && onlyIndex2) || (uShape2 && onlyIndex1)) {
      const uHand = uShape1 ? h1 : h2
      const iHand = uShape1 ? h2 : h1
      if (dist2D(iHand[8], uHand[9]) / avgScale < 0.95 || palmsDist < 1.2) {
        return { label: 'Y', confidence: 0.9, source: 'rule' }
      }
    }

    // M & N MUST be checked before other 2-3 finger combinations!
    // M: 3 fingers (index+middle+ring upright) resting in front of open 5-finger palm
    if ((threeFingers1 && openPalm2) || (threeFingers2 && openPalm1)) {
      const mHand = threeFingers1 ? h1 : h2
      const palmHand = threeFingers1 ? h2 : h1
      const tipToPalm = dist2D(mHand[12], palmHand[9]) / avgScale
      if (palmsDist < 1.65 || tipToPalm < 1.05) {
        return { label: 'M', confidence: 0.91, source: 'rule' }
      }
    }

    // N: 2 fingers (index+middle upright) resting in front of open 5-finger palm
    if ((twoFingers1 && openPalm2) || (twoFingers2 && openPalm1)) {
      const nHand = twoFingers1 ? h1 : h2
      const palmHand = twoFingers1 ? h2 : h1
      const tipToPalm = dist2D(nHand[8], palmHand[9]) / avgScale
      if (palmsDist < 1.65 || tipToPalm < 1.05) {
        return { label: 'N', confidence: 0.9, source: 'rule' }
      }
    }

    // A: both index fingertips meeting at top + thumbs close below
    if (onlyIndex1 && onlyIndex2 && indexTipsDist < 0.55 && thumbTipsDist < 0.85) {
      return { label: 'A', confidence: 0.91, source: 'rule' }
    }

    // H: both index fingers upright & separated, thumbs/bridge meeting in the middle
    if (onlyIndex1 && onlyIndex2 && indexTipsDist >= 0.45 && thumbTipsDist < 0.65) {
      return { label: 'H', confidence: 0.89, source: 'rule' }
    }

    // T: one index upright, other index horizontal touching its tip
    if (onlyIndex1 && onlyIndex2 && h1Horiz !== h2Horiz) {
      const tipToOther = Math.min(dist2D(h1[8], h2[7]), dist2D(h2[8], h1[7])) / avgScale
      if (tipToOther < 0.7) {
        return { label: 'T', confidence: 0.89, source: 'rule' }
      }
    }

    // X: both index fingers crossed near middle joints (PIP)
    const indexPipDist = dist2D(h1[6], h2[6]) / avgScale
    if (onlyIndex1 && onlyIndex2 && indexPipDist < 0.6) {
      return { label: 'X', confidence: 0.89, source: 'rule' }
    }

    // S vs G (both hands curved or closed fists):
    if (closedOrCurved1 && closedOrCurved2 && palmsDist < 1.35) {
      const c1Gap = dist2D(h1[4], h1[8]) / s1
      const c2Gap = dist2D(h2[4], h2[8]) / s2
      const verticalStack = Math.abs(h1[9].y - h2[9].y) / avgScale
      // S: both hands curved C stacked vertically with visible C-opening
      if ((c1Gap > 0.35 || c2Gap > 0.35) && verticalStack > 0.25) {
        return { label: 'S', confidence: 0.86, source: 'rule' }
      }
      // G: two tight fists stacked
      return { label: 'G', confidence: 0.87, source: 'rule' }
    }

    // F & B: one index upright + other hand 2-3 fingers horizontal/touching side
    if ((twoFingers1 && onlyIndex2) || (twoFingers2 && onlyIndex1)) {
      const vHand = twoFingers1 ? h1 : h2
      const iHand = twoFingers1 ? h2 : h1
      const vHoriz = twoFingers1 ? h1Horiz : h2Horiz
      if (vHoriz || dist2D(vHand[8], iHand[8]) / avgScale < 0.8) {
        return { label: 'F', confidence: 0.87, source: 'rule' }
      }
      return { label: 'B', confidence: 0.84, source: 'rule' }
    }

    if ((onlyIndex1 && threeFingers2) || (onlyIndex2 && threeFingers1)) {
      if (palmsDist < 1.3) {
        return { label: 'B', confidence: 0.86, source: 'rule' }
      }
    }

    // E, D, P, Q, K: one index finger + other hand curved C / O / fist
    if ((onlyIndex1 && closedOrCurved2) || (onlyIndex2 && closedOrCurved1)) {
      const iHand = onlyIndex1 ? h1 : h2
      const cHand = onlyIndex1 ? h2 : h1
      const cScale = onlyIndex1 ? s2 : s1
      const iHoriz = onlyIndex1 ? h1Horiz : h2Horiz
      const cThumbIndex = dist2D(cHand[4], cHand[8]) / cScale

      if (palmsDist < 1.4) {
        // E: C-shaped hand + other index finger pointing horizontally into middle of C!
        if (iHoriz && cThumbIndex >= 0.34 && cThumbIndex < 1.15) {
          return { label: 'E', confidence: 0.88, source: 'rule' }
        }
        // Q: O-shaped hand + other index touching bottom of O
        if (cThumbIndex < 0.44 && iHand[8].y > cHand[9].y) {
          return { label: 'Q', confidence: 0.85, source: 'rule' }
        }
        // P: upright index + curved hand at TOP of index
        if (dist2D(cHand[8], iHand[8]) / avgScale < 0.65 && cHand[9].y < iHand[5].y) {
          return { label: 'P', confidence: 0.85, source: 'rule' }
        }
        // K: upright index + tight fist touching middle of upright index
        if (cThumbIndex < 0.36 && dist2D(cHand[6], iHand[6]) / avgScale < 0.7) {
          return { label: 'K', confidence: 0.84, source: 'rule' }
        }
        // D: upright index + C-curve touching top & bottom of index
        return { label: 'D', confidence: 0.85, source: 'rule' }
      }
    }

    return null
  }

  // ─── 1 HAND DETECTED (BISINDO 0-5 & 1-hand letters: C, I, J, L, O, R, U, V, Z) ──
  if (hands.length === 1) {
    const lm = hands[0]

    // Check dynamic J / Z motion first
    const dynamicPred = motionTracker.checkDynamic(lm, category)
    if (dynamicPred) return dynamicPred

    const f = getFingerStates(lm)
    const scale = getHandScale(lm)
    const dir = getHandDirection(lm)
    const dThumbIndex = dist2D(lm[4], lm[8]) / scale
    const dThumbMiddle = dist2D(lm[4], lm[12]) / scale
    const isTiltedForJ = Math.abs(dir.dx) > Math.abs(dir.dy) * 0.65 || dir.dy > 0.15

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

    // U in BISINDO (GERKATIN): thumb + pinky extended upward, middle 3 curled!
    if (f.thumb && !f.index && !f.middle && !f.ring && f.pinky) {
      return { label: 'U', confidence: 0.94, source: 'rule' }
    }

    // J vs I: pinky only extended -> tilted/moving = J, upright = I
    if (!f.thumb && !f.index && !f.middle && !f.ring && f.pinky) {
      if (isTiltedForJ) {
        return { label: 'J', confidence: 0.87, source: 'rule' }
      }
      return { label: 'I', confidence: 0.93, source: 'rule' }
    }

    // L: thumb + index
    if (f.thumb && f.index && !f.middle && !f.ring && !f.pinky) {
      return { label: 'L', confidence: 0.94, source: 'rule' }
    }

    // R in BISINDO (GERKATIN): finger snap pose (thumb touching middle tip, index relaxed/up)
    if (dThumbMiddle < 0.44 && f.index && !f.ring && !f.pinky) {
      return { label: 'R', confidence: 0.86, source: 'rule' }
    }

    // V: index + middle extended open
    if (f.index && f.middle && !f.ring && !f.pinky) {
      return { label: 'V', confidence: 0.93, source: 'rule' }
    }

    // Z: hand bent flat horizontally on top (4 fingers bent sideways/down) or tilted index
    if (!f.thumb && f.index && !f.middle && !f.ring && !f.pinky) {
      const indexTilt = Math.abs(lm[8].x - lm[5].x) / scale
      if (indexTilt > 0.55 && category === 'LETTERS') {
        return { label: 'Z', confidence: 0.82, source: 'rule' }
      }
      if (category === 'ALL') return { label: '1', confidence: 0.91, source: 'rule' }
    }

    // O and C
    if (!f.index && !f.middle && !f.ring && !f.pinky) {
      if (dThumbIndex < 0.4) return { label: 'O', confidence: 0.9, source: 'rule' }
      if (dThumbIndex >= 0.4 && dThumbIndex < 1.2) return { label: 'C', confidence: 0.88, source: 'rule' }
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
