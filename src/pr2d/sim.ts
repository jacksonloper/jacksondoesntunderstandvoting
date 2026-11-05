// Simulation for the STAR-PR case study: a 2D electorate drawn from a mixture
// of Gaussians, honest distance-based star ballots, and an Allocated Score
// (STAR-PR) tally.

export type Point = { x: number; y: number }

export type Component = {
  weight: number
  mean: Point
  sx: number
  sy: number
  rho: number
}

export const MAX_STARS = 5

export const mixture: Component[] = [
  { weight: 0.45, mean: { x: -1.1, y: -0.4 }, sx: 0.7, sy: 0.55, rho: 0.3 },
  { weight: 0.35, mean: { x: 1.2, y: 0.5 }, sx: 0.6, sy: 0.7, rho: -0.2 },
  { weight: 0.2, mean: { x: 0.1, y: 1.7 }, sx: 0.45, sy: 0.4, rho: 0 },
]

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function sampler(seed: number) {
  const rand = mulberry32(seed)
  const normal = () => {
    const u = Math.max(rand(), 1e-12)
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand())
  }
  return (): Point => {
    let r = rand()
    let comp = mixture[mixture.length - 1]
    for (const c of mixture) {
      if (r < c.weight) {
        comp = c
        break
      }
      r -= c.weight
    }
    const z1 = normal()
    const z2 = normal()
    return {
      x: comp.mean.x + comp.sx * z1,
      y:
        comp.mean.y +
        comp.sy * (comp.rho * z1 + Math.sqrt(1 - comp.rho ** 2) * z2),
    }
  }
}

/**
 * Honest, normalised ballot: the nearest candidate gets 5 stars, the farthest
 * gets 0, and everyone else is spaced linearly by distance in between.
 */
export function starBallot(voter: Point, candidates: Point[]): number[] {
  const d = candidates.map((c) => Math.hypot(c.x - voter.x, c.y - voter.y))
  const near = Math.min(...d)
  const far = Math.max(...d)
  if (far === near) return d.map(() => MAX_STARS)
  return d.map((di) => Math.round((MAX_STARS * (far - di)) / (far - near)))
}

export type Round = {
  winner: number
  /** Weighted star totals for every candidate going into this round. */
  totals: number[]
  /** Star level at which the quota ran out (ballots there are part-spent). */
  splitScore: number
}

/**
 * Allocated Score (the method usually meant by "STAR-PR"). Each round the
 * candidate with the highest weighted star total wins a seat, then one Hare
 * quota of ballot weight is used up, taken from the voters who scored the
 * winner highest. Ballots at the boundary star level are scaled down equally.
 */
export function allocatedScore(ballots: number[][], seats: number): Round[] {
  const nCand = ballots[0].length
  const quota = ballots.length / seats
  const weight = ballots.map(() => 1)
  const elected = new Set<number>()
  const rounds: Round[] = []

  for (let r = 0; r < seats; r++) {
    const totals = new Array<number>(nCand).fill(0)
    ballots.forEach((b, v) => {
      for (let c = 0; c < nCand; c++) totals[c] += weight[v] * b[c]
    })
    let winner = -1
    for (let c = 0; c < nCand; c++) {
      if (elected.has(c)) continue
      if (winner < 0 || totals[c] > totals[winner]) winner = c
    }
    elected.add(winner)

    // Weight sitting at each star level for the winner.
    const atLevel = new Array<number>(MAX_STARS + 1).fill(0)
    ballots.forEach((b, v) => (atLevel[b[winner]] += weight[v]))
    let remaining = quota
    let splitScore = 0
    const keep = new Array<number>(MAX_STARS + 1).fill(1)
    for (let s = MAX_STARS; s >= 0; s--) {
      splitScore = s
      if (atLevel[s] <= remaining) {
        keep[s] = 0
        remaining -= atLevel[s]
        if (remaining <= 1e-9) break
      } else {
        keep[s] = 1 - remaining / atLevel[s]
        break
      }
    }
    ballots.forEach((b, v) => (weight[v] *= keep[b[winner]]))
    rounds.push({ winner, totals, splitScore })
  }
  return rounds
}

/**
 * Harmonic happiness with the result: a voter's stars for the winners, sorted
 * best-first, weighted 1, 1/2, 1/3, ... and scaled so that giving every winner
 * 5 stars is 1.
 */
export function harmonicHappiness(ballot: number[], winners: number[]): number {
  const stars = winners.map((w) => ballot[w]).sort((a, b) => b - a)
  let sum = 0
  let max = 0
  stars.forEach((s, k) => {
    sum += s / (k + 1)
    max += MAX_STARS / (k + 1)
  })
  return sum / max
}

export type Election = {
  voters: Point[]
  candidates: Point[]
  ballots: number[][]
  rounds: Round[]
  winners: number[]
  happiness: number[]
}

export function runElection(
  seed: number,
  nVoters: number,
  nCandidates: number,
  seats: number,
): Election {
  const draw = sampler(seed)
  const candidates = Array.from({ length: nCandidates }, draw)
  const voters = Array.from({ length: nVoters }, draw)
  const ballots = voters.map((v) => starBallot(v, candidates))
  const rounds = allocatedScore(ballots, seats)
  const winners = rounds.map((r) => r.winner)
  const happiness = ballots.map((b) => harmonicHappiness(b, winners))
  return { voters, candidates, ballots, rounds, winners, happiness }
}
