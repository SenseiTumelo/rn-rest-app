import { CartLine } from '@/types';

export const money = (n: number) => `R${n.toFixed(2)}`;


export const unitPrice = (l: Pick<CartLine, 'basePrice' | 'options'>) =>
  l.basePrice + l.options.reduce((s, o) => s + (o.kind === 'side' ? 0 : o.price), 0);

export const lineTotal = (l: CartLine) => unitPrice(l) * l.quantity;

export const formatCardNumber = (v: string) => v.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim();

export const formatExpiry = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());