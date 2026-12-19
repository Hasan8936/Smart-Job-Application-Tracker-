import React, { useEffect, useRef, useState } from 'react'
import {
  ChevronLeft, ChevronRight, Filter, Loader2, RefreshCw,
  Search, SlidersHorizontal, Sparkles, X
} from 'lucide-react'
import Layout from '../components/Layout'
import JobCard from '../components/JobCard'
import JobDetails, { AutoApplyComingSoon } from '../components/JobDetails'
import AppliedNotice from '../components/AppliedNotice'
import JobPreferencesModal from '../components/JobPreferencesModal'
import { getJobPreferences } from '../api/jobPreferences'
import {
  autoApply, checkAutoApplyConfigured, discoverJobs, followSync, generateJobDocument, getJob, getLastJobsVisit,
  listJobDocuments, listJobs, listNewJobs, markJobApplied,
  markJobsVisitedNow, readJobActions, setJobState, sourceLabel, syncSummary, updateJobDocument
} from '../api/jobs'

const BLANK = { q: '', location: '', employmentType: '', provider: '', postedAfter: '', postedBefore: '' }

const EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship']
const SORT_OPTIONS = [
  { value: 'bestChance,desc', label: 'Best chance first' },
  { value: 'postedAt,desc', label: 'Newest first' },
  { value: 'postedAt,asc', label: 'Oldest first' },
  { value: 'title,asc', label: 'Title A – Z' },
  { value: 'company,asc', label: 'Company A – Z' },
]

function daysAgo(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toISOString().slice(0, 10)
}

// `hours` also limits how far back Sync looks on the job boards.
const DATE_PRESETS = [
  { label: 'Any time', after: '', before: '' },
  { label: 'Past 24 h', after: daysAgo(1), before: '', hours: 24 },
  { label: 'Past week', after: daysAgo(7), before: '', hours: 168 },
  { label: 'Past month', after: daysAgo(30), before: '', hours: 720 },
]

const SEARCH_DEBOUNCE_MS = 350
// A typed search with no saved matches is fetched from the job boards once the user stops typing for this long.
const AUTO_FETCH_DELAY_MS = 1500

function activeFilterCount(filters) {
  return [filters.location, filters.employmentType, filters.postedAfter, filters.postedBefore]
    .filter(Boolean).length
}

function activeFilterChips(filters, setFilters) {
  const chips = []
  if (filters.location) chips.push({ label: `📍 ${filters.location}`, clear: () => setFilters(f => ({ ...f, location: '' })) })
  if (filters.employmentType) chips.push({ label: filters.employmentType, clear: () => setFilters(f => ({ ...f, employmentType: '' })) })
  if (filters.postedAfter || filters.postedBefore) {
    const preset = DATE_PRESETS.find(p => p.after === filters.postedAfter && p.before === filters.postedBefore)
    chips.push({ label: preset ? preset.label : 'Custom date', clear: () => setFilters(f => ({ ...f, postedAfter: '', postedBefore: '' })) })
  }
  return chips
}

/** Page numbers to show: first, last, and the current page with its neighbours; null marks a gap. */
function pageItems(current, total) {
  const shown = [...new Set([0, current - 1, current, current + 1, total - 1])].filter((p) => p >= 0 && p < total).sort((a, b) => a - b)
  return shown.flatMap((p, i) => (i > 0 && p - shown[i - 1] > 1 ? [null, p] : [p]))
}

