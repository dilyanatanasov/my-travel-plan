import {
  IsInt,
  IsOptional,
  IsString,
  IsDateString,
  IsIn,
  MaxLength,
} from 'class-validator';

export class CreateVisitDto {
  @IsOptional()
  @IsInt()
  countryId?: number;

  @IsOptional()
  @IsString()
  countryIso?: string; // Alternative to countryId (2-letter ISO code)

  @IsOptional()
  @IsDateString()
  visitedAt?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  notes?: string | null;

  @IsOptional()
  @IsIn(['trip', 'transit', 'home', 'wishlist', 'lived'])
  visitType?: 'trip' | 'transit' | 'home' | 'wishlist' | 'lived';
}
