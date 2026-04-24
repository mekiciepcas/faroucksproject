import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Alumni 2iE',
  slug: 'alumni-2ie',
  scheme: 'alumni2ie',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  splash: {
    image: './assets/splash.png',
    resizeMode: 'contain',
    backgroundColor: '#FFFFFF',
  },
  assetBundlePatterns: ['**/*'],
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'org.alumni2ie.app',
  },
  android: {
    package: 'org.alumni2ie.app',
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#008751',
    },
  },
  web: {
    bundler: 'metro',
    favicon: './assets/icon.png',
  },
  plugins: ['expo-router', 'expo-secure-store', 'expo-notifications', 'expo-localization'],
  extra: {
    apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000',
  },
};

export default config;
