import { useState } from 'react';
import { Pressable, Text, TextInput, TextInputProps, View } from 'react-native';

type Props = TextInputProps & { label: string; error?: string; isPassword?: boolean };

export function Field({ label, error, isPassword, ...input }: Props) {
  const [hidden, setHidden] = useState(true);
  return (
    <View className="gap-1">
      <Text className="text-[13px] font-semibold text-ink">{label}</Text>
      <View className={`flex-row items-center rounded-xl border bg-white px-3 ${error ? 'border-danger' : 'border-line'}`}>
        <TextInput
          {...input}
          accessibilityLabel={label}
          placeholderTextColor="#B4B6BC"
          secureTextEntry={isPassword ? hidden : input.secureTextEntry}
          className="flex-1 py-3 text-[15px] text-ink"
        />
        {isPassword ? (
          <Pressable onPress={() => setHidden((h) => !h)} hitSlop={8} accessibilityLabel={hidden ? 'Show password' : 'Hide password'}>
            <Text className="text-[13px] font-semibold text-primary">{hidden ? 'Show' : 'Hide'}</Text>
          </Pressable>
        ) : null}
      </View>
      {error ? <Text className="text-xs text-danger">{error}</Text> : null}
    </View>
  );
}