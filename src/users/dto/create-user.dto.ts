import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsIn, IsOptional, IsString, MinLength } from 'class-validator';
import { Role } from '@prisma/client';

const STAFF_ROLES = [Role.ORG_ADMIN, Role.DISPATCHER, Role.DRIVER];

export class CreateUserDto {
  @ApiProperty({ example: 'dispatcher@grandhotel.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: '+92300xxxxxxx', required: false })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ example: 'StrongP@ssw0rd' })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiProperty({ example: 'Ahmed' })
  @IsString()
  firstName: string;

  @ApiProperty({ example: 'Khan' })
  @IsString()
  lastName: string;

  @ApiProperty({ enum: STAFF_ROLES, example: Role.DISPATCHER })
  @IsIn(STAFF_ROLES)
  role: Role;
}
