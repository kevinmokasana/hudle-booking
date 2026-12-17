import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { isUniqueViolation } from '../common/all-exceptions.filter';
import { venueDayRange, venueToday } from '../common/time';
import { VenueSlot } from '../slots/venue-slot.entity';
import { Venue } from '../venues/venue.entity';
import { Booking } from './booking.entity';
import { AdminBookingsQueryDto, CreateBookingDto } from './dto/booking.dto';

@Injectable()
export class BookingsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @InjectRepository(Booking) private readonly bookings: Repository<Booking>,
    @InjectRepository(Venue) private readonly venues: Repository<Venue>,
  ) {}

  /** Booking with its slot and venue, plus (optionally) the account that made it. */
  private withDetails(withUser = false) {
    const qb = this.bookings
      .createQueryBuilder('b')
      .innerJoinAndSelect('b.slot', 's')
      .innerJoin('s.venue', 'v')
      .addSelect(['v.id', 'v.name', 'v.sport', 'v.city', 'v.address']);
    if (withUser) qb.innerJoinAndSelect('b.user', 'u'); // password_hash is select:false on the entity
    return qb;
  }

  private findOneWithDetails(id: number) {
    return this.withDetails().where('b.id = :id', { id }).getOneOrFail();
  }

  /**
   * Books a slot. The partial unique index `one_active_booking_per_slot`
   * (bookings.slot_id WHERE status = 'CONFIRMED') is what actually prevents double booking,
   * even for concurrent requests. The checks before the insert only give clearer errors.
   */
  async create(userId: number, dto: CreateBookingDto) {
    let bookingId: number;
    try {
      bookingId = await this.dataSource.transaction(async (tx) => {
        const slot = await tx.findOne(VenueSlot, { where: { id: dto.slotId }, relations: { venue: true } });
        if (!slot) throw new NotFoundException('Slot not found');
        if (slot.isBlocked || !slot.venue.isActive) throw new ConflictException('Slot is not available');
        if (slot.startsAt <= new Date()) throw new BadRequestException('This slot has already started');

        const booking = await tx.save(
          tx.create(Booking, {
            userId,
            slotId: slot.id,
            amount: slot.venue.pricePerSlot,
            playerName: dto.playerName,
            playerPhone: dto.playerPhone,
          }),
        );
        return booking.id;
      });
    } catch (err) {
      if (isUniqueViolation(err)) throw new ConflictException('Slot already booked');
      throw err;
    }
    return this.findOneWithDetails(bookingId);
  }

  listMine(userId: number) {
    return this.withDetails().where('b.userId = :userId', { userId }).orderBy('b.createdAt', 'DESC').getMany();
  }

  async cancel(userId: number, bookingId: number) {
    const booking = await this.bookings.findOne({ where: { id: bookingId }, relations: { slot: true } });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.userId !== userId) throw new ForbiddenException('You can only cancel your own bookings');
    if (booking.status !== 'CONFIRMED') throw new BadRequestException('Booking is already cancelled');
    if (booking.slot.startsAt <= new Date()) throw new BadRequestException('Past bookings cannot be cancelled');

    // Conditional update so a double-click can't cancel twice.
    const { affected } = await this.bookings.update(
      { id: bookingId, userId, status: 'CONFIRMED' },
      { status: 'CANCELLED', cancelledAt: new Date() },
    );
    if (!affected) throw new BadRequestException('Booking is already cancelled');

    return this.findOneWithDetails(bookingId);
  }

  listAll(q: AdminBookingsQueryDto) {
    const qb = this.withDetails(true);
    if (q.date) {
      const { gte, lt } = venueDayRange(q.date);
      qb.andWhere('s.startsAt >= :gte AND s.startsAt < :lt', { gte, lt });
    }
    if (q.venueId) qb.andWhere('s.venueId = :venueId', { venueId: q.venueId });
    return qb.orderBy('s.startsAt', 'ASC').addOrderBy('b.createdAt', 'ASC').take(500).getMany();
  }

  async stats() {
    const confirmedFrom = (gte: Date, lt?: Date) => {
      const qb = this.bookings
        .createQueryBuilder('b')
        .innerJoin('b.slot', 's')
        .where("b.status = 'CONFIRMED'")
        .andWhere('s.startsAt >= :gte', { gte });
      if (lt) qb.andWhere('s.startsAt < :lt', { lt });
      return qb.getCount();
    };
    const today = venueDayRange(venueToday());
    const [venues, activeVenues, bookingsToday, upcomingBookings] = await Promise.all([
      this.venues.count(),
      this.venues.countBy({ isActive: true }),
      confirmedFrom(today.gte, today.lt),
      confirmedFrom(new Date()),
    ]);
    return { venues, activeVenues, bookingsToday, upcomingBookings };
  }
}
