import React from 'react'

/** The mark from public/favicon.svg, in a 64x64 box. */
function Mark() {
  return (
    <>
      <rect width="64" height="64" rx="15" fill="#1d54f5" />
      <path d="M 46.5 39.5 A 16.5 16.5 0 1 1 46.5 24.5" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
      <circle cx="46.5" cy="24.5" r="6.8" fill="#ffb627" />
    </>
  )
}

/** Mark plus name. The name follows the theme's text colour; its width is fixed so a fallback font can't clip it. */
export default function BrandLogo({ className = '', markOnly = false }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox={markOnly ? '0 0 64 64' : '0 0 350 64'} className={className} role="img" aria-label="Smart Job Tracker">
      <Mark />
      {!markOnly && (
        <text x="78" y="43" textLength="268" lengthAdjust="spacingAndGlyphs" fill="rgb(var(--ink))"
          fontFamily="'Bricolage Grotesque', ui-sans-serif, system-ui, sans-serif" fontSize="32" fontWeight="700">
          Smart Job Tracker
        </text>
      )}
    </svg>
  )
}
