import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { Role, OrganizationStatus, SubscriptionPlan } from '@prisma/client';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { OrganizationsService } from './organizations.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';

@ApiTags('organizations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.PLATFORM_OWNER)
@Controller('organizations')
export class OrganizationsController {
  constructor(private orgsService: OrganizationsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new tenant organization' })
  create(@Body() dto: CreateOrganizationDto) {
    return this.orgsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all organizations on the platform' })
  findAll(
    @Query('skip') skip?: string,
    @Query('take') take?: string,
    @Query('status') status?: OrganizationStatus,
  ) {
    return this.orgsService.findAll({
      skip: skip ? parseInt(skip, 10) : undefined,
      take: take ? parseInt(take, 10) : undefined,
      status,
    });
  }

  @Get(':organizationId')
  @ApiOperation({ summary: 'Get a single organization' })
  findOne(@Param('organizationId') id: string) {
    return this.orgsService.findOne(id);
  }

  @Patch(':organizationId')
  @ApiOperation({ summary: 'Update organization profile' })
  update(@Param('organizationId') id: string, @Body() dto: UpdateOrganizationDto) {
    return this.orgsService.update(id, dto);
  }

  @Post(':organizationId/suspend')
  @ApiOperation({ summary: 'Suspend an organization (disables dashboard + driver app)' })
  suspend(@Param('organizationId') id: string) {
    return this.orgsService.suspend(id);
  }

  @Post(':organizationId/activate')
  @ApiOperation({ summary: 'Reactivate a suspended organization' })
  activate(@Param('organizationId') id: string) {
    return this.orgsService.activate(id);
  }

  @Delete(':organizationId')
  @ApiOperation({ summary: 'Soft-delete an organization' })
  remove(@Param('organizationId') id: string) {
    return this.orgsService.remove(id);
  }

  @Post(':organizationId/subscription/renew')
  @ApiOperation({ summary: 'Renew or change an organization subscription plan' })
  renew(
    @Param('organizationId') id: string,
    @Body() body: { plan: SubscriptionPlan; months?: number },
  ) {
    return this.orgsService.renewSubscription(id, body.plan, body.months ?? 1);
  }
}
