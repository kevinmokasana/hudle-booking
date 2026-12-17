/**
 * Seeds demo data. Safe to re-run: users are upserted, venues are only created
 * when the table is empty, duplicate slots are skipped, demo bookings only once.
 */
import * as bcrypt from 'bcrypt';
import { User } from '../auth/user.entity';
import { Booking } from '../bookings/booking.entity';
import { addDays, venueLocalToUtc, venueToday } from '../common/time';
import { insertSlotsSkippingDuplicates } from '../slots/insert-slots';
import { VenueSlot } from '../slots/venue-slot.entity';
import { Venue } from '../venues/venue.entity';
import dataSource from './data-source';

const VENUES: Partial<Venue>[] = [
  {
    name: 'Smash Point Badminton Arena',
    sport: 'Badminton',
    city: 'Surat',
    address: 'Vesu Main Road, near VIP Circle',
    pricePerSlot: 400,
    description: '4 wooden synthetic courts, Yonex mats, changing rooms and parking.',
  },
  {
    name: 'Kick Off Turf',
    sport: 'Football',
    city: 'Ahmedabad',
    address: 'SG Highway, opp. Gurudwara',
    pricePerSlot: 1200,
    description: '5-a-side FIFA quality artificial turf with floodlights.',
  },
  {
    name: 'Cover Drive Cricket Nets',
    sport: 'Cricket',
    city: 'Surat',
    address: 'Adajan Gam, near Star Bazaar',
    pricePerSlot: 600,
    description: 'Turf and cement practice nets with bowling machine on request.',
  },
  {
    name: 'Baseline Tennis Club',
    sport: 'Tennis',
    city: 'Vadodara',
    address: 'Alkapuri, R C Dutt Road',
    pricePerSlot: 500,
    description: 'Two hard courts, racket rental available at the desk.',
  },
];

async function upsertUser(username: string, password: string, fullName: string, phone: string, role: User['role']) {
  const users = dataSource.getRepository(User);
  const passwordHash = await bcrypt.hash(password, 10);
  const existing = await users.findOneBy({ username });
  if (existing) {
    await users.update(existing.id, { passwordHash, role });
    return { ...existing, role };
  }
  return users.save(users.create({ username, passwordHash, fullName, phone, role }));
}

async function main() {
  const adminUsername = (process.env.ADMIN_USERNAME ?? '').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? '';
  if (!adminUsername || adminPassword.length < 8) {
    throw new Error('Set ADMIN_USERNAME and ADMIN_PASSWORD (min 8 chars) in .env before seeding');
  }

  await dataSource.initialize();
  const venueRepo = dataSource.getRepository(Venue);
  const slotRepo = dataSource.getRepository(VenueSlot);
  const bookingRepo = dataSource.getRepository(Booking);

  await upsertUser(adminUsername, adminPassword, 'Venue Admin', '9000000000', 'ADMIN');
  const demo = await upsertUser('player1', 'player123', 'Demo Player', '9876543210', 'USER');
  console.log(`Users: admin "${adminUsername}", demo "player1" / "player123"`);

  if ((await venueRepo.count()) === 0) {
    await venueRepo.save(VENUES.map((v) => venueRepo.create(v)));
    console.log(`Venues: created ${VENUES.length}`);
  }
  const venues = await venueRepo.find({ order: { id: 'ASC' } });

  // Slots: next 7 days, 06:00-22:00, one hour each.
  const today = venueToday();
  const rows: { venueId: number; startsAt: Date; endsAt: Date }[] = [];
  for (const venue of venues) {
    for (let d = 0; d < 7; d++) {
      const day = addDays(today, d);
      for (let h = 6; h < 22; h++) {
        rows.push({ venueId: venue.id, startsAt: venueLocalToUtc(day, h), endsAt: venueLocalToUtc(day, h + 1) });
      }
    }
  }
  const created = await insertSlotsSkippingDuplicates(slotRepo, rows);
  console.log(`Slots: created ${created} (skipped ${rows.length - created} existing)`);

  // A few demo bookings (tomorrow evening) so the "booked" state is visible on first load.
  if ((await bookingRepo.count()) === 0) {
    const tomorrow = addDays(today, 1);
    let made = 0;
    for (const venue of venues) {
      for (const hour of [18, 19]) {
        const slot = await slotRepo.findOneBy({ venueId: venue.id, startsAt: venueLocalToUtc(tomorrow, hour) });
        if (!slot) continue;
        await bookingRepo.save(
          bookingRepo.create({
            userId: demo.id,
            slotId: slot.id,
            amount: venue.pricePerSlot,
            playerName: demo.fullName,
            playerPhone: demo.phone,
          }),
        );
        made++;
      }
    }
    // Also block one slot so the "blocked" state is visible.
    if (venues[0]) {
      await slotRepo.update({ venueId: venues[0].id, startsAt: venueLocalToUtc(tomorrow, 12) }, { isBlocked: true });
    }
    console.log(`Bookings: created ${made}`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => dataSource.isInitialized && dataSource.destroy());
