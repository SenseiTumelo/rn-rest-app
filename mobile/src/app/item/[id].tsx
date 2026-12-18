import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { FoodImage } from '@/components/FoodImage';
import { OptionsPicker, Selection } from '@/components/OptionsPicker';
import { QtyStepper } from '@/components/QtyStepper';
import { ErrorState, Loading, Screen } from '@/components/Screen';
import { api } from '@/lib/api';
import { money, unitPrice } from '@/lib/format';
import { addLine } from '@/store/cartSlice';
import { useAppDispatch } from '@/store/hooks';
import { FoodItem, ItemOption } from '@/types';

export default function ItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [item, setItem] = useState<FoodItem | null>(null);
  const [options, setOptions] = useState<ItemOption[]>([]);
  const [error, setError] = useState('');
  const [qty, setQty] = useState(1);
  const [sel, setSel] = useState<Selection>({ optionIds: [], removedIds: [] });
  const [added, setAdded] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await api<{ item: FoodItem; options: ItemOption[] }>(`/menu/items/${id}`);
      setItem(res.item);
      setOptions(res.options);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const chosen = useMemo(() => options.filter((o) => sel.optionIds.includes(o.id)), [options, sel]);
  const unit = item ? unitPrice({ basePrice: item.price, options: chosen }) : 0;

  const addToCart = () => {
    if (!item) return;
    dispatch(addLine({
      itemId: item.id, name: item.name, emoji: item.emoji, basePrice: item.price, quantity: qty,
      options: chosen, removedIngredients: options.filter((o) => sel.removedIds.includes(o.id)),
    }));
    setAdded(true);
    setTimeout(() => router.back(), 600);
  };

  if (error) return <Screen><ErrorState message={error} onRetry={load} /></Screen>;
  if (!item) return <Screen><Loading /></Screen>;

  return (
    <Screen edges={['top', 'bottom']}>
      <View className="flex-row items-center justify-between px-5 pb-2 pt-2">
        <Pressable onPress={() => router.back()} accessibilityLabel="Go back" className="h-10 w-10 items-center justify-center rounded-full bg-white">
          <Ionicons name="chevron-back" size={20} color="#1E1E24" />
        </Pressable>
        <Text className="text-lg font-extrabold text-ink">Details</Text>
        <View className="h-10 w-10" />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View className="items-center py-4"><FoodImage emoji={item.emoji} imageUrl={item.imageUrl} size={190} /></View>

        <View className="gap-5 rounded-t-[32px] bg-white px-5 pb-6 pt-6">
          <View className="gap-1">
            <View className="flex-row items-start justify-between">
              <Text className="flex-1 pr-3 text-2xl font-extrabold text-ink">{item.name}</Text>
              <View className="flex-row items-center gap-1 pt-1">
                <Ionicons name="time-outline" size={16} color="#8E9097" />
                <Text className="text-[13px] text-muted">{item.prepMinutes} min</Text>
              </View>
            </View>
            <Text className="text-xs text-muted">{item.category}</Text>
            <Text className="mt-1 text-xl font-extrabold text-primary">{money(item.price)}</Text>
          </View>

          <View className="gap-1">
            <Text className="text-base font-bold text-ink">Description</Text>
            <Text className="text-sm leading-5 text-muted">{item.description}</Text>
          </View>

          <OptionsPicker options={options} value={sel} onChange={setSel} />

          <View className="flex-row items-center justify-between">
            <Text className="text-base font-bold text-ink">Quantity</Text>
            <QtyStepper value={qty} onChange={setQty} />
          </View>
        </View>
      </ScrollView>

      <View className="flex-row items-center gap-4 border-t border-line bg-white px-5 py-3">
        <View>
          <Text className="text-xs text-muted">Total</Text>
          <Text className="text-xl font-extrabold text-ink">{money(unit * qty)}</Text>
        </View>
        <View className="flex-1"><Button label={added ? 'Added ✓' : 'Add to cart'} onPress={addToCart} disabled={added} /></View>
      </View>
    </Screen>
  );
}