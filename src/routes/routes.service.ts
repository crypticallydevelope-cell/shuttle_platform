import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRouteDto, UpdateRouteDto } from './dto/route.dto';

@Injectable()
export class RoutesService {
  constructor(private prisma: PrismaService) {}

  async create(organizationId: string, dto: CreateRouteDto) {
    return this.prisma.route.create({
      data: {
        organizationId,
        name: dto.name,
        estimatedMinutes: dto.estimatedMinutes,
        maxCapacity: dto.maxCapacity,
        vehicleId: dto.vehicleId,
        stops: {
          create: dto.stops.map((s) => ({
            pickupPointId: s.pickupPointId,
            sequenceOrder: s.sequenceOrder,
            isDestination: s.isDestination ?? false,
          })),
        },
        schedules: dto.schedules
          ? {
              create: dto.schedules.map((s) => ({
                daysOfWeek: s.daysOfWeek,
                departureTime: s.departureTime,
              })),
            }
          : undefined,
      },
      include: { stops: { include: { pickupPoint: true } }, schedules: true },
    });
  }

  findAll(organizationId: string) {
    return this.prisma.route.findMany({
      where: { organizationId },
      include: {
        stops: { include: { pickupPoint: true }, orderBy: { sequenceOrder: 'asc' } },
        schedules: true,
        vehicle: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(organizationId: string, id: string) {
    const route = await this.prisma.route.findFirst({
      where: { id, organizationId },
      include: {
        stops: { include: { pickupPoint: true }, orderBy: { sequenceOrder: 'asc' } },
        schedules: true,
        vehicle: true,
      },
    });
    if (!route) throw new NotFoundException('Route not found in this organization');
    return route;
  }

  async update(organizationId: string, id: string, dto: UpdateRouteDto) {
    await this.findOne(organizationId, id);
    return this.prisma.route.update({
      where: { id },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.estimatedMinutes ? { estimatedMinutes: dto.estimatedMinutes } : {}),
        ...(dto.maxCapacity ? { maxCapacity: dto.maxCapacity } : {}),
        ...(dto.vehicleId ? { vehicleId: dto.vehicleId } : {}),
        ...(dto.status ? { status: dto.status } : {}),
      },
    });
  }

  async remove(organizationId: string, id: string) {
    await this.findOne(organizationId, id);
    return this.prisma.route.update({ where: { id }, data: { status: 'INACTIVE' } });
  }
}
