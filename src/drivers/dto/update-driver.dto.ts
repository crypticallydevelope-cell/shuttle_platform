import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsIn, IsNumber, IsOptional } from 'class-validator';
import { DriverStatus } from '@prisma/client';
import { CreateDriverDto } from './create-driver.dto';

export class UpdateDriverDto extends PartialType(CreateDriverDto) {
  @ApiProperty({ enum: DriverStatus, required: false })
  @IsOptional()
  @IsIn(Object.values(DriverStatus))
  status?: DriverStatus;
}

export class UpdateDriverLocationDto {
  @ApiProperty({ example: 24.8607 })
  @IsNumber()
  lat: number;

  @ApiProperty({ example: 67.0011 })
  @IsNumber()
  lng: number;
}
