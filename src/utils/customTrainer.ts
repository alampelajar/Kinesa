import type { SignCategory, SignSystem } from '../data/signs'
import { extractFeatureVector, featureDistance, type Landmark } from './handGeometry'

export interface CustomSample {
  id: string
  system: SignSystem
  category: 'LETTERS' | 'NUMBERS'
  label: string
  handsCount: 1 | 2
  vector: number[]
}

const STORAGE_KEY = 'sapaisyarat_custom_samples_v1'

export function loadCustomSamples(): CustomSample[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveCustomSamples(samples: CustomSample[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(samples))
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function createSampleFromHands(
  system: SignSystem,
  label: string,
  hands: Landmark[][],
): CustomSample | null {
  if (hands.length === 0 || hands.length > 2) return null
  const isNumber = /^[0-9]$/.test(label)
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    system,
    category: isNumber ? 'NUMBERS' : 'LETTERS',
    label,
    handsCount: hands.length as 1 | 2,
    vector: extractFeatureVector(hands),
  }
}

/**
 * Simple K-Nearest Neighbors matcher for user-calibrated gestures.
 * Returns null if no sample is close enough.
 */
export function matchCustomSample(
  hands: Landmark[][],
  system: SignSystem,
  category: SignCategory,
  samples: CustomSample[],
): { label: string; confidence: number; source: 'custom' } | null {
  if (hands.length === 0 || samples.length === 0) return null

  const filtered = samples.filter((s) => {
    if (s.system !== system) return false
    if (s.handsCount !== hands.length) return false
    if (category !== 'ALL' && s.category !== category) return false
    return true
  })

  if (filtered.length === 0) return null

  const query = extractFeatureVector(hands)
  const scored = filtered
    .map((sample) => ({
      label: sample.label,
      dist: featureDistance(query, sample.vector),
    }))
    .sort((a, b) => a.dist - b.dist)

  const best = scored[0]
  // Threshold: normalized landmark RMS distance < 0.28 is a strong match
  const maxDist = hands.length === 2 ? 0.34 : 0.28
  if (!best || best.dist > maxDist) return null

  // Weighted vote over top 3 nearest neighbors within threshold
  const topK = scored.slice(0, 3).filter((s) => s.dist <= maxDist)
  const votes = new Map<string, number>()
  for (const item of topK) {
    const weight = 1 / Math.max(item.dist, 0.02)
    votes.set(item.label, (votes.get(item.label) ?? 0) + weight)
  }

  let winner = best.label
  let maxVote = -1
  for (const [label, vote] of votes.entries()) {
    if (vote > maxVote) {
      maxVote = vote
      winner = label
    }
  }

  const confidence = Math.max(0.65, Math.min(0.99, 1 - best.dist / (maxDist * 1.35)))
  return { label: winner, confidence, source: 'custom' }
}
