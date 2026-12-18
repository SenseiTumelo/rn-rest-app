import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Header, Screen } from '@/components/Screen';
import { useAuth } from '@/context/AuthContext';
import { isEmail } from '@/lib/format';

export default function LoginScreen() {
  const router = useRouter();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  // After logging in, go back to where the user came from (for example, the checkout page).
  const done = () => {
    if (router.canDismiss()) router.dismissAll();
    if (next) router.push(next as never);
  };

  const submit = async () => {
    const e: typeof errors = {};
    if (!email.trim()) e.email = 'Enter your email.';
    else if (!isEmail(email)) e.email = 'Enter a valid email, like you@example.com.';
    if (!password) e.password = 'Enter your password.';
    setErrors(e);
    setFormError('');
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      await login(email.trim(), password);
      done();
    } catch (err) {
      setFormError((err as Error).message);
    }
    setBusy(false);
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="" back />
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }} keyboardShouldPersistTaps="handled">
          <View className="items-center gap-2 pb-2">
            <View className="h-20 w-20 items-center justify-center rounded-full bg-primary"><Text className="text-4xl">🍔</Text></View>
            <Text className="text-2xl font-extrabold text-ink">Welcome back</Text>
            <Text className="text-sm text-muted">Log in to order your favourite food.</Text>
          </View>
          {formError ? <Text className="rounded-xl bg-red-50 p-3 text-sm text-danger">{formError}</Text> : null}
          <Field label="Email" value={email} onChangeText={setEmail} error={errors.email} placeholder="you@example.com"
            keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
          <Field label="Password" value={password} onChangeText={setPassword} error={errors.password} placeholder="Enter your password"
            isPassword autoCapitalize="none" onSubmitEditing={submit} />
          <Button label="Log in" onPress={submit} loading={busy} />
          <View className="flex-row justify-center">
            <Text className="text-sm text-muted">Don’t have an account? </Text>
            <Pressable onPress={() => router.replace(`/register${next ? `?next=${next}` : ''}`)}><Text className="text-sm font-bold text-primary">Register</Text></Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}