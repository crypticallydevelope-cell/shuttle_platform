import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { TenantGuard } from '../common/guards/tenant.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RoutesService } from './routes.service';
import { PickupPointsService } from './pickup-points.service';
import { CreateRouteDto, UpdateRouteDto, CreatePickupPointDto } from './dto/route.dto';

@ApiTags('routes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
@Controller('organizations/:organizationId')
export class RoutesController {
  constructor(
    private routesService: RoutesService,
    private pickupPointsService: PickupPointsService,
  ) {}

  // ---- Pickup Points ----

  @Post('pickup-points')
  @Roles(Role.PLATFORM_OWNER, Role.ORG_ADMIN, Role.DISPATCHER)
  createPickupPoint(
    @Param('organizationId') organizationId: string,
    @Body() dto: CreatePickupPointDto,
  ) {
    return this.pickupPointsService.create(organizationId, dto);
  }

  @Get('pickup-points')
  @Roles(Role.PLATFORM_OWNER, Role.ORG_ADMIN, Role.DISPATCHER, Role.DRIVER, Role.PASSENGER)
  findAllPickupPoints(@Param('organizationId') organizationId: string) {
    return this.pickupPointsService.findAll(organizationId);
  }

  @Delete('pickup-points/:pointId')
  @Roles(Role.PLATFORM_OWNER, Role.ORG_ADMIN)
  removePickupPoint(
    @Param('organizationId') organizationId: string,
    @Param('pointId') pointId: string,
  ) {
    return this.pickupPointsService.remove(organizationId, pointId);
  }

  // ---- Routes ----

  @Post('routes')
  @Roles(Role.PLATFORM_OWNER, Role.ORG_ADMIN, Role.DISPATCHER)
  create(@Param('organizationId') organizationId: string, @Body() dto: CreateRouteDto) {
    return this.routesService.create(organizationId, dto);
  }

  @Get('routes')
  @Roles(Role.PLATFORM_OWNER, Role.ORG_ADMIN, Role.DISPATCHER, Role.DRIVER, Role.PASSENGER)
  findAll(@Param('organizationId') organizationId: string) {
    return this.routesService.findAll(organizationId);
  }

  @Get('routes/:routeId')
  @Roles(Role.PLATFORM_OWNER, Role.ORG_ADMIN, Role.DISPATCHER, Role.DRIVER, Role.PASSENGER)
  findOne(@Param('organizationId') organizationId: string, @Param('routeId') routeId: string) {
    return this.routesService.findOne(organizationId, routeId);
  }

  @Patch('routes/:routeId')
  @Roles(Role.PLATFORM_OWNER, Role.ORG_ADMIN, Role.DISPATCHER)
  update(
    @Param('organizationId') organizationId: string,
    @Param('routeId') routeId: string,
    @Body() dto: UpdateRouteDto,
  ) {
    return this.routesService.update(organizationId, routeId, dto);
  }

  @Delete('routes/:routeId')
  @Roles(Role.PLATFORM_OWNER, Role.ORG_ADMIN)
  remove(@Param('organizationId') organizationId: string, @Param('routeId') routeId: string) {
    return this.routesService.remove(organizationId, routeId);
  }
}
