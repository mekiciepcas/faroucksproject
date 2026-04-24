import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { auth } from '@alumni/sdk';

import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';
import { theme } from '@/lib/theme';

export default function SignIn() {
  const { t } = useTranslation();
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needs2FA, setNeeds2FA] = useState(false);

  const submit = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = (await auth(api).login({ email, password, twoFactorCode: twoFactorCode || undefined })) as unknown as {
        accessToken: string;
        user: never;
      };
      setSession(res);
      router.replace('/(tabs)');
    } catch (e) {
      const r = (e as { response?: { json?: () => Promise<{ code?: string; message?: string }> } }).response;
      try {
        const json = r ? await r.json?.() : undefined;
        if (json?.code === 'TWO_FACTOR_REQUIRED') {
          setNeeds2FA(true);
        } else {
          setError(json?.message ?? 'Sign-in failed');
        }
      } catch {
        setError('Sign-in failed');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('auth.signIn')}</Text>

      <Text style={styles.label}>{t('auth.email')}</Text>
      <TextInput
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      <Text style={styles.label}>{t('auth.password')}</Text>
      <TextInput style={styles.input} secureTextEntry value={password} onChangeText={setPassword} />

      {needs2FA && (
        <>
          <Text style={styles.label}>{t('auth.twoFactor')}</Text>
          <TextInput
            style={styles.input}
            value={twoFactorCode}
            onChangeText={setTwoFactorCode}
            keyboardType="numeric"
            maxLength={6}
          />
        </>
      )}

      {error && <Text style={styles.error}>{error}</Text>}

      <Pressable style={styles.btnPrimary} onPress={submit} disabled={loading}>
        <Text style={styles.btnPrimaryText}>{loading ? '…' : t('auth.signIn')}</Text>
      </Pressable>

      <Link href="/(auth)/sign-up" style={styles.link}>
        <Text>{t('auth.signUp')}</Text>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: 'center', backgroundColor: 'white' },
  title: { fontSize: 26, fontWeight: '800', color: theme.colors.green, marginBottom: 24 },
  label: { color: theme.colors.ink2, marginBottom: 6, marginTop: 12, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: theme.colors.border, borderRadius: 12, padding: 12, backgroundColor: 'white' },
  btnPrimary: {
    backgroundColor: theme.colors.orange,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  btnPrimaryText: { color: 'white', fontWeight: '700' },
  link: { marginTop: 16, color: theme.colors.green, textAlign: 'center', fontWeight: '600' },
  error: { color: '#DC2626', marginTop: 8 },
});
