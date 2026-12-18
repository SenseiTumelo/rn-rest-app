import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Loading, Screen } from '@/components/Screen';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { formatCardNumber, formatExpiry, isEmail } from '@/lib/format';
import { Card, User } from '@/types';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, setUser, logout } = useAuth();
  const [form, setForm] = useState({ name: '', surname: '', email: '', contactNumber: '', address: '' });
  const [cards, setCards] = useState<Card[] | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [newCard, setNewCard] = useState({ holderName: '', number: '', expiry: '' });
  const [cardError, setCardError] = useState('');
  const [showCardForm, setShowCardForm] = useState(false);

  const loadCards = useCallback(async () => {
    const res = await api<{ cards: Card[] }>('/profile');
    setCards(res.cards);
  }, []);

  useEffect(() => {
    if (!user) return;
    setForm({ name: user.name, surname: user.surname, email: user.email, contactNumber: user.contactNumber, address: user.address });
    loadCards().catch(() => setCards([]));
  }, [user, loadCards]);

  // Only registered users can open the profile.
  if (!user) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center gap-3 px-8">
          <Text className="text-5xl">👤</Text>
          <Text className="text-center text-xl font-extrabold text-ink">Your profile</Text>
          <Text className="text-center text-sm text-muted">Log in or register to manage your details and cards.</Text>
          <View className="w-full gap-3 pt-3">
            <Button label="Log in" onPress={() => router.push('/login')} />
            <Button label="Create an account" variant="outline" onPress={() => router.push('/register')} />
          </View>
        </View>
      </Screen>
    );
  }
  if (!cards) return <Screen><Loading /></Screen>;

  const set = (k: keyof typeof form, v: string) => { setForm((c) => ({ ...c, [k]: v })); setErrors((c) => ({ ...c, [k]: '' })); setMessage(''); };

  const save = async () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = 'Enter your name.';
    if (!form.surname.trim()) e.surname = 'Enter your surname.';
    if (!isEmail(form.email)) e.email = 'Enter a valid email.';
    if (form.contactNumber.replace(/\D/g, '').length < 9) e.contactNumber = 'Enter a valid contact number.';
    if (form.address.trim().length < 5) e.address = 'Enter your full address.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      const res = await api<{ user: User }>('/profile', { method: 'PUT', body: form });
      setUser(res.user);
      setMessage('Profile saved ✓');
    } catch (err) {
      setMessage((err as Error).message);
    }
    setSaving(false);
  };

  const addCard = async () => {
    setCardError('');
    try {
      await api('/profile/cards', { method: 'POST', body: newCard });
      setNewCard({ holderName: '', number: '', expiry: '' });
      setShowCardForm(false);
      await loadCards();
    } catch (err) {
      setCardError((err as Error).message);
    }
  };

  const makeDefault = async (id: number) => { await api(`/profile/cards/${id}/default`, { method: 'PUT' }); loadCards(); };
  const removeCard = (id: number) =>
    Alert.alert('Remove card?', 'This card will be deleted from your profile.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => { await api(`/profile/cards/${id}`, { method: 'DELETE' }); loadCards(); } },
    ]);

  return (
    <Screen>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
          <Text className="text-2xl font-extrabold text-ink">Profile</Text>

          <View className="gap-3 rounded-3xl bg-white p-4">
            <Text className="text-base font-bold text-ink">Your details</Text>
            <View className="flex-row gap-3">
              <View className="flex-1"><Field label="Name" value={form.name} onChangeText={(v) => set('name', v)} error={errors.name} /></View>
              <View className="flex-1"><Field label="Surname" value={form.surname} onChangeText={(v) => set('surname', v)} error={errors.surname} /></View>
            </View>
            <Field label="Email" value={form.email} onChangeText={(v) => set('email', v)} error={errors.email} keyboardType="email-address" autoCapitalize="none" />
            <Field label="Contact number" value={form.contactNumber} onChangeText={(v) => set('contactNumber', v)} error={errors.contactNumber} keyboardType="phone-pad" />
            <Field label="Address" value={form.address} onChangeText={(v) => set('address', v)} error={errors.address} />
            {message ? <Text className={`text-sm ${message.includes('✓') ? 'text-success' : 'text-danger'}`}>{message}</Text> : null}
            <Button label="Save changes" onPress={save} loading={saving} />
          </View>

          <View className="gap-3 rounded-3xl bg-white p-4">
            <Text className="text-base font-bold text-ink">Your cards</Text>
            {cards.length === 0 && <Text className="text-sm text-muted">No cards saved.</Text>}
            {cards.map((c) => (
              <View key={c.id} className="flex-row items-center justify-between rounded-2xl border border-line px-4 py-3">
                <View>
                  <Text className="text-[15px] font-semibold text-ink">{c.brand} •••• {c.last4}</Text>
                  <Text className="text-xs text-muted">{c.holderName} · {c.expiry}</Text>
                </View>
                <View className="items-end gap-1">
                  {c.isDefault ? <Text className="text-xs font-bold text-success">Default</Text>
                    : <Pressable onPress={() => makeDefault(c.id)}><Text className="text-xs font-bold text-primary">Make default</Text></Pressable>}
                  <Pressable onPress={() => removeCard(c.id)}><Text className="text-xs font-bold text-danger">Remove</Text></Pressable>
                </View>
              </View>
            ))}
            {showCardForm ? (
              <View className="gap-3">
                <Field label="Name on card" value={newCard.holderName} onChangeText={(v) => setNewCard((c) => ({ ...c, holderName: v }))} autoCapitalize="words" />
                <Field label="Card number" value={newCard.number} onChangeText={(v) => setNewCard((c) => ({ ...c, number: formatCardNumber(v) }))} placeholder="4242 4242 4242 4242" keyboardType="number-pad" />
                <Field label="Expiry" value={newCard.expiry} onChangeText={(v) => setNewCard((c) => ({ ...c, expiry: formatExpiry(v) }))} placeholder="MM/YY" keyboardType="number-pad" maxLength={5} />
                {cardError ? <Text className="text-sm text-danger">{cardError}</Text> : null}
                <Button label="Save card" onPress={addCard} />
                <Button label="Cancel" variant="ghost" onPress={() => setShowCardForm(false)} />
              </View>
            ) : (
              <Button label="Add a card" variant="outline" onPress={() => setShowCardForm(true)} />
            )}
          </View>

          <Button label="Log out" variant="outline" onPress={logout} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}