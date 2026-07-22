import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { DriverStatus, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDriverDto } from './dto/create-driver.dto';
import { UpdateDriverDto, UpdateDriverLocationDto } from './dto/update-driver.dto';

@Injectable()
export class DriversService {
  constructor(private prisma: PrismaService) {}

  async create(organizationId: string, dto: CreateDriverDto) {
    const user = await this.prisma.user.findFirst({
      where: { id: dto.userId, organizationId, role: Role.DRIVER },
    });
    if (!user) {
      throw new NotFoundException('No DRIVER-role user with that id found in this organization');
    }
    const existingProfile = await this.prisma.driver.findUnique({ where: { userId: dto.userId } });
    if (existingProfile) throw new ConflictException('Driver profile already exists for this user');

    return this.prisma.driver.create({
      data: {
        organizationId,
        userId: dto.userId,
        licenseNumber: dto.licenseNumber,
        licenseExpiry: new Date(dto.licenseExpiry),
      },
      include: { user: { select: { firstName: true, lastName: true, email: true, phone: true } } },
    });
  }

  async findAll(organizationId: string, status?: DriverStatus) {
    return this.prisma.driver.findMany({
      where: { organizationId, ...(status ? { status } : {}) },
      include: {
        user: { select: { firstName: true, lastName: true, email: true, phone: true } },
        vehicle: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(organizationId: string, id: string) {
    const driver = await this.prisma.driver.findFirst({
      where: { id, organizationId },
      include: {
        user: { select: { firstName: true, lastName: true, email: true, phone: true } },
        vehicle: true,
      },
    });
    if (!driver) throw new NotFoundException('Driver not found in this organization');
    return driver;
  }

  async update(organizationId: string, id: string, dto: UpdateDriverDto) {
    await this.findOne(organizationId, id);
    return this.prisma.driver.update({
      where: { id },
      data: {
        ...(dto.licenseNumber ? { licenseNumber: dto.licenseNumber } : {}),
        ...(dto.licenseExpiry ? { licenseExpiry: new Date(dto.licenseExpiry) } : {}),
        ...(dto.status ? { status: dto.status } : {}),
      },
    });
  }

  /** Called frequently from the Driver app's background location service. */
  async updateLocation(organizationId: string, id: string, dto: UpdateDriverLocationDto) {
    await this.findOne(organizationId, id);
    return this.prisma.driver.update({
      where: { id },
      data: { currentLat: dto.lat, currentLng: dto.lng, lastLocationAt: new Date() },
    });
  }

  async remove(organizationId: string, id: string) {
    await this.findOne(organizationId, id);
    return this.prisma.driver.update({
      where: { id },
      data: { status: DriverStatus.SUSPENDED },
    });
  }
}
