import React from 'react'
import { Link } from 'react-router-dom'
import BrandLogo from './BrandLogo'
import ThemeToggle from './ThemeToggle'
import StageTrack from './StageTrack'

const EXAMPLE = { APPLIED: 8, OA: 3, INTERVIEW: 2, OFFER: 1 }

/** Sign-in, sign-up and password pages: the form on white, beside a look at what the account is for. */
export default function AuthLayout({ heading, copy, children, id }) {
  return (
    <div id={id} className="min-h-screen bg-surface grid lg:grid-cols-2">
      <div className="flex flex-col px-5 sm:px-10 py-6">
        <div className="flex items-center justify-between">
          <Link to="/" aria-label="Smart Job Tracker home"><BrandLogo className="h-9 w-auto" /></Link>
          <ThemeToggle />
        </div>
        <main className="flex-1 flex items-center justify-center py-10">
          <div className="w-full max-w-sm">
            <h1 className="font-display text-4xl leading-tight text-ink">{heading}</h1>
            <p className="text-ink-soft mt-2 mb-8">{copy}</p>
            {children}
          </div>
        </main>
      </div>

      <aside className="hidden lg:flex flex-col justify-center bg-accent-soft px-12 xl:px-20">
        <div className="max-w-xl">
          <p className="font-display text-4xl xl:text-5xl leading-[1.05] text-ink text-balance">Every application, from applied to offer.</p>
          <div className="mt-10 bg-surface rounded-xl3 p-5">
            <StageTrack counts={EXAMPLE} />
            <p className="text-sm text-muted mt-3">An example. Yours fills in as you apply.</p>
          </div>
        </div>
      </aside>
    </div>
  )
}
