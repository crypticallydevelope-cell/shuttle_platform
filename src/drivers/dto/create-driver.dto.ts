import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsString } from 'class-validator';

export class CreateDriverDto {
  @ApiProperty({ description: 'Existing user id with role DRIVER' })
  @IsString()
  userId: string;

  @ApiProperty({ example: 'DL-2026-0001' })
  @IsString()
  licenseNumber: string;

  @ApiProperty({ example: '2028-01-01' })
  @IsDateString()
  licenseExpiry: string;
}
