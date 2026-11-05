import { useMemo, useState, type PointerEvent } from 'react'
import { useCssVars } from '../useCssVars.ts'
import { MAX_STARS, mixture, runElection } from './sim.ts'
import './pr2d.css'

const N_VOTERS = 600
const N_CANDIDATES = 10
const SEATS = 3
const SIZE = 640
const PAD = 24
const NAMES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const ORDINAL = ['1st', '2nd', '3rd', '4th', '5th']

// Single-hue sequential ramp, light (unhappy) to dark (happy).
const RAMP = [
  '#cce3fd', '#b6d5f8', '#9dc8f7', '#84b9f3', '#6aabf1', '#519ced', '#338ced',
  '#257de0', '#2370cd', '#1b64be', '#1757ac', '#0f4a96', '#0e3d7e',
].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)))

function rampColor(t: number) {
  const p = Math.min(Math.max(t, 0), 1) * (RAMP.length - 1)
  const i = Math.min(Math.floor(p), RAMP.length - 2)
  const f = p - i
  const c = RAMP[i].map((v, k) => Math.round(v + (RAMP[i + 1][k] - v) * f))
  return `rgb(${c[0]},${c[1]},${c[2]})`
}

const pct = (x: number) => `${Math.round(x * 100)}%`
const stars = (n: number) => `${n}★`

const CSS_VARS = ['mode'] as const

