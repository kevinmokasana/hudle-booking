export type Role = 'USER' | 'ADMIN';

export interface User {
  id: number;
  username: string;
  fullName: string;
  phone: string;
  role: Role;
}

export interface Venue {
  id: number;
  name: string;
  sport: string;
  city: string;
  address: string;
  pricePerSlot: number;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
}

export type SlotStatus = 'AVAILABLE' | 'BOOKED' | 'BLOCKED' | 'PAST';

export interface Slot {
  id: number;
  startsAt: string;
  endsAt: string;
  status: SlotStatus;
  available: boolean;
}

export interface AdminSlot extends Omit<Slot, 'available'> {
  isBlocked: boolean;
  booking: { id: number; playerName: string; playerPhone: string; user: { username: string } } | null;
}

export interface Booking {
  id: number;
  status: 'CONFIRMED' | 'CANCELLED';
  amount: number;
  playerName: string;
  playerPhone: string;
  createdAt: string;
  cancelledAt: string | null;
  slot: {
    id: number;
    startsAt: string;
    endsAt: string;
    venue: Pick<Venue, 'id' | 'name' | 'sport' | 'city' | 'address'>;
  };
  user?: Pick<User, 'id' | 'username' | 'fullName' | 'phone'>;
}
