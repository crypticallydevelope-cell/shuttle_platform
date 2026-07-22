import { Controller, Get, Post, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { BookingStatus, Role } from '@prisma/client';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { TenantGuard } from '../common/guards/tenant.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser, AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';

@ApiTags('bookings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
@Controller('organizations/:organizationId/bookings')
export class BookingsController {
  constructor(private bookingsService: BookingsService) {}

  @Post()
  @Roles(Role.PASSENGER)
  @ApiOperation({ summary: 'Passenger books a seat on a route/departure' })
  create(
    @Param('organizationId') organizationId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateBookingDto,
  ) {
    return this.bookingsService.create(organizationId, user.userId, dto);
  }

  @Get()
  @Roles(Role.PLATFORM_OWNER, Role.ORG_ADMIN, Role.DISPATCHER)
  @ApiOperation({ summary: 'Dispatcher/admin view of all bookings in the organization' })
  findAll(@Param('organizationId') organizationId: string, @Query('status') status?: BookingStatus) {
    return this.bookingsService.findAllForOrganization(organizationId, status);
  }

  @Get('me')
  @Roles(Role.PASSENGER)
  @ApiOperation({ summary: "Passenger's own booking history" })
  findMine(@CurrentUser() user: AuthenticatedUser) {
    return this.bookingsService.findAllForPassenger(user.userId);
  }

  @Get(':bookingId')
  @Roles(Role.PLATFORM_OWNER, Role.ORG_ADMIN, Role.DISPATCHER, Role.PASSENGER)
  findOne(@Param('organizationId') organizationId: string, @Param('bookingId') bookingId: string) {
    return this.bookingsService.findOne(organizationId, bookingId);
  }

  @Delete(':bookingId')
  @Roles(Role.PLATFORM_OWNER, Role.ORG_ADMIN, Role.DISPATCHER, Role.PASSENGER)
  @ApiOperation({ summary: 'Cancel a booking (auto-promotes the next waitlisted passenger)' })
  cancel(@Param('organizationId') organizationId: string, @Param('bookingId') bookingId: string) {
    return this.bookingsService.cancel(organizationId, bookingId);
  }
}
