import { WebSocketGateway, WebSocketServer, SubscribeMessage, MessageBody, ConnectedSocket } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ cors: { origin: '*' } })
export class OrderGateway {
  @WebSocketServer()
  server: Server;

  @SubscribeMessage('join-order-room')
  handleJoinRoom(@ConnectedSocket() client: Socket, @MessageBody() payload: { orderId: string }) {
    client.join(payload.orderId);
    return { success: true, message: `Joined ${payload.orderId}` };
  }

  notifyOrderStatus(orderId: string, status: string) {
    this.server.to(orderId).emit('order-status-updated', { orderId, status });
  }
}
