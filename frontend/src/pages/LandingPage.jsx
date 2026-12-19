import React, { useContext, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Menu, Plus, X } from 'lucide-react'
import { usePageMeta, useJsonLd } from '../lib/pageMeta'
import BrandLogo from '../components/BrandLogo'
import StageTrack from '../components/StageTrack'
import { AuthContext } from '../context/AuthContext'

const NAV = [['#features', 'Features'], ['#how-it-works', 'How it works'], ['#faq', 'FAQ']]

const EXAMPLE_COUNTS = { APPLIED: 8, OA: 3, INTERVIEW: 2, OFFER: 1 }
const EXAMPLE_JOBS = [
  { title: 'Junior Java Developer', company: 'Small product company', place: 'Pune', tags: ['Entry level', 'Small company'] },
  { title: 'Graduate Data Analyst', company: 'Analytics startup', place: 'Bengaluru', tags: ['Entry level'] },
]

// The order a job search actually runs in.
const STEPS = [
  {
    title: 'Find jobs you can get',
    desc: 'Postings from LinkedIn, Indeed and company career pages on Greenhouse, Lever and Ashby land in one list, without the repeats. Entry-level roles and smaller companies can go first.',
    points: ['Pick your roles and cities once', 'Salary shown when the employer lists it', 'Every job links to the original posting'],
  },
  {
    title: 'See how well you fit',
    desc: 'Upload your resume and compare it with any job description. You get a score, and the reasons behind it.',
    points: ['Skills that match, and skills that are missing', 'Tailoring that only uses what is already in your resume', 'Interview questions drawn from the job description'],
  },
  {
    title: 'Keep every application moving',
    desc: 'Each application has a stage and a history, so you always know what is waiting on you and what is waiting on them.',
    points: ['Interview and follow-up reminders by email', 'Interviews on your Google Calendar', 'Optional read-only Gmail connection that suggests status updates'],
  },
]

export const FAQS = [
  { q: 'What is Smart Job Tracker?', a: 'Smart Job Tracker is a free web app for managing a job search. It tracks each application through Applied, OA, Interview, Offer, Rejected, or Withdrawn, matches your resume against job descriptions, finds new postings, and sends interview and follow-up reminders.' },
  { q: 'Is Smart Job Tracker free?', a: 'Yes. You can create an account with email or Google and use it without a credit card.' },
  { q: 'How is the resume match score calculated?', a: 'The score combines exact matching of skills found in your resume (required skills weigh more than preferred ones), semantic similarity between your resume and the job description, and experience and role relevance. It lists matched and missing skills, and the score is an estimate, not a hiring prediction.' },
  { q: 'Where do the job listings come from?', a: 'Listings come from public company career boards on Greenhouse, Lever, and Ashby, along with other configured job sources. Each listing links to the original posting, where you apply. Smart Job Tracker is not affiliated with these platforms.' },
  { q: 'Does Smart Job Tracker read my Gmail?', a: 'Only if you explicitly connect Gmail. It uses read-only access to find job-related emails, such as interview invites and rejections, and suggests status updates. Google Sign-In alone does not grant Gmail or Calendar access. Access tokens are encrypted at rest, the data is not sold or used for advertising, and you can disconnect Gmail from your profile at any time. See our Privacy Policy for the full Google data disclosure.' },
  { q: 'What happens to my resume?', a: 'The text is extracted from your PDF or DOCX and stored in your account for matching and profile building. The original file is not kept, and your resume is never modified.' },
  { q: 'Will the AI invent skills or experience?', a: 'No. Resume tailoring and profile features only rephrase or re-emphasize information that already appears in your resume.' },
]

const FAQ_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
}

const container = 'max-w-6xl mx-auto px-5 sm:px-8'
const primary = 'btn-gradient inline-flex items-center justify-center gap-2 rounded-lg font-semibold'

