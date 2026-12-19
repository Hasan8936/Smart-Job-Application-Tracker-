import React, { useState } from 'react'
import { Bookmark, Bot, Check, ExternalLink, MapPin, Star, Wallet } from 'lucide-react'
import { formatSalary, formatPostedAt, formatFullDate, formatEmploymentType, jobBoard, safeHttpUrl } from '../lib/jobFormat'

function matchColor(score) {
  if (score >= 70) return 'text-status-offer'
  if (score >= 40) return 'text-status-interview'
  return 'text-muted'
}

export default function JobCard({ job, action, onAction, onOpen, onAutoApply }) {
  const [logoFailed, setLogoFailed] = useState(false)
  const [applying, setApplying] = useState(false)
  const isSaved = action === 'SAVED'
  const isBookmarked = action === 'BOOKMARKED'
  const isApplied = action === 'APPLIED'

  const salary = formatSalary(job)
  const posted = formatPostedAt(job.postedAt)
  const board = jobBoard(job.applyUrl)

  async function handleAutoApply(e) {
    e.stopPropagation()
    if (applying || !onAutoApply) return
    setApplying(true)
    try {
      await onAutoApply(job.id)
    } finally {
      setApplying(false)
    }
  }

  return (
    <article className="bg-surface border border-line rounded-xl2 p-4 sm:p-5 hover:border-accent/50 transition-colors">
      <div className="flex items-start gap-3">
        {job.logoUrl && !logoFailed ? (
          <img
            src={job.logoUrl}
            alt=""
            onError={() => setLogoFailed(true)}
            className="h-10 w-10 shrink-0 rounded-lg object-cover border border-line bg-white"
          />
        ) : (
          <div className="h-10 w-10 shrink-0 rounded-lg bg-accent-soft text-accent flex items-center justify-center font-display text-lg select-none">
            {(job.company || '?').slice(0, 1).toUpperCase()}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <button
            onClick={() => onOpen(job.id)}
            className="text-left font-display text-[17px] leading-snug text-ink hover:text-accent truncate max-w-full block"
          >
            {job.title || 'Untitled role'}
          </button>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-sm text-ink-soft truncate max-w-full">{job.company || 'Company unavailable'}</span>
            {job.entryLevel && (
              <span className="px-2 py-0.5 rounded-full bg-status-offerSoft text-status-offer text-[11px] font-medium" title="The job title says it's for freshers or juniors">Entry level</span>
            )}
            {job.smallCompany && (
              <span className="px-2 py-0.5 rounded-full bg-status-interviewSoft text-status-interview text-[11px] font-medium" title="The job board lists this company at 200 employees or fewer">Small company</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-muted">
            <span className="inline-flex items-center gap-1"><MapPin size={12} />{job.location || 'Location unavailable'}</span>
            {job.workMode && job.workMode.toLowerCase() !== (job.location || '').toLowerCase() && (
              <span className="capitalize">{job.workMode.toLowerCase()}</span>
            )}
            {job.employmentType && <span>{formatEmploymentType(job.employmentType)}</span>}
            <span
              className={`inline-flex items-center gap-1 ${salary?.estimated ? 'text-status-screening' : salary ? 'text-ink-soft font-medium' : ''}`}
              title={salary?.note || 'No salary listed, and not enough similar listed salaries to estimate one'}
            >
              <Wallet size={12} />
              {salary ? `${salary.estimated ? 'Est. ' : ''}${salary.text}` : 'Salary unavailable'}
            </span>
          </div>
        </div>

        {job.matchScore != null && (
          <div className="shrink-0 text-right">
            <div className={`font-display text-xl leading-none tabular-nums ${matchColor(job.matchScore)}`}>{Math.round(job.matchScore)}%</div>
            <div className="text-xs text-muted mt-1">match</div>
          </div>
        )}
      </div>

      {/* Description snippet */}
      {job.descriptionSnippet && (
        <p className="mt-2 text-xs text-muted line-clamp-2 leading-5">{job.descriptionSnippet}</p>
      )}

      {/* Skills row */}
      {job.skills && job.skills.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-3">
          {job.skills.slice(0, 6).map(skill => (
            <span key={skill} className="px-2 py-0.5 rounded-full bg-paper border border-line text-[11px] text-ink-soft">
              {skill}
            </span>
          ))}
          {job.skills.length > 6 && (
            <span className="px-2 py-0.5 rounded-full bg-paper border border-line text-[11px] text-muted">
              +{job.skills.length - 6} more
            </span>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-line">
        <span className="text-xs text-muted" title={formatFullDate(job.postedAt) || undefined}>
          {posted ? `Posted ${/^(Today|Yesterday)$/.test(posted) ? posted.toLowerCase() : posted}` : 'Posted date unavailable'}{board && ` · ${board}`}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            title={isSaved ? 'Saved' : 'Save job'}
            onClick={() => onAction(job.id, 'SAVED')}
            className={`h-9 w-9 rounded-lg flex items-center justify-center border transition-colors ${isSaved ? 'bg-accent border-accent text-white' : 'border-line hover:border-ink/30'}`}
          >
            <Star size={15} fill={isSaved ? 'currentColor' : 'none'} />
          </button>
          <button
            title={isBookmarked ? 'Bookmarked' : 'Bookmark job'}
            onClick={() => onAction(job.id, 'BOOKMARKED')}
            className={`h-9 w-9 rounded-lg flex items-center justify-center border transition-colors ${isBookmarked ? 'bg-paper border-ink text-ink' : 'border-line hover:border-ink/30'}`}
          >
            <Bookmark size={15} fill={isBookmarked ? 'currentColor' : 'none'} />
          </button>
          <button
            onClick={() => onAction(job.id, 'APPLIED')}
            className={`h-9 px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border transition-colors ${isApplied ? 'bg-status-offerSoft border-status-offer text-status-offer' : 'border-line text-ink hover:border-ink/30'}`}
          >
            <Check size={13} /> {isApplied ? 'Applied' : 'Mark applied'}
          </button>
          {onAutoApply && (
            <button
              title="Auto Apply (coming soon)"
              onClick={handleAutoApply}
              disabled={applying}
              className="h-9 px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border border-accent/40 text-accent hover:bg-accent-soft transition-colors disabled:opacity-50"
            >
              <Bot size={13} /> {applying ? 'Submitting…' : 'Auto Apply'}
            </button>
          )}
          <a
            href={safeHttpUrl(job.applyUrl) || undefined}
            target="_blank"
            rel="noreferrer"
            title="Opens the original job posting in a new tab"
            className="h-9 px-4 rounded-lg text-sm font-medium inline-flex items-center gap-1.5 btn-gradient"
          >
            Apply <ExternalLink size={14} />
          </a>
        </div>
      </div>
    </article>
  )
}
