import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../state/auth';
import { useTheme } from '../../state/theme';
import { Disclosure } from './Disclosure';

type UserMenuItem =
  | { type?: 'link'; path: string; label: string; icon: string }
  | { type?: 'action'; action: string; label: string; icon: string }
  | { type: 'divider' };

export function Layout() {
  const { user, logout, isAuthenticated } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const location = useLocation();

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`);

  const userMenuItems: UserMenuItem[] = isAuthenticated
    ? [
        { path: '/profile', label: 'Profile', icon: 'user' },
        { path: '/bookings', label: 'My Bookings', icon: 'calendar' },
        { path: '/favorites', label: 'Favorites', icon: 'heart' },
        ...(user?.role === 'court_owner' || user?.role === 'admin'
          ? ([
              { path: '/my-courts', label: 'My Courts', icon: 'building' },
              { path: '/court/create', label: 'Add Court', icon: 'plus' },
            ] as UserMenuItem[])
          : []),
        { type: 'divider' },
        { type: 'action', action: 'logout', label: 'Log Out', icon: 'log-out' },
      ]
    : [];

  const handleLogout = async () => {
    await logout();
  };

  return (
    <div className="app-layout">
      <header className="header">
        <div className="container header-inner">
          <Link to="/" className="brand" aria-label="Court Finder Home">
            <svg width="34" height="34" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <rect width="32" height="32" rx="6" fill="currentColor" />
              <rect x="6" y="6" width="20" height="20" rx="3" stroke="white" strokeWidth="2" />
              <path d="M10 16 L14 12 L18 16 L22 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <circle cx="16" cy="22" r="3" fill="currentColor" />
              <path d="M16 25 L16 27" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span className="brand-text">
              <strong>Court</strong>Finder
            </span>
          </Link>

          <nav className="header-nav" aria-label="Main navigation">
            <ul className="nav-list">
              <li>
                <Link
                  to="/explore"
                  className={`nav-link ${isActive('/explore') ? 'active' : ''}`}
                  aria-current={isActive('/explore') ? 'page' : undefined}
                >
                  Explore Courts
                </Link>
              </li>
              <li>
                <Link
                  to="/finder"
                  className={`nav-link ${isActive('/finder') ? 'active' : ''}`}
                  aria-current={isActive('/finder') ? 'page' : undefined}
                >
                  Map Finder
                </Link>
              </li>
              <li className="nav-dropdown">
                <Disclosure
                  triggerClassName="nav-link dropdown-trigger"
                  triggerLabel="Sports"
                  trigger={
                    <>
                      <span>Sports</span>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </>
                  }
                >
                  {[
                    'tennis', 'basketball', 'football', 'volleyball', 'badminton',
                    'padel', 'squash', 'pickleball', 'futsal',
                  ].map(sport => (
                    <li key={sport}>
                      <Link to={`/sport/${sport}`} className="dropdown-item">
                        {sport.charAt(0).toUpperCase() + sport.slice(1)}
                      </Link>
                    </li>
                  ))}
                  <li className="dropdown-divider" />
                  <li>
                    <Link to="/explore" className="dropdown-item">
                      All Sports
                    </Link>
                  </li>
                </Disclosure>
              </li>
            </ul>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={toggleTheme}
              aria-label={resolvedTheme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              title={resolvedTheme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            >
              {resolvedTheme === 'dark' ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
            </button>

            {isAuthenticated ? (
              <Disclosure
                align="right"
                menuClassName="dropdown-menu dropdown-menu-lg"
                triggerClassName="dropdown-trigger btn btn-ghost"
                triggerLabel="Account Menu"
                trigger={
                  <>
                    <span className="avatar avatar-sm">
                      {user?.avatarUrl ? (
                        <img src={user.avatarUrl} alt="" />
                      ) : (
                        user?.name?.charAt(0).toUpperCase() || 'U'
                      )}
                    </span>
                    <span className="hidden-sm">{user?.name}</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </>
                }
              >
                <li className="dropdown-header">
                  <span className="avatar">
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </span>
                  <span>
                    <span className="dropdown-header-name">{user?.name}</span>
                    <span className="dropdown-header-email">{user?.email}</span>
                  </span>
                </li>
                <li className="dropdown-divider" />
                {userMenuItems.map((item, index) =>
                  item.type === 'divider' ? (
                    <li key={index} className="dropdown-divider" />
                  ) : item.type === 'action' ? (
                    <li key={index}>
                      <button type="button" className="dropdown-item" onClick={handleLogout}>
                        <span className="dropdown-item-icon">{getIcon(item.icon)}</span>
                        {item.label}
                      </button>
                    </li>
                  ) : (
                    <li key={index}>
                      <Link to={item.path} className="dropdown-item">
                        <span className="dropdown-item-icon">{getIcon(item.icon)}</span>
                        {item.label}
                      </Link>
                    </li>
                  )
                )}
              </Disclosure>
            ) : (
              <div className="auth-buttons">
                <Link to="/login" className="btn btn-ghost btn-sm">
                  Log In
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="main-content">
        <Outlet />
      </main>

      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <Link to="/" className="brand">
                <svg width="30" height="30" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                  <rect width="32" height="32" rx="6" fill="currentColor" />
                  <rect x="6" y="6" width="20" height="20" rx="3" stroke="white" strokeWidth="2" />
                  <path d="M10 16 L14 12 L18 16 L22 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  <circle cx="16" cy="22" r="3" fill="currentColor" />
                  <path d="M16 25 L16 27" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <span className="brand-text">
                  <strong>Court</strong>Finder
                </span>
              </Link>
              <p className="footer-about">
                Discover and book sports courts near you. From tennis to pickleball, find your perfect court.
              </p>
            </div>
            <div>
              <h4 className="footer-heading">Explore</h4>
              <ul className="footer-links">
                <li><Link to="/explore">All Courts</Link></li>
                <li><Link to="/sport/tennis">Tennis</Link></li>
                <li><Link to="/sport/basketball">Basketball</Link></li>
                <li><Link to="/sport/football">Football</Link></li>
                <li><Link to="/sport/padel">Padel</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="footer-heading">Sports</h4>
              <ul className="footer-links">
                <li><Link to="/sport/tennis">Tennis</Link></li>
                <li><Link to="/sport/basketball">Basketball</Link></li>
                <li><Link to="/sport/volleyball">Volleyball</Link></li>
                <li><Link to="/sport/badminton">Badminton</Link></li>
                <li><Link to="/sport/pickleball">Pickleball</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="footer-heading">Account</h4>
              <ul className="footer-links">
                <li><Link to="/login">Log In</Link></li>
                <li><Link to="/register">Sign Up</Link></li>
                <li><Link to="/profile">Profile</Link></li>
                <li><Link to="/bookings">My Bookings</Link></li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom">
            <p>© {new Date().getFullYear()} Court Finder. All Rights Reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function getIcon(name: string) {
  const icons: Record<string, React.ReactNode> = {
    user: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>,
    calendar: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>,
    heart: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" /></svg>,
    building: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><line x1="9" y1="9" x2="9" y2="21" /><line x1="15" y1="9" x2="15" y2="21" /><line x1="3" y1="15" x2="21" y2="15" /></svg>,
    plus: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>,
    'log-out': <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>,
  };
  return icons[name] || null;
}
