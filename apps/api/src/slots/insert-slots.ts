import { Repository } from 'typeorm';
import { VenueSlot } from './venue-slot.entity';

/**
 * INSERT ... ON CONFLICT (venue_id, starts_at) DO NOTHING RETURNING id.
 * Existing slots with the same start are skipped; returns how many rows were actually inserted.
 */
export async function insertSlotsSkippingDuplicates(
  repo: Repository<VenueSlot>,
  rows: { venueId: number; startsAt: Date; endsAt: Date }[],
): Promise<number> {
  const result = await repo
    .createQueryBuilder()
    .insert()
    .into(VenueSlot)
    .values(rows)
    .orIgnore()
    .returning('id')
    .execute();
  return (result.raw as unknown[]).length;
}
