import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { directory as directoryResource } from '@alumni/sdk';

import { ContactSheet } from '@/components/contact-sheet';
import { api } from '@/lib/api';
import { theme } from '@/lib/theme';

export default function DirectoryScreen() {
  const { t } = useTranslation();
  const [q, setQ] = useState('');
  const [target, setTarget] = useState<{ id: string; name: string } | null>(null);

  const { data, isFetching } = useQuery({
    queryKey: ['directory', q],
    queryFn: () => directoryResource(api).search({ q: q || undefined, page: 1, pageSize: 30 }),
  });

  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <Ionicons name="search" size={18} color={theme.colors.muted} />
        <TextInput
          placeholder={t('directory.searchPlaceholder')}
          value={q}
          onChangeText={setQ}
          style={styles.searchInput}
        />
      </View>

      <FlatList
        data={data?.items ?? []}
        keyExtractor={(it) => it.id}
        contentContainerStyle={{ padding: 12, gap: 12 }}
        ListEmptyComponent={
          <Text style={{ color: theme.colors.muted, textAlign: 'center', marginTop: 24 }}>
            {isFetching ? '…' : t('directory.noResults')}
          </Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <View style={styles.avatar}>
                {item.photoUrl ? (
                  <Image source={{ uri: item.photoUrl }} style={{ width: 48, height: 48, borderRadius: 24 }} />
                ) : (
                  <Text style={{ color: theme.colors.green, fontWeight: '800' }}>
                    {item.firstName.charAt(0)}
                  </Text>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700' }}>{item.fullName}</Text>
                <Text style={{ color: theme.colors.muted, fontSize: 12 }}>{item.title ?? '—'}</Text>
              </View>
            </View>
            <Text style={{ color: theme.colors.ink2, marginTop: 6, fontSize: 13 }}>
              {item.employer ?? '—'} · {item.city ?? ''}
              {item.country ? `, ${item.country}` : ''}
            </Text>
            <Pressable
              style={styles.btnSecondary}
              onPress={() => setTarget({ id: item.userId, name: item.fullName })}
            >
              <Text style={{ color: theme.colors.green, fontWeight: '700' }}>{t('directory.contact')}</Text>
            </Pressable>
          </View>
        )}
      />

      {target && <ContactSheet toUserId={target.id} toName={target.name} onClose={() => setTarget(null)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.surface },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'white',
    margin: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  searchInput: { flex: 1, paddingVertical: 12 },
  card: { backgroundColor: 'white', borderRadius: 16, padding: 14 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: theme.colors.border, alignItems: 'center', justifyContent: 'center' },
  btnSecondary: {
    marginTop: 12,
    borderWidth: 1.5,
    borderColor: theme.colors.green,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
});
