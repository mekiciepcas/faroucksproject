import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { directory as directoryResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';
import { theme } from '@/lib/theme';

const actions = [
  { href: '/(tabs)/profile', icon: 'person-outline', key: 'profile' },
  { href: '/(tabs)/directory', icon: 'search-outline', key: 'directory' },
  { href: '/(tabs)/opportunities', icon: 'briefcase-outline', key: 'opportunities' },
  { href: '/(tabs)/events', icon: 'calendar-outline', key: 'events' },
  { href: '/mentoring', icon: 'school-outline', key: 'mentoring' },
  { href: '/payments', icon: 'wallet-outline', key: 'payments' },
] as const;

export default function Dashboard() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);

  const { data: stats } = useQuery({ queryKey: ['stats'], queryFn: () => directoryResource(api).stats() });

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>
        {user ? t('dashboard.hello', { name: user.firstName }) : '…'}
      </Text>

      {/* Stats - 3 cards */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats?.memberCount ?? '—'}</Text>
          <Text style={styles.statLabel}>{t('dashboard.stats.members')}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats?.countriesCount ?? '—'}</Text>
          <Text style={styles.statLabel}>{t('dashboard.stats.countries')}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats?.activeOpportunities ?? '—'}</Text>
          <Text style={styles.statLabel}>{t('dashboard.stats.opportunities')}</Text>
        </View>
      </View>

      {/* Quick actions - 6 icons */}
      <Text style={styles.section}>Accès rapide</Text>
      <View style={styles.actionsGrid}>
        {actions.map((a) => (
          <Link key={a.href} href={a.href} asChild>
            <Pressable style={styles.actionTile}>
              <Ionicons name={a.icon} size={26} color={theme.colors.orange} />
              <Text style={styles.actionLabel}>{t(`dashboard.actions.${a.key}`)}</Text>
            </Pressable>
          </Link>
        ))}
      </View>

      <Text style={styles.section}>{t('dashboard.newsTitle')}</Text>
      <View style={styles.card}>
        <Text style={styles.empty}>Aucune actualité publiée pour le moment.</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 16, backgroundColor: theme.colors.surface },
  title: { fontSize: 24, fontWeight: '800', color: theme.colors.green },
  statsRow: { flexDirection: 'row', gap: 12 },
  statCard: { flex: 1, backgroundColor: 'white', borderRadius: 16, padding: 14, alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: '800' },
  statLabel: { fontSize: 12, color: theme.colors.muted, textAlign: 'center', marginTop: 4 },
  section: { fontSize: 16, fontWeight: '700', marginTop: 8 },
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  actionTile: {
    width: '30%',
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    gap: 6,
  },
  actionLabel: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
  card: { backgroundColor: 'white', borderRadius: 16, padding: 16 },
  empty: { color: theme.colors.muted },
});
