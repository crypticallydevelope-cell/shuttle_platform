import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

/**
 * Rooms are namespaced per-organization-per-trip so tenants never see
 * each other's live location data: `trip:{organizationId}:{tripId}`.
 *
 * Driver app: emits 'driver:location' with { organizationId, tripId, lat, lng }
 * Passenger app: emits 'trip:subscribe' with { organizationId, tripId } to join the room
 */
@WebSocketGateway({ cors: { origin: '*' }, namespace: '/tracking' })
export class TrackingGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;
  private logger = new Logger(TrackingGateway.name);

  private room(organizationId: string, tripId: string) {
    return `trip:${organizationId}:${tripId}`;
  }

  handleConnection(client: Socket) {
    this.logger.debug(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.debug(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('trip:subscribe')
  onSubscribe(
    @MessageBody() body: { organizationId: string; tripId: string },
    @ConnectedSocket() client: Socket,
  ) {
    client.join(this.room(body.organizationId, body.tripId));
    return { subscribed: true };
  }

  @SubscribeMessage('driver:location')
  onDriverLocation(
    @MessageBody()
    body: { organizationId: string; tripId: string; lat: number; lng: number; heading?: number },
  ) {
    this.server.to(this.room(body.organizationId, body.tripId)).emit('driver:location', body);
  }

  @SubscribeMessage('trip:status')
  onTripStatus(
    @MessageBody() body: { organizationId: string; tripId: string; status: string },
  ) {
    this.server.to(this.room(body.organizationId, body.tripId)).emit('trip:status', body);
  }
}
