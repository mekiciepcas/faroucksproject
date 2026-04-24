import Constants from 'expo-constants';

import { createClient } from '@alumni/sdk';

import { useAuthStore } from './auth-store';

const baseUrl = (Constants.expoConfig?.extra?.apiUrl as string) ?? 'http://localhost:4000';

export const api = createClient({
  baseUrl,
  getAccessToken: () => useAuthStore.getState().accessToken,
  onUnauthorized: () => useAuthStore.getState().clear(),
});
