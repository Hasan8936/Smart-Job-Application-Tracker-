import React, { useContext, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Plus, ArrowRight, CheckCircle2, Mail, CalendarDays, Loader2, Link2, Unlink, RefreshCw, Radio, SlidersHorizontal
} from 'lucide-react'
import api from '../api/axios'
import Layout from '../components/Layout'
import PipelineBar from '../components/PipelineBar'
import ApplicationCard from '../components/ApplicationCard'
import ApplicationDrawer from '../components/ApplicationDrawer'
import ScoreRing from '../components/ScoreRing'
import TopCompanies from '../components/TopCompanies'
import { AuthContext } from '../context/AuthContext'
import { listJobs, readJobActions, markJobApplied, setJobState, discoverJobs, followSync, sourceLabel, syncSummary } from '../api/jobs'
import AppliedNotice from '../components/AppliedNotice'
import { getMatchingResume } from '../api/resumeBuilder'
import JobCard from '../components/JobCard'
import JobDetails from '../components/JobDetails'
import JobPreferencesModal from '../components/JobPreferencesModal'
import SupportChatbot from '../components/SupportChatbot'
import { getJobPreferences, listRecommendedJobs } from '../api/jobPreferences'
import { getGmailStatus, beginGmailConnect, disconnectGmail } from '../api/gmail'
import { getCalendarStatus, getCalendarConnectUrl, disconnectCalendar } from '../api/calendar'

