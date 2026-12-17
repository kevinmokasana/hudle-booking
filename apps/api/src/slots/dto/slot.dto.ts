import { IsBoolean, IsDateString, IsInt, IsOptional, Matches, Max, Min } from 'class-validator';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DATE_MSG = 'Date must be YYYY-MM-DD';

export class SlotsQueryDto {
  @Matches(DATE_RE, { message: DATE_MSG }) @IsDateString({ strict: true }, { message: DATE_MSG })
  date: string;
}

export class BulkCreateSlotsDto {
  /** First venue-local day (YYYY-MM-DD). */
  @Matches(DATE_RE, { message: DATE_MSG }) @IsDateString({ strict: true }, { message: DATE_MSG })
  date: string;

  /** Optional last day (inclusive) to create the same slots over a range. Defaults to `date`. */
  @IsOptional()
  @Matches(DATE_RE, { message: DATE_MSG }) @IsDateString({ strict: true }, { message: DATE_MSG })
  endDate?: string;

  @IsInt() @Min(0) @Max(23)
  startHour: number;

  @IsInt() @Min(1) @Max(24)
  endHour: number;

  @IsInt() @Min(15) @Max(240)
  durationMinutes: number;
}

export class UpdateSlotDto {
  @IsBoolean()
  isBlocked: boolean;
}
