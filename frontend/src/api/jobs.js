import api from './axios'

const ACTIONS_KEY = 'smart-job-tracker-job-actions'
const LAST_VISIT_KEY = 'smart-job-tracker-jobs-last-visit'

function withoutBlankParams(params) {
    const cleaned = {}
    for (const [key, value] of Object.entries(params)) {
        if (value === null || value === undefined || value === '') continue
        cleaned[key] = value
    }
    return cleaned
}

/** `options.signal` lets a newer search cancel an older one still in flight. */
export async function listJobs(params = {}, options = {}) {
    const response = await api.get('/jobs', { params: withoutBlankParams(params), signal: options.signal })
    return response.data
}

export async function discoverJobs(request = {}) {
    const response = await api.post('/jobs/discover', request)
    return response.data  // {syncId}
}

export async function getSyncProgress(syncId) {
    const response = await api.get(`/jobs/discover/progress/${syncId}`)
    return response.data
}

const SOURCE_LABELS = {
    jobspy: 'LinkedIn and Indeed',
    official: 'company career pages',
    telegram: 'Telegram channels',
}

/** Readable name for a backend job source id. */
export function sourceLabel(id) {
    return SOURCE_LABELS[id] || (id || 'job boards').replace(/-/g, ' ')
}

const SYNC_POLL_MS = 2000
const SYNC_MAX_WAIT_MS = 6 * 60_000
const SYNC_MAX_FAILED_POLLS = 5

/**
 * Follows a sync until it ends and resolves to its last progress. A sync outlives this page, so running past the wait
 * is not a failure: that resolves to {done: false}. Rejects only when progress can't be read several times in a row.
 * `options.signal` stops following (the sync itself continues).
 */
export async function followSync(syncId, onProgress, { signal } = {}) {
    const started = Date.now()
    let last = { done: false, totalSaved: 0 }
    let failed = 0
    while (Date.now() - started < SYNC_MAX_WAIT_MS && !signal?.aborted) {
        try {
            last = await getSyncProgress(syncId)
            failed = 0
            if (signal?.aborted) break
            onProgress?.(last)
            if (last.done) return last
        } catch (error) {
            if (++failed >= SYNC_MAX_FAILED_POLLS) throw error
        }
        await new Promise((resolve) => setTimeout(resolve, SYNC_POLL_MS))
    }
    return { ...last, done: false }
}

/** One sentence on how a sync ended, e.g. "Added 24 jobs. Telegram channels didn't respond in time." */
export function syncSummary(progress) {
    const saved = progress.totalSaved || 0
    const count = `${saved} job${saved === 1 ? '' : 's'}`
    if (!progress.done) return `Still searching in the background, ${count} so far. Come back in a few minutes for the rest.`
    const failed = Object.keys(progress.errors || {}).filter((id) => id !== 'error' && id !== 'retrying').map(sourceLabel)
    const parts = []
    if (progress.errors?.error) parts.push('The search stopped early. Try Sync again in a minute.')
    else if (saved === 0 && progress.upToDate?.length) parts.push('Already up to date: this search ran a few minutes ago.')
    else parts.push(`Found ${count}.`)
    if (failed.length) parts.push(`Couldn't finish checking ${failed.join(' or ')}.`)
    return parts.join(' ')
}

export async function listNewJobs(params = {}, options = {}) {
    const response = await api.get('/jobs/new', { params: withoutBlankParams(params), signal: options.signal })
    return response.data
}

/** Last time this browser viewed the Discovery page. Null on first-ever visit (no prior baseline). */
export function getLastJobsVisit() {
    return localStorage.getItem(LAST_VISIT_KEY)
}

/** Call after the "New" list has been shown to the user, so today's jobs stop counting as new next time. */
export function markJobsVisitedNow() {
    const now = new Date().toISOString()
    localStorage.setItem(LAST_VISIT_KEY, now)
    return now
}

export async function getJob(id) {
    const response = await api.get(`/jobs/${id}`)
    return response.data
}

export function readJobActions() {
    try { return JSON.parse(localStorage.getItem(ACTIONS_KEY) || '{}') } catch { return {} }
}

export function setJobAction(id, action) {
    const actions = readJobActions()
    if (action) actions[id] = action
    else delete actions[id]
    localStorage.setItem(ACTIONS_KEY, JSON.stringify(actions))
    return actions
}

export async function setJobState(id, state) {
    const response = await api.post(`/jobs/${id}/${state === 'SAVED' ? 'save' : 'bookmark'}`)
    return response.data
}

export async function markJobApplied(id) {
    const response = await api.post(`/jobs/${id}/applied`)
    return response.data
}

export async function generateJobDocument(id, type) {
    const response = await api.post(`/jobs/${id}/documents/${type}`)
    return response.data
}

export async function listJobDocuments(id) {
    const response = await api.get(`/jobs/${id}/documents`)
    return response.data
}

export async function updateJobDocument(id, content) {
    const response = await api.put(`/jobs/documents/${id}`, { content })
    return response.data
}

export async function checkAutoApplyConfigured() {
    const response = await api.get('/jobs/auto-apply/configured')
    return response.data // { configured: boolean }
}

export async function autoApply(jobId) {
    const response = await api.post(`/jobs/${jobId}/auto-apply`)
    return response.data
}

export async function getAutoApplyStatus(taskId) {
    const response = await api.get(`/jobs/auto-apply/${taskId}/status`)
    return response.data
}