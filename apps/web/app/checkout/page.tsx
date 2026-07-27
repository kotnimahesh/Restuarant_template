'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/components/cart-provider';

declare global {
  interface Window {
    Razorpay?: {
      new (options: Record<string, unknown>): { open: () => void };
    };
  }
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, total, clearCart, placeOrder, updateQuantity, removeItem } = useCart();
  const [deliveryType, setDeliveryType] = useState<'Pickup' | 'Delivery'>('Delivery');
  const [paymentMode, setPaymentMode] = useState<'default' | 'upi'>('default');
  const [upiId, setUpiId] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const deliveryFee = deliveryType === 'Delivery' ? 50 : 0;
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000/api/v1';

  const loadRazorpayScript = () => new Promise<void>((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject(new Error('Window is not available'));
      return;
    }

    if (window.Razorpay) {
      resolve();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Unable to load Razorpay checkout script'));
    document.body.appendChild(script);
  });

  const handlePlaceOrder = async () => {
    if (items.length === 0) {
      return;
    }

    if (paymentMode === 'upi' && !upiId.trim()) {
      setMessage('Please enter your UPI ID to continue with UPI payment.');
      return;
    }

    setIsProcessing(true);
    setMessage('Creating a secure Razorpay order...');

    try {
      const response = await fetch(`${apiBaseUrl}/payments/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Math.round((total + deliveryFee) * 100),
          currency: 'INR',
          receipt: `beulah-${Date.now()}`,
          notes: { deliveryType }
        })
      });

      const payload = await response.json();
      if (!response.ok || !payload.success) {
        throw new Error(payload.message || 'Unable to create payment order');
      }

      const paymentData = payload.data;
      const paymentWarning = payload.meta?.warning;
      if (paymentWarning) {
        setMessage(paymentWarning);
      }

      await loadRazorpayScript();
      const options = {
        key: paymentData.key,
        amount: paymentData.amount,
        currency: paymentData.currency,
        name: 'Beulah',
        description: `Order for ${deliveryType}`,
        order_id: paymentData.id,
        prefill: { name: 'Guest Customer', email: 'guest@beulah.com', contact: '9999999999' },
        theme: { color: '#111111' },
        method: paymentMode === 'upi' ? { upi: { flow: 'collect' } } : { upi: true, card: true, netbanking: true, wallet: true },
        display: paymentMode === 'upi' ? {
          blocks: {
            upi: {
              name: 'Pay with UPI',
              instruments: [{ type: 'upi' }]
            }
          },
          sequence: ['block.upi'],
          preferences: {
            show_default_blocks: true
          }
        } : {
          blocks: {
            upi: {
              name: 'Pay with UPI',
              instruments: [{ type: 'upi' }]
            },
            card: {
              name: 'Credit/Debit Cards',
              instruments: [{ type: 'card' }]
            },
            netbanking: {
              name: 'Net Banking',
              instruments: [{ type: 'netbanking' }]
            },
            wallet: {
              name: 'Wallets',
              instruments: [{ type: 'wallet' }]
            }
          },
          sequence: ['block.upi', 'block.card', 'block.netbanking', 'block.wallet'],
          preferences: {
            show_default_blocks: true
          }
        },
        handler: async (razorpayResponse: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          const verifyResponse = await fetch(`${apiBaseUrl}/payments/verify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(razorpayResponse)
          });

          const verifyPayload = await verifyResponse.json();
          if (!verifyResponse.ok || !verifyPayload.success) {
            throw new Error(verifyPayload.message || 'Payment verification failed');
          }

          placeOrder(deliveryType);
          setMessage('Payment verified. Your order is confirmed.');
          router.push('/orders');
        }
      };

      const rzp = new window.Razorpay!(options);
      rzp.open();
    } catch (error) {
      console.error(error);
      setMessage(error instanceof Error ? error.message : 'Payment failed');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <main className="container" style={{ padding: '2rem 0 3rem', maxWidth: '760px' }}>
      <div className="card" style={{ padding: '1.5rem' }}>
        <h1 style={{ marginTop: 0 }}>Checkout</h1>
        <p style={{ color: '#666' }}>Choose your delivery preference and complete your order with Razorpay.</p>
        {items.length === 0 ? (
          <div>
            <p>Your cart is empty.</p>
            <Link href="/menu" style={{ color: '#111', fontWeight: 700 }}>Return to menu</Link>
          </div>
        ) : (
          <>
            <div style={{ display: 'grid', gap: '0.7rem', margin: '1rem 0' }}>
              {items.map((item) => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f0e2d8', paddingBottom: '0.6rem', gap: '0.75rem' }}>
                  <div>
                    <div>{item.name}</div>
                    <div style={{ color: '#666', fontSize: '0.95rem', marginTop: '0.2rem' }}>₹{item.price} each</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <button onClick={() => updateQuantity(item.id, -1)} style={{ border: '1px solid #ddd', background: '#fff', width: '2rem', height: '2rem', borderRadius: '999px', cursor: 'pointer' }}>−</button>
                    <span style={{ minWidth: '1.25rem', textAlign: 'center', fontWeight: 700 }}>{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.id, 1)} style={{ border: '1px solid #ddd', background: '#fff', width: '2rem', height: '2rem', borderRadius: '999px', cursor: 'pointer' }}>+</button>
                    <button onClick={() => removeItem(item.id)} style={{ border: 'none', background: 'transparent', color: '#b33', cursor: 'pointer', marginLeft: '0.25rem' }}>Remove</button>
                  </div>
                  <strong>₹{item.price * item.quantity}</strong>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '0.8rem', marginBottom: '1rem' }}>
              {(['Delivery', 'Pickup'] as const).map((option) => (
                <button key={option} onClick={() => setDeliveryType(option)} style={{ border: deliveryType === option ? '1px solid #111' : '1px solid #ddd', background: deliveryType === option ? '#111' : '#fff', color: deliveryType === option ? '#fff' : '#111', padding: '0.7rem 1rem', borderRadius: '999px', cursor: 'pointer' }}>
                  {option}
                </button>
              ))}
            </div>

            <div style={{ background: '#fff9f2', borderRadius: '16px', padding: '1rem', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                <span>Subtotal</span>
                <span>₹{total}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#666', marginTop: '0.3rem' }}>
                <span>{deliveryType === 'Delivery' ? 'Delivery' : 'Pickup'}</span>
                <span>₹{deliveryFee}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, marginTop: '0.6rem' }}>
                <span>Total</span>
                <span>₹{total + deliveryFee}</span>
              </div>
            </div>

            {message ? <p style={{ marginBottom: '1rem', color: message.includes('test credentials') ? '#a34b00' : '#2f6d3b' }}>{message}</p> : null}

            <div style={{ display: 'flex', gap: '0.7rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
              <button onClick={() => setPaymentMode('default')} style={{ border: paymentMode === 'default' ? '1px solid #111' : '1px solid #ddd', background: paymentMode === 'default' ? '#111' : '#fff', color: paymentMode === 'default' ? '#fff' : '#111', padding: '0.7rem 1rem', borderRadius: '999px', cursor: 'pointer' }}>Cards / Wallets</button>
              <button onClick={() => setPaymentMode('upi')} style={{ border: paymentMode === 'upi' ? '1px solid #111' : '1px solid #ddd', background: paymentMode === 'upi' ? '#111' : '#fff', color: paymentMode === 'upi' ? '#fff' : '#111', padding: '0.7rem 1rem', borderRadius: '999px', cursor: 'pointer' }}>Pay with UPI</button>
            </div>

            {paymentMode === 'upi' ? (
              <div style={{ marginBottom: '1rem', padding: '0.9rem', border: '1px solid #f0e2d8', borderRadius: '12px', background: '#fffdf9' }}>
                <label htmlFor="upi-id" style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 700 }}>UPI ID</label>
                <input id="upi-id" value={upiId} onChange={(event) => setUpiId(event.target.value)} placeholder="yourname@upi" style={{ width: '100%', padding: '0.75rem', borderRadius: '10px', border: '1px solid #ddd' }} />
                <p style={{ margin: '0.45rem 0 0', color: '#666', fontSize: '0.95rem' }}>Enter the UPI ID your customer will use. Razorpay must be enabled for UPI collection on the merchant account for the payment to succeed.</p>
              </div>
            ) : null}

            <div style={{ display: 'flex', gap: '0.7rem', flexWrap: 'wrap' }}>
              <button onClick={clearCart} style={{ border: '1px solid #ddd', background: '#fff', padding: '0.8rem 1rem', borderRadius: '999px', cursor: 'pointer' }}>Clear</button>
              <button onClick={handlePlaceOrder} disabled={isProcessing} style={{ border: 'none', padding: '0.8rem 1rem', background: isProcessing ? '#666' : 'linear-gradient(135deg, #111, #2d2d2d)', color: '#fff', borderRadius: '999px', cursor: isProcessing ? 'wait' : 'pointer' }}>
                {isProcessing ? 'Processing...' : paymentMode === 'upi' ? 'Pay with UPI' : 'Pay with Razorpay'}
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
