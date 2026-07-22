import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { OrganizationStatus, SubscriptionPlan, SubscriptionStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';

const TRIAL_DAYS = 14;
const PLAN_SEAT_DEFAULTS: Record<SubscriptionPlan, number> = {
  TRIAL: 25,
  PREMIUM: 200,
  ENTERPRISE: 5000,
};

@Injectable()
export class OrganizationsService {
  constructor(private prisma: PrismaService) {}

  /** Platform-owner only: create a new tenant + its subscription. */
  async create(dto: CreateOrganizationDto) {
    const slugTaken = await this.prisma.organization.findUnique({ where: { slug: dto.slug } });
    if (slugTaken) throw new ConflictException('Organization slug already in use');

    const expiryDate = new Date();
    if (dto.plan === SubscriptionPlan.TRIAL) {
      expiryDate.setDate(expiryDate.getDate() + TRIAL_DAYS);
    } else {
      expiryDate.setMonth(expiryDate.getMonth() + 1);
    }

    return this.prisma.organization.create({
      data: {
        name: dto.name,
        slug: dto.slug,
        country: dto.country,
        city: dto.city,
        timezone: dto.timezone,
        currency: dto.currency,
        defaultLocale: dto.defaultLocale ?? 'en',
        contactEmail: dto.contactEmail,
        contactPhone: dto.contactPhone,
        subscription: {
          create: {
            plan: dto.plan,
            status:
              dto.plan === SubscriptionPlan.TRIAL
                ? SubscriptionStatus.TRIALING
                : SubscriptionStatus.ACTIVE,
            expiryDate,
            seatsAllowed: PLAN_SEAT_DEFAULTS[dto.plan],
          },
        },
      },
      include: { subscription: true },
    });
  }

  async findAll(params: { skip?: number; take?: number; status?: OrganizationStatus }) {
    const { skip = 0, take = 25, status } = params;
    const [items, total] = await Promise.all([
      this.prisma.organization.findMany({
        where: status ? { status } : undefined,
        include: { subscription: true },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.organization.count({ where: status ? { status } : undefined }),
    ]);
    return { items, total, skip, take };
  }

  async findOne(id: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id },
      include: { subscription: true },
    });
    if (!org) throw new NotFoundException('Organization not found');
    return org;
  }

  async update(id: string, dto: UpdateOrganizationDto) {
    await this.findOne(id);
    return this.prisma.organization.update({ where: { id }, data: dto });
  }

  async suspend(id: string) {
    await this.findOne(id);
    return this.prisma.organization.update({
      where: { id },
      data: { status: OrganizationStatus.SUSPENDED },
    });
  }

  async activate(id: string) {
    await this.findOne(id);
    return this.prisma.organization.update({
      where: { id },
      data: { status: OrganizationStatus.ACTIVE },
    });
  }

  /** Soft delete: org is de-listed but historical data (bookings, invoices) is retained. */
  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.organization.update({
      where: { id },
      data: { status: OrganizationStatus.DELETED },
    });
  }

  async renewSubscription(id: string, plan: SubscriptionPlan, months = 1) {
    const org = await this.findOne(id);
    const base =
      org.subscription && org.subscription.expiryDate > new Date()
        ? org.subscription.expiryDate
        : new Date();
    const newExpiry = new Date(base);
    newExpiry.setMonth(newExpiry.getMonth() + months);

    return this.prisma.subscription.update({
      where: { organizationId: id },
      data: {
        plan,
        status: SubscriptionStatus.ACTIVE,
        expiryDate: newExpiry,
        seatsAllowed: PLAN_SEAT_DEFAULTS[plan],
      },
    });
  }

  /**
   * Meant to be invoked by a scheduled job (e.g. daily BullMQ cron):
   * flips any organization whose subscription has lapsed into EXPIRED,
   * which cascades (via guards in other services) into disabling new
   * bookings and driver-app access while preserving passenger read access.
   */
  async expireOverdueSubscriptions() {
    const overdue = await this.prisma.subscription.findMany({
      where: {
        expiryDate: { lt: new Date() },
        status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING] },
      },
    });
    await this.prisma.subscription.updateMany({
      where: { id: { in: overdue.map((s) => s.id) } },
      data: { status: SubscriptionStatus.EXPIRED },
    });
    return { expiredCount: overdue.length };
  }
}
