import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { BookingsModule } from './bookings/bookings.module';
import { typeOrmOptions } from './database/typeorm.options';
import { SlotsModule } from './slots/slots.module';
import { VenuesModule } from './venues/venues.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => typeOrmOptions(config.get<string>('DATABASE_URL')),
    }),
    AuthModule,
    VenuesModule,
    SlotsModule,
    BookingsModule,
  ],
})
export class AppModule {}
