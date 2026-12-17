import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Post, Query, UseGuards } from '@nestjs/common';
import { AdminOnly } from '../auth/admin.decorator';
import { PublicUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BookingsService } from './bookings.service';
import { AdminBookingsQueryDto, CreateBookingDto } from './dto/booking.dto';

@Controller('bookings')
@UseGuards(JwtAuthGuard)
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Post()
  create(@CurrentUser() user: PublicUser, @Body() dto: CreateBookingDto) {
    return this.bookings.create(user.id, dto);
  }

  @Get('me')
  mine(@CurrentUser() user: PublicUser) {
    return this.bookings.listMine(user.id);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  cancel(@CurrentUser() user: PublicUser, @Param('id', ParseIntPipe) id: number) {
    return this.bookings.cancel(user.id, id);
  }
}

@Controller('admin')
@AdminOnly()
export class AdminBookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Get('bookings')
  list(@Query() q: AdminBookingsQueryDto) {
    return this.bookings.listAll(q);
  }

  /** Counts for the admin dashboard. */
  @Get('stats')
  stats() {
    return this.bookings.stats();
  }
}
