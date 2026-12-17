import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VenueSlot } from './venue-slot.entity';
import { VenuesModule } from '../venues/venues.module';
import { AdminSlotsController, SlotsController } from './slots.controller';
import { SlotsService } from './slots.service';

@Module({
  imports: [TypeOrmModule.forFeature([VenueSlot]), VenuesModule],
  controllers: [SlotsController, AdminSlotsController],
  providers: [SlotsService],
})
export class SlotsModule {}
