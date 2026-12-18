import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { money } from '@/lib/format';

export default function OrderSuccess() {
  const { id, total } = useLocalSearchParams<{ id: string; total: string }>();
  const router = useRouter();
  return (
    <Screen edges={['top', 'bottom']}>
      <View className="flex-1 items-center justify-center gap-3 px-8">
        <View className="h-24 w-24 items-center justify-center rounded-full bg-primary-soft"><Text className="text-5xl">🎉</Text></View>
        <Text className="text-2xl font-extrabold text-ink">Order placed!</Text>
        <Text className="text-center text-sm text-muted">Order #{id} · {money(Number(total))} paid. The kitchen is on it.</Text>
        <View className="w-full gap-3 pt-6">
          <Button label="View my orders" onPress={() => router.replace('/orders')} />
          <Button label="Back to menu" variant="outline" onPress={() => router.replace('/')} />
        </View>
      </View>
    </Screen>
  );
}