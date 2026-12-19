import React from 'react'
import { Link } from 'react-router-dom'
import { PIPELINE_STAGES, STATUS_META } from '../lib/status'

/** The stages an application moves through, in order. Closed ones (rejected, withdrawn) left the track. */
export const TRACK = PIPELINE_STAGES.filter((stage) => stage !== 'REJECTED')

/** Stages as one connected, coloured track. A stage takes its colour only when something is in it. */
export default function StageTrack({ counts, loading = false, linked = false }) {
  return (
    <ol className="flex overflow-hidden rounded-xl2">
      {TRACK.map((stage, i) => {
        const meta = STATUS_META[stage]
        const count = counts?.[stage] || 0
        const body = (
          <>
            <span className={`block font-display text-3xl sm:text-5xl leading-none tabular-nums ${count ? 'text-ink' : 'text-muted'}`}>
              {loading ? '\u2013' : count}
            </span>
            <span className={`block mt-2 text-[11px] sm:text-sm font-semibold truncate ${count ? meta.text : 'text-muted'}`}>{meta.label}</span>
          </>
        )
        const inner = `block h-full py-4 sm:py-6 pr-1 sm:pr-3 ${i === 0 ? 'pl-3 sm:pl-6' : 'pl-5 sm:pl-9'}`
        return (
          <li key={stage} className={`stage flex-1 min-w-0 ${count ? meta.bg : 'bg-paper'}`}>
            {linked
              ? <Link to={`/applications?status=${stage}`} className={`${inner} hover:bg-ink/5 focus-visible:bg-ink/10`}>{body}</Link>
              : <div className={inner}>{body}</div>}
          </li>
        )
      })}
    </ol>
  )
}
