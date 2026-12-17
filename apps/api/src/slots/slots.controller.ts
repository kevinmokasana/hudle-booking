import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { AdminOnly } from '../auth/admin.decorator';
import { BulkCreateSlotsDto, SlotsQueryDto, UpdateSlotDto } from './dto/slot.dto';
import { SlotsService } from './slots.service';

@Controller('venues/:id/slots')
export class SlotsController {
  constructor(private readonly slots: SlotsService) {}

  @Get()
  list(@Param('id', ParseIntPipe) venueId: number, @Query() q: SlotsQueryDto) {
    return this.slots.publicDaySlots(venueId, q.date);
  }
}

@Controller('admin')
@AdminOnly()
export class AdminSlotsController {
  constructor(private readonly slots: SlotsService) {}

  @Get('venues/:id/slots')
  list(@Param('id', ParseIntPipe) venueId: number, @Query() q: SlotsQueryDto) {
    return this.slots.adminDaySlots(venueId, q.date);
  }

  @Post('venues/:id/slots/bulk')
  bulkCreate(@Param('id', ParseIntPipe) venueId: number, @Body() dto: BulkCreateSlotsDto) {
    return this.slots.bulkCreate(venueId, dto);
  }

  @Patch('slots/:id')
  update(@Param('id', ParseIntPipe) slotId: number, @Body() dto: UpdateSlotDto) {
    return this.slots.setBlocked(slotId, dto.isBlocked);
  }
}
