import { Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';

@Controller('kitchen')
@UseGuards(JwtAuthGuard, RolesGuard)
export class KitchenController {
  @Get('orders')
  @Roles('admin', 'kitchen')
  getOrders(@Query('status') status?: string) {
    return {
      success: true,
      data: [
        { id: '1001', customer: 'Ava', status: status || 'confirmed', totalCents: 2400 },
        { id: '1002', customer: 'Noah', status: 'preparing', totalCents: 3100 }
      ],
      meta: { requestId: 'req-kitchen-orders' }
    };
  }

  @Patch('orders/:id/status')
  @Roles('admin', 'kitchen')
  updateStatus(@Param('id') id: string) {
    return { success: true, data: { id, status: 'ready' }, meta: { requestId: 'req-kitchen-status' } };
  }

  @Get('stock-low')
  @Roles('admin', 'kitchen')
  getLowStock() {
    return {
      success: true,
      data: [
        { menuItemId: 'menu-1', name: 'Truffle Fries', stockQuantity: 2, reorderLevel: 5 }
      ],
      meta: { requestId: 'req-kitchen-stock' }
    };
  }
}
