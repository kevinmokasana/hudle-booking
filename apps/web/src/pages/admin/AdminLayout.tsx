import { NavLink, Outlet } from 'react-router-dom';

const tabs = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/venues', label: 'Venues & slots', end: false },
  { to: '/admin/bookings', label: 'Bookings', end: false },
];

export default function AdminLayout() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold sm:text-3xl">Admin</h1>
        <nav aria-label="Admin">
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-200/70 p-1 sm:inline-grid">
            {tabs.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                end={t.end}
                className={({ isActive }) =>
                  `flex min-h-11 items-center justify-center rounded-lg px-2 text-center text-sm font-semibold leading-tight transition sm:px-4 ${
                    isActive ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`
                }
              >
                {t.label}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
      <Outlet />
    </div>
  );
}
