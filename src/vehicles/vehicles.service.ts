import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateVehicleDto, UpdateVehicleDto } from './dto/vehicle.dto';

@Injectable()
export class VehiclesService {
  constructor(private prisma: PrismaService) {}

  async create(organizationId: string, dto: CreateVehicleDto) {
    const dup = await this.prisma.vehicle.findUnique({
      where: { organizationId_registrationNo: { organizationId, registrationNo: dto.registrationNo } },
    });
    if (dup) throw new ConflictException('A vehicle with this registration number already exists');

    return this.prisma.vehicle.create({
      data: { organizationId, ...dto },
    });
  }

  findAll(organizationId: string) {
    return this.prisma.vehicle.findMany({
      where: { organizationId },
      include: { assignedDriver: { include: { user: { select: { firstName: true, lastName: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(organizationId: string, id: string) {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id, organizationId },
      include: { assignedDriver: true },
    });
    if (!vehicle) throw new NotFoundException('Vehicle not found in this organization');
    return vehicle;
  }

  async update(organizationId: string, id: string, dto: UpdateVehicleDto) {
    await this.findOne(organizationId, id);

    if (dto.assignedDriverId) {
      const driver = await this.prisma.driver.findFirst({
        where: { id: dto.assignedDriverId, organizationId },
      });
      if (!driver) throw new NotFoundException('Driver not found in this organization');
    }

    return this.prisma.vehicle.update({ where: { id }, data: dto });
  }

  async remove(organizationId: string, id: string) {
    await this.findOne(organizationId, id);
    return this.prisma.vehicle.update({ where: { id }, data: { isActive: false } });
  }
}
