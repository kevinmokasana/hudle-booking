import { FormEvent, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageContainer } from '../components/Layout';
import { EmptyState, ErrorState } from '../components/States';
import { VenueCard, VenueCardSkeleton, venueGridClass } from '../components/VenueCard';
import { api, qs } from '../lib/api';
import { SPORTS } from '../lib/format';
import { Venue } from '../lib/types';
import { useAsync } from '../lib/useAsync';

export default function Venues() {
  const [params, setParams] = useSearchParams();
  const sport = params.get('sport') ?? '';
  const city = params.get('city') ?? '';
  const [cityInput, setCityInput] = useState(city);
  useEffect(() => setCityInput(city), [city]);

  const { data: venues, loading, error, reload } = useAsync(() => api<Venue[]>(`/venues${qs({ sport, city })}`), [sport, city]);

  const update = (next: { sport?: string; city?: string }) => {
    const merged = { sport, city, ...next };
    const p = new URLSearchParams();
    if (merged.sport) p.set('sport', merged.sport);
    if (merged.city) p.set('city', merged.city);
    setParams(p, { replace: true });
  };

  const submitCity = (e: FormEvent) => {
    e.preventDefault();
    update({ city: cityInput.trim() });
  };

  return (
    <PageContainer>
      <h1 className="text-2xl font-bold sm:text-3xl">Venues</h1>

      <form onSubmit={submitCity} className="mt-4 grid gap-2 sm:grid-cols-[200px_1fr_auto_auto]" role="search">
        <label className="sr-only" htmlFor="f-sport">Sport</label>
        <select id="f-sport" className="input" value={sport} onChange={(e) => update({ sport: e.target.value })}>
          <option value="">All sports</option>
          {SPORTS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <label className="sr-only" htmlFor="f-city">City</label>
        <input
          id="f-city"
          className="input"
          placeholder="Filter by city"
          value={cityInput}
          onChange={(e) => setCityInput(e.target.value)}
        />
        <button type="submit" className="btn btn-primary">Apply</button>
        {(sport || city) && (
          <button type="button" className="btn btn-secondary" onClick={() => setParams({}, { replace: true })}>
            Clear
          </button>
        )}
      </form>

      <div className="mt-6">
        {error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading ? (
          <div className={venueGridClass}>
            {Array.from({ length: 4 }, (_, i) => <VenueCardSkeleton key={i} />)}
          </div>
        ) : venues && venues.length > 0 ? (
          <>
            <p className="mb-3 text-sm text-slate-600">
              {venues.length} venue{venues.length === 1 ? '' : 's'}
            </p>
            <div className={venueGridClass}>
              {venues.map((v) => <VenueCard key={v.id} venue={v} />)}
            </div>
          </>
        ) : (
          <EmptyState icon="🔍" title="No venues match">
            Try another sport or city.
          </EmptyState>
        )}
      </div>
    </PageContainer>
  );
}
