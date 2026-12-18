import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useAppSelector } from '@/store/hooks';

type IconName = keyof typeof Ionicons.glyphMap;

const tab = (title: string, icon: IconName, iconActive: IconName) => ({
  title,
  tabBarIcon: ({ focused }: { focused: boolean }) => (
    <Ionicons name={focused ? iconActive : icon} size={24} color={focused ? '#F26A21' : '#A5A7AE'} />
  ),
});

export default function TabsLayout() {
  const count = useAppSelector((s) => s.cart.lines.reduce((n, l) => n + l.quantity, 0));
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#F26A21',
        tabBarInactiveTintColor: '#A5A7AE',
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: { backgroundColor: '#fff', borderTopColor: '#ECECEF', height: 62, paddingBottom: 8, paddingTop: 6 },
      }}>
      <Tabs.Screen name="index" options={tab('Home', 'home-outline', 'home')} />
      <Tabs.Screen
        name="cart"
        options={{ ...tab('Cart', 'cart-outline', 'cart'), tabBarBadge: count > 0 ? count : undefined, tabBarBadgeStyle: { backgroundColor: '#F26A21' } }}
      />
      <Tabs.Screen name="orders" options={tab('Orders', 'receipt-outline', 'receipt')} />
      <Tabs.Screen name="profile" options={tab('Profile', 'person-outline', 'person')} />
    </Tabs>
  );
}