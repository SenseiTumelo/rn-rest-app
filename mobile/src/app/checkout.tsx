import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Header, Screen } from '@/components/Screen';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { money } from '@/lib/format';
import { clearCart } from '@/store/cartSlice';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { Card } from '@/types';

export default function CheckoutScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const lines = useAppSelector((s) => s.cart.lines);

  const [address, setAddress] = useState(user?.address ?? '');
  const [cards, setCards] = useState<Card[]>([]);
  const [cardId, setCardId] = useState<number | null>(null);
  const [quote, setQuote] = useState<{ subtotal: number; deliveryFee: number; total: number } | null>(null);
  const [error, setError] = useState('');
  const [placing, setPlacing] = useState(false);

  // What we send to the server: ids only. The server works out the prices itself.
  const payloadItems = lines.map((l) => ({
    itemId: l.itemId, quantity: l.quantity,
    optionIds: l.options.map((o) => o.id), removedIngredientIds: l.removedIngredients.map((o) => o.id),
  }));

  const load = useCallback(async () => {
    if (!user || lines.length === 0) return;
    try {
      const [p, q] = await Promise.all([
        api<{ cards: Card[] }>('/profile'),
        api<typeof quote>('/orders/quote', { method: 'POST', body: { items: payloadItems } }),
      ]);
      setCards(p.cards);
      setCardId((cur) => cur ?? p.cards.find((c) => c.isDefault)?.id ?? p.cards[0]?.id ?? null);
      setQuote(q);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [user, lines.length]);
  useEffect(() => { load(); }, [load]);

  // Guests can look at the cart but cannot check out.
  if (!user) {
    return (
      <Screen edges={['top', 'bottom']}>
        <Header title="Checkout" back />
        <View className="flex-1 items-center justify-center gap-4 px-8">
          <Text className="text-5xl">🔒</Text>
          <Text className="text-center text-xl font-extrabold text-ink">Log in to place your order</Text>
          <Text className="text-center text-sm text-muted">You need an account to check out. Your cart will be waiting.</Text>
          <View className="w-full gap-3 pt-2">
            <Button label="Log in" onPress={() => router.push('/login?next=/checkout')} />
            <Button label="Create an account" variant="outline" onPress={() => router.push('/register?next=/checkout')} />
          </View>
        </View>
      </Screen>
    );
  }

  if (lines.length === 0) {
    return (
      <Screen edges={['top', 'bottom']}>
        <Header title="Checkout" back />
        <View className="flex-1 items-center justify-center gap-3 px-8">
          <Text className="text-lg font-bold text-ink">Your cart is empty</Text>
          <Button label="Back to menu" onPress={() => router.replace('/')} />
        </View>
      </Screen>
    );
  }

  const placeOrder = async () => {
    setError('');
    if (address.trim().length < 5) return setError('Enter a drop-off address.');
    if (!cardId) return setError('Choose a card to pay with. You can add one on the Profile tab.');
    setPlacing(true);
    try {
      const res = await api<{ order: { id: number; total: number } }>('/orders', {
        method: 'POST', body: { items: payloadItems, deliveryAddress: address.trim(), cardId },
      });
      dispatch(clearCart());
      router.replace(`/order-success?id=${res.order.id}&total=${res.order.total}`);
    } catch (e) {
      setError((e as Error).message);
    }
    setPlacing(false);
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="Checkout" back />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 20 }} keyboardShouldPersistTaps="handled">
        <View className="gap-2 rounded-3xl bg-white p-4">
          <Text className="text-base font-bold text-ink">Drop-off address</Text>
          <Field label="Where should we deliver?" value={address} onChangeText={setAddress} placeholder="Street, suburb, city" />
          {address !== user.address && (
            <Pressable onPress={() => setAddress(user.address)}><Text className="text-[13px] font-bold text-primary">Use my registered address</Text></Pressable>
          )}
        </View>

        <View className="gap-2 rounded-3xl bg-white p-4">
          <Text className="text-base font-bold text-ink">Pay with</Text>
          {cards.length === 0 && <Text className="text-sm text-muted">No cards saved. Add one on the Profile tab.</Text>}
          {cards.map((c) => (
            <Pressable key={c.id} onPress={() => setCardId(c.id)} accessibilityRole="radio" accessibilityState={{ selected: cardId === c.id }}
              className={`flex-row items-center justify-between rounded-2xl border px-4 py-3 ${cardId === c.id ? 'border-primary bg-primary-soft' : 'border-line'}`}>
              <View>
                <Text className="text-[15px] font-semibold text-ink">{c.brand} •••• {c.last4}</Text>
                <Text className="text-xs text-muted">{c.holderName} · expires {c.expiry}</Text>
              </View>
              <View className={`h-5 w-5 rounded-full border-2 ${cardId === c.id ? 'border-primary bg-primary' : 'border-muted'}`} />
            </Pressable>
          ))}
        </View>

        <View className="gap-2 rounded-3xl bg-white p-4">
          <Text className="text-base font-bold text-ink">Order summary</Text>
          {lines.map((l) => (
            <View key={l.lineId} className="flex-row justify-between">
              <Text className="flex-1 pr-3 text-sm text-ink">{l.quantity} × {l.name}</Text>
            </View>
          ))}
          <View className="mt-2 gap-1 border-t border-line pt-2">
            <View className="flex-row justify-between"><Text className="text-muted">Subtotal</Text><Text className="text-ink">{quote ? money(quote.subtotal) : '…'}</Text></View>
            <View className="flex-row justify-between"><Text className="text-muted">Delivery fee</Text><Text className="text-ink">{quote ? money(quote.deliveryFee) : '…'}</Text></View>
            <View className="flex-row justify-between pt-1"><Text className="text-base font-bold text-ink">Total</Text><Text className="text-lg font-extrabold text-ink">{quote ? money(quote.total) : '…'}</Text></View>
          </View>
        </View>

        {error ? <Text className="rounded-xl bg-red-50 p-3 text-sm text-danger">{error}</Text> : null}
        <Button label={quote ? `Place order · ${money(quote.total)}` : 'Place order'} onPress={placeOrder} loading={placing} disabled={!quote} />
      </ScrollView>
    </Screen>
  );
}