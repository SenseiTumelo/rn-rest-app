import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { FoodCard } from '@/components/FoodCard';
import { Empty, ErrorState, Loading, Screen } from '@/components/Screen';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { Category, FoodItem } from '@/types';

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [categoryId, setCategoryId] = useState<number | null>(null); // null = All
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [c, i] = await Promise.all([
        api<{ categories: Category[] }>('/menu/categories'),
        api<{ items: FoodItem[] }>('/menu/items'),
      ]);
      setCategories(c.categories);
      setItems(i.items);
    } catch (e) {
      setError((e as Error).message);
    }
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  // Category chips and search work together.
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((i) => (categoryId === null || i.categoryId === categoryId) && (!q || i.name.toLowerCase().includes(q)));
  }, [items, categoryId, search]);

  const Chip = ({ label, emoji, active, onPress }: { label: string; emoji: string; active: boolean; onPress: () => void }) => (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: active }}
      className={`flex-row items-center gap-2 rounded-2xl px-4 py-2.5 ${active ? 'bg-primary' : 'bg-white'}`}>
      <Text className="text-base">{emoji}</Text>
      <Text className={`text-sm font-semibold ${active ? 'text-white' : 'text-muted'}`}>{label}</Text>
    </Pressable>
  );

  const header = (
    <View className="gap-4 pb-3">
      <View className="flex-row items-center justify-between">
        <Pressable onPress={() => router.push(user ? '/profile' : '/login')} className="flex-1 flex-row items-center gap-2">
          <Ionicons name="location" size={20} color="#F26A21" />
          <View className="flex-1">
            <Text className="text-[11px] text-muted">Deliver to</Text>
            <Text className="text-[15px] font-bold text-ink" numberOfLines={1}>{user ? user.address : 'Log in to set your address'}</Text>
          </View>
        </Pressable>
        {!user && (
          <Pressable onPress={() => router.push('/login')} className="rounded-full bg-primary px-4 py-2">
            <Text className="text-[13px] font-bold text-white">Log in</Text>
          </Pressable>
        )}
      </View>

      <View className="flex-row items-center gap-2 rounded-2xl bg-white px-4">
        <Ionicons name="search" size={18} color="#8E9097" />
        <TextInput value={search} onChangeText={setSearch} placeholder="Search for food" placeholderTextColor="#B4B6BC"
          accessibilityLabel="Search for food" className="flex-1 py-3.5 text-[15px] text-ink" />
      </View>

      <View className="flex-row items-center justify-between overflow-hidden rounded-3xl bg-primary p-5">
        <View className="flex-1 gap-1 pr-2">
          <Text className="text-xl font-extrabold text-white">Gonna be a good day!</Text>
          <Text className="text-[13px] text-white/90">Fresh food from our kitchen, delivered to your door.</Text>
          <Pressable onPress={() => { setCategoryId(null); setSearch(''); }} className="mt-2 self-start rounded-full bg-white px-4 py-1.5">
            <Text className="text-xs font-bold text-primary">Order now</Text>
          </Pressable>
        </View>
        <Text className="text-6xl">🍔</Text>
      </View>

      <Text className="text-lg font-extrabold text-ink">Categories</Text>
      <FlatList horizontal showsHorizontalScrollIndicator={false} data={[{ id: 0, name: 'All', emoji: '🍽️' }, ...categories]}
        keyExtractor={(c) => String(c.id)} contentContainerStyle={{ gap: 10 }}
        renderItem={({ item: c }) => (
          <Chip label={c.name} emoji={c.emoji} active={(c.id === 0 && categoryId === null) || c.id === categoryId}
            onPress={() => setCategoryId(c.id === 0 ? null : c.id)} />
        )} />

      <Text className="text-lg font-extrabold text-ink">Picks for you</Text>
    </View>
  );

  if (loading) return <Screen><Loading /></Screen>;
  if (error) return <Screen><ErrorState message={error} onRetry={load} /></Screen>;

  return (
    <Screen>
      <FlatList
        data={visible}
        numColumns={2}
        keyExtractor={(i) => String(i.id)}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, gap: 12 }}
        ListHeaderComponent={header}
        ListEmptyComponent={<Empty title="No items found" text="Try a different search or category." />}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => <FoodCard item={item} onView={() => router.push(`/item/${item.id}`)} />}
      />
    </Screen>
  );
}