import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { notifications as notificationsResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { theme } from '@/lib/theme';

export default function NotificationsScreen() {
  const { t } = useTranslation();
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ['notifications-mobile'],
    queryFn: () => notificationsResource(api).list({ pageSize: 50 }),
  });

  const markAll = useMutation({
    mutationFn: () => notificationsResource(api).markAllRead(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications-mobile'] }),
  });

  return (
    <>
      <Stack.Screen
        options={{
          title: t('notifications.title'),
          headerRight: () => (
            <Pressable onPress={() => markAll.mutate()} style={{ paddingHorizontal: 8 }}>
              <Text style={{ color: theme.colors.green, fontWeight: '600' }}>{t('notifications.markAllRead')}</Text>
            </Pressable>
          ),
        }}
      />
      <FlatList
        data={data?.items ?? []}
        keyExtractor={(it) => it.id}
        contentContainerStyle={{ padding: 16, gap: 8 }}
        ListEmptyComponent={<Text style={{ color: theme.colors.muted, textAlign: 'center' }}>{t('notifications.empty')}</Text>}
        renderItem={({ item }) => (
          <View style={[styles.card, item.readAt ? { opacity: 0.6 } : null]}>
            <Text style={{ fontWeight: '700' }}>{item.title}</Text>
            <Text style={{ color: theme.colors.ink2 }}>{item.body}</Text>
            <Text style={{ color: theme.colors.muted, fontSize: 11, marginTop: 4 }}>
              {new Date(item.createdAt).toLocaleString('fr-FR')}
            </Text>
          </View>
        )}
      />
    </>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: 'white', borderRadius: 14, padding: 14 },
});
