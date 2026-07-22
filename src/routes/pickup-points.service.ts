import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePickupPointDto } from './dto/route.dto';

@Injectable()
export class PickupPointsService {
  constructor(private prisma: PrismaService) {}

  create(organizationId: string, dto: CreatePickupPointDto) {
    return this.prisma.pickupPoint.create({ data: { organizationId, ...dto } });
  }

  findAll(organizationId: string) {
    return this.prisma.pickupPoint.findMany({
      where: { organizationId, isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(organizationId: string, id: string) {
    const point = await this.prisma.pickupPoint.findFirst({ where: { id, organizationId } });
    if (!point) throw new NotFoundException('Pickup point not found in this organization');
    return point;
  }

  async remove(organizationId: string, id: string) {
    await this.findOne(organizationId, id);
    return this.prisma.pickupPoint.update({ where: { id }, data: { isActive: false } });
  }
}
