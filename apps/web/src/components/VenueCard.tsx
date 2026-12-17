import { Link } from 'react-router-dom';
import { formatPrice, sportIcon } from '../lib/format';
import { Venue } from '../lib/types';
import { VenueImage } from './VenueImage';

export function VenueCard({ venue }: { venue: Venue }) {
  return (
    <Link
      to={`/venues/${venue.id}`}
      className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-brand-600"
    >
      <VenueImage venue={venue} className="aspect-[16/9]" />
      <div className="flex flex-1 flex-col p-4">
        <span className="inline-flex w-fit items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
          {sportIcon(venue.sport)} {venue.sport}
        </span>
        <h3 className="mt-2 font-semibold leading-snug group-hover:text-brand-700">{venue.name}</h3>
        <p className="mt-1 line-clamp-1 text-sm text-slate-600">
          📍 {venue.city} · {venue.address}
        </p>
        <div className="mt-auto flex items-end justify-between pt-4">
          <p>
            <span className="text-lg font-bold">{formatPrice(venue.pricePerSlot)}</span>
            <span className="text-sm text-slate-500"> / slot</span>
          </p>
          <span className="text-sm font-semibold text-brand-700">Book →</span>
        </div>
      </div>
    </Link>
  );
}

export function VenueCardSkeleton() {
  return (
    <div className="card overflow-hidden" aria-hidden="true">
      <div className="aspect-[16/9] animate-pulse bg-slate-200" />
      <div className="space-y-3 p-4">
        <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
        <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-slate-200" />
        <div className="h-6 w-24 animate-pulse rounded bg-slate-200" />
      </div>
    </div>
  );
}

export const venueGridClass = 'grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4';
