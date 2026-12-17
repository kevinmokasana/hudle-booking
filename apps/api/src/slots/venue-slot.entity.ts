import { Check, Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, Unique } from 'typeorm';
import type { Booking } from '../bookings/booking.entity';
import { Venue } from '../venues/venue.entity';

@Entity('venue_slots')
// No duplicate slots. The unique index also serves the (venue_id, starts_at) day query.
@Unique('venue_slots_venue_id_starts_at_key', ['venueId', 'startsAt'])
@Check('venue_slots_time_check', '"ends_at" > "starts_at"')
export class VenueSlot {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'venue_id', type: 'integer' })
  venueId: number;

  @Column({ name: 'starts_at', type: 'timestamptz' })
  startsAt: Date;

  @Column({ name: 'ends_at', type: 'timestamptz' })
  endsAt: Date;

  @Column({ name: 'is_blocked', type: 'boolean', default: false })
  isBlocked: boolean;

  @ManyToOne(() => Venue, (venue) => venue.slots, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'venue_id' })
  venue: Venue;

  @OneToMany('Booking', (booking: Booking) => booking.slot)
  bookings: Booking[];
}
