import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsIn, IsOptional, IsString } from 'class-validator';
import { SubscriptionPlan } from '@prisma/client';

export class CreateOrganizationDto {
  @ApiProperty({ example: 'Grand Hotel & Resort' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'grand-hotel-resort' })
  @IsString()
  slug: string;

  @ApiProperty({ example: 'Pakistan' })
  @IsString()
  country: string;

  @ApiProperty({ example: 'Karachi' })
  @IsString()
  city: string;

  @ApiProperty({ example: 'Asia/Karachi' })
  @IsString()
  timezone: string;

  @ApiProperty({ example: 'PKR' })
  @IsString()
  currency: string;

  @ApiProperty({ example: 'en' })
  @IsOptional()
  @IsString()
  defaultLocale?: string;

  @ApiProperty({ example: 'admin@grandhotel.com' })
  @IsEmail()
  contactEmail: string;

  @ApiProperty({ example: '+92300xxxxxxx', required: false })
  @IsOptional()
  @IsString()
  contactPhone?: string;

  @ApiProperty({ enum: SubscriptionPlan, example: SubscriptionPlan.TRIAL })
  @IsIn(Object.values(SubscriptionPlan))
  plan: SubscriptionPlan;
}