export default function Discovery() {
  const [filters, setFilters] = useState(BLANK)
  const [draft, setDraft] = useState(BLANK)       // held while user types; applied on submit
  const [showFilters, setShowFilters] = useState(false)
  const [jobs, setJobs] = useState({ content: [], number: 0, totalPages: 0, totalElements: 0 })
  const [page, setPage] = useState(0)
  const [sort, setSort] = useState('bestChance,desc')
  // Indian jobs are always listed first; this narrows the list to India only.
  const [indiaOnly, setIndiaOnly] = useState(() => { try { return localStorage.getItem('discovery-india-only') === '1' } catch { return false } })
  const [actions, setActions] = useState(readJobActions())
  const [details, setDetails] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [documents, setDocuments] = useState([])
  const [documentLoading, setDocumentLoading] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [syncMessage, setSyncMessage] = useState('')
  const [newJobsCount, setNewJobsCount] = useState(0)
  const [showingOnlyNew, setShowingOnlyNew] = useState(false)
  const [sessionSince, setSessionSince] = useState(null)
  const [skyvernConfigured, setSkyvernConfigured] = useState(null) // null = loading, true/false = known
  const [autoApplyInfo, setAutoApplyInfo] = useState(false)
  const [appliedNotice, setAppliedNotice] = useState(null)
  const [prefsOpen, setPrefsOpen] = useState(false)
  const [prefs, setPrefs] = useState(null)

  const loadRequest = useRef(null)
  const syncFollower = useRef(null)
  // A sync runs for minutes; its refreshes must use the filters on screen then, not the ones it started with.
  const latestLoadJobs = useRef(null)
  latestLoadJobs.current = loadJobs
  useEffect(() => () => syncFollower.current?.abort(), [])
  // Search terms already fetched from the job boards this visit, so an empty result never re-scrapes in a loop.
  const autoFetched = useRef(new Set())
  useEffect(() => { loadJobs() }, [page, sort, filters, showingOnlyNew, indiaOnly])

  // Nothing saved yet for this search (e.g. "mechanical engineer", "customer care"): fetch it from LinkedIn and Indeed
  // instead of leaving the page blank until the user thinks to press Sync.
  useEffect(() => {
    const q = (filters.q || '').trim()
    if (loading || syncing || error || showingOnlyNew || page !== 0 || q.length < 3 || jobs.totalElements > 0) return undefined
    const key = q.toLowerCase()
    if (autoFetched.current.has(key)) return undefined
    const timer = setTimeout(() => {
      autoFetched.current.add(key)
      syncSources(`No saved jobs for "${q}" yet — searching LinkedIn and Indeed…`)
    }, AUTO_FETCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [loading, syncing, error, jobs, filters.q, page, showingOnlyNew])

  // Search as you type: apply the search text shortly after the user stops typing.
  useEffect(() => {
    if (draft.q === filters.q) return
    const timer = setTimeout(() => { setFilters(f => ({ ...f, q: draft.q })); setPage(0) }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [draft.q])

  function toggleIndiaOnly() {
    const next = !indiaOnly
    try { localStorage.setItem('discovery-india-only', next ? '1' : '0') } catch { /* storage unavailable */ }
    setIndiaOnly(next)
    setPage(0)
  }
  useEffect(() => { checkForNewJobs() }, [])
  useEffect(() => {
    checkAutoApplyConfigured()
      .then(d => setSkyvernConfigured(d.configured))
      .catch(() => setSkyvernConfigured(false))
  }, [])

  async function checkForNewJobs() {
    const since = getLastJobsVisit()
    setSessionSince(since)
    try {
      const result = await listNewJobs(since ? { since, size: 1 } : { size: 1 })
      setNewJobsCount(result.totalElements || 0)
    } catch { /* badge is non-critical */ }
    finally { markJobsVisitedNow() }
  }

  const INDIA_CITIES = [
    'Bangalore', 'Hyderabad', 'Delhi', 'Noida', 'Gurgaon', 'Chennai', 'Pune', 'Mumbai',
    'Chandigarh', 'Lucknow',
  ]

  async function openPreferences() {
    try { setPrefs(await getJobPreferences()) } catch { /* open with empty form */ }
    setPrefsOpen(true)
  }

  // Saved preferences replace the search: fetch fresh jobs for the saved roles (the backend's default when no keywords).
  function onPreferencesSaved(saved) {
    setPrefs(saved); setPrefsOpen(false)
    setDraft(d => ({ ...d, q: '' })); setFilters(f => ({ ...f, q: '' }))
    syncSources(`Searching LinkedIn and Indeed for ${saved.roles.slice(0, 3).join(', ')}…`, { ignoreSearch: true })
  }

  async function syncSources(startMessage, options = {}) {
    const follower = new AbortController()
    syncFollower.current?.abort()
    syncFollower.current = follower
    try {
      setSyncing(true); setError('')
      setSyncMessage(typeof startMessage === 'string' ? startMessage : 'Connecting to job boards…')
      // What's in the search box is searched on the job boards; with nothing typed, the backend searches the
      // roles from your universal resume / profile.
      const keywords = options.ignoreSearch ? '' : (draft.q || filters.q || '').trim()
      if (keywords) autoFetched.current.add(keywords.toLowerCase())
      const body = { locations: [filters.location || draft.location || 'India'] }
      if (keywords) body.keywords = keywords
      const preset = DATE_PRESETS.find(p => p.after === filters.postedAfter && p.before === filters.postedBefore)
      if (preset?.hours) body.postedWithinHours = preset.hours
      if (!options.ignoreSearch && keywords !== filters.q) setFilters(f => ({ ...f, q: keywords }))

      const { syncId } = await discoverJobs(body)

      let shown = 0
      const result = await followSync(syncId, (progress) => {
        if (progress.currentProvider) {
          setSyncMessage(`Searching ${sourceLabel(progress.currentProvider)}… ${progress.totalSaved} job${progress.totalSaved === 1 ? '' : 's'} found so far.`)
        }
        // Sources are saved one by one, so show the first ones while the slower ones finish.
        if (!progress.done && progress.totalSaved > shown) {
          shown = progress.totalSaved
          latestLoadJobs.current({ quiet: true })
        }
      }, { signal: follower.signal })
      if (follower.signal.aborted) return
      setSyncMessage(syncSummary(result))

      setPage(0)
      await latestLoadJobs.current({ quiet: true, page: 0 })
      try {
        const r = await listNewJobs(sessionSince ? { since: sessionSince, size: 1 } : { size: 1 })
        setNewJobsCount(r.totalElements || 0)
      } catch { /* non-critical */ }
    } catch (e) {
      if (follower.signal.aborted) return
      setSyncMessage('')
      setError(e.response?.data?.error || 'Could not reach the job boards. The service may be starting up, so try Sync again in 30 seconds.')
    } finally { if (syncFollower.current === follower) setSyncing(false) }
  }

  /** `quiet` keeps the current list on screen while the new one loads. */
  async function loadJobs({ quiet = false, page: wanted = page } = {}) {
    // Only the newest search counts: cancel one still in flight so a slow old reply can't overwrite it.
    loadRequest.current?.abort()
    const request = new AbortController()
    loadRequest.current = request
    try {
      if (!quiet) setLoading(true)
      setError('')
      const country = indiaOnly ? 'IN' : undefined
      const result = showingOnlyNew
        ? await listNewJobs({ ...filters, country, since: sessionSince || undefined, page: wanted, size: 10, sort }, { signal: request.signal })
        : await listJobs({ ...filters, country, page: wanted, size: 10, sort }, { signal: request.signal })
      if (!request.signal.aborted) setJobs(result)
    } catch (e) {
      if (request.signal.aborted || e?.code === 'ERR_CANCELED') return
      setError('Could not load discovered jobs. Try again.')
    } finally {
      if (loadRequest.current === request) setLoading(false)
    }
  }

  function applySearch(e) {
    e.preventDefault()
    setFilters({ ...draft })
    setPage(0)
  }

  function clearAllFilters() {
    setFilters(BLANK)
    setDraft(BLANK)
    setPage(0)
  }

  async function openDetails(id) {
    try { setDetails(await getJob(id)); setDocuments(await listJobDocuments(id)) }
    catch { setError('Could not load job details.') }
  }

  async function action(id, value) {
    try {
      if (value === 'APPLIED') {
        await markJobApplied(id)
        setAppliedNotice({ company: jobs.content.find(job => job.id === id)?.company })
      } else await setJobState(id, value)
      setActions(current => ({ ...current, [id]: value }))
    } catch { setError('Could not update this job action.') }
  }

  async function handleAutoApply(id) {
    if (skyvernConfigured !== true) { setAutoApplyInfo(true); return }
    try {
      const data = await autoApply(id)
      if (data.status === 'PENDING') {
        setError(null)
        // optimistically mark applied
        setActions(current => ({ ...current, [id]: 'APPLIED' }))
      }
    } catch (e) {
      setError(e.response?.data?.error || 'Auto-apply failed. Make sure Skyvern is configured.')
    }
  }

  async function generate(type) {
    if (!details) return
    try {
      setDocumentLoading(true)
      const doc = await generateJobDocument(details.id, type)
      setDocuments(current => [doc, ...current])
    } catch (e) { setError(e.response?.data?.error || 'Could not generate this draft.') }
    finally { setDocumentLoading(false) }
  }

  async function saveDocument(document) {
    try {
      const saved = await updateJobDocument(document.id, document.content)
      setDocuments(current => current.map(item => item.id === saved.id ? saved : item))
    } catch { setError('Could not save this draft.') }
  }

  function toggleNew() { setShowingOnlyNew(v => !v); setPage(0) }

  const chips = activeFilterChips(filters, (fn) => { setFilters(fn); setDraft(fn); setPage(0) })
  const filterCount = activeFilterCount(filters)
  const activePreset = DATE_PRESETS.find(p => p.after === filters.postedAfter && p.before === filters.postedBefore) || null

  return (
    <Layout title="Discover jobs" subtitle="Fresh roles from LinkedIn, Indeed and company career pages">

      {/* ── Search bar ── */}
      <form onSubmit={applySearch} className="bg-surface border border-line rounded-xl2 shadow-card overflow-hidden mb-4">
        <div className="flex items-center gap-2 p-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
            <input
              value={draft.q}
              onChange={e => setDraft({ ...draft, q: e.target.value })}
              placeholder="Search role, company, skill or city — e.g. react developer bangalore"
              className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-line bg-paper text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters(v => !v)}
            className={`relative inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border text-sm font-medium transition-colors ${showFilters ? 'border-accent text-accent bg-accent/5' : 'border-line text-ink-soft'}`}
          >
            <Filter size={15} />
            Filters
            {filterCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-accent text-white text-[10px] flex items-center justify-center font-mono">
                {filterCount}
              </span>
            )}
          </button>
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg btn-gradient text-sm font-medium">
            Search
          </button>
        </div>

        {/* ── Expanded filter panel ── */}
        {showFilters && (
          <div className="border-t border-line px-3 pb-3 pt-3 space-y-3">
            {/* Date presets */}
            <div>
              <p className="text-xs font-medium text-muted mb-1.5 uppercase tracking-wide">Posted</p>
              <div className="flex flex-wrap gap-1.5">
                {DATE_PRESETS.map(preset => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => { setDraft(d => ({ ...d, postedAfter: preset.after, postedBefore: preset.before })) }}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${draft.postedAfter === preset.after && draft.postedBefore === preset.before ? 'bg-accent text-white border-accent' : 'border-line text-ink-soft hover:border-ink/30'}`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Employment type */}
            <div>
              <p className="text-xs font-medium text-muted mb-1.5 uppercase tracking-wide">Employment type</p>
              <div className="flex flex-wrap gap-1.5">
                {EMPLOYMENT_TYPES.map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setDraft(d => ({ ...d, employmentType: d.employmentType === t ? '' : t }))}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${draft.employmentType === t ? 'bg-accent text-white border-accent' : 'border-line text-ink-soft hover:border-ink/30'}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Location */}
            <div>
              <p className="text-xs font-medium text-muted mb-1 uppercase tracking-wide">Location</p>
              <input
                placeholder="e.g. Bangalore, Hyderabad (default: India)"
                value={draft.location}
                onChange={e => setDraft({ ...draft, location: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-line bg-paper text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {INDIA_CITIES.map(city => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => setDraft({ ...draft, location: city })}
                    className={`px-2 py-0.5 rounded-full text-xs border transition-colors ${draft.location === city ? 'bg-accent text-white border-accent' : 'border-line text-muted hover:border-accent hover:text-accent'}`}
                  >
                    {city}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => { setDraft(BLANK) }}
                className="text-xs text-muted hover:text-ink underline"
              >
                Clear filters
              </button>
              <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg btn-gradient text-xs font-medium">
                Apply filters
              </button>
            </div>
          </div>
        )}
      </form>

      {/* ── Active filter chips ── */}
      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 mb-4">
          <span className="text-xs text-muted">Active filters:</span>
          {chips.map((chip, i) => (
            <span key={i} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-accent/10 border border-accent/20 text-xs text-accent font-medium">
              {chip.label}
              <button onClick={chip.clear} className="hover:text-accent-dark ml-0.5" aria-label="Remove filter">
                <X size={11} />
              </button>
            </span>
          ))}
          <button onClick={clearAllFilters} className="text-xs text-muted hover:text-ink underline ml-1">
            Clear all
          </button>
        </div>
      )}

      {/* ── Results header ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-3">
          <p className="text-sm text-ink font-medium">
            {loading ? 'Loading…' : `${jobs.totalElements ?? 0} role${jobs.totalElements === 1 ? '' : 's'}`}
          </p>
          {newJobsCount > 0 && (
            <button
              onClick={toggleNew}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${showingOnlyNew ? 'btn-gradient' : 'border border-line text-ink-soft'}`}
            >
              <Sparkles size={13} />
              {showingOnlyNew ? 'Showing new' : `${newJobsCount} new`}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleIndiaOnly}
            aria-pressed={indiaOnly}
            title="Indian jobs are always shown first; turn on to hide jobs outside India"
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${indiaOnly ? 'border-accent bg-accent/10 text-accent' : 'border-line text-ink-soft hover:border-ink/30'}`}
          >
            India only
          </button>
          <select
            value={sort}
            onChange={e => { setSort(e.target.value); setPage(0) }}
            className="px-3 py-1.5 rounded-lg border border-line bg-surface text-xs focus:outline-none focus:ring-2 focus:ring-accent/30"
          >
            {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <button
            type="button"
            onClick={openPreferences}
            title="Roles, locations and job type used for your recommendations and for Sync with an empty search box"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line text-ink-soft text-xs font-medium hover:border-ink/30 transition-colors"
          >
            <SlidersHorizontal size={13} /> Preferences
          </button>
          <button
            onClick={syncSources}
            disabled={syncing}
            title="Fetch fresh jobs for what's in the search box — or, if it's empty, for the roles in your job preferences"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line text-ink-soft text-xs font-medium disabled:opacity-50 hover:border-ink/30 transition-colors"
          >
            {syncing ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
            {syncing ? 'Syncing…' : 'Sync'}
          </button>
        </div>
      </div>

      {syncMessage && <p className="text-sm text-ink-soft mb-3" role="status">{syncMessage}</p>}
      {sort === 'bestChance,desc' && !loading && jobs.content?.length > 0 && (
        <p className="text-xs text-muted mb-3">Best chance first puts recent jobs at smaller companies on top, with entry-level titles first unless your preferences say you're experienced.</p>
      )}
      {error && (
        <div className="border border-status-rejected/30 bg-status-rejectedSoft text-status-rejected rounded-lg p-3 text-sm mb-4">
          {error}
        </div>
      )}

      {/* ── Job list ── */}
      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-surface border border-line rounded-xl2 shadow-card p-4">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-lg bg-paper shrink-0" />
                <div className="flex-1 space-y-2 pt-0.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="h-4 w-48 bg-paper rounded" />
                    <div className="h-5 w-16 bg-paper rounded-full" />
                  </div>
                  <div className="h-3 w-36 bg-paper rounded" />
                  <div className="flex gap-2">
                    <div className="h-5 w-20 bg-paper rounded-full" />
                    <div className="h-5 w-24 bg-paper rounded-full" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : jobs.content?.length === 0 ? (
        <div className="bg-surface border border-dashed border-line rounded-xl2 p-10 text-center">
          <Search size={32} className="mx-auto text-muted mb-3" />
          <h2 className="font-display text-lg">{syncing ? 'Searching LinkedIn and Indeed…' : 'No jobs found'}</h2>
          <p className="text-sm text-muted mt-1">
            {syncing
              ? 'Fetching fresh listings for your search. This can take up to a minute.'
              : <>{filterCount > 0 ? 'Try removing some filters, or ' : 'Try '}run a discovery sync to pull fresh listings.</>}
          </p>
          {filterCount > 0 && (
            <button onClick={clearAllFilters} className="mt-3 text-sm text-accent underline">Clear filters</button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {jobs.content.map(job => (
            <JobCard key={job.id} job={job} action={actions[job.id]} onAction={action} onOpen={openDetails} onAutoApply={handleAutoApply} />
          ))}
        </div>
      )}

      {/* ── Pagination ── */}
      {jobs.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-6">
          <button
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
            className="h-9 w-9 rounded-full border border-line flex items-center justify-center disabled:opacity-40 hover:border-ink/30 transition-colors"
            aria-label="Previous page"
          >
            <ChevronLeft size={16} />
          </button>
          <div className="flex items-center gap-1">
            {pageItems(page, jobs.totalPages).map((item, i) => item === null
              ? <span key={`gap-${i}`} className="text-muted text-sm px-1">…</span>
              : (
                <button
                  key={item}
                  onClick={() => setPage(item)}
                  aria-label={`Page ${item + 1}`}
                  aria-current={item === page ? 'page' : undefined}
                  className={`h-9 min-w-9 px-2 rounded-lg text-sm font-medium transition-colors ${item === page ? 'btn-gradient' : 'border border-line text-ink-soft hover:border-ink/30'}`}
                >
                  {item + 1}
                </button>
              ))}
          </div>
          <button
            disabled={page + 1 >= jobs.totalPages}
            onClick={() => setPage(page + 1)}
            className="h-9 w-9 rounded-full border border-line flex items-center justify-center disabled:opacity-40 hover:border-ink/30 transition-colors"
            aria-label="Next page"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      <JobDetails
        job={details}
        onClose={() => setDetails(null)}
        onGenerate={generate}
        documents={documents}
        onSaveDocument={saveDocument}
        autoApplyAvailable={skyvernConfigured === true}
      />
      <AutoApplyComingSoon open={autoApplyInfo} onClose={() => setAutoApplyInfo(false)} />
      <AppliedNotice notice={appliedNotice} onClose={() => setAppliedNotice(null)} />
      <JobPreferencesModal open={prefsOpen} mode="edit" initial={prefs} onClose={() => setPrefsOpen(false)} onSaved={onPreferencesSaved} />
    </Layout>
  )
}
