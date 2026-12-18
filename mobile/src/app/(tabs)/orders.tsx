import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Empty, ErrorState, Loading, Screen } from '@/components/Screen';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { money } from '@/lib/format';
import { Order } from '@/types';

const statusLabel: Record<string, string> = {
  paid: 'Paid', preparing: 'Preparing', on_the_way: 'On the way', delivered: 'Delivered', cancelled: 'Cancelled',
};

export default function OrdersScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!user) return;
    setError('');
    try {
      setOrders((await api<{ orders: Order[] }>('/orders/mine')).orders);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [user]);
  // Reload every time the tab is opened, so a new order shows up straight away.
  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!user) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center gap-3 px-8">
          <Text className="text-xl font-extrabold text-ink">Log in to see your orders</Text>
          <View className="w-full pt-2"><Button label="Log in" onPress={() => router.push('/login')} /></View>
        </View>
      </Screen>
    );
  }
  if (error) return <Screen><ErrorState message={error} onRetry={load} /></Screen>;
  if (!orders) return <Screen><Loading /></Screen>;

  return (
    <Screen>
      <Text className="px-5 pb-2 pt-2 text-2xl font-extrabold text-ink">My orders</Text>
      <FlatList
        data={orders}
        keyExtractor={(o) => String(o.id)}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, gap: 12 }}
        ListEmptyComponent={<Empty title="No orders yet" text="Your orders will appear here." />}
        renderItem={({ item: o }) => (
          <View className="gap-2 rounded-3xl bg-white p-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-[15px] font-bold text-ink">Order #{o.id}</Text>
              <Text className="rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">{statusLabel[o.status] ?? o.status}</Text>
            </View>
            <Text className="text-xs text-muted">{new Date(o.createdAt).toLocaleString()}</Text>
            {o.items.map((i, idx) => (
              <Text key={idx} className="text-sm text-ink">{i.quantity} × {i.name}{i.options.length ? ` (${i.options.join(', ')})` : ''}</Text>
            ))}
            <View className="flex-row justify-between border-t border-line pt-2">
              <Text className="text-muted">Total</Text><Text className="font-extrabold text-ink">{money(o.total)}</Text>
            </View>
          </View>
        )}
      />
    </Screen>
  );
}