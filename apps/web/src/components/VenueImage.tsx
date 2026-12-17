import { useState } from 'react';
import { sportIcon } from '../lib/format';
import { Venue } from '../lib/types';

const GRADIENTS: Record<string, string> = {
  badminton: 'from-emerald-500 to-teal-700',
  cricket: 'from-amber-500 to-orange-700',
  football: 'from-green-500 to-emerald-800',
  tennis: 'from-lime-500 to-green-700',
};

/** Venue image from its URL, or a sport-coloured placeholder if there is none (or it fails to load). */
export function VenueImage({ venue, className = '' }: { venue: Pick<Venue, 'imageUrl' | 'sport' | 'name'>; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (venue.imageUrl && !failed) {
    return (
      <img
        src={venue.imageUrl}
        alt={venue.name}
        loading="lazy"
        onError={() => setFailed(true)}
        className={`w-full object-cover ${className}`}
      />
    );
  }
  const gradient = GRADIENTS[venue.sport.toLowerCase()] ?? 'from-sky-500 to-indigo-700';
  return (
    <div className={`flex w-full items-center justify-center bg-gradient-to-br ${gradient} ${className}`} aria-hidden="true">
      <span className="text-5xl drop-shadow">{sportIcon(venue.sport)}</span>
    </div>
  );
}
