import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { events as eventsResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { theme } from '@/lib/theme';

export default function EventsScreen() {
  const { t } = useTranslation();
  const [scope, setScope] = useState<'UPCOMING' | 'PAST'>('UPCOMING');
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ['events-mobile', scope],
    queryFn: () => eventsResource(api).list({ scope, page: 1, pageSize: 30 }),
  });

  const register = useMutation({
    mutationFn: (id: string) => eventsResource(api).register(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['events-mobile'] }),
  });

  return (
    <View style={styles.container}>
      <View style={styles.tabs}>
        <Pressable onPress={() => setScope('UPCOMING')} style={[styles.tab, scope === 'UPCOMING' && styles.tabActive]}>
          <Text style={[styles.tabText, scope === 'UPCOMING' && { color: 'white' }]}>{t('events.tabs.upcoming')}</Text>
        </Pressable>
        <Pressable onPress={() => setScope('PAST')} style={[styles.tab, scope === 'PAST' && styles.tabActive]}>
          <Text style={[styles.tabText, scope === 'PAST' && { color: 'white' }]}>{t('events.tabs.past')}</Text>
        </Pressable>
      </View>

      <FlatList
        data={data?.items ?? []}
        keyExtractor={(it) => it.id}
        contentContainerStyle={{ padding: 12, gap: 12 }}
        renderItem={({ item }) => {
          const start = new Date(item.startsAt);
          return (
            <View style={styles.row}>
              <View style={styles.dateBox}>
                <Text style={{ color: 'white', fontWeight: '800', fontSize: 18 }}>{start.getUTCDate()}</Text>
                <Text style={{ color: 'white', textTransform: 'uppercase', fontSize: 11 }}>
                  {start.toLocaleString('fr-FR', { month: 'short' })}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.badge}>
                  <Text style={{ color: theme.colors.green, fontSize: 11, fontWeight: '700' }}>{item.type}</Text>
                </View>
                <Text style={{ fontWeight: '800', marginTop: 4 }}>{item.title}</Text>
                <Text style={{ color: theme.colors.muted, fontSize: 12 }}>{start.toLocaleString('fr-FR')}</Text>
                <Text style={{ color: theme.colors.muted, fontSize: 12 }}>
                  {item.onlineUrl ? `🔗 ${t('events.online')}` : `📍 ${item.location ?? ''}`}
                </Text>

                <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                  {item.isRegistered ? (
                    <View style={[styles.btn, { backgroundColor: theme.colors.green }]}>
                      <Text style={{ color: 'white', fontWeight: '700' }}>✓ {t('events.registered')}</Text>
                    </View>
                  ) : (
                    <Pressable
                      style={[styles.btn, { backgroundColor: theme.colors.orange }]}
                      onPress={() => register.mutate(item.id)}
                    >
                      <Text style={{ color: 'white', fontWeight: '700' }}>{t('events.register')}</Text>
                    </Pressable>
                  )}
                  <Pressable
                    style={styles.btnGhost}
                    onPress={() =>
                      WebBrowser.openBrowserAsync(
                        `${(api as unknown as { options: { baseUrl: string } }).options.baseUrl}/events/${item.id}/ics`,
                      )
                    }
                  >
                    <Ionicons name="calendar-outline" size={16} color={theme.colors.green} />
                    <Text style={{ color: theme.colors.green, fontWeight: '600', fontSize: 12 }}>
                      {t('events.addToCalendar')}
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.surface },
  tabs: { flexDirection: 'row', gap: 8, padding: 12 },
  tab: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 99, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: 'white' },
  tabActive: { backgroundColor: theme.colors.green, borderColor: theme.colors.green },
  tabText: { color: theme.colors.ink2, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 12, backgroundColor: 'white', borderRadius: 16, padding: 14 },
  dateBox: { width: 64, backgroundColor: theme.colors.green, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  badge: { alignSelf: 'flex-start', backgroundColor: 'rgba(0,135,81,0.10)', borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 },
  btn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 },
  btnGhost: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 8 },
});