export default function LandingPage() {
  usePageMeta({ title: 'Smart Job Tracker – Free AI Job Application Tracker & Resume Matcher', description: 'Free AI job application tracker: match your resume to job descriptions, discover jobs from Greenhouse, Lever and Ashby, and get interview reminders by email and Google Calendar.', path: '/' })
  useJsonLd('ld-faq', FAQ_JSON_LD)
  // Signed-in visitors still see the landing page; they just get a Dashboard shortcut instead of sign-in buttons.
  const { user } = useContext(AuthContext)
  const signedIn = Boolean(user)
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="min-h-screen bg-surface text-ink">
      <header className="sticky top-0 z-30 bg-surface/95 border-b border-line">
        <div className={`${container} h-16 sm:h-20 flex items-center gap-8`}>
          <Link to="/" aria-label="Smart Job Tracker home"><BrandLogo className="h-8 sm:h-9 w-auto" /></Link>
          <nav aria-label="Main" className="hidden md:flex gap-7 font-medium text-ink-soft">
            {NAV.map(([href, label]) => <a key={href} href={href} className="hover:text-ink">{label}</a>)}
          </nav>
          <div className="ml-auto hidden md:flex items-center gap-5">
            {signedIn ? (
              <Link to="/dashboard" className={`${primary} h-11 px-5`}>Go to dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="font-semibold hover:text-accent">Sign in</Link>
                <Link to="/register" className={`${primary} h-11 px-5`}>Get started free</Link>
              </>
            )}
          </div>
          <button onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen} aria-controls="mobile-menu" aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            className="md:hidden ml-auto h-11 w-11 rounded-lg border border-line flex items-center justify-center">
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {menuOpen && (
          <nav id="mobile-menu" aria-label="Mobile" className="md:hidden border-t border-line px-5 py-4 flex flex-col gap-1 bg-surface">
            {NAV.map(([href, label]) => <a key={href} href={href} onClick={() => setMenuOpen(false)} className="py-3 font-medium">{label}</a>)}
            {!signedIn && <Link to="/login" className="py-3 font-medium">Sign in</Link>}
            <Link to={signedIn ? '/dashboard' : '/register'} className={`${primary} h-12 mt-2`}>{signedIn ? 'Go to dashboard' : 'Get started free'}</Link>
          </nav>
        )}
      </header>

      <main>
        <section className={`${container} pt-14 sm:pt-24`}>
          <h1 className="font-display font-bold tracking-tight text-[2.75rem] sm:text-7xl leading-[0.98] max-w-4xl text-balance">
            Know where every job application stands.
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-ink-soft max-w-2xl">
            Smart Job Tracker finds jobs that fit you, checks them against your resume, and keeps each application moving until you have an answer.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            {signedIn ? (
              <Link to="/dashboard" className={`${primary} h-14 px-7 text-lg`}>Go to dashboard <ArrowRight size={20} /></Link>
            ) : (
              <>
                <Link to="/register" className={`${primary} h-14 px-7 text-lg`}>Create your free account</Link>
                <span className="text-muted">No credit card needed</span>
              </>
            )}
          </div>

          <figure className="mt-14 sm:mt-20 rounded-xl3 bg-accent-soft p-2 sm:p-8">
            <div className="bg-surface rounded-xl2 p-2 sm:p-7">
              <StageTrack counts={EXAMPLE_COUNTS} />
              <ul className="mt-4 divide-y divide-line">
                {EXAMPLE_JOBS.map((job) => (
                  <li key={job.title} className="px-2 sm:px-0 py-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                    <span className="min-w-0 flex-1 basis-56">
                      <span className="block font-display text-lg leading-snug">{job.title}</span>
                      <span className="text-sm text-muted">{job.company}, {job.place}</span>
                    </span>
                    <span className="flex gap-2">
                      {job.tags.map((tag) => <span key={tag} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-status-offerSoft text-status-offer">{tag}</span>)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <figcaption className="text-sm text-ink-soft mt-3 px-1">Example data, to show how the dashboard looks.</figcaption>
          </figure>
        </section>

        <section id="features" className={`${container} pt-24 sm:pt-32 scroll-mt-20`}>
          <h2 id="how-it-works" className="font-display text-4xl sm:text-5xl leading-tight max-w-2xl text-balance scroll-mt-28">From finding a job to hearing back</h2>
          <ol className="mt-10 sm:mt-14">
            {STEPS.map((step, i) => (
              <li key={step.title} className="grid md:grid-cols-[4rem_1fr_1fr] gap-x-8 gap-y-4 py-10 border-t border-line">
                <span aria-hidden="true" className="font-display text-4xl text-accent leading-none">{i + 1}</span>
                <div>
                  <h3 className="font-display text-2xl sm:text-3xl leading-tight">{step.title}</h3>
                  <p className="mt-3 text-ink-soft text-lg max-w-md">{step.desc}</p>
                </div>
                <ul className="space-y-3 md:pt-1">
                  {step.points.map((point) => (
                    <li key={point} className="flex gap-3"><span aria-hidden="true" className="mt-2 h-2 w-2 shrink-0 rounded-full bg-marigold" />{point}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>

        <section id="faq" className={`${container} pt-16 sm:pt-24 scroll-mt-20 grid lg:grid-cols-[1fr_2fr] gap-x-12 gap-y-8`}>
          <h2 className="font-display text-4xl sm:text-5xl leading-tight">Questions people ask</h2>
          <div className="border-b border-line">
            {FAQS.map((f) => (
              <details key={f.q} className="group border-t border-line">
                <summary className="flex items-center justify-between gap-4 py-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                  <h3 className="font-semibold text-lg">{f.q}</h3>
                  <Plus size={20} aria-hidden="true" className="shrink-0 text-accent transition-transform group-open:rotate-45" />
                </summary>
                <p className="pb-6 text-ink-soft max-w-2xl">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className={`${container} py-24 sm:py-32`}>
          <div className="rounded-xl3 bg-accent text-white px-6 py-14 sm:p-16 flex flex-wrap items-center justify-between gap-8">
            <h2 className="font-display text-4xl sm:text-5xl leading-tight max-w-xl text-balance">Start with the jobs you have already applied to.</h2>
            <Link to={signedIn ? '/dashboard' : '/register'} className="inline-flex items-center gap-2 h-14 px-7 rounded-lg bg-[#fff] text-[#1340cc] text-lg font-semibold hover:bg-[#e7eeff] focus-visible:outline-white">
              {signedIn ? 'Go to dashboard' : 'Create your free account'}
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className={`${container} py-10 flex flex-wrap items-start justify-between gap-8 text-sm text-ink-soft`}>
          <div className="max-w-sm">
            <BrandLogo className="h-8 w-auto" />
            <p className="mt-4 text-muted">An independent project, not affiliated with LinkedIn, Indeed, Greenhouse, Lever or Ashby.</p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-3 font-medium">
            <Link to="/login" className="hover:text-ink">Sign in</Link>
            <Link to="/register" className="hover:text-ink">Sign up</Link>
            <Link to="/privacy" className="hover:text-ink">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-ink">Terms &amp; Conditions</Link>
            <a href="https://github.com/Hasan8936/Smart-Job-Application-Tracker-" target="_blank" rel="noreferrer" className="hover:text-ink">GitHub</a>
          </nav>
        </div>
      </footer>
    </div>
  )
}
