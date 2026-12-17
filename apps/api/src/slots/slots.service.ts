import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { addDays, venueDayRange, venueLocalToUtc } from '../common/time';
import { VenuesService } from '../venues/venues.service';
import { BulkCreateSlotsDto } from './dto/slot.dto';
import { insertSlotsSkippingDuplicates } from './insert-slots';
import { VenueSlot } from './venue-slot.entity';

export type SlotStatus = 'AVAILABLE' | 'BOOKED' | 'BLOCKED' | 'PAST';

const MAX_RANGE_DAYS = 31;

@Injectable()
export class SlotsService {
  constructor(
    @InjectRepository(VenueSlot) private readonly slots: Repository<VenueSlot>,
    private readonly venues: VenuesService,
  ) {}

  /** Slots of one venue-local day, each with its CONFIRMED booking (if any) and the booker's username. */
  private findDaySlots(venueId: number, date: string) {
    const { gte, lt } = venueDayRange(date);
    return this.slots
      .createQueryBuilder('s')
      .leftJoinAndSelect('s.bookings', 'b', "b.status = 'CONFIRMED'")
      .leftJoin('b.user', 'u')
      .addSelect(['u.id', 'u.username'])
      .where('s.venueId = :venueId', { venueId })
      .andWhere('s.startsAt >= :gte AND s.startsAt < :lt', { gte, lt })
      .orderBy('s.startsAt', 'ASC')
      .getMany();
  }

  private statusOf(slot: VenueSlot, now: Date): SlotStatus {
    if (slot.bookings.length > 0) return 'BOOKED';
    if (slot.isBlocked) return 'BLOCKED';
    if (slot.startsAt <= now) return 'PAST';
    return 'AVAILABLE';
  }

  /** Public view: no booking details leak out. */
  async publicDaySlots(venueId: number, date: string) {
    await this.venues.getActive(venueId);
    const now = new Date();
    const slots = await this.findDaySlots(venueId, date);
    return slots.map((s) => {
      const status = this.statusOf(s, now);
      return { id: s.id, startsAt: s.startsAt, endsAt: s.endsAt, status, available: status === 'AVAILABLE' };
    });
  }

  /** Admin view: includes who booked the slot. */
  async adminDaySlots(venueId: number, date: string) {
    await this.venues.get(venueId);
    const now = new Date();
    const slots = await this.findDaySlots(venueId, date);
    return slots.map((s) => {
      const b = s.bookings[0];
      return {
        id: s.id,
        startsAt: s.startsAt,
        endsAt: s.endsAt,
        isBlocked: s.isBlocked,
        status: this.statusOf(s, now),
        booking: b
          ? { id: b.id, playerName: b.playerName, playerPhone: b.playerPhone, user: { username: b.user.username } }
          : null,
      };
    });
  }

  async bulkCreate(venueId: number, dto: BulkCreateSlotsDto) {
    await this.venues.get(venueId);
    const endDate = dto.endDate ?? dto.date;
    if (dto.endHour <= dto.startHour) throw new BadRequestException('End hour must be after start hour');
    if (endDate < dto.date) throw new BadRequestException('End date must be on or after start date');

    const rows: { venueId: number; startsAt: Date; endsAt: Date }[] = [];
    for (let day = dto.date, i = 0; day <= endDate; day = addDays(day, 1), i++) {
      if (i >= MAX_RANGE_DAYS) throw new BadRequestException(`At most ${MAX_RANGE_DAYS} days at a time`);
      const dayEnd = venueLocalToUtc(day, dto.endHour);
      let start = venueLocalToUtc(day, dto.startHour);
      while (start.getTime() + dto.durationMinutes * 60_000 <= dayEnd.getTime()) {
        const end = new Date(start.getTime() + dto.durationMinutes * 60_000);
        rows.push({ venueId, startsAt: start, endsAt: end });
        start = end;
      }
    }
    if (rows.length === 0) throw new BadRequestException('Duration is longer than the hour range');

    const created = await insertSlotsSkippingDuplicates(this.slots, rows);
    return { created, skipped: rows.length - created };
  }

  async setBlocked(slotId: number, isBlocked: boolean) {
    const slot = await this.slots.findOneBy({ id: slotId });
    if (!slot) throw new NotFoundException('Slot not found');
    slot.isBlocked = isBlocked;
    return this.slots.save(slot);
  }
}