function Pr2dCaseStudy() {
  const dark = useCssVars(CSS_VARS).mode === 'dark'
  const [seed, setSeed] = useState(9)
  const [hover, setHover] = useState<number | null>(null)

  const el = useMemo(
    () => runElection(seed, N_VOTERS, N_CANDIDATES, SEATS),
    [seed],
  )

  const view = useMemo(() => {
    const pts = [...el.voters, ...el.candidates]
    const xs = pts.map((p) => p.x)
    const ys = pts.map((p) => p.y)
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2
    const half =
      (Math.max(
        Math.max(...xs) - Math.min(...xs),
        Math.max(...ys) - Math.min(...ys),
      ) /
        2) *
      1.04
    const k = (SIZE - 2 * PAD) / (2 * half)
    const ticks = Array.from({ length: 21 }, (_, i) => i - 10)
    return {
      x: (x: number) => PAD + (x - (cx - half)) * k,
      y: (y: number) => SIZE - PAD - (y - (cy - half)) * k,
      ticks,
    }
  }, [el])

  const seatOf = (c: number) => el.winners.indexOf(c)

  const lo = Math.min(...el.happiness)
  const hi = Math.max(...el.happiness)
  const voterDots = useMemo(() => {
    // The ramp spans the observed range so differences between voters show,
    // and runs toward the page colour at the unhappy end in either theme.
    const shade = (h: number) => {
      const t = hi > lo ? (h - lo) / (hi - lo) : 1
      return rampColor(dark ? 1 - t : t)
    }
    return el.voters.map((v, i) => (
        <circle
          key={i}
          cx={view.x(v.x)}
          cy={view.y(v.y)}
          r={4}
          fill={shade(el.happiness[i])}
          stroke="var(--surface)"
          strokeWidth={1}
        />
    ))
  }, [el, view, lo, hi, dark])

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - rect.left) / rect.width) * SIZE
    const py = ((e.clientY - rect.top) / rect.height) * SIZE
    let best = -1
    let bestD = 24 ** 2
    el.voters.forEach((v, i) => {
      const d = (view.x(v.x) - px) ** 2 + (view.y(v.y) - py) ** 2
      if (d < bestD) {
        bestD = d
        best = i
      }
    })
    setHover(best < 0 ? null : best)
  }

  const mean = el.happiness.reduce((a, b) => a + b, 0) / N_VOTERS
  const bestStars = el.ballots.map((b) =>
    Math.max(...el.winners.map((w) => b[w])),
  )
  const hasFavourite = bestStars.filter((s) => s === MAX_STARS).length
  const starTotals = el.candidates.map((_, c) =>
    el.ballots.reduce((a, b) => a + b[c], 0),
  )

  const hv = hover === null ? null : el.voters[hover]

  return (
    <article className="article pr2d">
      <p className="kicker">Case study 2</p>
      <h1>Who is happy with three STAR-PR winners?</h1>
      <p className="lede">
        {N_VOTERS} voters are drawn from a mixture of {mixture.length} Gaussians
        in a 2D political-preference space, and so are {N_CANDIDATES}{' '}
        candidates. Each voter gives their nearest candidate {MAX_STARS} stars,
        their farthest 0, and spaces the rest linearly by distance. STAR-PR
        (Allocated Score) then fills {SEATS} seats. Voters are shaded by
        harmonic happiness with the winning set.
      </p>

      <div className="pr2d-controls">
        <label>
          Electorate seed{' '}
          <input
            type="number"
            value={seed}
            onChange={(e) => setSeed(Number(e.target.value) || 0)}
          />
        </label>
        <button type="button" onClick={() => setSeed((s) => s + 1)}>
          New electorate
        </button>
      </div>

      <section className="stat-row" aria-label="Summary">
        <div className="stat">
          <span className="stat-value">{mean.toFixed(2)}</span>
          <span className="stat-label">mean harmonic happiness (0–1)</span>
        </div>
        <div className="stat">
          <span className="stat-value">{pct(hasFavourite / N_VOTERS)}</span>
          <span className="stat-label">gave a winner {stars(MAX_STARS)}</span>
        </div>
        <div className="stat">
          <span className="stat-value">{lo.toFixed(2)}</span>
          <span className="stat-label">least happy voter</span>
        </div>
      </section>

      <h2>Who is happy with the three winners?</h2>
      <div className="panel">
        <div className="pr2d-legend">
          <span>
            <span>{lo.toFixed(2)} least happy</span>
            <span
              className="pr2d-ramp"
              style={{
                background: `linear-gradient(to right, ${[0, 0.25, 0.5, 0.75, 1]
                  .map((t) => rampColor(dark ? 1 - t : t))
                  .join(',')})`,
              }}
            />
            <span>{hi.toFixed(2)} happiest voter</span>
          </span>
          <span>
            <svg width="16" height="16" viewBox="-8 -8 16 16" aria-hidden="true">
              <rect x="-5" y="-5" width="10" height="10" transform="rotate(45)" fill="var(--ink)" />
            </svg>
            winner
          </span>
          <span>
            <svg width="16" height="16" viewBox="-8 -8 16 16" aria-hidden="true">
              <circle r="4.5" fill="var(--surface)" stroke="var(--ink)" strokeWidth="1.5" />
            </svg>
            other candidate
          </span>
        </div>

        <div className="pr2d-plot">
          <svg
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            role="img"
            aria-label={`Scatter of ${N_VOTERS} simulated voters shaded by harmonic happiness, with ${N_CANDIDATES} candidates. Winners: ${el.winners.map((w) => NAMES[w]).join(', ')}.`}
            onPointerMove={onMove}
            onPointerLeave={() => setHover(null)}
          >
            {view.ticks.map((t) => (
              <g key={t} stroke="var(--grid)" strokeWidth={1}>
                <line x1={view.x(t)} x2={view.x(t)} y1={0} y2={SIZE} />
                <line y1={view.y(t)} y2={view.y(t)} x1={0} x2={SIZE} />
              </g>
            ))}
            <text x={SIZE - 8} y={SIZE - 8} textAnchor="end" className="axis-title">
              political axis 1 →
            </text>
            <text x={8} y={16} className="axis-title">
              ↑ political axis 2
            </text>
            {voterDots}
            {hv && (
              <circle
                cx={view.x(hv.x)}
                cy={view.y(hv.y)}
                r={7}
                fill="none"
                stroke="var(--ink)"
                strokeWidth={2}
              />
            )}
            {el.candidates.map((c, i) => {
              const seat = seatOf(i)
              const won = seat >= 0
              return (
                <g key={i} transform={`translate(${view.x(c.x)},${view.y(c.y)})`}>
                  {won ? (
                    <rect
                      x={-7}
                      y={-7}
                      width={14}
                      height={14}
                      transform="rotate(45)"
                      fill="var(--ink)"
                      stroke="var(--surface)"
                      strokeWidth={2}
                    />
                  ) : (
                    <circle r={5} fill="var(--surface)" stroke="var(--ink)" strokeWidth={1.5} />
                  )}
                  <text
                    x={won ? 14 : 9}
                    y={4.5}
                    className={won ? 'cand-label won' : 'cand-label'}
                  >
                    {NAMES[i]}
                    {won ? ` (${ORDINAL[seat]})` : ''}
                  </text>
                </g>
              )
            })}
          </svg>
          {hover !== null && hv && (
            <div
              className="pr2d-tip"
              style={{
                left: `${(view.x(hv.x) / SIZE) * 100}%`,
                top: `${(view.y(hv.y) / SIZE) * 100}%`,
                transform: `translate(${view.x(hv.x) > SIZE * 0.6 ? 'calc(-100% - 12px)' : '12px'}, ${view.y(hv.y) > SIZE * 0.7 ? 'calc(-100% - 12px)' : '12px'})`,
              }}
            >
              <div>
                <strong>{el.happiness[hover].toFixed(2)}</strong> harmonic
                happiness
              </div>
              {el.winners.map((w) => (
                <div key={w}>
                  <strong>{stars(el.ballots[hover][w])}</strong> for {NAMES[w]}
                </div>
              ))}
            </div>
          )}
        </div>
        <p className="note">
          Simulated data. Harmonic happiness: a voter's stars for the winners,
          sorted best-first and weighted 1, ½, ⅓, divided by the maximum
          possible. Hover a voter to see their ballot for the winners.
        </p>
      </div>

      <h2>The count, round by round</h2>
      <div className="panel">
        <p>
          Each round the candidate with the most weighted stars takes a seat,
          and one quota ({N_VOTERS / SEATS} ballots) of their strongest
          supporters is used up before the next round.
        </p>
        <div className="table-scroll">
          <table className="data">
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Position</th>
                <th>Total stars</th>
                {el.rounds.map((_, r) => (
                  <th key={r}>Round {r + 1}</th>
                ))}
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              {el.candidates.map((c, i) => {
                const seat = seatOf(i)
                return (
                  <tr key={i} className={seat >= 0 ? 'won' : undefined}>
                    <td>{NAMES[i]}</td>
                    <td>
                      ({c.x.toFixed(2)}, {c.y.toFixed(2)})
                    </td>
                    <td>{starTotals[i]}</td>
                    {el.rounds.map((round, r) => (
                      <td key={r}>
                        {seat >= 0 && seat < r ? '—' : round.totals[i].toFixed(0)}
                      </td>
                    ))}
                    <td>{seat >= 0 ? `${ORDINAL[seat]} seat` : ''}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </article>
  )
}

export default Pr2dCaseStudy
