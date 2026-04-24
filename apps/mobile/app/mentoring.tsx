import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { Stack, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { mentoring as mentoringResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { theme } from '@/lib/theme';

export default function MentoringScreen() {
  const { t } = useTranslation();
  const router = useRouter();

  const { data } = useQuery({
    queryKey: ['mentoring-overview-mobile'],
    queryFn: () => mentoringResource(api).overview(),
  });

  return (
    <>
      <Stack.Screen options={{ title: t('mentoring.title') }} />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <Text style={styles.h2}>{t('mentoring.stats', { count: data?.totalMentors ?? 0 })}</Text>
          <View style={styles.chipRow}>
            {(data?.expertiseAreas ?? []).slice(0, 6).map((a) => (
              <View key={a.name} style={styles.chip}>
                <Text style={styles.chipText}>{a.name} · {a.count}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Featured mentors (FSD Recommendation 3) */}
        {data?.featured && data.featured.length > 0 && (
          <View>
            <Text style={styles.h3}>{t('mentoring.featuredMentors')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, padding: 8 }}>
              {data.featured.map((m) => (
                <View key={m.userId} style={styles.featured}>
                  <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                    <View style={styles.avatar}>
                      {m.photoUrl ? (
                        <Image source={{ uri: m.photoUrl }} style={{ width: 44, height: 44, borderRadius: 22 }} />
                      ) : null}
                    </View>
                    <View>
                      <Text style={{ fontWeight: '800' }}>{m.fullName}</Text>
                      <Text style={{ color: theme.colors.muted, fontSize: 12 }}>{m.title ?? '—'}</Text>
                    </View>
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        <Pressable style={[styles.btn, styles.btnPrimary]} onPress={() => router.push('/mentoring-register')}>
          <Text style={{ color: 'white', fontWeight: '700' }}>{t('mentoring.becomeMentor.cta')}</Text>
        </Pressable>
        <Pressable style={[styles.btn, styles.btnSecondary]} onPress={() => router.push('/mentoring-find')}>
          <Text style={{ color: theme.colors.green, fontWeight: '700' }}>{t('mentoring.findMentor.cta')}</Text>
        </Pressable>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 16, backgroundColor: theme.colors.surface },
  card: { backgroundColor: 'white', borderRadius: 16, padding: 16 },
  h2: { fontSize: 16, fontWeight: '800' },
  h3: { fontSize: 14, fontWeight: '800', marginTop: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, backgroundColor: 'rgba(0,135,81,0.10)' },
  chipText: { color: theme.colors.green, fontSize: 12, fontWeight: '600' },
  featured: { width: 220, padding: 12, backgroundColor: 'white', borderRadius: 14 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: theme.colors.border },
  btn: { padding: 14, borderRadius: 14, alignItems: 'center' },
  btnPrimary: { backgroundColor: theme.colors.orange },
  btnSecondary: { backgroundColor: 'white', borderWidth: 1.5, borderColor: theme.colors.green },
});
