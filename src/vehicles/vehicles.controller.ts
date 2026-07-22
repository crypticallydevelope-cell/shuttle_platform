import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { TenantGuard } from '../common/guards/tenant.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { VehiclesService } from './vehicles.service';
import { CreateVehicleDto, UpdateVehicleDto } from './dto/vehicle.dto';

@ApiTags('vehicles')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
@Roles(Role.PLATFORM_OWNER, Role.ORG_ADMIN, Role.DISPATCHER)
@Controller('organizations/:organizationId/vehicles')
export class VehiclesController {
  constructor(private vehiclesService: VehiclesService) {}

  @Post()
  create(@Param('organizationId') organizationId: string, @Body() dto: CreateVehicleDto) {
    return this.vehiclesService.create(organizationId, dto);
  }

  @Get()
  findAll(@Param('organizationId') organizationId: string) {
    return this.vehiclesService.findAll(organizationId);
  }

  @Get(':vehicleId')
  findOne(@Param('organizationId') organizationId: string, @Param('vehicleId') vehicleId: string) {
    return this.vehiclesService.findOne(organizationId, vehicleId);
  }

  @Patch(':vehicleId')
  update(
    @Param('organizationId') organizationId: string,
    @Param('vehicleId') vehicleId: string,
    @Body() dto: UpdateVehicleDto,
  ) {
    return this.vehiclesService.update(organizationId, vehicleId, dto);
  }

  @Delete(':vehicleId')
  remove(@Param('organizationId') organizationId: string, @Param('vehicleId') vehicleId: string) {
    return this.vehiclesService.remove(organizationId, vehicleId);
  }
}
