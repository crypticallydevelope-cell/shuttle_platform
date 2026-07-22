import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async create(organizationId: string, dto: CreateUserDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(dto.password, 12);

    return this.prisma.user.create({
      data: {
        organizationId,
        role: dto.role,
        email: dto.email,
        phone: dto.phone,
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        // A DRIVER-role user still needs a Driver profile created via the
        // Drivers module (license number, vehicle assignment, etc.) — this
        // just creates their login identity.
      },
      select: this.publicSelect,
    });
  }

  async findAll(organizationId: string, role?: Role) {
    return this.prisma.user.findMany({
      where: { organizationId, ...(role ? { role } : {}) },
      select: this.publicSelect,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(organizationId: string, id: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, organizationId },
      select: this.publicSelect,
    });
    if (!user) throw new NotFoundException('User not found in this organization');
    return user;
  }

  async update(organizationId: string, id: string, dto: UpdateUserDto) {
    await this.findOne(organizationId, id);
    return this.prisma.user.update({
      where: { id },
      data: dto,
      select: this.publicSelect,
    });
  }

  async remove(organizationId: string, id: string) {
    await this.findOne(organizationId, id);
    // Soft-disable rather than hard delete, to preserve audit trail integrity.
    return this.prisma.user.update({
      where: { id },
      data: { isActive: false },
      select: this.publicSelect,
    });
  }

  private get publicSelect() {
    return {
      id: true,
      email: true,
      phone: true,
      firstName: true,
      lastName: true,
      role: true,
      isActive: true,
      organizationId: true,
      createdAt: true,
    } as const;
  }
}
