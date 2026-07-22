import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { BookingStatus, SubscriptionStatus, TripStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';

@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Core booking flow:
   *  1. Verify the org's subscription allows new bookings.
   *  2. Verify the route is active and belongs to the org.
   *  3. Find (or lazily create) the Trip instance for that route+departure.
   *  4. Inside a transaction, atomically check remaining capacity against
   *     the vehicle's seat count and either CONFIRM or WAITLIST the
   *     booking — this prevents overbooking under concurrent requests.
   */
  async create(organizationId: string, passengerUserId: string, dto: CreateBookingDto) {
    const subscription = await this.prisma.subscription.findUnique({ where: { organizationId } });
    const blockedStatuses: SubscriptionStatus[] = [
      SubscriptionStatus.EXPIRED,
      SubscriptionStatus.SUSPENDED,
      SubscriptionStatus.CANCELLED,
    ];
    if (subscription && blockedStatuses.includes(subscription.status)) {
      throw new BadRequestException('New bookings are disabled: organization subscription is inactive');
    }

    const route = await this.prisma.route.findFirst({
      where: { id: dto.routeId, organizationId, status: 'ACTIVE' },
      include: { vehicle: true },
    });
    if (!route) throw new NotFoundException('Active route not found in this organization');

    const passenger = await this.prisma.passenger.findUnique({ where: { userId: passengerUserId } });
    if (!passenger) throw new NotFoundException('Passenger profile not found');

    const seatCount = dto.seatCount ?? 1;
    const departureTime = new Date(dto.departureTime);
    const capacity = route.vehicle?.capacity ?? route.maxCapacity;

    const result = await this.prisma.$transaction(async (tx) => {
      let trip = await tx.trip.findFirst({
        where: { routeId: route.id, scheduledDeparture: departureTime, status: { not: TripStatus.CANCELLED } },
      });

      if (!trip) {
        if (!route.vehicleId || !route.vehicle?.assignedDriverId) {
          throw new BadRequestException(
            'This route has no vehicle/driver assigned yet — dispatch cannot create a trip',
          );
        }
        trip = await tx.trip.create({
          data: {
            organizationId,
            routeId: route.id,
            vehicleId: route.vehicleId,
            driverId: route.vehicle.assignedDriverId,
            scheduledDeparture: departureTime,
          },
        });
      }

      const seatsAvailable = capacity - trip.seatsBooked;
      const status = seatsAvailable >= seatCount ? BookingStatus.CONFIRMED : BookingStatus.WAITLISTED;

      const booking = await tx.booking.create({
        data: {
          organizationId,
          passengerId: passenger.id,
          routeId: route.id,
          tripId: trip.id,
          pickupPointId: dto.pickupPointId,
          destinationPointId: dto.destinationPointId,
          seatCount,
          status,
          qrCode: randomUUID(),
        },
      });

      if (status === BookingStatus.CONFIRMED) {
        await tx.trip.update({
          where: { id: trip.id },
          data: { seatsBooked: { increment: seatCount } },
        });
      }

      return booking;
    });

    return result;
  }

  async findAllForOrganization(organizationId: string, status?: BookingStatus) {
    return this.prisma.booking.findMany({
      where: { organizationId, ...(status ? { status } : {}) },
      include: { route: true, trip: true, passenger: { include: { user: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findAllForPassenger(passengerUserId: string) {
    const passenger = await this.prisma.passenger.findUnique({ where: { userId: passengerUserId } });
    if (!passenger) throw new NotFoundException('Passenger profile not found');
    return this.prisma.booking.findMany({
      where: { passengerId: passenger.id },
      include: { route: true, trip: { include: { driver: true, vehicle: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(organizationId: string, id: string) {
    const booking = await this.prisma.booking.findFirst({
      where: { id, organizationId },
      include: { route: true, trip: true, passenger: { include: { user: true } } },
    });
    if (!booking) throw new NotFoundException('Booking not found in this organization');
    return booking;
  }

  /**
   * Cancels a booking and, if it held a confirmed seat, atomically frees
   * that seat and promotes the oldest WAITLISTED booking on the same trip
   * (if the freed capacity covers it) — this is what keeps occupancy high
   * without manual dispatcher intervention.
   */
  async cancel(organizationId: string, id: string) {
    return this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findFirst({ where: { id, organizationId } });
      if (!booking) throw new NotFoundException('Booking not found in this organization');
      if (booking.status === BookingStatus.CANCELLED) return booking;

      const wasConfirmed = booking.status === BookingStatus.CONFIRMED;

      const cancelled = await tx.booking.update({
        where: { id },
        data: { status: BookingStatus.CANCELLED },
      });

      if (wasConfirmed && booking.tripId) {
        await tx.trip.update({
          where: { id: booking.tripId },
          data: { seatsBooked: { decrement: booking.seatCount } },
        });

        const nextWaiting = await tx.booking.findFirst({
          where: { tripId: booking.tripId, status: BookingStatus.WAITLISTED },
          orderBy: { createdAt: 'asc' },
        });

        if (nextWaiting) {
          const trip = await tx.trip.findUnique({ where: { id: booking.tripId } });
          const route = await tx.route.findUnique({ where: { id: booking.routeId }, include: { vehicle: true } });
          const capacity = route?.vehicle?.capacity ?? route?.maxCapacity ?? 0;
          if (trip && capacity - trip.seatsBooked >= nextWaiting.seatCount) {
            await tx.booking.update({
              where: { id: nextWaiting.id },
              data: { status: BookingStatus.CONFIRMED },
            });
            await tx.trip.update({
              where: { id: booking.tripId },
              data: { seatsBooked: { increment: nextWaiting.seatCount } },
            });
          }
        }
      }

      return cancelled;
    });
  }
}
