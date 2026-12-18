import { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

export function Screen({ children, edges = ['top'] }: { children: ReactNode; edges?: ('top' | 'bottom')[] }) {
  return <SafeAreaView edges={edges} className="flex-1 bg-bg">{children}</SafeAreaView>;
}

export function Header({ title, back }: { title: string; back?: boolean }) {
  const router = useRouter();
  return (
    <View className="flex-row items-center justify-between px-5 pb-3 pt-2">
      {back ? (
        <Pressable onPress={() => router.back()} accessibilityLabel="Go back"
          className="h-10 w-10 items-center justify-center rounded-full bg-white">
          <Ionicons name="chevron-back" size={20} color="#1E1E24" />
        </Pressable>
      ) : <View className="h-10 w-10" />}
      <Text className="text-lg font-extrabold text-ink">{title}</Text>
      <View className="h-10 w-10" />
    </View>
  );
}

export function Loading() {
  return <View className="flex-1 items-center justify-center"><ActivityIndicator size="large" color="#F26A21" /></View>;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View className="flex-1 items-center justify-center gap-3 px-8">
      <Text className="text-center text-[15px] text-danger">{message}</Text>
      <Pressable onPress={onRetry} className="rounded-full bg-primary px-6 py-2.5"><Text className="font-bold text-white">Try again</Text></Pressable>
    </View>
  );
}

export function Empty({ title, text }: { title: string; text: string }) {
  return (
    <View className="items-center gap-1 px-8 py-14">
      <Text className="text-lg font-bold text-ink">{title}</Text>
      <Text className="text-center text-sm text-muted">{text}</Text>
    </View>
  );
}