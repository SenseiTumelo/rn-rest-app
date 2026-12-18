import { Pressable, Text, View } from 'react-native';
import { FoodImage } from '@/components/FoodImage';
import { money } from '@/lib/format';
import { FoodItem } from '@/types';

export function FoodCard({ item, onView }: { item: FoodItem; onView: () => void }) {
  return (
    <Pressable onPress={onView} accessibilityLabel={`${item.name}, ${money(item.price)}`}
      className="flex-1 gap-2 rounded-3xl bg-white p-3 active:opacity-90">
      <View className="items-center">
        <FoodImage emoji={item.emoji} imageUrl={item.imageUrl} size={110} />
      </View>
      <Text className="text-[15px] font-bold text-ink" numberOfLines={1}>{item.name}</Text>
      <Text className="min-h-[30px] text-xs text-muted" numberOfLines={2}>{item.description}</Text>
      <View className="flex-row items-center justify-between">
        <Text className="text-base font-extrabold text-primary">{money(item.price)}</Text>
        <Pressable onPress={onView} accessibilityRole="button" accessibilityLabel={`View ${item.name}`}
          className="rounded-full bg-primary px-4 py-1.5">
          <Text className="text-xs font-bold text-white">View</Text>
        </Pressable>
      </View>
    </Pressable>
  );
}