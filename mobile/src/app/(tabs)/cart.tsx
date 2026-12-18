import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { QtyStepper } from '@/components/QtyStepper';
import { Empty, Screen } from '@/components/Screen';
import { api } from '@/lib/api';
import { lineTotal, money, unitPrice } from '@/lib/format';
import { clearCart, removeLine, setQuantity } from '@/store/cartSlice';
import { useAppDispatch, useAppSelector } from '@/store/hooks';

export default function CartScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const lines = useAppSelector((s) => s.cart.lines);
  const [fee, setFee] = useState(0);

  useEffect(() => {
    api<{ restaurant: { deliveryFee: number } }>('/menu/restaurant').then((r) => setFee(r.restaurant.deliveryFee)).catch(() => {});
  }, []);

  const subtotal = lines.reduce((s, l) => s + lineTotal(l), 0);

  const confirmClear = () =>
    Alert.alert('Clear cart?', 'This removes every item from your cart.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear cart', style: 'destructive', onPress: () => dispatch(clearCart()) },
    ]);

  return (
    <Screen>
      <View className="flex-row items-center justify-between px-5 pb-2 pt-2">
        <Text className="text-2xl font-extrabold text-ink">Cart</Text>
        {lines.length > 0 && (
          <Pressable onPress={confirmClear} accessibilityRole="button" hitSlop={8}>
            <Text className="text-sm font-bold text-danger">Clear cart</Text>
          </Pressable>
        )}
      </View>

      <FlatList
        data={lines}
        keyExtractor={(l) => l.lineId}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 16, gap: 12 }}
        ListEmptyComponent={<Empty title="Your cart is empty" text="Add something tasty from the menu." />}
        renderItem={({ item: l }) => (
          <View className="gap-3 rounded-3xl bg-white p-4">
            <View className="flex-row gap-3">
              <View className="h-16 w-16 items-center justify-center rounded-2xl bg-primary-soft"><Text className="text-3xl">{l.emoji}</Text></View>
              <View className="flex-1 gap-0.5">
                <Text className="text-[15px] font-bold text-ink">{l.name}</Text>
                <Text className="text-xs text-muted" numberOfLines={3}>
                  {[...l.options.map((o) => o.name), ...l.removedIngredients.map((o) => `No ${o.name.toLowerCase()}`)].join(', ') || 'No extras'}
                </Text>
                <Text className="mt-1 text-[15px] font-extrabold text-primary">{money(lineTotal(l))}</Text>
              </View>
              <Pressable onPress={() => dispatch(removeLine(l.lineId))} accessibilityLabel={`Remove ${l.name}`} hitSlop={8}
                className="h-9 w-9 items-center justify-center rounded-full bg-bg">
                <Ionicons name="trash-outline" size={18} color="#D64545" />
              </Pressable>
            </View>
            <View className="flex-row items-center justify-between">
              <Pressable onPress={() => router.push(`/edit-item/${l.lineId}`)} accessibilityRole="button">
                <Text className="text-[13px] font-bold text-primary">Edit extras</Text>
              </Pressable>
              <View className="flex-row items-center gap-3">
                <Text className="text-xs text-muted">{money(unitPrice(l))} each</Text>
                <QtyStepper value={l.quantity} onChange={(q) => dispatch(setQuantity({ lineId: l.lineId, quantity: q }))} />
              </View>
            </View>
          </View>
        )}
      />

      {lines.length > 0 && (
        <View className="gap-2 rounded-t-3xl bg-white px-5 pb-5 pt-4">
          <View className="flex-row justify-between"><Text className="text-muted">Subtotal</Text><Text className="font-semibold text-ink">{money(subtotal)}</Text></View>
          <View className="flex-row justify-between"><Text className="text-muted">Delivery fee</Text><Text className="font-semibold text-ink">{money(fee)}</Text></View>
          <View className="mb-2 flex-row justify-between border-t border-line pt-2">
            <Text className="text-base font-bold text-ink">Total</Text><Text className="text-lg font-extrabold text-ink">{money(subtotal + fee)}</Text>
          </View>
          <Button label="Checkout" onPress={() => router.push('/checkout')} />
        </View>
      )}
    </Screen>
  );
}