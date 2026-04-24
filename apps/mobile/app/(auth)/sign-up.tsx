import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { auth } from '@alumni/sdk';

import { api } from '@/lib/api';
import { theme } from '@/lib/theme';

export default function SignUp() {
  const { t } = useTranslation();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [graduationYear, setYear] = useState(new Date().getFullYear() - 5);
  const [program, setProgram] = useState<'2iE' | 'EIER-ESTHER'>('2iE');
  const [accept, setAccept] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async () => {
    setLoading(true);
    setError(null);
    try {
      await auth(api).register({
        email,
        password,
        firstName,
        lastName,
        graduationYear,
        program,
        acceptTerms: true,
      });
      setDone(true);
    } catch (e) {
      const r = (e as { response?: { json?: () => Promise<{ message?: string }> } }).response;
      try {
        const json = r ? await r.json?.() : undefined;
        setError(json?.message ?? 'Registration failed');
      } catch {
        setError('Registration failed');
      }
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Compte créé</Text>
        <Text>{t('auth.verifyEmail')}</Text>
        <Text style={{ color: theme.colors.muted, marginTop: 8 }}>{t('auth.awaitingApproval')}</Text>
        <Pressable style={styles.btnPrimary} onPress={() => router.replace('/(auth)/sign-in')}>
          <Text style={styles.btnPrimaryText}>{t('auth.signIn')}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{t('auth.signUp')}</Text>

      <Text style={styles.label}>{t('auth.firstName')}</Text>
      <TextInput style={styles.input} value={firstName} onChangeText={setFirstName} />

      <Text style={styles.label}>{t('auth.lastName')}</Text>
      <TextInput style={styles.input} value={lastName} onChangeText={setLastName} />

      <Text style={styles.label}>{t('auth.email')}</Text>
      <TextInput style={styles.input} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />

      <Text style={styles.label}>{t('auth.password')}</Text>
      <TextInput style={styles.input} secureTextEntry value={password} onChangeText={setPassword} />

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>{t('auth.program')}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['2iE', 'EIER-ESTHER'] as const).map((p) => (
              <Pressable
                key={p}
                onPress={() => setProgram(p)}
                style={[styles.chip, program === p && { backgroundColor: theme.colors.green }]}
              >
                <Text style={{ color: program === p ? 'white' : theme.colors.ink2 }}>{p}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <View style={{ width: 110 }}>
          <Text style={styles.label}>{t('auth.graduationYear')}</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={String(graduationYear)}
            onChangeText={(v) => setYear(Number(v) || new Date().getFullYear())}
          />
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16 }}>
        <Switch value={accept} onValueChange={setAccept} />
        <Text style={{ flex: 1 }}>{t('auth.acceptTerms')}</Text>
      </View>

      {error && <Text style={styles.error}>{error}</Text>}

      <Pressable style={styles.btnPrimary} onPress={submit} disabled={loading || !accept}>
        <Text style={styles.btnPrimaryText}>{loading ? '…' : t('auth.signUp')}</Text>
      </Pressable>

      <Link href="/(auth)/sign-in" style={styles.link}>
        <Text>{t('auth.signIn')}</Text>
      </Link>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, backgroundColor: 'white', flexGrow: 1 },
  title: { fontSize: 26, fontWeight: '800', color: theme.colors.green, marginBottom: 16 },
  label: { color: theme.colors.ink2, marginBottom: 6, marginTop: 12, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: theme.colors.border, borderRadius: 12, padding: 12, backgroundColor: 'white' },
  btnPrimary: { backgroundColor: theme.colors.orange, paddingVertical: 14, borderRadius: 16, alignItems: 'center', marginTop: 24 },
  btnPrimaryText: { color: 'white', fontWeight: '700' },
  link: { marginTop: 16, color: theme.colors.green, textAlign: 'center', fontWeight: '600' },
  error: { color: '#DC2626', marginTop: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
});
