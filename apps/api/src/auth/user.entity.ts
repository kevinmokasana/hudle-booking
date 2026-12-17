import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import type { Booking } from '../bookings/booking.entity';

export type Role = 'USER' | 'ADMIN';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 30, unique: true })
  username: string;

  /** Never loaded unless a query asks for it explicitly (addSelect), so it can't leak into responses. */
  @Column({ name: 'password_hash', type: 'varchar', length: 255, select: false })
  passwordHash: string;

  @Column({ name: 'full_name', type: 'varchar', length: 100 })
  fullName: string;

  @Column({ type: 'varchar', length: 15 })
  phone: string;

  @Column({ type: 'enum', enum: ['USER', 'ADMIN'], enumName: 'user_role', default: 'USER' })
  role: Role;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @OneToMany('Booking', (booking: Booking) => booking.user)
  bookings: Booking[];
}
