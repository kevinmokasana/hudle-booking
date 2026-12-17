import { FormEvent, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Spinner } from '../../components/Spinner';
import { EmptyState, ErrorState } from '../../components/States';
import { useToast } from '../../context/ToastContext';
import { api, qs } from '../../lib/api';
import { addDaysYmd, formatPrice, formatSlot, formatYmd, isValidYmd, todayYmd } from '../../lib/format';
import { AdminSlot, Venue } from '../../lib/types';
import { useAsync } from '../../lib/useAsync';

const HOURS = Array.from({ length: 25 }, (_, h) => h);
const hourLabel = (h: number) => (h === 24 ? '12:00 AM (midnight)' : new Date(2000, 0, 1, h).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }));

export default function AdminSlots() {
  const { id } = useParams();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const raw = params.get('date');
  const date = isValidYmd(raw) ? raw : todayYmd();

  const venueQ = useAsync(() => api<Venue>(`/admin/venues/${id}`), [id]);
  const slotsQ = useAsync(() => api<AdminSlot[]>(`/admin/venues/${id}/slots${qs({ date })}`), [id, date]);
  const [busySlot, setBusySlot] = useState<number | null>(null);

  const setDate = (d: string) => isValidYmd(d) && setParams({ date: d }, { replace: true });

  const toggleBlock = async (slot: AdminSlot) => {
    setBusySlot(slot.id);
    try {
      await api(`/admin/slots/${slot.id}`, { method: 'PATCH', body: { isBlocked: !slot.isBlocked } });
      toast(slot.isBlocked ? 'Slot unblocked' : 'Slot blocked', 'info');
      slotsQ.reload();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Update failed', 'error');
    } finally {
      setBusySlot(null);
    }
  };

  if (venueQ.error) return <ErrorState message={venueQ.error} />;
  const venue = venueQ.data;
  const slots = slotsQ.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <Link to="/admin/venues" className="text-sm font-medium text-slate-500 hover:text-brand-700">← All venues</Link>
        <h2 className="mt-1 text-xl font-bold">
          {venue ? venue.name : <span className="inline-block h-6 w-48 animate-pulse rounded bg-slate-200 align-middle" />}
        </h2>
        {venue && (
          <p className="text-sm text-slate-600">
            {venue.sport} · {venue.city} · {formatPrice(venue.pricePerSlot)} / slot {!venue.isActive && '· Inactive'}
          </p>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <BulkCreateForm venueId={Number(id)} defaultDate={date} onCreated={(d) => (d === date ? slotsQ.reload() : setDate(d))} />

        <section className="card p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h3 className="font-bold">Slots</h3>
              <p className="text-sm text-slate-600">{formatYmd(date)}</p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" className="btn btn-secondary w-11 px-0" onClick={() => setDate(addDaysYmd(date, -1))} aria-label="Previous day">‹</button>
              <label htmlFor="admin-slot-date" className="sr-only">Date</label>
              <input id="admin-slot-date" type="date" className="input w-auto" value={date} onChange={(e) => setDate(e.target.value)} />
              <button type="button" className="btn btn-secondary w-11 px-0" onClick={() => setDate(addDaysYmd(date, 1))} aria-label="Next day">›</button>
            </div>
          </div>

          <div className="mt-4">
            {slotsQ.error ? (
              <ErrorState message={slotsQ.error} onRetry={slotsQ.reload} />
            ) : slotsQ.loading && !slotsQ.data ? (
              <div className="h-40 animate-pulse rounded-lg bg-slate-100" />
            ) : slots.length === 0 ? (
              <EmptyState icon="📅" title="No slots on this day">Use the form to create some.</EmptyState>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                {slots.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2.5 sm:px-4">
                    <div className="min-w-0">
                      <p className="font-medium">{formatSlot(s.startsAt, s.endsAt)}</p>
                      <p className="text-xs text-slate-500">
                        {s.booking
                          ? `Booked by ${s.booking.playerName} · ${s.booking.playerPhone} (@${s.booking.user.username})`
                          : s.status === 'PAST'
                            ? 'Past, not booked'
                            : s.isBlocked
                              ? 'Blocked'
                              : 'Open'}
                        {s.booking && s.isBlocked && ' · Blocked'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <SlotBadge slot={s} />
                      <button
                        type="button"
                        className={`btn w-24 ${s.isBlocked ? 'btn-secondary' : 'btn-danger'}`}
                        onClick={() => toggleBlock(s)}
                        disabled={busySlot === s.id}
                      >
                        {busySlot === s.id ? <Spinner className="h-4 w-4" /> : s.isBlocked ? 'Unblock' : 'Block'}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function SlotBadge({ slot }: { slot: AdminSlot }) {
  const map = {
    AVAILABLE: ['Open', 'bg-brand-50 text-brand-700'],
    BOOKED: ['Booked', 'bg-sky-50 text-sky-700'],
    BLOCKED: ['Blocked', 'bg-amber-50 text-amber-700'],
    PAST: ['Past', 'bg-slate-100 text-slate-500'],
  } as const;
  const [label, cls] = map[slot.status];
  return <span className={`hidden rounded-full px-2.5 py-0.5 text-xs font-semibold sm:inline-block ${cls}`}>{label}</span>;
}

function BulkCreateForm({ venueId, defaultDate, onCreated }: { venueId: number; defaultDate: string; onCreated: (date: string) => void }) {
  const toast = useToast();
  const [form, setForm] = useState({ date: defaultDate, endDate: defaultDate, startHour: 6, endHour: 22, durationMinutes: 60 });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const slotsPerDay = Math.max(0, Math.floor(((form.endHour - form.startHour) * 60) / form.durationMinutes));
  const days =
    isValidYmd(form.date) && isValidYmd(form.endDate) && form.endDate >= form.date
      ? Math.round((Date.parse(form.endDate) - Date.parse(form.date)) / 86_400_000) + 1
      : 0;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.endHour <= form.startHour) return setError('End time must be after start time');
    if (!days) return setError('End date must be on or after the start date');
    if (days > 31) return setError('Create at most 31 days at a time');
    if (slotsPerDay === 0) return setError('Duration is longer than the time range');
    setError(null);
    setSaving(true);
    try {
      const res = await api<{ created: number; skipped: number }>(`/admin/venues/${venueId}/slots/bulk`, {
        method: 'POST',
        body: form,
      });
      toast(`Created ${res.created} slot${res.created === 1 ? '' : 's'}${res.skipped ? `, skipped ${res.skipped} existing` : ''}`);
      onCreated(form.date);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create slots');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="card h-fit space-y-4 p-4 sm:p-5" noValidate>
      <div>
        <h3 className="font-bold">Bulk create slots</h3>
        <p className="text-sm text-slate-600">Existing slots at the same start time are skipped.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2 sm:col-span-1 lg:col-span-2">
          <label htmlFor="bulk-date" className="label">From date</label>
          <input
            id="bulk-date"
            type="date"
            className="input"
            value={form.date}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value, endDate: f.endDate < e.target.value ? e.target.value : f.endDate }))}
          />
        </div>
        <div className="col-span-2 sm:col-span-1 lg:col-span-2">
          <label htmlFor="bulk-end-date" className="label">To date</label>
          <input id="bulk-end-date" type="date" className="input" min={form.date} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
        </div>
        <div>
          <label htmlFor="bulk-start" className="label">Start time</label>
          <select id="bulk-start" className="input" value={form.startHour} onChange={(e) => setForm({ ...form, startHour: Number(e.target.value) })}>
            {HOURS.slice(0, 24).map((h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="bulk-end" className="label">End time</label>
          <select id="bulk-end" className="input" value={form.endHour} onChange={(e) => setForm({ ...form, endHour: Number(e.target.value) })}>
            {HOURS.slice(1).map((h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
          </select>
        </div>
        <div className="col-span-2">
          <label htmlFor="bulk-duration" className="label">Slot length</label>
          <select id="bulk-duration" className="input" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })}>
            {[30, 60, 90, 120].map((m) => <option key={m} value={m}>{m} minutes</option>)}
          </select>
        </div>
      </div>
      <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
        {days > 0 && slotsPerDay > 0
          ? `Up to ${slotsPerDay * days} slots (${slotsPerDay}/day × ${days} day${days === 1 ? '' : 's'})`
          : 'Check the dates and times'}
      </p>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
      <button type="submit" className="btn btn-primary w-full" disabled={saving}>
        {saving && <Spinner className="h-4 w-4" />} Create slots
      </button>
    </form>
  );
}
