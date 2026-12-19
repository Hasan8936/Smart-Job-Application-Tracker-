import React, { useContext } from 'react'
import { NavLink, Link } from 'react-router-dom'
import { LayoutGrid, ListChecks, FileSearch, BellRing, LogOut, Search, FileEdit, GraduationCap, ChevronsLeft, ChevronsRight, LifeBuoy, ShieldCheck } from 'lucide-react'
import { AuthContext } from '../context/AuthContext'
import BrandLogo from './BrandLogo'
import Avatar from './Avatar'

// Ordered the way a search runs: find a job and track it, then prepare for it.
const groups = [
  { links: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutGrid, end: true }] },
  {
    label: 'Find and track',
    links: [
      { to: '/discovery', label: 'Discover jobs', icon: Search },
      { to: '/applications', label: 'Applications', icon: ListChecks },
      { to: '/reminders', label: 'Reminders', icon: BellRing },
    ],
  },
  {
    label: 'Prepare',
    links: [
      { to: '/resume-match', label: 'Resume matcher', icon: FileSearch },
      { to: '/resume-builder', label: 'Resume builder', icon: FileEdit },
      { to: '/interview-prep', label: 'Interview prep', icon: GraduationCap },
    ],
  },
]
const supportLink = { to: '/support', label: 'Help & support', icon: LifeBuoy }
// Only rendered for role=ADMIN; the API enforces this independently.
const adminLink = { to: '/admin', label: 'Admin', icon: ShieldCheck }

function NavPill({ to, end, onClick, collapsed, children: label, Icon }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        `group relative flex items-center rounded-lg text-sm transition-colors ${
          collapsed ? 'justify-center h-11 w-11 mx-auto' : 'gap-3 px-3 py-2.5'
        } ${
          isActive
            ? 'bg-accent-soft text-accent font-semibold'
            : 'text-ink-soft hover:text-ink hover:bg-mist'
        }`
      }
    >
      {() => (
        <>
          <Icon size={17} strokeWidth={2} className="shrink-0" />
          {collapsed ? (
            <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-lg bg-ink text-white text-xs font-medium px-2.5 py-1.5 opacity-0 scale-95 origin-left transition-all group-hover:opacity-100 group-hover:scale-100 z-50">
              {label}
            </span>
          ) : (
            <span className="truncate">{label}</span>
          )}
        </>
      )}
    </NavLink>
  )
}

export default function Sidebar({ variant = 'desktop', onNavigate, collapsed = false, onToggleCollapse }) {
  const { user, logout } = useContext(AuthContext)
  const name = user?.profile?.name || user?.profile?.email || 'Account'
  const isMobile = variant === 'mobile'
  const isCollapsed = collapsed && !isMobile
  const navGroups = [...groups, { links: user?.profile?.role === 'ADMIN' ? [supportLink, adminLink] : [supportLink] }]

  return (
    <aside
      className={
        isMobile
          ? 'flex w-72 max-w-[85vw] h-full flex-col bg-surface border-r border-line'
          : `hidden md:flex md:flex-col md:fixed md:inset-y-0 bg-surface border-r border-line transition-[width] duration-200 ${isCollapsed ? 'md:w-20' : 'md:w-60'}`
      }
    >
      <div className={`relative flex items-center h-16 sm:h-20 shrink-0 ${isCollapsed ? 'justify-center px-2' : 'justify-between gap-2 pl-5 pr-3'}`}>
        {isCollapsed ? (
          <BrandLogo markOnly className="w-8 h-8" />
        ) : (
          <BrandLogo className="h-8 w-auto" />
        )}
        {!isMobile && (
          <button
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`h-7 w-7 shrink-0 rounded-full border border-line bg-surface flex items-center justify-center text-ink-soft hover:text-ink ${isCollapsed ? 'absolute -right-3 top-[26px] shadow-pop bg-surface' : ''}`}
          >
            {isCollapsed ? <ChevronsRight size={14} /> : <ChevronsLeft size={14} />}
          </button>
        )}
      </div>

      {/* Scrolls only when expanded: scrolling would clip the collapsed rail's hover labels. */}
      <nav aria-label="Main" className={`flex-1 min-h-0 py-4 space-y-4 ${isCollapsed ? 'px-2' : 'px-3 overflow-y-auto scroll-thin'}`}>
        {navGroups.map((group, index) => (
          <div key={group.label || index} className="space-y-1">
            {group.label && !isCollapsed && <p className="px-3 pb-1 text-xs text-muted">{group.label}</p>}
            {group.links.map(({ to, label, icon: Icon, end }) => (
              <NavPill key={to} to={to} end={end} onClick={onNavigate} collapsed={isCollapsed} Icon={Icon}>
                {label}
              </NavPill>
            ))}
          </div>
        ))}
      </nav>

      <div className={`border-t border-line ${isCollapsed ? 'px-2 py-4' : 'px-3 py-4'}`}>
        <NavLink
          to="/profile"
          onClick={onNavigate}
          className={({ isActive }) =>
            `group relative flex items-center rounded-lg text-sm mb-1 ${
              isCollapsed ? 'justify-center h-11 w-11 mx-auto' : 'gap-3 px-3 py-2'
            } ${isActive ? 'bg-accent-soft text-accent' : 'text-ink-soft hover:text-ink hover:bg-mist'}`
          }
        >
          <Avatar className="h-6 w-6 text-[11px]" />
          {isCollapsed ? (
            <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-lg bg-ink text-white text-xs font-medium px-2.5 py-1.5 opacity-0 scale-95 origin-left transition-all group-hover:opacity-100 group-hover:scale-100 z-50">
              {name}
            </span>
          ) : (
            <span className="truncate">{name}</span>
          )}
        </NavLink>
        <button
          onClick={logout}
          aria-label="Log out"
          className={`group relative flex items-center rounded-lg text-sm text-ink-soft hover:text-ink hover:bg-mist ${
            isCollapsed ? 'justify-center h-11 w-11 mx-auto' : 'w-full gap-3 px-3 py-2'
          }`}
        >
          <LogOut size={16} className="shrink-0" />
          {isCollapsed ? (
            <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-lg bg-ink text-white text-xs font-medium px-2.5 py-1.5 opacity-0 scale-95 origin-left transition-all group-hover:opacity-100 group-hover:scale-100 z-50">
              Log out
            </span>
          ) : (
            'Log out'
          )}
        </button>
        {!isCollapsed && (
          <Link
            to="/privacy"
            className="block text-center text-xs text-muted hover:text-ink mt-2 px-3"
          >
            Privacy &amp; Data Policy
          </Link>
        )}
      </div>
    </aside>
  )
}
