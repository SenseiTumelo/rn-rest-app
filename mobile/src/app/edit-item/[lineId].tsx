import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { OptionsPicker, Selection } from '@/components/OptionsPicker';
import { ErrorState, Header, Loading, Screen } from '@/components/Screen';
import { api } from '@/lib/api';
import { money, unitPrice } from '@/lib/format';
import { updateLine } from '@/store/cartSlice';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { ItemOption } from '@/types';

// The separate page for editing the sides, drinks, extras and ingredients of one cart item.
export default function EditItemScreen() {
  const { lineId } = useLocalSearchParams<{ lineId: string }>();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const line = useAppSelector((s) => s.cart.lines.find((l) => l.lineId === lineId));
  const [options, setOptions] = useState<ItemOption[] | null>(null);
  const [error, setError] = useState('');
  const [sel, setSel] = useState<Selection>({
    optionIds: line?.options.map((o) => o.id) ?? [],
    removedIds: line?.removedIngredients.map((o) => o.id) ?? [],
  });

  useEffect(() => {
    if (!line) return;
    api<{ options: ItemOption[] }>(`/menu/items/${line.itemId}`)
      .then((r) => setOptions(r.options))
      .catch((e) => setError(e.message));
  }, [line?.itemId]);

  const chosen = useMemo(() => (options ?? []).filter((o) => sel.optionIds.includes(o.id)), [options, sel]);

  if (!line) return <Screen><ErrorState message="This item is no longer in your cart." onRetry={() => router.back()} /></Screen>;
  if (error) return <Screen><ErrorState message={error} onRetry={() => router.back()} /></Screen>;
  if (!options) return <Screen><Loading /></Screen>;

  const save = () => {
    dispatch(updateLine({ ...line, options: chosen, removedIngredients: options.filter((o) => sel.removedIds.includes(o.id)) }));
    router.back();
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="Edit extras" back />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
        <Text className="text-xl font-extrabold text-ink">{line.emoji} {line.name}</Text>
        <OptionsPicker options={options} value={sel} onChange={setSel} />
      </ScrollView>
      <View className="flex-row items-center gap-4 border-t border-line bg-white px-5 py-3">
        <View>
          <Text className="text-xs text-muted">Each</Text>
          <Text className="text-xl font-extrabold text-ink">{money(unitPrice({ basePrice: line.basePrice, options: chosen }))}</Text>
        </View>
        <View className="flex-1"><Button label="Save changes" onPress={save} /></View>
      </View>
    </Screen>
  );
}