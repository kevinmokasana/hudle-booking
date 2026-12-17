import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Field } from '../components/Field';
import { PageContainer } from '../components/Layout';
import { Modal } from '../components/Modal';
import { SlotGrid, SlotLegend } from '../components/SlotGrid';
import { PageSpinner, Spinner } from '../components/Spinner';
import { EmptyState, ErrorState } from '../components/States';
import { VenueImage } from '../components/VenueImage';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, ApiError, qs } from '../lib/api';
import { addDaysYmd, formatDate, formatPrice, formatSlot, formatYmd, isValidYmd, sportIcon, todayYmd } from '../lib/format';
import { Booking, Slot, Venue } from '../lib/types';
import { useAsync } from '../lib/useAsync';

export default function VenueDetail() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const today = todayYmd();
  const rawDate = params.get('date');
  const date = isValidYmd(rawDate) && rawDate >= today ? rawDate : today;

  const venueQ = useAsync(() => api<Venue>(`/venues/${id}`), [id]);
  const slotsQ = useAsync(() => api<Slot[]>(`/venues/${id}/slots${qs({ date })}`), [id, date]);
  const [selected, setSelected] = useState<Slot | null>(null);

  const setDate = (d: string) => {
    if (!isValidYmd(d) || d < today) return;
    setSelected(null);
    setParams({ date: d }, { replace: true });
  };

  const choose = useCallback(
    (slot: Slot) => {
      if (!user) {
        const next = `/venues/${id}?date=${date}&slot=${slot.id}`;
        navigate(`/signin?next=${encodeURIComponent(next)}`);
        return;
      }
      setSelected(slot);
    },
    [user, id, date, navigate],
  );

  // Returning from sign in with ?slot=: reopen that slot if it is still free.
  const pendingSlot = Number(params.get('slot'));
  useEffect(() => {
    if (!pendingSlot || !user || !slotsQ.data) return;
    const slot = slotsQ.data.find((s) => s.id === pendingSlot);
    if (slot?.available) setSelected(slot);
    setParams({ date }, { replace: true });
  }, [pendingSlot, user, slotsQ.data, date, setParams]);

  if (venueQ.loading) return <PageSpinner />;
  if (venueQ.error || !venueQ.data) {
    return (
      <PageContainer>
        <EmptyState icon="🤷" title="Venue not found">
          <Link to="/venues" className="font-semibold text-brand-700 hover:underline">Browse venues</Link>
        </EmptyState>
      </PageContainer>
    );
  }
  const venue = venueQ.data;
  const slots = slotsQ.data ?? [];
  const availableCount = slots.filter((s) => s.available).length;

  return (
    <PageContainer>
      <nav className="mb-4 text-sm text-slate-500" aria-label="Breadcrumb">
        <Link to="/venues" className="hover:text-brand-700">Venues</Link> <span aria-hidden="true">/</span>{' '}
        <span className="text-slate-700">{venue.name}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-8">
        {/* Venue info */}
        <section className="card h-fit overflow-hidden">
          <VenueImage venue={venue} className="aspect-[5/2] lg:aspect-[16/9]" />
          <div className="p-5">
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
              {sportIcon(venue.sport)} {venue.sport}
            </span>
            <h1 className="mt-2 text-2xl font-bold">{venue.name}</h1>
            <p className="mt-1 text-slate-600">📍 {venue.address}, {venue.city}</p>
            <p className="mt-4">
              <span className="text-2xl font-bold">{formatPrice(venue.pricePerSlot)}</span>
              <span className="text-slate-500"> / slot · pay at venue</span>
            </p>
            {venue.description && <p className="mt-4 text-sm leading-relaxed text-slate-700">{venue.description}</p>}
          </div>
        </section>

        {/* Slots */}
        <section className="card p-4 sm:p-5" aria-labelledby="slots-heading">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 id="slots-heading" className="text-lg font-bold">Pick a slot</h2>
              <p className="text-sm text-slate-600">{formatYmd(date)}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="btn btn-secondary w-11 px-0"
                onClick={() => setDate(addDaysYmd(date, -1))}
                disabled={date <= today}
                aria-label="Previous day"
              >
                ‹
              </button>
              <label htmlFor="slot-date" className="sr-only">Date</label>
              <input
                id="slot-date"
                type="date"
                className="input w-auto"
                value={date}
                min={today}
                onChange={(e) => setDate(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-secondary w-11 px-0"
                onClick={() => setDate(addDaysYmd(date, 1))}
                aria-label="Next day"
              >
                ›
              </button>
            </div>
          </div>

          <div className="my-4 flex flex-wrap items-center justify-between gap-2">
            <SlotLegend />
            {!slotsQ.loading && slots.length > 0 && (
              <p className="text-xs font-medium text-slate-600">{availableCount} available</p>
            )}
          </div>

          {slotsQ.error ? (
            <ErrorState message={slotsQ.error} onRetry={slotsQ.reload} />
          ) : slotsQ.loading && !slotsQ.data ? (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6" aria-hidden="true">
              {Array.from({ length: 12 }, (_, i) => (
                <div key={i} className="h-14 animate-pulse rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : slots.length === 0 ? (
            <EmptyState icon="📅" title="No slots on this day">
              Try another date.
            </EmptyState>
          ) : (
            <>
              <SlotGrid slots={slots} selectedId={selected?.id} onSelect={choose} />
              {availableCount === 0 && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 px-4 py-3 text-sm">
                  <span className="text-slate-700">No free slots left on this day.</span>
                  <button type="button" className="btn btn-secondary" onClick={() => setDate(addDaysYmd(date, 1))}>
                    Check next day →
                  </button>
                </div>
              )}
            </>
          )}
          {!user && slots.some((s) => s.available) && (
            <p className="mt-4 text-sm text-slate-600">
              You'll be asked to <Link className="font-semibold text-brand-700" to="/signin">sign in</Link> before booking.
            </p>
          )}
        </section>
      </div>

      {selected && user && (
        <BookingModal
          venue={venue}
          slot={selected}
          defaults={{ playerName: user.fullName, playerPhone: user.phone }}
          onClose={() => setSelected(null)}
          onBooked={slotsQ.reload}
          onTaken={() => {
            setSelected(null);
            slotsQ.reload();
          }}
        />
      )}
    </PageContainer>
  );
}

function BookingModal({
  venue,
  slot,
  defaults,
  onClose,
  onBooked,
  onTaken,
}: {
  venue: Venue;
  slot: Slot;
  defaults: { playerName: string; playerPhone: string };
  onClose: () => void;
  onBooked: () => void;
  onTaken: () => void;
}) {
  const toast = useToast();
  const [form, setForm] = useState(defaults);
  const [errors, setErrors] = useState<{ playerName?: string; playerPhone?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [booking, setBooking] = useState<Booking | null>(null);

  const validate = () => {
    const e: typeof errors = {};
    if (form.playerName.trim().length < 2) e.playerName = 'Enter the player name';
    if (!/^\d{10}$/.test(form.playerPhone.trim())) e.playerPhone = 'Phone must be 10 digits';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setFormError(null);
    try {
      const b = await api<Booking>('/bookings', {
        method: 'POST',
        body: { slotId: slot.id, playerName: form.playerName.trim(), playerPhone: form.playerPhone.trim() },
      });
      setBooking(b);
      onBooked();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        toast('This slot was just booked, pick another.', 'error');
        onTaken();
        return;
      }
      setFormError(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (booking) {
    return (
      <Modal title="Booking confirmed" onClose={onClose}>
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-2xl text-brand-700" aria-hidden="true">
            ✓
          </div>
          <p className="mt-3 text-lg font-semibold">You're all set!</p>
          <p className="text-sm text-slate-600">Booking #{booking.id}</p>
        </div>
        <dl className="mt-5 divide-y divide-slate-100 rounded-lg border border-slate-200 text-sm">
          <Row label="Venue" value={booking.slot.venue.name} />
          <Row label="Date" value={formatDate(booking.slot.startsAt)} />
          <Row label="Time" value={formatSlot(booking.slot.startsAt, booking.slot.endsAt)} />
          <Row label="Player" value={`${booking.playerName} · ${booking.playerPhone}`} />
          <Row label="Amount" value={`${formatPrice(booking.amount)} (pay at venue)`} />
        </dl>
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Book another
          </button>
          <Link to="/bookings" className="btn btn-primary">
            View my bookings
          </Link>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title="Confirm booking" onClose={onClose}>
      <div className="rounded-lg bg-slate-50 p-4 text-sm">
        <p className="font-semibold">{venue.name}</p>
        <p className="mt-1 text-slate-600">
          {formatDate(slot.startsAt)} · {formatSlot(slot.startsAt, slot.endsAt)}
        </p>
        <p className="mt-2 text-lg font-bold">
          {formatPrice(venue.pricePerSlot)} <span className="text-sm font-normal text-slate-500">pay at venue</span>
        </p>
      </div>
      <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
        <Field
          label="Player name"
          name="playerName"
          value={form.playerName}
          onChange={(e) => setForm({ ...form, playerName: e.target.value })}
          error={errors.playerName}
          autoComplete="name"
        />
        <Field
          label="Phone"
          name="playerPhone"
          type="tel"
          inputMode="numeric"
          maxLength={10}
          value={form.playerPhone}
          onChange={(e) => setForm({ ...form, playerPhone: e.target.value.replace(/\D/g, '') })}
          error={errors.playerPhone}
          autoComplete="tel-national"
        />
        {formError && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {formError}
          </p>
        )}
        <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
          {submitting && <Spinner className="h-4 w-4" />}
          {submitting ? 'Booking…' : `Confirm booking · ${formatPrice(venue.pricePerSlot)}`}
        </button>
      </form>
    </Modal>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 px-4 py-2.5">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
