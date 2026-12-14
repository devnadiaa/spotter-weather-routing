import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { Menu, X, Activity } from 'lucide-react'
import logo from '../assets/spotterroute-logo.png'

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)

  const navLinks = [
    { name: 'Dashboard', path: '/' },
    { name: 'Plan a Trip', path: '/plan-trip' },
    { name: 'Route Analysis', path: '/route-analysis' },
    { name: 'Weather', path: '/weather' },
    { name: 'About', path: '/about' },
  ]

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
      isActive
        ? 'bg-blue-50 text-blue-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-blue-700'
    }`

  const closeMenu = () => {
    setMenuOpen(false)
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white shadow-sm">
      <nav className="mx-auto flex max-w-[1600px] items-center justify-between px-5 py-3 lg:px-8">
        <NavLink to="/" onClick={closeMenu}>
          <img
            src={logo}
            alt="SpotterRoute"
            className="h-12 w-auto max-w-[200px] object-contain"
          />
        </NavLink>

        <div className="hidden items-center gap-1 lg:flex">
          {navLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              end={link.path === '/'}
              className={navClass}
            >
              {link.name}
            </NavLink>
          ))}
        </div>

        <div className="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2.5 lg:flex">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>

          <span className="text-xs font-bold text-emerald-700">
            System Ready
          </span>
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-blue-50 hover:text-blue-600 lg:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {menuOpen && (
        <div className="absolute left-0 top-full w-full border-t border-slate-200 bg-white p-5 shadow-xl lg:hidden">
          <div className="mx-auto flex max-w-[1600px] flex-col gap-2">
            {navLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.path === '/'}
                onClick={closeMenu}
                className={navClass}
              >
                {link.name}
              </NavLink>
            ))}

            <div className="mt-2 flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3">
              <Activity size={17} className="text-emerald-600" />

              <span className="text-xs font-bold text-emerald-700">
                System Ready
              </span>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}

export default Navbar