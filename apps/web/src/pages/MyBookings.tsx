import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageContainer } from '../components/Layout';
import { Spinner } from '../components/Spinner';
import { EmptyState, ErrorState } from '../components/States';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import { formatDate, formatPrice, formatSlot, sportIcon } from '../lib/format';
import { Booking } from '../lib/types';
import { useAsync } from '../lib/useAsync';

export default function MyBookings() {
  const { data, loading, error, reload, setData } = useAsync(() => api<Booking[]>('/bookings/me'), []);
  const now = Date.now();
  const bookings = data ?? [];
  const upcoming = bookings
    .filter((b) => b.status === 'CONFIRMED' && new Date(b.slot.startsAt).getTime() > now)
    .sort((a, b) => a.slot.startsAt.localeCompare(b.slot.startsAt));
  const others = bookings.filter((b) => !upcoming.includes(b));

  const replace = (updated: Booking) => setData((list) => list?.map((b) => (b.id === updated.id ? updated : b)) ?? null);

  return (
    <PageContainer>
      <h1 className="text-2xl font-bold sm:text-3xl">My bookings</h1>
      <div className="mt-6">
        {error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading ? (
          <div className="space-y-3" aria-hidden="true">
            {[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-200" />)}
          </div>
        ) : bookings.length === 0 ? (
          <EmptyState icon="📅" title="No bookings yet">
            <Link to="/venues" className="btn btn-primary mt-2">Find a venue</Link>
          </EmptyState>
        ) : (
          <div className="space-y-8">
            <Section title="Upcoming" count={upcoming.length}>
              {upcoming.length === 0 ? (
                <p className="text-sm text-slate-600">
                  Nothing coming up. <Link to="/venues" className="font-semibold text-brand-700">Book a slot →</Link>
                </p>
              ) : (
                upcoming.map((b) => <BookingCard key={b.id} booking={b} cancellable onCancelled={replace} />)
              )}
            </Section>
            {others.length > 0 && (
              <Section title="Past & cancelled" count={others.length}>
                {others.map((b) => <BookingCard key={b.id} booking={b} />)}
              </Section>
            )}
          </div>
        )}
      </div>
    </PageContainer>
  );
}

function Section({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold tracking-wide text-slate-500 uppercase">
        {title} <span className="text-slate-400">({count})</span>
      </h2>
      <div className="grid gap-3 md:grid-cols-2">{children}</div>
    </section>
  );
}

function BookingCard({
  booking,
  cancellable = false,
  onCancelled,
}: {
  booking: Booking;
  cancellable?: boolean;
  onCancelled?: (b: Booking) => void;
}) {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const { slot } = booking;
  const cancelled = booking.status === 'CANCELLED';
  const past = !cancelled && new Date(slot.startsAt).getTime() <= Date.now();

  const cancel = async () => {
    setBusy(true);
    try {
      const updated = await api<Booking>(`/bookings/${booking.id}/cancel`, { method: 'POST' });
      toast('Booking cancelled. The slot is free again.');
      onCancelled?.(updated);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not cancel', 'error');
      setBusy(false);
      setConfirming(false);
    }
  };

  return (
    <article className={`card p-4 ${cancelled || past ? 'opacity-75' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link to={`/venues/${slot.venue.id}`} className="font-semibold hover:text-brand-700">
            {sportIcon(slot.venue.sport)} {slot.venue.name}
          </Link>
          <p className="text-sm text-slate-600">{slot.venue.city}</p>
        </div>
        <StatusBadge status={cancelled ? 'Cancelled' : past ? 'Completed' : 'Confirmed'} />
      </div>
      <p className="mt-3 font-medium">
        {formatDate(slot.startsAt)} · {formatSlot(slot.startsAt, slot.endsAt)}
      </p>
      <p className="mt-1 text-sm text-slate-600">
        {booking.playerName} · {booking.playerPhone} · {formatPrice(booking.amount)} at venue · #{booking.id}
      </p>

      {cancellable && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {confirming ? (
            <>
              <span className="text-sm font-medium text-slate-700">Cancel this booking?</span>
              <button type="button" className="btn btn-danger" onClick={cancel} disabled={busy}>
                {busy && <Spinner className="h-4 w-4" />} Yes, cancel
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setConfirming(false)} disabled={busy}>
                Keep it
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-danger" onClick={() => setConfirming(true)}>
              Cancel booking
            </button>
          )}
        </div>
      )}
    </article>
  );
}

function StatusBadge({ status }: { status: 'Confirmed' | 'Cancelled' | 'Completed' }) {
  const cls = {
    Confirmed: 'bg-brand-50 text-brand-700',
    Cancelled: 'bg-red-50 text-red-700',
    Completed: 'bg-slate-100 text-slate-600',
  }[status];
  return <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>{status}</span>;
}
