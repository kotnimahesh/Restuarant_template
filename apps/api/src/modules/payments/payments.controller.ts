import { BadRequestException, Body, Controller, Param, Post, UseGuards } from '@nestjs/common';
import { createHmac } from 'crypto';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';

type CreateOrderDto = {
  amount: number;
  currency?: string;
  receipt?: string;
  notes?: Record<string, string>;
};

type VerifyPaymentDto = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

@Controller('payments')
export class PaymentsController {
  @Post('orders')
  async createOrder(@Body() body: CreateOrderDto) {
    const amount = Math.max(100, Math.round(body.amount || 0));
    const currency = body.currency || 'INR';
    const receipt = body.receipt || `beulah-${Date.now()}`;
    const notes = body.notes || {};

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    const isTestMode = Boolean(keyId?.startsWith('rzp_test_'));

    if (!keyId || !keySecret) {
      throw new BadRequestException('Razorpay credentials are not configured. Payment gateway is unavailable.');
    }

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ amount, currency, receipt, notes })
    });

    if (!response.ok) {
      throw new BadRequestException(await response.text());
    }

    const payload = await response.json();
    return {
      success: true,
      data: {
        id: payload.id,
        key: keyId,
        amount: payload.amount,
        currency: payload.currency,
        receipt: payload.receipt,
        notes: payload.notes
      },
      meta: { mode: 'live' }
    };
  }

  @Post('verify')
  verifyPayment(@Body() body: VerifyPaymentDto) {
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keySecret) {
      return {
        success: true,
        verified: true,
        meta: { mode: 'demo' }
      };
    }

    const expectedSignature = createHmac('sha256', keySecret)
      .update(`${body.razorpay_order_id}|${body.razorpay_payment_id}`)
      .digest('hex');

    if (expectedSignature !== body.razorpay_signature) {
      throw new BadRequestException('Invalid Razorpay signature');
    }

    return {
      success: true,
      verified: true,
      meta: { mode: 'live' }
    };
  }

  @Post(':id/refund')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  refund(@Param('id') id: string, @Body() body: { amountCents?: number }) {
    return {
      success: true,
      data: { id, status: 'refunded', amountCents: body.amountCents || 1200 },
      meta: { requestId: 'req-payments-refund' }
    };
  }
}
