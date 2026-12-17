import { DataSourceOptions } from 'typeorm';
import { User } from '../auth/user.entity';
import { Booking } from '../bookings/booking.entity';
import { VenueSlot } from '../slots/venue-slot.entity';
import { Venue } from '../venues/venue.entity';

export const ENTITIES = [User, Venue, VenueSlot, Booking];

/** Shared by the Nest app and the TypeORM CLI (migrations). Schema changes only go through migrations. */
export function typeOrmOptions(url: string | undefined): DataSourceOptions {
  if (!url) throw new Error('DATABASE_URL is not set');
  return {
    type: 'postgres',
    url,
    entities: ENTITIES,
    migrations: [__dirname + '/migrations/*.{ts,js}'],
    synchronize: false,
    // Managed Postgres reached over the public internet usually needs TLS. Render's internal URL doesn't.
    ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
  };
}
