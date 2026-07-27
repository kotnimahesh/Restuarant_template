import { Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AdminController {
  @Get('analytics/overview')
  @Roles('admin')
  getOverview() {
    return {
      success: true,
      data: {
        revenueTodayCents: 125000,
        revenueThisMonthCents: 4500000,
        revenueThisYearCents: 34000000,
        ordersToday: 24,
        activeOrders: 8,
        lowStockItems: 5
      },
      meta: { requestId: 'req-admin-overview' }
    };
  }

  @Get('orders')
  @Roles('admin')
  getOrders(@Query('status') status?: string) {
    return {
      success: true,
      data: [
        { id: '1001', customer: 'Ava', status: status || 'preparing', totalCents: 2400 },
        { id: '1002', customer: 'Noah', status: 'confirmed', totalCents: 3100 }
      ],
      meta: { requestId: 'req-admin-orders' }
    };
  }

  @Patch('orders/:id/status')
  @Roles('admin')
  updateOrderStatus(@Param('id') id: string) {
    return { success: true, data: { id, status: 'confirmed' }, meta: { requestId: 'req-admin-status' } };
  }
}
