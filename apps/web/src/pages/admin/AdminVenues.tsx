import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { Field } from '../../components/Field';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { EmptyState, ErrorState } from '../../components/States';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { formatPrice, SPORTS } from '../../lib/format';
import { Venue } from '../../lib/types';
import { useAsync } from '../../lib/useAsync';

export default function AdminVenues() {
  const toast = useToast();
  const { data, loading, error, reload, setData } = useAsync(() => api<Venue[]>('/admin/venues'), []);
  const [editing, setEditing] = useState<Venue | 'new' | null>(null);
  const [toggling, setToggling] = useState<number | null>(null);

  const upsert = (v: Venue) =>
    setData((list) => (list?.some((x) => x.id === v.id) ? list.map((x) => (x.id === v.id ? v : x)) : [v, ...(list ?? [])]));

  const toggleActive = async (v: Venue) => {
    setToggling(v.id);
    try {
      const updated = await api<Venue>(`/admin/venues/${v.id}`, { method: 'PATCH', body: { isActive: !v.isActive } });
      upsert(updated);
      toast(`${updated.name} ${updated.isActive ? 'activated' : 'deactivated'}`, 'info');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Update failed', 'error');
    } finally {
      setToggling(null);
    }
  };

  const venues = data ?? [];

  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Venues</h2>
        <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
          + Add venue
        </button>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading ? (
        <div className="h-48 animate-pulse rounded-xl bg-slate-200" />
      ) : venues.length === 0 ? (
        <EmptyState title="No venues yet">Add your first venue to start taking bookings.</EmptyState>
      ) : (
        <>
          {/* Cards on small screens */}
          <ul className="space-y-3 md:hidden">
            {venues.map((v) => (
              <li key={v.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{v.name}</p>
                    <p className="text-sm text-slate-600">
                      {v.sport} · {v.city} · {formatPrice(v.pricePerSlot)}
                    </p>
                  </div>
                  <ActiveBadge active={v.isActive} />
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <Link to={`/admin/venues/${v.id}/slots`} className="btn btn-primary px-2">Slots</Link>
                  <button type="button" className="btn btn-secondary px-2" onClick={() => setEditing(v)}>Edit</button>
                  <button type="button" className="btn btn-secondary px-2" onClick={() => toggleActive(v)} disabled={toggling === v.id}>
                    {v.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </li>
            ))}
          </ul>

          {/* Table on md+ */}
          <div className="card hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Venue</th>
                  <th className="px-4 py-3">Sport</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {venues.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold">{v.name}</p>
                      <p className="max-w-xs truncate text-xs text-slate-500">{v.address}</p>
                    </td>
                    <td className="px-4 py-3">{v.sport}</td>
                    <td className="px-4 py-3">{v.city}</td>
                    <td className="px-4 py-3">{formatPrice(v.pricePerSlot)}</td>
                    <td className="px-4 py-3"><ActiveBadge active={v.isActive} /></td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Link to={`/admin/venues/${v.id}/slots`} className="btn btn-primary">Slots</Link>
                        <button type="button" className="btn btn-secondary" onClick={() => setEditing(v)}>Edit</button>
                        <button type="button" className="btn btn-secondary w-28" onClick={() => toggleActive(v)} disabled={toggling === v.id}>
                          {v.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {editing && (
        <VenueFormModal
          venue={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(v) => {
            upsert(v);
            setEditing(null);
            toast(editing === 'new' ? 'Venue created' : 'Venue saved');
          }}
        />
      )}
    </section>
  );
}

function ActiveBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-block shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        active ? 'bg-brand-50 text-brand-700' : 'bg-slate-100 text-slate-500'
      }`}
    >
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}

type VenueForm = {
  name: string;
  sport: string;
  city: string;
  address: string;
  pricePerSlot: string;
  description: string;
  imageUrl: string;
  isActive: boolean;
};

function validateVenue(f: VenueForm) {
  const e: Partial<Record<keyof VenueForm, string>> = {};
  if (f.name.trim().length < 2) e.name = 'Name is required';
  if (f.sport.trim().length < 2) e.sport = 'Sport is required';
  if (f.city.trim().length < 2) e.city = 'City is required';
  if (f.address.trim().length < 2) e.address = 'Address is required';
  if (!/^\d+$/.test(f.pricePerSlot) || Number(f.pricePerSlot) > 1_000_000) e.pricePerSlot = 'Enter a whole rupee amount';
  if (f.imageUrl.trim() && !/^https?:\/\/\S+$/.test(f.imageUrl.trim())) e.imageUrl = 'Must be an http(s) URL';
  return e;
}

function VenueFormModal({ venue, onClose, onSaved }: { venue: Venue | null; onClose: () => void; onSaved: (v: Venue) => void }) {
  const [form, setForm] = useState<VenueForm>({
    name: venue?.name ?? '',
    sport: venue?.sport ?? '',
    city: venue?.city ?? '',
    address: venue?.address ?? '',
    pricePerSlot: venue ? String(venue.pricePerSlot) : '',
    description: venue?.description ?? '',
    imageUrl: venue?.imageUrl ?? '',
    isActive: venue?.isActive ?? true,
  });
  const [errors, setErrors] = useState<ReturnType<typeof validateVenue>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof VenueForm>(k: K, v: VenueForm[K]) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs = validateVenue(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    setFormError(null);
    const body = {
      ...form,
      pricePerSlot: Number(form.pricePerSlot),
      description: form.description.trim() || null,
      imageUrl: form.imageUrl.trim() || null,
    };
    try {
      const saved = venue
        ? await api<Venue>(`/admin/venues/${venue.id}`, { method: 'PATCH', body })
        : await api<Venue>('/admin/venues', { method: 'POST', body });
      onSaved(saved);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Save failed');
      setSaving(false);
    }
  };

  return (
    <Modal title={venue ? 'Edit venue' : 'Add venue'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Name" name="name" value={form.name} onChange={(e) => set('name', e.target.value)} error={errors.name} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Sport"
            name="sport"
            list="sport-options"
            value={form.sport}
            onChange={(e) => set('sport', e.target.value)}
            error={errors.sport}
          />
          <datalist id="sport-options">
            {SPORTS.map((s) => <option key={s} value={s} />)}
          </datalist>
          <Field label="City" name="city" value={form.city} onChange={(e) => set('city', e.target.value)} error={errors.city} />
        </div>
        <Field label="Address" name="address" value={form.address} onChange={(e) => set('address', e.target.value)} error={errors.address} />
        <Field
          label="Price per slot (₹)"
          name="pricePerSlot"
          inputMode="numeric"
          value={form.pricePerSlot}
          onChange={(e) => set('pricePerSlot', e.target.value.replace(/\D/g, ''))}
          error={errors.pricePerSlot}
        />
        <Field
          label="Image URL (optional)"
          name="imageUrl"
          type="url"
          placeholder="https://…"
          value={form.imageUrl}
          onChange={(e) => set('imageUrl', e.target.value)}
          error={errors.imageUrl}
        />
        <div>
          <label htmlFor="description" className="label">Description (optional)</label>
          <textarea
            id="description"
            rows={3}
            className="input py-2"
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
          />
        </div>
        <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
          <input
            type="checkbox"
            className="h-5 w-5 rounded accent-brand-600"
            checked={form.isActive}
            onChange={(e) => set('isActive', e.target.checked)}
          />
          Active (visible to players)
        </label>
        {formError && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{formError}</p>
        )}
        <div className="grid gap-2 sm:grid-cols-2">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving && <Spinner className="h-4 w-4" />} {venue ? 'Save changes' : 'Create venue'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
