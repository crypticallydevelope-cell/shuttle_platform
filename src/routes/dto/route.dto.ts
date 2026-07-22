import { ApiProperty, PartialType } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { RouteStatus } from '@prisma/client';

export class CreatePickupPointDto {
  @ApiProperty({ example: 'Grand Hotel Main Lobby' })
  @IsString()
  name: string;

  @ApiProperty({ example: '123 Beach Road, Karachi' })
  @IsString()
  address: string;

  @ApiProperty({ example: 24.8138 })
  @IsNumber()
  lat: number;

  @ApiProperty({ example: 67.0304 })
  @IsNumber()
  lng: number;
}

export class RouteStopDto {
  @ApiProperty({ description: 'Existing PickupPoint id' })
  @IsString()
  pickupPointId: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(0)
  sequenceOrder: number;

  @ApiProperty({ example: false })
  @IsOptional()
  @IsBoolean()
  isDestination?: boolean;
}

export class ScheduleDto {
  @ApiProperty({ example: [1, 2, 3, 4, 5], description: '0=Sunday .. 6=Saturday' })
  @IsArray()
  daysOfWeek: number[];

  @ApiProperty({ example: '08:30' })
  @IsString()
  departureTime: string;
}

export class CreateRouteDto {
  @ApiProperty({ example: 'Hotel to Airport Shuttle' })
  @IsString()
  name: string;

  @ApiProperty({ example: 35 })
  @IsInt()
  @Min(1)
  estimatedMinutes: number;

  @ApiProperty({ example: 14 })
  @IsInt()
  @Min(1)
  maxCapacity: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  vehicleId?: string;

  @ApiProperty({ type: [RouteStopDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RouteStopDto)
  stops: RouteStopDto[];

  @ApiProperty({ type: [ScheduleDto], required: false })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ScheduleDto)
  schedules?: ScheduleDto[];
}

export class UpdateRouteDto extends PartialType(CreateRouteDto) {
  @ApiProperty({ enum: RouteStatus, required: false })
  @IsOptional()
  @IsIn(Object.values(RouteStatus))
  status?: RouteStatus;
}
