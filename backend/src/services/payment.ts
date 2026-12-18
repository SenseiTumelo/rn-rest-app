import { randomUUID } from 'crypto';

// Simulated payment gateway for test cards (no real money moves).
// It has the same shape as a real provider call (Stripe, PayFast...), so swapping it later only
// means changing this one function.
export async function chargeCard(input: { amount: number; last4: string }) {
  await new Promise((r) => setTimeout(r, 300)); // pretend network delay
  if (input.last4 === '0002') {
    return { ok: false as const, error: 'Your card was declined. Try another card.' };
  }
  return { ok: true as const, reference: `PAY-${randomUUID().slice(0, 8).toUpperCase()}` };
}