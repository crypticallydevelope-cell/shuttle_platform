import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { DriverStatus, Role } from '@prisma/client';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { TenantGuard } from '../common/guards/tenant.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { DriversService } from './drivers.service';
import { CreateDriverDto } from './dto/create-driver.dto';
import { UpdateDriverDto, UpdateDriverLocationDto } from './dto/update-driver.dto';

@ApiTags('drivers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
@Controller('organizations/:organizationId/drivers')
export class DriversController {
  constructor(private driversService: DriversService) {}

  @Post()
  @Roles(Role.PLATFORM_OWNER, Role.ORG_ADMIN, Role.DISPATCHER)
  @ApiOperation({ summary: 'Create a driver profile for an existing DRIVER-role user' })
  create(@Param('organizationId') organizationId: string, @Body() dto: CreateDriverDto) {
    return this.driversService.create(organizationId, dto);
  }

  @Get()
  @Roles(Role.PLATFORM_OWNER, Role.ORG_ADMIN, Role.DISPATCHER)
  findAll(@Param('organizationId') organizationId: string, @Query('status') status?: DriverStatus) {
    return this.driversService.findAll(organizationId, status);
  }

  @Get(':driverId')
  @Roles(Role.PLATFORM_OWNER, Role.ORG_ADMIN, Role.DISPATCHER, Role.DRIVER)
  findOne(@Param('organizationId') organizationId: string, @Param('driverId') driverId: string) {
    return this.driversService.findOne(organizationId, driverId);
  }

  @Patch(':driverId')
  @Roles(Role.PLATFORM_OWNER, Role.ORG_ADMIN, Role.DISPATCHER)
  update(
    @Param('organizationId') organizationId: string,
    @Param('driverId') driverId: string,
    @Body() dto: UpdateDriverDto,
  ) {
    return this.driversService.update(organizationId, driverId, dto);
  }

  @Post(':driverId/location')
  @Roles(Role.DRIVER, Role.PLATFORM_OWNER, Role.ORG_ADMIN)
  @ApiOperation({ summary: 'Push a live GPS location update (called from Driver app)' })
  updateLocation(
    @Param('organizationId') organizationId: string,
    @Param('driverId') driverId: string,
    @Body() dto: UpdateDriverLocationDto,
  ) {
    return this.driversService.updateLocation(organizationId, driverId, dto);
  }

  @Delete(':driverId')
  @Roles(Role.PLATFORM_OWNER, Role.ORG_ADMIN)
  remove(@Param('organizationId') organizationId: string, @Param('driverId') driverId: string) {
    return this.driversService.remove(organizationId, driverId);
  }
}
