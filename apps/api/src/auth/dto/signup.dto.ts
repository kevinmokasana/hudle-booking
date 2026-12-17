import { Transform } from 'class-transformer';
import { IsString, Length, Matches, MaxLength, MinLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class SignupDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsString()
  @Length(3, 30, { message: 'Username must be 3-30 characters' })
  @Matches(/^[a-zA-Z0-9_]+$/, { message: 'Username can only contain letters, digits and underscore' })
  username: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  @MaxLength(72, { message: 'Password must be at most 72 characters' })
  password: string;

  @Transform(trim)
  @IsString()
  @Length(2, 100, { message: 'Full name must be 2-100 characters' })
  fullName: string;

  @Transform(trim)
  @Matches(/^\d{10}$/, { message: 'Phone must be 10 digits' })
  phone: string;
}
