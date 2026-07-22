import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { TenantGuard } from '../common/guards/tenant.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, TenantGuard)
@Roles(Role.PLATFORM_OWNER, Role.ORG_ADMIN)
@Controller('organizations/:organizationId/users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Post()
  @ApiOperation({ summary: 'Add a staff/driver login within an organization' })
  create(@Param('organizationId') organizationId: string, @Body() dto: CreateUserDto) {
    return this.usersService.create(organizationId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List staff/driver users in an organization' })
  findAll(@Param('organizationId') organizationId: string, @Query('role') role?: Role) {
    return this.usersService.findAll(organizationId, role);
  }

  @Get(':userId')
  findOne(@Param('organizationId') organizationId: string, @Param('userId') userId: string) {
    return this.usersService.findOne(organizationId, userId);
  }

  @Patch(':userId')
  update(
    @Param('organizationId') organizationId: string,
    @Param('userId') userId: string,
    @Body() dto: UpdateUserDto,
  ) {
    return this.usersService.update(organizationId, userId, dto);
  }

  @Delete(':userId')
  @ApiOperation({ summary: 'Deactivate a staff/driver login' })
  remove(@Param('organizationId') organizationId: string, @Param('userId') userId: string) {
    return this.usersService.remove(organizationId, userId);
  }
}
