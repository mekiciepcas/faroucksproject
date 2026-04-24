import { useMutation, useQuery } from '@tanstack/react-query';
import * as WebBrowser from 'expo-web-browser';
import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { payments as paymentsResource, settings as settingsResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { theme } from '@/lib/theme';

export default function PaymentsScreen() {
  const { t } = useTranslation();

  const { data: settings } = useQuery({
    queryKey: ['settings-public'],
    queryFn: () => settingsResource(api).public(),
  });
  const { data: history } = useQuery({
    queryKey: ['payments-history'],
    queryFn: () => paymentsResource(api).history(),
  });

  const startMembership = useMutation({
    mutationFn: async (provider: 'STRIPE' | 'CINETPAY') => {
      const res = await paymentsResource(api).init({
        purpose: 'MEMBERSHIP',
        amountFcfa: settings?.membershipFeeFcfa ?? 0,
        provider,
      });
      if (res.redirectUrl) await WebBrowser.openAuthSessionAsync(res.redirectUrl, 'alumni2ie://payments/return');
    },
  });

  const fee = settings?.membershipFeeFcfa;

  return (
    <>
      <Stack.Screen options={{ title: t('payments.title') }} />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <Text style={styles.h2}>{t('payments.membership.title')}</Text>
          {fee == null ? (
            <View style={styles.tbd}>
              <Text style={{ color: theme.colors.orangeOnWhiteText }}>{t('payments.membership.tbd')}</Text>
            </View>
          ) : (
            <>
              <Text style={styles.amount}>{fee.toLocaleString('fr-FR')} FCFA / an</Text>
              <View style={{ gap: 8, marginTop: 8 }}>
                <Pressable style={[styles.btn, styles.btnPrimary]} onPress={() => startMembership.mutate('STRIPE')}>
                  <Text style={{ color: 'white', fontWeight: '700' }}>{t('payments.method.card')}</Text>
                </Pressable>
                <Pressable style={[styles.btn, styles.btnSecondary]} onPress={() => startMembership.mutate('CINETPAY')}>
                  <Text style={{ color: theme.colors.green, fontWeight: '700' }}>Mobile Money</Text>
                </Pressable>
              </View>
            </>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.h2}>{t('payments.history')}</Text>
          {(history ?? []).length === 0 ? (
            <Text style={{ color: theme.colors.muted }}>Aucun paiement.</Text>
          ) : (
            history!.map((p) => (
              <View key={p.id} style={styles.row}>
                <Text style={{ fontWeight: '600' }}>{p.purpose}</Text>
                <Text>{p.amount.toLocaleString('fr-FR')} {p.currency}</Text>
                <Text style={{ color: theme.colors.muted, fontSize: 12 }}>
                  {new Date(p.createdAt).toLocaleDateString('fr-FR')}
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 16, backgroundColor: theme.colors.surface },
  card: { backgroundColor: 'white', borderRadius: 16, padding: 16, gap: 8 },
  h2: { fontSize: 16, fontWeight: '800' },
  amount: { fontSize: 24, fontWeight: '800' },
  tbd: { backgroundColor: 'rgba(243,146,0,0.10)', padding: 12, borderRadius: 12 },
  btn: { padding: 14, borderRadius: 14, alignItems: 'center' },
  btnPrimary: { backgroundColor: theme.colors.orange },
  btnSecondary: { backgroundColor: 'white', borderWidth: 1.5, borderColor: theme.colors.green },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
});
