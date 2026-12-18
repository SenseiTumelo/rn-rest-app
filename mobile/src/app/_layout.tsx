import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';

import '../../global.css';
import { Loading } from '@/components/Screen';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { persistor, store } from '@/store';

// Providers wrap the whole app: Redux (cart), PersistGate (restores the saved cart), Auth (who is logged in).
export default function RootLayout() {
  return (
    <Provider store={store}>
      <PersistGate loading={<Loading />} persistor={persistor}>
        <AuthProvider>
          <StatusBar style="dark" />
          <Navigator />
        </AuthProvider>
      </PersistGate>
    </Provider>
  );
}

function Navigator() {
  const { loading } = useAuth();
  if (loading) return <Loading />;
  // Everyone can browse. Checkout and profile check for a logged-in user themselves.
  return <Stack screenOptions={{ headerShown: false }} />;
}