import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Header, Screen } from '@/components/Screen';
import { useAuth } from '@/context/AuthContext';
import { formatCardNumber, formatExpiry, isEmail } from '@/lib/format';

const empty = { name: '', surname: '', email: '', password: '', contactNumber: '', address: '', holderName: '', cardNumber: '', expiry: '' };
type Form = typeof empty;

// Luhn check: real and test card numbers pass it.
function luhn(digits: string) {
  let sum = 0, dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i]);
    if (dbl) { n *= 2; if (n > 9) n -= 9; }
    sum += n; dbl = !dbl;
  }
  return sum % 10 === 0;
}

function validate(f: Form) {
  const e: Partial<Record<keyof Form, string>> = {};
  if (!f.name.trim()) e.name = 'Enter your name.';
  if (!f.surname.trim()) e.surname = 'Enter your surname.';
  if (!isEmail(f.email)) e.email = 'Enter a valid email, like you@example.com.';
  if (f.password.length < 6) e.password = 'Use at least 6 characters.';
  if (f.contactNumber.replace(/\D/g, '').length < 9) e.contactNumber = 'Enter a valid contact number.';
  if (f.address.trim().length < 5) e.address = 'Enter your full address.';
  if (f.holderName.trim().length < 2) e.holderName = 'Enter the name on the card.';
  const digits = f.cardNumber.replace(/\D/g, '');
  if (digits.length < 13 || !luhn(digits)) e.cardNumber = 'Enter a valid card number (test: 4242 4242 4242 4242).';
  const m = /^(\d{2})\/(\d{2})$/.exec(f.expiry);
  if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) e.expiry = 'Use MM/YY.';
  else {
    const now = new Date();
    const y = 2000 + Number(m[2]);
    if (y < now.getFullYear() || (y === now.getFullYear() && Number(m[1]) < now.getMonth() + 1)) e.expiry = 'This card has expired.';
  }
  return e;
}

export default function RegisterScreen() {
  const router = useRouter();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { register } = useAuth();
  const [f, setF] = useState<Form>(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k: keyof Form, v: string) => { setF((c) => ({ ...c, [k]: v })); setErrors((c) => ({ ...c, [k]: undefined })); };

  const submit = async () => {
    const e = validate(f);
    setErrors(e);
    setFormError('');
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      await register({
        name: f.name.trim(), surname: f.surname.trim(), email: f.email.trim(), password: f.password,
        contactNumber: f.contactNumber.trim(), address: f.address.trim(),
        card: { holderName: f.holderName.trim(), number: f.cardNumber, expiry: f.expiry },
      });
      if (router.canDismiss()) router.dismissAll();
      if (next) router.push(next as never);
    } catch (err) {
      setFormError((err as Error).message);
    }
    setBusy(false);
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="Create account" back />
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 24, gap: 14 }} keyboardShouldPersistTaps="handled">
          <Text className="text-sm text-muted">Contact and card details are needed so you can place orders.</Text>
          {formError ? <Text className="rounded-xl bg-red-50 p-3 text-sm text-danger">{formError}</Text> : null}

          <Text className="pt-1 text-base font-bold text-ink">Personal details</Text>
          <View className="flex-row gap-3">
            <View className="flex-1"><Field label="Name" value={f.name} onChangeText={(v) => set('name', v)} error={errors.name} placeholder="First name" autoCapitalize="words" /></View>
            <View className="flex-1"><Field label="Surname" value={f.surname} onChangeText={(v) => set('surname', v)} error={errors.surname} placeholder="Last name" autoCapitalize="words" /></View>
          </View>
          <Field label="Email" value={f.email} onChangeText={(v) => set('email', v)} error={errors.email} placeholder="you@example.com"
            keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
          <Field label="Password" value={f.password} onChangeText={(v) => set('password', v)} error={errors.password} placeholder="At least 6 characters" isPassword autoCapitalize="none" />
          <Field label="Contact number" value={f.contactNumber} onChangeText={(v) => set('contactNumber', v)} error={errors.contactNumber} placeholder="082 123 4567" keyboardType="phone-pad" />
          <Field label="Delivery address" value={f.address} onChangeText={(v) => set('address', v)} error={errors.address} placeholder="Street, suburb, city" />

          <Text className="pt-2 text-base font-bold text-ink">Card details (test card)</Text>
          <Field label="Name on card" value={f.holderName} onChangeText={(v) => set('holderName', v)} error={errors.holderName} placeholder="As shown on the card" autoCapitalize="words" />
          <Field label="Card number" value={f.cardNumber} onChangeText={(v) => set('cardNumber', formatCardNumber(v))} error={errors.cardNumber} placeholder="4242 4242 4242 4242" keyboardType="number-pad" />
          <Field label="Expiry" value={f.expiry} onChangeText={(v) => set('expiry', formatExpiry(v))} error={errors.expiry} placeholder="MM/YY" keyboardType="number-pad" maxLength={5} />
          <Text className="text-xs text-muted">Only the last 4 digits and the expiry date are saved. Your full card number is never stored.</Text>

          <Button label="Create account" onPress={submit} loading={busy} />
          <View className="flex-row justify-center">
            <Text className="text-sm text-muted">Already have an account? </Text>
            <Pressable onPress={() => router.replace(`/login${next ? `?next=${next}` : ''}`)}><Text className="text-sm font-bold text-primary">Log in</Text></Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}