import { IsOptional, IsString, MaxLength } from 'class-validator';

export class VerifyEmailDto {
  @IsString()
  @MaxLength(128)
  token: string;

  /** Needed when the link is opened outside the account's own session. */
  @IsOptional()
  @IsString()
  @MaxLength(128)
  password?: string;
}
