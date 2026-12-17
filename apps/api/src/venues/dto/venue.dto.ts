import { PartialType } from '@nestjs/mapped-types';
import { Transform } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString, IsUrl, Length, Max, MaxLength, Min, ValidateIf } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const emptyToNull = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || null : value;

export class CreateVenueDto {
  @Transform(trim) @IsString() @Length(2, 150)
  name: string;

  @Transform(trim) @IsString() @Length(2, 50)
  sport: string;

  @Transform(trim) @IsString() @Length(2, 100)
  city: string;

  @Transform(trim) @IsString() @Length(2, 255)
  address: string;

  /** Whole rupees. */
  @IsInt() @Min(0) @Max(1_000_000)
  pricePerSlot: number;

  @Transform(emptyToNull) @IsOptional() @IsString() @MaxLength(5000)
  description?: string | null;

  @Transform(emptyToNull)
  @ValidateIf((o) => o.imageUrl !== null && o.imageUrl !== undefined)
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true }, { message: 'Image URL must be a valid http(s) URL' })
  @MaxLength(500)
  imageUrl?: string | null;

  @IsOptional() @IsBoolean()
  isActive?: boolean;
}

export class UpdateVenueDto extends PartialType(CreateVenueDto) {}

export class VenueFilterDto {
  @Transform(trim) @IsOptional() @IsString() @MaxLength(50)
  sport?: string;

  @Transform(trim) @IsOptional() @IsString() @MaxLength(100)
  city?: string;
}
