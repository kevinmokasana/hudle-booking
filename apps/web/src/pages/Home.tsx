import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EmptyState, ErrorState } from '../components/States';
import { VenueCard, VenueCardSkeleton, venueGridClass } from '../components/VenueCard';
import { api, qs } from '../lib/api';
import { SPORTS, sportIcon } from '../lib/format';
import { Venue } from '../lib/types';
import { useAsync } from '../lib/useAsync';

export default function Home() {
  const navigate = useNavigate();
  const [sport, setSport] = useState('');
  const [city, setCity] = useState('');
  const { data: venues, loading, error, reload } = useAsync(() => api<Venue[]>('/venues'), []);

  const search = (e: FormEvent) => {
    e.preventDefault();
    navigate(`/venues${qs({ sport, city: city.trim() })}`);
  };

  return (
    <>
      <section className="bg-gradient-to-br from-brand-700 via-brand-600 to-teal-600 text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
          <h1 className="max-w-2xl text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
            Book courts, turfs and nets near you
          </h1>
          <p className="mt-3 max-w-xl text-brand-50/90 sm:text-lg">
            Find a venue, pick a slot, play. Pay at the venue, no fees.
          </p>

          <form
            onSubmit={search}
            className="mt-8 grid max-w-3xl gap-2 rounded-2xl bg-white p-2 shadow-xl sm:grid-cols-[1fr_1fr_auto]"
            role="search"
          >
            <label className="sr-only" htmlFor="home-sport">Sport</label>
            <select id="home-sport" className="input border-0 text-slate-900" value={sport} onChange={(e) => setSport(e.target.value)}>
              <option value="">All sports</option>
              {SPORTS.map((s) => (
                <option key={s} value={s}>
                  {sportIcon(s)} {s}
                </option>
              ))}
            </select>
            <label className="sr-only" htmlFor="home-city">City</label>
            <input
              id="home-city"
              className="input border-0 sm:border-l sm:border-slate-200"
              placeholder="City, e.g. Surat"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
            <button type="submit" className="btn btn-primary px-6">
              Search
            </button>
          </form>

          <div className="mt-5 flex flex-wrap gap-2">
            {SPORTS.slice(0, 4).map((s) => (
              <Link
                key={s}
                to={`/venues?sport=${s}`}
                className="inline-flex min-h-11 items-center rounded-full bg-white/15 px-4 text-sm font-medium hover:bg-white/25"
              >
                {sportIcon(s)} {s}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="text-xl font-bold sm:text-2xl">Featured venues</h2>
          <Link to="/venues" className="text-sm font-semibold text-brand-700 hover:underline">
            View all →
          </Link>
        </div>
        {error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading ? (
          <div className={venueGridClass}>
            {Array.from({ length: 4 }, (_, i) => <VenueCardSkeleton key={i} />)}
          </div>
        ) : venues && venues.length > 0 ? (
          <div className={venueGridClass}>
            {venues.slice(0, 8).map((v) => <VenueCard key={v.id} venue={v} />)}
          </div>
        ) : (
          <EmptyState title="No venues yet">Check back soon.</EmptyState>
        )}
      </section>
    </>
  );
}
