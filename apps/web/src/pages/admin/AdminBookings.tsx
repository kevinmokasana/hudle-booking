import { useSearchParams } from 'react-router-dom';
import { EmptyState, ErrorState } from '../../components/States';
import { api, qs } from '../../lib/api';
import { formatDate, formatPrice, formatSlot, todayYmd } from '../../lib/format';
import { Booking, Venue } from '../../lib/types';
import { useAsync } from '../../lib/useAsync';

export default function AdminBookings() {
  const [params, setParams] = useSearchParams();
  const date = params.get('date') ?? '';
  const venueId = params.get('venueId') ?? '';

  const venuesQ = useAsync(() => api<Venue[]>('/admin/venues'), []);
  const { data, loading, error, reload } = useAsync(
    () => api<Booking[]>(`/admin/bookings${qs({ date, venueId })}`),
    [date, venueId],
  );

  const setFilter = (key: 'date' | 'venueId', value: string) => {
    const p = new URLSearchParams(params);
    if (value) p.set(key, value);
    else p.delete(key);
    setParams(p, { replace: true });
  };

  const bookings = data ?? [];

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <div className="w-full sm:w-auto">
          <label htmlFor="ab-date" className="label">Date</label>
          <input id="ab-date" type="date" className="input" value={date} onChange={(e) => setFilter('date', e.target.value)} />
        </div>
        <div className="w-full sm:w-64">
          <label htmlFor="ab-venue" className="label">Venue</label>
          <select id="ab-venue" className="input" value={venueId} onChange={(e) => setFilter('venueId', e.target.value)}>
            <option value="">All venues</option>
            {venuesQ.data?.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </div>
        <button type="button" className="btn btn-secondary" onClick={() => setFilter('date', todayYmd())}>Today</button>
        {(date || venueId) && (
          <button type="button" className="btn btn-secondary" onClick={() => setParams({}, { replace: true })}>Clear</button>
        )}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading ? (
        <div className="h-48 animate-pulse rounded-xl bg-slate-200" />
      ) : bookings.length === 0 ? (
        <EmptyState icon="📋" title="No bookings found">Try a different date or venue.</EmptyState>
      ) : (
        <>
          <p className="mb-2 text-sm text-slate-600">{bookings.length} booking{bookings.length === 1 ? '' : 's'}</p>

          {/* Cards below md */}
          <ul className="space-y-3 md:hidden">
            {bookings.map((b) => (
              <li key={b.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold">{b.slot.venue.name}</p>
                  <StatusBadge status={b.status} />
                </div>
                <p className="mt-1 text-sm">{formatDate(b.slot.startsAt)} · {formatSlot(b.slot.startsAt, b.slot.endsAt)}</p>
                <p className="mt-2 text-sm text-slate-600">
                  Player: {b.playerName} · <a className="text-brand-700" href={`tel:${b.playerPhone}`}>{b.playerPhone}</a>
                </p>
                <p className="text-sm text-slate-600">
                  Account: {b.user?.fullName} (@{b.user?.username}) · {b.user?.phone}
                </p>
                <p className="mt-1 text-xs text-slate-500">#{b.id} · {formatPrice(b.amount)}</p>
              </li>
            ))}
          </ul>

          <div className="card hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Slot</th>
                  <th className="px-4 py-3">Venue</th>
                  <th className="px-4 py-3">Player</th>
                  <th className="px-4 py-3">Account</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.id} className={b.status === 'CANCELLED' ? 'text-slate-400' : ''}>
                    <td className="px-4 py-3 text-slate-500">{b.id}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-medium">{formatSlot(b.slot.startsAt, b.slot.endsAt)}</p>
                      <p className="text-xs text-slate-500">{formatDate(b.slot.startsAt)}</p>
                    </td>
                    <td className="px-4 py-3">{b.slot.venue.name}</td>
                    <td className="px-4 py-3">
                      <p>{b.playerName}</p>
                      <p className="text-xs text-slate-500">{b.playerPhone}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p>{b.user?.fullName}</p>
                      <p className="text-xs text-slate-500">@{b.user?.username} · {b.user?.phone}</p>
                    </td>
                    <td className="px-4 py-3">{formatPrice(b.amount)}</td>
                    <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

function StatusBadge({ status }: { status: Booking['status'] }) {
  return (
    <span
      className={`inline-block shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        status === 'CONFIRMED' ? 'bg-brand-50 text-brand-700' : 'bg-red-50 text-red-700'
      }`}
    >
      {status === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'}
    </span>
  );
}
