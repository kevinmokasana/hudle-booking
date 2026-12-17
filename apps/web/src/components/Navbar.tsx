import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition ${
    isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-700 hover:bg-slate-100'
  }`;

export function Navbar() {
  const { user, signout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => setOpen(false), [location.pathname]);

  const handleSignout = async () => {
    // Leave first, so protected pages don't bounce to /signin when the user disappears.
    navigate('/');
    await signout();
    toast('Signed out', 'info');
  };

  const links = (
    <>
      <NavLink to="/venues" className={linkClass}>
        Venues
      </NavLink>
      {user && (
        <NavLink to="/bookings" className={linkClass}>
          My bookings
        </NavLink>
      )}
      {user?.role === 'ADMIN' && (
        <NavLink to="/admin" className={linkClass}>
          Admin
        </NavLink>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6" aria-label="Main">
        <Link to="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-brand-700">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white" aria-hidden="true">
            H
          </span>
          Hudle<span className="font-medium text-slate-500">Booking</span>
        </Link>

        {/* Desktop */}
        <div className="hidden items-center gap-1 md:flex">
          {links}
          <div className="ml-3 flex items-center gap-2 border-l border-slate-200 pl-4">
            {user ? (
              <>
                <span className="text-sm text-slate-600">
                  Hi, <span className="font-semibold text-slate-900">{user.fullName.split(' ')[0]}</span>
                </span>
                <button type="button" onClick={handleSignout} className="btn btn-secondary">
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link to="/signin" className="btn btn-secondary">
                  Sign in
                </Link>
                <Link to="/signup" className="btn btn-primary">
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Mobile toggle */}
        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((o) => !o)}
        >
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            {open ? <path d="M6 18 18 6M6 6l12 12" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
          </svg>
        </button>
      </nav>

      {open && (
        <div id="mobile-menu" className="border-t border-slate-200 bg-white px-4 pt-2 pb-4 md:hidden">
          <div className="flex flex-col gap-1">{links}</div>
          <div className="mt-3 border-t border-slate-200 pt-3">
            {user ? (
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-slate-600">
                  Signed in as <span className="font-semibold text-slate-900">{user.username}</span>
                </span>
                <button type="button" onClick={handleSignout} className="btn btn-secondary">
                  Sign out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link to="/signin" className="btn btn-secondary">
                  Sign in
                </Link>
                <Link to="/signup" className="btn btn-primary">
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
