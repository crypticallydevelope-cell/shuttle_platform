import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CreateBookingDto {
  @ApiProperty()
  @IsString()
  routeId: string;

  @ApiProperty()
  @IsString()
  pickupPointId: string;

  @ApiProperty()
  @IsString()
  destinationPointId: string;

  @ApiProperty({ example: '2026-07-25T08:30:00.000Z' })
  @IsDateString()
  departureTime: string;

  @ApiProperty({ example: 1, required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  seatCount?: number;
}
