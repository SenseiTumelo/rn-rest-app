import { ActivityIndicator, Pressable, Text } from 'react-native';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'solid' | 'outline' | 'ghost';
  loading?: boolean;
  disabled?: boolean;
};

export function Button({ label, onPress, variant = 'solid', loading, disabled }: Props) {
  const solid = variant === 'solid';
  const base = 'min-h-[52px] items-center justify-center rounded-2xl px-5';
  const look = solid ? 'bg-primary' : variant === 'outline' ? 'border-2 border-primary bg-white' : 'bg-transparent';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      className={`${base} ${look} ${disabled || loading ? 'opacity-60' : 'active:opacity-80'}`}>
      {loading ? (
        <ActivityIndicator color={solid ? '#fff' : '#F26A21'} />
      ) : (
        <Text className={`text-base font-bold ${solid ? 'text-white' : 'text-primary'}`}>{label}</Text>
      )}
    </Pressable>
  );
}