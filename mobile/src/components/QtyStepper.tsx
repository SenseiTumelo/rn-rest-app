import { Pressable, Text, View } from 'react-native';

type Props = { value: number; onChange: (n: number) => void; min?: number; max?: number };

export function QtyStepper({ value, onChange, min = 1, max = 50 }: Props) {
  const btn = 'h-8 w-8 items-center justify-center rounded-full bg-primary';
  return (
    <View className="flex-row items-center gap-3">
      <Pressable className={`${btn} ${value <= min ? 'opacity-40' : ''}`} disabled={value <= min}
        onPress={() => onChange(value - 1)} accessibilityLabel="Decrease quantity">
        <Text className="text-lg font-bold leading-5 text-white">−</Text>
      </Pressable>
      <Text className="min-w-[22px] text-center text-base font-bold text-ink">{value}</Text>
      <Pressable className={`${btn} ${value >= max ? 'opacity-40' : ''}`} disabled={value >= max}
        onPress={() => onChange(value + 1)} accessibilityLabel="Increase quantity">
        <Text className="text-lg font-bold leading-5 text-white">+</Text>
      </Pressable>
    </View>
  );
}