import { useState } from 'react'
import { Outlet, NavLink } from 'react-router-dom'
import { CalendarDays, LayoutGrid, LogIn, LogOut, Menu, UserPlus, Users, X } from 'lucide-react'
import { useCurrentUser } from '../../features/auth/useCurrentUser'
import { useLogout } from '../../features/auth/useLogout'

function MainLayout() {
  const { data: user } = useCurrentUser()
  const [menuOpen, setMenuOpen] = useState(false)
  const { logoutError, handleLogout } = useLogout(() => setMenuOpen(false))

  const closeMenu = () => setMenuOpen(false)
  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div className="app-sidebar__brand">
          <strong>Barangay League</strong>
          <button type="button" className="app-sidebar__toggle" aria-expanded={menuOpen}
            aria-controls="main-navigation" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
            onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
        <nav id="main-navigation" className={`app-sidebar__nav${menuOpen ? ' app-sidebar__nav--open' : ''}`} aria-label="Main navigation">
          <NavLink end to="/" onClick={closeMenu}><LayoutGrid size={18} /> Dashboard</NavLink>
          <NavLink to="/seasons" onClick={closeMenu}><CalendarDays size={18} /> Seasons</NavLink>
          {user?.role === 'Administrator' ? <>
            <NavLink to="/players" onClick={closeMenu}><Users size={18} /> Players</NavLink>
            <NavLink to="/users/new" onClick={closeMenu}><UserPlus size={18} /> Add user</NavLink>
          </> : null}
          <div className="app-sidebar__account">
            {user ? <>
              <span>{user.username} · {user.role}</span>
              <button type="button" onClick={() => { void handleLogout() }}><LogOut size={18} /> Logout</button>
              {logoutError ? <p role="alert">{logoutError}</p> : null}
            </> : <NavLink to="/login" onClick={closeMenu}><LogIn size={18} /> Login</NavLink>}
          </div>
        </nav>
      </aside>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  )
}

export default MainLayout
