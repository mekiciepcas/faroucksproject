import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { opportunities as opportunitiesResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { theme } from '@/lib/theme';

const TABS = [
  { value: undefined, key: 'all' },
  { value: 'JOB', key: 'jobs' },
  { value: 'PROJECT', key: 'projects' },
  { value: 'INTERNSHIP', key: 'internships' },
  { value: 'PARTNERSHIP', key: 'partnerships' },
] as const;

export default function OpportunitiesScreen() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<(typeof TABS)[number]>(TABS[0]);
  const [relevantForMe, setRelevantForMe] = useState(false);

  const { data } = useQuery({
    queryKey: ['opportunities-mobile', tab.value, relevantForMe],
    queryFn: () =>
      opportunitiesResource(api).list({
        type: tab.value,
        relevantForMe: relevantForMe || undefined,
        page: 1,
        pageSize: 30,
      }),
  });

  return (
    <View style={styles.container}>
      <View style={styles.tabs}>
        {TABS.map((x) => (
          <Pressable
            key={x.key}
            onPress={() => setTab(x)}
            style={[styles.tab, tab.key === x.key && styles.tabActive]}
          >
            <Text style={[styles.tabText, tab.key === x.key && { color: 'white' }]}>{t(`opportunities.tabs.${x.key}`)}</Text>
          </Pressable>
        ))}
      </View>

      <Pressable
        onPress={() => setRelevantForMe((v) => !v)}
        style={[styles.relevant, relevantForMe && styles.relevantActive]}
      >
        <Text style={[styles.tabText, relevantForMe && { color: 'white' }]}>✨ {t('opportunities.relevantForMe')}</Text>
      </Pressable>

      <FlatList
        data={data?.items ?? []}
        keyExtractor={(it) => it.id}
        contentContainerStyle={{ padding: 12, gap: 12 }}
        ListEmptyComponent={<Text style={{ color: theme.colors.muted, textAlign: 'center', marginTop: 24 }}>{t('opportunities.noResults')}</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 4 }}>
              <View style={[styles.badge, { backgroundColor: typeColor(item.type) }]}>
                <Text style={{ color: 'white', fontSize: 11, fontWeight: '700' }}>{item.type}</Text>
              </View>
              <Text style={{ color: theme.colors.muted, fontSize: 12 }}>
                {flag(item.country)} {item.country}
              </Text>
              <Text style={{ marginLeft: 'auto', color: theme.colors.muted, fontSize: 12 }}>
                {new Date(item.publishedAt).toLocaleDateString('fr-FR')}
              </Text>
            </View>
            <Text style={{ fontWeight: '800', fontSize: 16 }}>{item.title}</Text>
            <Text style={{ color: theme.colors.ink2, fontSize: 13 }}>
              {item.company} · {item.location}
            </Text>
            <Text style={{ color: theme.colors.muted, marginTop: 6 }} numberOfLines={3}>
              {item.description}
            </Text>
          </View>
        )}
      />
    </View>
  );
}

function typeColor(t: string) {
  return { JOB: '#2563EB', PROJECT: '#7C3AED', INTERNSHIP: '#16A34A', PARTNERSHIP: theme.colors.orange }[t] ?? theme.colors.green;
}

function flag(code: string) {
  if (!code || code.length !== 2) return '🌍';
  const A = 0x1f1e6;
  const aCp = 'A'.charCodeAt(0);
  return String.fromCodePoint(A + code.charCodeAt(0) - aCp, A + code.charCodeAt(1) - aCp);
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.surface },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 12 },
  tab: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: 'white' },
  tabActive: { backgroundColor: theme.colors.green, borderColor: theme.colors.green },
  tabText: { color: theme.colors.ink2, fontSize: 13, fontWeight: '600' },
  relevant: { marginHorizontal: 12, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99, alignSelf: 'flex-start', borderWidth: 1, borderColor: theme.colors.border, backgroundColor: 'white' },
  relevantActive: { backgroundColor: theme.colors.orange, borderColor: theme.colors.orange },
  card: { backgroundColor: 'white', borderRadius: 16, padding: 14 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99 },
});
