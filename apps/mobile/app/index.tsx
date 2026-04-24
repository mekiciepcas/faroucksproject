import { Image } from 'expo-image';
import { Link, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuthStore } from '@/lib/auth-store';
import { theme } from '@/lib/theme';

/**
 * FSD §Screen 1 - Splash / Welcome.
 * Centered logo + network name + slogan + 2 CTAs.
 */
export default function SplashScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const accessToken = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    if (accessToken) router.replace('/(tabs)');
  }, [accessToken, router]);

  return (
    <View style={styles.container}>
      <View style={styles.center}>
        <Image source={require('../assets/logo.jpeg')} style={styles.logo} contentFit="cover" />
        <Text style={styles.title}>{t('common.appName')}</Text>
        <Text style={styles.chapter}>{t('common.chapter')}</Text>
        <Text style={styles.slogan}>{t('common.slogan')}</Text>
      </View>

      <View style={styles.actions}>
        <Link href="/(auth)/sign-up" asChild>
          <Pressable style={[styles.btn, styles.btnPrimary]}>
            <Text style={[styles.btnText, { color: 'white' }]}>{t('splash.joinCta')}</Text>
          </Pressable>
        </Link>
        <Link href="/(auth)/sign-in" asChild>
          <Pressable style={[styles.btn, styles.btnSecondary]}>
            <Text style={[styles.btnText, { color: theme.colors.green }]}>{t('splash.signInCta')}</Text>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: 'space-between', backgroundColor: 'white' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  logo: { width: 168, height: 168, borderRadius: 84, marginBottom: 16 },
  title: { fontSize: 22, fontWeight: '800', color: theme.colors.green, textAlign: 'center' },
  chapter: { color: theme.colors.muted, marginTop: -4 },
  slogan: { fontStyle: 'italic', color: theme.colors.ink2, textAlign: 'center', marginTop: 8 },
  actions: { gap: 12, paddingBottom: 24 },
  btn: { paddingVertical: 14, borderRadius: 16, alignItems: 'center' },
  btnPrimary: { backgroundColor: theme.colors.orange },
  btnSecondary: { backgroundColor: 'white', borderWidth: 2, borderColor: theme.colors.green },
  btnText: { fontWeight: '700' },
});