function ConnectedServicesCard() {
  const [gmail, setGmail] = useState(null)
  const [calendar, setCalendar] = useState(null)
  const [gmailBusy, setGmailBusy] = useState(false)
  const [calBusy, setCalBusy] = useState(false)

  useEffect(() => {
    getGmailStatus().then(setGmail).catch(() => setGmail({ connected: false }))
    getCalendarStatus().then(r => setCalendar(r.data)).catch(() => setCalendar({ connected: false, configured: false }))
  }, [])

  async function connectGmail() {
    setGmailBusy(true)
    try {
      const { authorizationUrl } = await beginGmailConnect()
      window.location.href = authorizationUrl
    } catch { setGmailBusy(false) }
  }

  async function handleDisconnectGmail() {
    setGmailBusy(true)
    try { await disconnectGmail(); setGmail({ connected: false }) }
    finally { setGmailBusy(false) }
  }

  async function connectCalendar() {
    setCalBusy(true)
    try {
      const { data } = await getCalendarConnectUrl()
      window.location.href = data.url
    } catch { setCalBusy(false) }
  }

  async function handleDisconnectCalendar() {
    setCalBusy(true)
    try { await disconnectCalendar(); setCalendar(prev => ({ ...prev, connected: false })) }
    finally { setCalBusy(false) }
  }

  const services = [
    {
      key: 'gmail',
      label: 'Gmail',
      desc: 'Auto-detect job emails and update your applications',
      icon: Mail,
      connected: gmail?.connected,
      configured: true,
      busy: gmailBusy,
      onConnect: connectGmail,
      onDisconnect: handleDisconnectGmail,
    },
    {
      key: 'calendar',
      label: 'Google Calendar',
      desc: 'Sync interview events and get smart reminders',
      icon: CalendarDays,
      connected: calendar?.connected,
      configured: calendar?.configured !== false,
      busy: calBusy,
      onConnect: connectCalendar,
      onDisconnect: handleDisconnectCalendar,
    },
  ]

  return (
    <section className="bg-surface border border-line rounded-xl2 shadow-card p-5">
      <h2 className="font-display text-[15px] text-ink mb-3">Connected accounts</h2>
      <ul className="space-y-4">
        {services.map(({ key, label, desc, icon: Icon, connected, configured, busy, onConnect, onDisconnect }) => (
          <li key={key} className="flex items-start gap-3">
            <Icon size={16} className={`mt-0.5 shrink-0 ${connected ? 'text-accent' : 'text-muted'}`} />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-x-2">
                <span className="text-sm font-medium text-ink inline-flex items-center gap-1.5">
                  {label}
                  {connected && <CheckCircle2 size={13} className="text-status-offer" aria-label="Connected" />}
                </span>
                {!configured ? (
                  <span className="text-xs text-muted">Not available</span>
                ) : (
                  <button
                    onClick={connected ? onDisconnect : onConnect}
                    disabled={busy}
                    className={`inline-flex items-center gap-1 text-xs font-medium disabled:opacity-50 ${connected ? 'text-ink-soft hover:text-status-rejected' : 'text-accent hover:opacity-80'}`}
                  >
                    {busy ? <Loader2 size={12} className="animate-spin" /> : connected ? <Unlink size={12} /> : <Link2 size={12} />}
                    {connected ? 'Disconnect' : 'Connect'}
                  </button>
                )}
              </div>
              {!connected && <p className="text-xs text-muted leading-snug mt-0.5">{desc}</p>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

const REMINDER_LABEL = { INTERVIEW: 'Interview', ASSESSMENT: 'Assessment', DEADLINE: 'Deadline', FOLLOW_UP: 'Follow up' }

/** One row per event: an interview has several reminders (24 h and 2 h before), but it happens once. */
function upcomingEvents(reminders) {
  const events = new Map()
  for (const item of reminders) {
    const at = item.eventAt || item.remindAt
    const key = item.eventAt ? `${item.type}|${item.message || ''}|${at}` : item.id
    if (!events.has(key)) events.set(key, { ...item, at })
  }
  return [...events.values()].sort((a, b) => new Date(a.at) - new Date(b.at))
}

function ComingUpCard() {
  const [reminders, setReminders] = useState(null) // null = loading
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    api.get('/reminders/upcoming').then((res) => setReminders(upcomingEvents(res.data || []))).catch(() => setFailed(true))
  }, [])

  return (
    <section className="bg-surface border border-line rounded-xl2 shadow-card p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-display text-[15px] text-ink">Coming up</h2>
        <Link to="/reminders" className="text-xs font-medium text-ink-soft hover:text-accent">Reminders</Link>
      </div>
      {failed ? (
        <p className="text-sm text-muted">Reminders couldn't load. Refresh to try again.</p>
      ) : reminders === null ? (
        <div className="h-4 w-40 bg-paper rounded animate-pulse" />
      ) : reminders.length === 0 ? (
        <p className="text-sm text-muted">Nothing scheduled. <Link to="/reminders" className="text-accent hover:opacity-80">Add a follow-up</Link> for an application you're waiting on.</p>
      ) : (
        <ul className="space-y-3">
          {reminders.slice(0, 3).map((item) => (
            <li key={item.id} className="min-w-0">
              <p className="text-sm text-ink truncate">{item.message || REMINDER_LABEL[item.type] || 'Reminder'}</p>
              <p className="text-xs text-muted">
                {item.message && REMINDER_LABEL[item.type] ? `${REMINDER_LABEL[item.type]}, ` : ''}
                {item.at && new Date(item.at).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function timeGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

const emptyForm = { companyName: '', roleTitle: '', jobDescription: '', status: 'APPLIED', appliedDate: '' }

function JobSyncStatusCard({ status, onSync }) {
  const running = status.phase === 'running'
  const complete = status.phase === 'success'
  const failed = status.phase === 'error'
  return (
    <section className="rounded-xl2 border border-line bg-surface shadow-card p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-[15px] text-ink">Job sources</h2>
        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${complete ? 'bg-status-offerSoft text-status-offer' : failed ? 'bg-status-rejectedSoft text-status-rejected' : 'bg-accent-soft text-accent'}`}>
          {running ? 'Searching' : complete ? 'Done' : failed ? 'Needs attention' : 'Ready'}
        </span>
      </div>
      <p className="text-sm text-ink-soft mt-2" role="status">{status.message}</p>
      <button type="button" onClick={onSync} disabled={running} className="mt-3 inline-flex items-center gap-1.5 border border-line rounded-lg px-3 py-2 text-xs font-medium text-ink hover:border-accent/50 disabled:opacity-60">
        {running ? <RefreshCw size={13} className="animate-spin" /> : <Radio size={13} />} {running ? 'Searching…' : 'Find new jobs'}
      </button>
    </section>
  )
}

export default function Dashboard() {
  const { user } = useContext(AuthContext)
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [jobs, setJobs] = useState([])
  const [jobLoading, setJobLoading] = useState(true)
  const [jobError, setJobError] = useState('')
  const [jobActions, setJobActions] = useState(readJobActions())
  const [selectedJob, setSelectedJob] = useState(null)
  const [appliedNotice, setAppliedNotice] = useState(null)
  const [jobActionError, setJobActionError] = useState('')
  const [jobTotal, setJobTotal] = useState(null)
  const syncFollower = useRef(new AbortController())
  const [syncStatus, setSyncStatus] = useState({ phase: 'idle', message: 'LinkedIn, Indeed, company career pages and Telegram channels.' })
  // undefined = loading or unreadable, null = never asked, else {status: 'SAVED' | 'SKIPPED', roles, ...}
  const [prefs, setPrefs] = useState(undefined)
  const [prefsModal, setPrefsModal] = useState(null) // null | 'onboarding' | 'edit'
  const [prefFetch, setPrefFetch] = useState({ running: false, message: '' })

  useEffect(() => {
    // Fetch applications and jobs in parallel — neither blocks the other
    fetchApps()
    loadPreferencesAndJobs()
    // Created here, not only in useRef: StrictMode runs this cleanup once right after the first mount.
    const follower = new AbortController()
    syncFollower.current = follower
    return () => follower.abort()
  }, [])

  async function loadPreferencesAndJobs() {
    let current
    try { current = await getJobPreferences() } catch { current = undefined }
    setPrefs(current)
    if (current === null) setPrefsModal('onboarding') // first visit: ask what to recommend
    fetchJobs(current)
  }

  async function onPreferencesSaved(saved) {
    setPrefs(saved)
    setPrefsModal(null)
    await fetchJobs(saved)
    fetchForPreferences(saved)
  }

  // Searches LinkedIn and Indeed (JobSpy) for the saved roles; the backend uses them when no keywords are sent.
  async function fetchForPreferences(saved) {
    const place = (saved.locations || []).find((l) => !/^(anywhere in india|remote)$/i.test(l)) || 'India'
    try {
      setPrefFetch({ running: true, message: `Searching LinkedIn and Indeed for ${saved.roles.slice(0, 3).join(', ')}…` })
      const { syncId } = await discoverJobs({ locations: [place] })
      const signal = syncFollower.current.signal
      let shown = 0
      const result = await followSync(syncId, (progress) => {
        // LinkedIn and Indeed are saved first: show them while the slower sources finish.
        if (!progress.done && progress.totalSaved > shown) {
          shown = progress.totalSaved
          fetchJobs(saved, { quiet: true })
        }
      }, { signal })
      if (signal.aborted) return
      setPrefFetch({ running: false, message: syncSummary(result) })
      await fetchJobs(saved, { quiet: true })
    } catch {
      setPrefFetch({ running: false, message: 'Could not reach the job boards right now. Try Sync on Discover jobs in a minute.' })
    }
  }

  async function syncSources() {
    if (user?.profile?.role !== 'ADMIN') return
    if (syncStatus.phase === 'running') return
    const signal = syncFollower.current.signal
    try {
      setSyncStatus({ phase: 'running', message: 'Connecting to the job boards…' })
      const { syncId } = await discoverJobs({ locations: ['India'] })
      const result = await followSync(syncId, (progress) => {
        if (!progress.done) setSyncStatus({ phase: 'running', message: `Searching ${sourceLabel(progress.currentProvider)}… ${progress.totalSaved || 0} jobs found so far.` })
      }, { signal })
      if (signal.aborted) return
      setSyncStatus({ phase: result.done ? (result.errors?.error ? 'error' : 'success') : 'idle', message: syncSummary(result) })
      await fetchJobs(prefs, { quiet: true })
    } catch (error) {
      setSyncStatus({ phase: 'error', message: error.response?.data?.error || 'Could not reach the job boards. Try again in a minute.' })
    }
  }

  async function fetchApps() {
    try {
      setLoading(true)
      const res = await api.get('/applications')
      setApplications(res.data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  // Saved preferences: only jobs matching them. Skipped/never asked: none (the card asks for preferences instead).
  // Preferences unreadable (undefined): the newest jobs, rather than an empty card.
  // The server's order is kept: preferred country first, then best chance of a reply.
  async function fetchJobs(currentPrefs = prefs, { quiet = false } = {}) {
    try {
      if (!quiet) setJobLoading(true)
      setJobError('')
      if (currentPrefs !== undefined && currentPrefs?.status !== 'SAVED') {
        setJobs([]); setJobTotal(null); setJobLoading(false)
        return
      }
      // Fetch job list and resume in parallel — avoids two sequential round-trips
      const [res, matchingResume] = await Promise.all([
        currentPrefs?.status === 'SAVED'
          ? listRecommendedJobs({ page: 0, size: 6 })
          : listJobs({ page: 0, size: 6, sort: 'bestChance,desc' }),
        getMatchingResume().catch(() => null)
      ])
      const content = res.content || []
      // Show jobs immediately without match scores so the page renders fast
      setJobs(content)
      setJobTotal(res.totalElements ?? content.length)
      setJobLoading(false)

      // Compute match scores in the background — updates the list once ready
      // Universal resume if the user has one, else their newest upload.
      const resumeId = matchingResume?.resumeId
      if (resumeId && content.length > 0) {
        const scored = await Promise.all(
          content.map(async (job) => {
            try {
              const match = await api.post('/match/hybrid-score', { resumeId, jobId: job.id })
              return { ...job, matchScore: match.data.overallMatch }
            } catch { return job }
          })
        )
        setJobs(scored)
      }
    } catch (e) {
      console.error(e)
      setJobError('Job recommendations are unavailable right now.')
      setJobLoading(false)
    }
  }

  // Persists the action on the server (Mark applied creates the application) before updating the card.
  async function updateJobAction(id, action) {
    try {
      if (action === 'APPLIED') {
        await markJobApplied(id)
        setAppliedNotice({ company: jobs.find((job) => job.id === id)?.company })
        fetchApps()
      } else if (action === 'SAVED' || action === 'BOOKMARKED') {
        await setJobState(id, action)
      }
      setJobActionError('')
    } catch {
      setJobActionError('Could not update this job. Try again.')
      return
    }
    setJobActions((current) => {
      const next = { ...current }
      if (action) next[id] = action
      else delete next[id]
      localStorage.setItem('smart-job-tracker-job-actions', JSON.stringify(next))
      return next
    })
  }

  async function submitApp(e) {
    e.preventDefault()
    try {
      await api.post('/applications', form)
      setForm(emptyForm)
      setDrawerOpen(false)
      fetchApps()
    } catch (e) {
      console.error(e)
    }
  }

  const firstName = (user?.profile?.name || '').split(' ')[0]
  const isSuperAdmin = user?.profile?.role === 'ADMIN'

  const scoredJobs = jobs.filter((job) => job.matchScore != null)
  const averageMatch = scoredJobs.length
    ? Math.round(scoredJobs.reduce((sum, job) => sum + job.matchScore, 0) / scoredJobs.length)
    : null

  return (
    <Layout
      title={firstName ? `${timeGreeting()}, ${firstName}` : 'Dashboard'}
      subtitle="Jobs worth applying to, and where your applications stand"
      actions={
        <button
          onClick={() => { setForm(emptyForm); setDrawerOpen(true) }}
          className="btn-gradient inline-flex items-center gap-1.5 text-sm font-medium px-3.5 py-2 rounded-lg"
        >
          <Plus size={15} /> Add application
        </button>
      }
    >
      <PipelineBar applications={applications} loading={loading} />

      <div className="grid lg:grid-cols-[minmax(0,1fr)_20rem] gap-6 lg:gap-8 items-start">
        <div className="min-w-0 space-y-10">
          <section>
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 mb-3">
            <div className="min-w-0 flex-1 basis-60">
              <h2 className="font-display text-xl text-ink whitespace-nowrap">Best jobs to apply to</h2>
              {prefs?.status === 'SAVED' && (
                <p className="text-sm text-muted line-clamp-2">
                  {jobTotal ? `${jobTotal} open for ` : 'For '}{prefs.roles.join(', ')}. Entry-level and smaller companies first.
                </p>
              )}
            </div>
            <div className="flex items-center gap-4 shrink-0">
              {prefs !== undefined && (
                <button onClick={() => setPrefsModal('edit')} className="text-sm font-medium text-ink-soft inline-flex items-center gap-1 hover:text-accent">
                  <SlidersHorizontal size={14} /> Preferences
                </button>
              )}
              <Link to="/discovery" className="text-sm font-medium text-ink inline-flex items-center gap-1 hover:text-accent">
                All jobs <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          {(prefFetch.running || prefFetch.message) && (
            <p className="text-xs text-muted mb-3 flex items-center gap-1.5" role="status">
              {prefFetch.running && <Loader2 size={13} className="animate-spin text-accent" />}{prefFetch.message}
            </p>
          )}

          {prefs !== undefined && prefs?.status !== 'SAVED' && !jobLoading ? (
            <div className="bg-surface border border-dashed border-line rounded-xl2 p-6 sm:p-8 text-center">
              <div className="h-11 w-11 rounded-full bg-accent-soft text-accent flex items-center justify-center mx-auto mb-3"><SlidersHorizontal size={18} /></div>
              <p className="font-display text-ink">Tell us what you're looking for</p>
              <p className="text-sm text-muted mt-1 mb-4">Pick your roles, locations and job type, and we'll recommend only jobs that match.</p>
              <button onClick={() => setPrefsModal('edit')} className="btn-gradient inline-flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-lg">
                Set job preferences
              </button>
            </div>
          ) : jobLoading ? (
            <div className="space-y-3 animate-pulse">
              {[0, 1].map((i) => (
                <div key={i} className="bg-surface border border-line rounded-xl2 shadow-card p-4">
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-lg bg-paper shrink-0" />
                    <div className="flex-1 space-y-2 pt-0.5">
                      <div className="h-4 w-48 bg-paper rounded" />
                      <div className="h-3 w-32 bg-paper rounded" />
                      <div className="h-3 w-24 bg-paper rounded" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : jobError ? (
            <div className="text-sm text-status-rejected">{jobError}</div>
          ) : jobs.length === 0 ? (
            <div className="bg-surface border border-dashed border-line rounded-xl2 p-8 text-center">
              {prefs?.status === 'SAVED' ? (
                <>
                  <p className="font-display text-ink">{prefFetch.running ? 'Finding jobs for your roles…' : 'No matching jobs yet'}</p>
                  <p className="text-sm text-muted mt-1">
                    {prefFetch.running ? 'This can take up to a minute.' : 'Try broader roles or fewer filters.'}
                  </p>
                  {!prefFetch.running && (
                    <button onClick={() => setPrefsModal('edit')} className="mt-3 text-sm text-accent underline">Edit preferences</button>
                  )}
                </>
              ) : (
                <>
                  <p className="font-display text-ink">No jobs discovered yet</p>
                  <Link to="/discovery" className="text-sm text-muted hover:text-ink">Open job discovery</Link>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {jobActionError && <p className="text-sm text-status-rejected">{jobActionError}</p>}
              {jobs.slice(0, 5).map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  action={jobActions[job.id]}
                  onAction={updateJobAction}
                  onOpen={(id) => setSelectedJob(jobs.find((item) => item.id === id))}
                />
              ))}
            </div>
          )}
          </section>

          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-xl text-ink">Recent applications</h2>
              <Link to="/applications" className="text-sm font-medium text-ink inline-flex items-center gap-1 hover:text-accent">
                View all <ArrowRight size={14} />
              </Link>
            </div>

          {loading ? (
            <div className="space-y-3 animate-pulse">
              {[0, 1, 2].map((i) => (
                <div key={i} className="bg-surface border border-line rounded-xl2 shadow-card p-4">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div className="h-4 w-40 bg-paper rounded" />
                    <div className="h-5 w-20 bg-paper rounded-full" />
                  </div>
                  <div className="h-3 w-56 bg-paper rounded mb-1.5" />
                  <div className="h-3 w-32 bg-paper rounded" />
                </div>
              ))}
            </div>
          ) : applications.length === 0 ? (
            <div className="bg-surface border border-dashed border-line rounded-xl2 p-10 text-center">
              <p className="font-display text-ink text-lg mb-1">No applications yet</p>
              <p className="text-sm text-muted mb-4">Add the first role you've applied to — it takes a few seconds.</p>
              <button
                onClick={() => setDrawerOpen(true)}
                className="btn-gradient inline-flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-lg"
              >
                <Plus size={15} /> Add application
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {applications.slice(0, 5).map((a) => (
                <ApplicationCard key={a.id} app={a} />
              ))}
            </div>
          )}
          </section>
        </div>

        <aside className="min-w-0 grid sm:grid-cols-2 lg:grid-cols-1 gap-4">
          <ComingUpCard />

          <section className="bg-surface border border-line rounded-xl2 shadow-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-[15px] text-ink">Resume match</h2>
              <Link to="/resume-match" className="text-xs font-medium text-ink-soft hover:text-accent">Details</Link>
            </div>
            {averageMatch == null ? (
              <p className="text-sm text-muted">
                {jobs.length === 0 ? 'Your score appears here once there are jobs to compare.' : <><Link to="/resume-match" className="text-accent hover:opacity-80">Upload a resume</Link> to see how well it fits these jobs.</>}
              </p>
            ) : (
              <>
                <ScoreRing value={averageMatch} size={112} />
                <p className="text-xs text-muted text-center mt-2">Average across the {scoredJobs.length} top jobs</p>
              </>
            )}
          </section>

          {isSuperAdmin && <JobSyncStatusCard status={syncStatus} onSync={syncSources} />}
          <ConnectedServicesCard />
          <TopCompanies applications={applications} />
        </aside>
      </div>

      <ApplicationDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        form={form}
        setForm={setForm}
        onSubmit={submitApp}
        isEditing={false}
      />
      <JobDetails job={selectedJob} onClose={() => setSelectedJob(null)} />
      <AppliedNotice notice={appliedNotice} onClose={() => setAppliedNotice(null)} />
      <JobPreferencesModal
        open={prefsModal !== null}
        mode={prefsModal === 'onboarding' ? 'onboarding' : 'edit'}
        initial={prefs}
        onClose={() => { if (prefsModal === 'onboarding' && prefs === null) setPrefs({ status: 'SKIPPED' }); setPrefsModal(null) }}
        onSaved={onPreferencesSaved}
      />
      <SupportChatbot />
    </Layout>
  )
}
