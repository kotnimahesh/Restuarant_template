import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';

type OrderStatus = 'placed' | 'confirmed' | 'preparing' | 'ready' | 'out-for-delivery' | 'delivered' | 'cancelled';

const orders = [
  { id: '1001', customer: 'Ava', status: 'preparing', total: 24 },
  { id: '1002', customer: 'Noah', status: 'confirmed', total: 31 }
];

@Controller('orders')
export class OrdersController {
  @Get()
  getOrders(@Query('status') status?: string) {
    const filtered = status ? orders.filter((order) => order.status === status) : orders;
    return { success: true, data: filtered, meta: { requestId: 'req-orders-list' } };
  }

  @Post()
  createOrder(@Body() body: { customer: string; total: number }) {
    const order = { id: `${Date.now()}`, ...body, status: 'placed' as OrderStatus };
    orders.push(order);
    return { success: true, data: order, meta: { requestId: 'req-orders-create' } };
  }

  @Get(':id')
  getOrder(@Param('id') id: string) {
    const order = orders.find((entry) => entry.id === id);
    return order
      ? { success: true, data: order, meta: { requestId: 'req-orders-detail' } }
      : { success: false, error: { code: 'RESOURCE_NOT_FOUND', message: 'Order not found' } };
  }

  @Patch(':id')
  updateOrder(@Param('id') id: string, @Body() body: { status?: OrderStatus; notes?: string }) {
    const order = orders.find((entry) => entry.id === id);
    if (!order) {
      return { success: false, error: { code: 'RESOURCE_NOT_FOUND', message: 'Order not found' } };
    }

    if (body.status) order.status = body.status;
    return { success: true, data: order, meta: { requestId: 'req-orders-update' } };
  }

  @Post(':id/cancel')
  cancelOrder(@Param('id') id: string) {
    const order = orders.find((entry) => entry.id === id);
    if (!order) {
      return { success: false, error: { code: 'RESOURCE_NOT_FOUND', message: 'Order not found' } };
    }
    order.status = 'cancelled';
    return { success: true, data: order, meta: { requestId: 'req-orders-cancel' } };
  }
}
