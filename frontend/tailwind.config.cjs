const c = (name) => `rgb(var(--${name}) / <alpha-value>)`

/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ['./index.html', './src/**/*.{js,jsx}'],
    // dark: variants follow the in-app theme toggle (html[data-theme="dark"], set by ThemeContext), not the OS
    // preference — otherwise they ignored the toggle and fired on the light theme for OS-dark users.
    darkMode: ['selector', '[data-theme="dark"]'],
    theme: {
        extend: {
            // Values live in src/index.css as RGB channels, one set per theme, so opacity modifiers work in both.
            colors: {
                ink: { DEFAULT: c('ink'), soft: c('ink-soft') },
                surface: c('surface'), // page and cards
                paper: c('paper'), // tinted fill: fields, placeholders, quiet panels
                mist: c('mist'), // hover
                line: c('line'),
                muted: c('muted'),
                accent: { DEFAULT: c('accent'), dark: c('accent-dark'), ink: '#ffffff', soft: c('accent-soft') },
                marigold: '#ffb627',
                mintWash: c('offer-soft'),
                status: {
                    applied: c('applied'),
                    appliedSoft: c('applied-soft'),
                    screening: c('screening'),
                    screeningSoft: c('screening-soft'),
                    interview: c('interview'),
                    interviewSoft: c('interview-soft'),
                    offer: c('offer'),
                    offerSoft: c('offer-soft'),
                    rejected: c('rejected'),
                    rejectedSoft: c('rejected-soft'),
                    withdrawn: c('muted'),
                    withdrawnSoft: c('paper'),
                },
            },
            fontFamily: {
                display: ['"Bricolage Grotesque"', '"Figtree"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
                sans: ['"Figtree"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
                // Scores and dates: the text face with even-width figures (see .font-mono in index.css).
                mono: ['"Figtree"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
            },
            letterSpacing: {
                tightest: '-0.05em',
            },
            boxShadow: {
                card: '0 1px 2px rgba(14, 27, 51, 0.04)',
                pop: '0 12px 32px -8px rgba(14, 27, 51, 0.18)',
            },
            borderRadius: {
                xl2: '1rem',
                xl3: '1.5rem',
            },
        },
    },
    plugins: [],
}
