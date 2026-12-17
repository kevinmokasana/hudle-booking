import { Transform, Type } from 'class-transformer';
import { IsDateString, IsInt, IsOptional, IsString, Length, Matches, Min } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateBookingDto {
  @IsInt() @Min(1)
  slotId: number;

  @Transform(trim) @IsString() @Length(2, 100, { message: 'Player name must be 2-100 characters' })
  playerName: string;

  @Transform(trim) @Matches(/^\d{10}$/, { message: 'Phone must be 10 digits' })
  playerPhone: string;
}

export class AdminBookingsQueryDto {
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Date must be YYYY-MM-DD' })
  @IsDateString({ strict: true }, { message: 'Date must be YYYY-MM-DD' })
  date?: string;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  venueId?: number;
}
