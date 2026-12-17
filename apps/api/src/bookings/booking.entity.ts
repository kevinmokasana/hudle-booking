import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../auth/user.entity';
import { VenueSlot } from '../slots/venue-slot.entity';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

@Entity('bookings')
@Index('bookings_user_id_idx', ['userId'])
// Double-booking guard: Postgres rejects a second CONFIRMED booking for the same slot,
// even under concurrent requests. Cancelled bookings don't count, so cancelling frees the slot.
@Index('one_active_booking_per_slot', ['slotId'], { unique: true, where: `"status" = 'CONFIRMED'` })
export class Booking {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'integer' })
  userId: number;

  @Column({ name: 'slot_id', type: 'integer' })
  slotId: number;

  @Column({ type: 'enum', enum: ['CONFIRMED', 'CANCELLED'], enumName: 'booking_status', default: 'CONFIRMED' })
  status: BookingStatus;

  /** Price snapshot (whole rupees) at booking time. */
  @Column({ type: 'integer' })
  amount: number;

  @Column({ name: 'player_name', type: 'varchar', length: 100 })
  playerName: string;

  @Column({ name: 'player_phone', type: 'varchar', length: 15 })
  playerPhone: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @Column({ name: 'cancelled_at', type: 'timestamptz', nullable: true })
  cancelledAt: Date | null;

  @ManyToOne(() => User, (user) => user.bookings, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => VenueSlot, (slot) => slot.bookings, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'slot_id' })
  slot: VenueSlot;
}
