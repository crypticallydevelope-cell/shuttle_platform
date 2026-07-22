import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { randomBytes, createHash } from 'crypto';
import { Role, SubscriptionStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

const REFRESH_BYTES = 64;

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
  ) {}

  private hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  private async issueTokenPair(user: {
    id: string;
    email: string;
    role: Role;
    organizationId: string | null;
  }) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
    };

    const accessToken = this.jwt.sign(payload, {
      secret: this.config.get('JWT_ACCESS_SECRET'),
      expiresIn: this.config.get('JWT_ACCESS_EXPIRY') ?? '15m',
    });

    const rawRefreshToken = randomBytes(REFRESH_BYTES).toString('hex');
    const expiresAt = new Date();
    const refreshDays = parseInt(
      (this.config.get<string>('JWT_REFRESH_EXPIRY') ?? '30d').replace('d', ''),
      10,
    );
    expiresAt.setDate(expiresAt.getDate() + (Number.isNaN(refreshDays) ? 30 : refreshDays));

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: this.hashToken(rawRefreshToken),
        expiresAt,
      },
    });

    return { accessToken, refreshToken: rawRefreshToken };
  }

  /** Passenger self-registration for a given organization. */
  async register(dto: RegisterDto) {
    const org = await this.prisma.organization.findUnique({
      where: { id: dto.organizationId },
      include: { subscription: true },
    });
    if (!org || org.status !== 'ACTIVE') {
      throw new BadRequestException('Organization is not available for registration');
    }
    const blockedStatuses: SubscriptionStatus[] = [
      SubscriptionStatus.EXPIRED,
      SubscriptionStatus.SUSPENDED,
      SubscriptionStatus.CANCELLED,
    ];
    if (org.subscription && blockedStatuses.includes(org.subscription.status)) {
      throw new BadRequestException('Organization subscription is not active');
    }

    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        organizationId: dto.organizationId,
        role: Role.PASSENGER,
        email: dto.email,
        phone: dto.phone,
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        passengerProfile: { create: {} },
      },
    });

    return this.issueTokenPair(user);
  }

  /**
   * One-time setup helper: creates the very first PLATFORM_OWNER account so a
   * non-technical operator can get started purely through the Swagger UI,
   * with no database console or seed script needed. Refuses to run if a
   * platform owner already exists, or if the secret doesn't match — so it's
   * safe to leave this endpoint reachable in early setup.
   */
  async bootstrapOwner(dto: {
    secret: string;
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }) {
    const expected = this.config.get<string>('BOOTSTRAP_SECRET');
    if (!expected || dto.secret !== expected) {
      throw new UnauthorizedException('Invalid bootstrap secret');
    }

    const existingOwner = await this.prisma.user.findFirst({ where: { role: Role.PLATFORM_OWNER } });
    if (existingOwner) {
      throw new ConflictException('A platform owner already exists — bootstrap already completed');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const owner = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        role: Role.PLATFORM_OWNER,
      },
    });

    return this.issueTokenPair(owner);
  }

  async validateUser(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive) return null;
    const valid = await bcrypt.compare(password, user.passwordHash);
    return valid ? user : null;
  }

  async login(dto: LoginDto) {
    const user = await this.validateUser(dto.email, dto.password);
    if (!user) throw new UnauthorizedException('Invalid credentials');

    // Org-scoped roles are blocked if their org is suspended/deleted.
    if (user.organizationId) {
      const org = await this.prisma.organization.findUnique({
        where: { id: user.organizationId },
      });
      if (!org || org.status === 'DELETED') {
        throw new UnauthorizedException('Organization no longer exists');
      }
      if (org.status === 'SUSPENDED' && user.role !== Role.PASSENGER) {
        // Passengers may still log in to view history; staff/drivers cannot.
        throw new UnauthorizedException('Organization is currently suspended');
      }
    }

    const tokens = await this.issueTokenPair(user);
    return {
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        organizationId: user.organizationId,
        firstName: user.firstName,
        lastName: user.lastName,
      },
    };
  }

  async refresh(rawRefreshToken: string) {
    const tokenHash = this.hashToken(rawRefreshToken);
    const stored = await this.prisma.refreshToken.findFirst({
      where: { tokenHash, revoked: false },
      include: { user: true },
    });

    if (!stored || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token invalid or expired');
    }

    // Rotate: revoke the old token, issue a new pair.
    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revoked: true },
    });

    return this.issueTokenPair(stored.user);
  }

  async logout(rawRefreshToken: string) {
    const tokenHash = this.hashToken(rawRefreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash },
      data: { revoked: true },
    });
    return { success: true };
  }
}
