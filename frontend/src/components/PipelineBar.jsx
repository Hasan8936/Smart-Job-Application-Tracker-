import React from 'react'
import { Link } from 'react-router-dom'
import { STATUS_META } from '../lib/status'
import StageTrack, { TRACK } from './StageTrack'

export default function PipelineBar({ applications, loading }) {
  const counts = {}
  applications.forEach((a) => { counts[a.status] = (counts[a.status] || 0) + 1 })
  const active = TRACK.reduce((sum, stage) => sum + (counts[stage] || 0), 0)
  const closed = ['REJECTED', 'WITHDRAWN'].filter((status) => counts[status])

  return (
    <section aria-labelledby="pipeline-heading" className="mb-10">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-3">
        <h2 id="pipeline-heading" className="font-display text-xl text-ink">
          {loading ? 'Your applications' : active === 0 ? 'No active applications yet' : `${active} active application${active === 1 ? '' : 's'}`}
        </h2>
        <Link to="/applications" className="text-sm font-medium text-ink-soft hover:text-accent">
          {closed.length ? `${closed.map((status) => `${counts[status]} ${STATUS_META[status].label.toLowerCase()}`).join(', ')}` : 'View all'}
        </Link>
      </div>
      <StageTrack counts={counts} loading={loading} linked />
    </section>
  )
}
