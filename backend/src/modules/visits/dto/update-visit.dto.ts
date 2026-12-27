import {
  IsOptional,
  IsString,
  IsDateString,
  IsIn,
  MaxLength,
} from 'class-validator';

export class UpdateVisitDto {
  @IsOptional()
  @IsDateString()
  /** null clears the date. */
  visitedAt?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  notes?: string | null;

  @IsOptional()
  @IsIn(['trip', 'transit', 'home', 'wishlist', 'lived'])
  visitType?: 'trip' | 'transit' | 'home' | 'wishlist' | 'lived';
}
