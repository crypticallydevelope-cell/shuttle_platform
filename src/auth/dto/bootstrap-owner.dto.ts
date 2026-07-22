import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

export class BootstrapOwnerDto {
  @ApiProperty({ description: 'Must match the BOOTSTRAP_SECRET environment variable' })
  @IsString()
  secret: string;

  @ApiProperty({ example: 'owner@shuttleplatform.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'StrongP@ssw0rd' })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiProperty({ example: 'Platform' })
  @IsString()
  firstName: string;

  @ApiProperty({ example: 'Owner' })
  @IsString()
  lastName: string;
}
