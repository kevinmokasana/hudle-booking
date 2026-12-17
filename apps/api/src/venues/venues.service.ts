import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, ILike, Repository } from 'typeorm';
import { escapeLike } from '../common/like';
import { CreateVenueDto, UpdateVenueDto, VenueFilterDto } from './dto/venue.dto';
import { Venue } from './venue.entity';

@Injectable()
export class VenuesService {
  constructor(@InjectRepository(Venue) private readonly venues: Repository<Venue>) {}

  listActive(filter: VenueFilterDto) {
    const where: FindOptionsWhere<Venue> = { isActive: true };
    if (filter.sport) where.sport = ILike(escapeLike(filter.sport));
    if (filter.city) where.city = ILike(`%${escapeLike(filter.city)}%`);
    return this.venues.find({ where, order: { city: 'ASC', name: 'ASC' } });
  }

  async getActive(id: number) {
    const venue = await this.venues.findOneBy({ id, isActive: true });
    if (!venue) throw new NotFoundException('Venue not found');
    return venue;
  }

  listAll() {
    return this.venues.find({ order: { createdAt: 'DESC' } });
  }

  async get(id: number) {
    const venue = await this.venues.findOneBy({ id });
    if (!venue) throw new NotFoundException('Venue not found');
    return venue;
  }

  create(dto: CreateVenueDto) {
    return this.venues.save(this.venues.create(dto));
  }

  async update(id: number, dto: UpdateVenueDto) {
    const venue = await this.get(id);
    return this.venues.save(this.venues.merge(venue, dto));
  }
}
