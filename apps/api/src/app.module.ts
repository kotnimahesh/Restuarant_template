import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AdminController } from './modules/admin/admin.controller';
import { AuthModule } from './modules/auth/auth.module';
import { HealthController } from './modules/health/health.controller';
import { KitchenController } from './modules/kitchen/kitchen.controller';
import { MenuModule } from './modules/menu/menu.module';
import { OrdersModule } from './modules/orders/orders.module';
import { PaymentsController } from './modules/payments/payments.controller';
import { PrismaModule } from './infrastructure/prisma/prisma.module';
import { OrderGateway } from './modules/websocket/order.gateway';
import { validate } from './config/env.validation';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate }),
    PrismaModule,
    AuthModule,
    MenuModule,
    OrdersModule
  ],
  controllers: [HealthController, AdminController, KitchenController, PaymentsController],
  providers: [OrderGateway]
})
export class AppModule {}
