import { Module } from '@nestjs/common';
import { RoutesService } from './routes.service';
import { PickupPointsService } from './pickup-points.service';
import { RoutesController } from './routes.controller';

@Module({
  controllers: [RoutesController],
  providers: [RoutesService, PickupPointsService],
  exports: [RoutesService, PickupPointsService],
})
export class RoutesModule {}
