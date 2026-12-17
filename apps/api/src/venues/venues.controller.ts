import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { AdminOnly } from '../auth/admin.decorator';
import { CreateVenueDto, UpdateVenueDto, VenueFilterDto } from './dto/venue.dto';
import { VenuesService } from './venues.service';

@Controller('venues')
export class VenuesController {
  constructor(private readonly venues: VenuesService) {}

  @Get()
  list(@Query() filter: VenueFilterDto) {
    return this.venues.listActive(filter);
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.venues.getActive(id);
  }
}

@Controller('admin/venues')
@AdminOnly()
export class AdminVenuesController {
  constructor(private readonly venues: VenuesService) {}

  @Get()
  list() {
    return this.venues.listAll();
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.venues.get(id);
  }

  @Post()
  create(@Body() dto: CreateVenueDto) {
    return this.venues.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateVenueDto) {
    return this.venues.update(id, dto);
  }
}
