import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { VehicleType, FuelType } from '@prisma/client';

export class CreateVehicleDto {
  @ApiProperty({ example: 'ABC-1234' })
  @IsString()
  registrationNo: string;

  @ApiProperty({ enum: VehicleType, example: VehicleType.SHUTTLE })
  @IsIn(Object.values(VehicleType))
  type: VehicleType;

  @ApiProperty({ example: 14 })
  @IsInt()
  @Min(1)
  capacity: number;

  @ApiProperty({ example: false })
  @IsOptional()
  @IsBoolean()
  wheelchairAccess?: boolean;

  @ApiProperty({ enum: FuelType, example: FuelType.DIESEL })
  @IsOptional()
  @IsIn(Object.values(FuelType))
  fuelType?: FuelType;
}

export class UpdateVehicleDto extends PartialType(CreateVehicleDto) {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  assignedDriverId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
