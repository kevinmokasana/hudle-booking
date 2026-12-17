import { Link } from 'react-router-dom';
import { ErrorState } from '../../components/States';
import { api } from '../../lib/api';
import { todayYmd } from '../../lib/format';
import { useAsync } from '../../lib/useAsync';

interface Stats {
  venues: number;
  activeVenues: number;
  bookingsToday: number;
  upcomingBookings: number;
}

export default function AdminDashboard() {
  const { data, loading, error, reload } = useAsync(() => api<Stats>('/admin/stats'), []);
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const cards = [
    { label: 'Venues', value: data?.venues, sub: data ? `${data.activeVenues} active` : '', to: '/admin/venues' },
    { label: 'Bookings today', value: data?.bookingsToday, sub: 'Confirmed, IST', to: `/admin/bookings?date=${todayYmd()}` },
    { label: 'Upcoming bookings', value: data?.upcomingBookings, sub: 'Confirmed, from now', to: '/admin/bookings' },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {cards.map((c) => (
        <Link key={c.label} to={c.to} className="card p-5 transition hover:shadow-md">
          <p className="text-sm font-medium text-slate-500">{c.label}</p>
          {loading ? (
            <div className="mt-2 h-9 w-16 animate-pulse rounded bg-slate-200" />
          ) : (
            <p className="mt-1 text-3xl font-bold">{c.value}</p>
          )}
          <p className="mt-1 text-xs text-slate-500">{c.sub}</p>
        </Link>
      ))}
    </div>
  );
}
