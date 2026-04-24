import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { auth, me as meResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';
import { theme } from '@/lib/theme';

const VIS = ['ALL', 'CONNECTIONS', 'HIDDEN'] as const;

export default function ProfileScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const clear = useAuthStore((s) => s.clear);

  const { data: profile } = useQuery({
    queryKey: ['my-profile'],
    queryFn: () => meResource(api).profile(),
  });

  const updatePrivacy = useMutation({
    mutationFn: (dto: { phoneVisibility?: string; emailVisibility?: string; lowBandwidthMode?: boolean }) =>
      meResource(api).updatePrivacy(dto as never),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-profile'] }),
  });

  const uploadPhoto = useMutation({
    mutationFn: async (uri: string) => {
      const blob = await (await fetch(uri)).blob();
      return meResource(api).uploadPhoto(blob as Blob);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-profile'] }),
  });

  const pickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) uploadPhoto.mutate(result.assets[0].uri);
  };

  const logout = async () => {
    await auth(api).logout().catch(() => undefined);
    clear();
    router.replace('/');
  };

  const deleteAccount = async () => {
    Alert.alert('Confirmer', 'Supprimer définitivement votre compte ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await meResource(api).deleteAccount();
          clear();
          router.replace('/');
        },
      },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={pickPhoto} style={styles.avatar}>
          {profile?.photoUrl ? (
            <Image source={{ uri: profile.photoUrl }} style={{ width: 80, height: 80, borderRadius: 40 }} />
          ) : (
            <Ionicons name="camera-outline" size={28} color={theme.colors.muted} />
          )}
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{user?.firstName} {user?.lastName}</Text>
          <Text style={styles.subtitle}>{profile?.title ?? '—'}</Text>
          <View style={[styles.badge, user?.membershipActive ? styles.badgeOk : styles.badgeWarn]}>
            <Text style={styles.badgeText}>
              {user?.membershipActive ? t('profile.membership.active') : t('profile.membership.renewalRequired')}
            </Text>
          </View>
        </View>
      </View>

      {/* Privacy block (FSD Expert Note 3) */}
      <View style={styles.card}>
        <Text style={styles.section}>{t('profile.privacy.title')}</Text>
        <Text style={styles.help}>{t('profile.privacy.hiddenByDefault')}</Text>

        <Text style={styles.label}>{t('profile.privacy.phoneVisibility')}</Text>
        <View style={styles.chipRow}>
          {VIS.map((v) => (
            <Pressable
              key={v}
              onPress={() => updatePrivacy.mutate({ phoneVisibility: v })}
              style={[styles.chip, profile?.phoneVisibility === v && styles.chipActive]}
            >
              <Text style={[styles.chipText, profile?.phoneVisibility === v && { color: 'white' }]}>
                {t(`profile.privacy.options.${v}`)}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>{t('profile.privacy.emailVisibility')}</Text>
        <View style={styles.chipRow}>
          {VIS.map((v) => (
            <Pressable
              key={v}
              onPress={() => updatePrivacy.mutate({ emailVisibility: v })}
              style={[styles.chip, profile?.emailVisibility === v && styles.chipActive]}
            >
              <Text style={[styles.chipText, profile?.emailVisibility === v && { color: 'white' }]}>
                {t(`profile.privacy.options.${v}`)}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16 }}>
          <Switch
            value={!!profile?.lowBandwidthMode}
            onValueChange={(v) => updatePrivacy.mutate({ lowBandwidthMode: v })}
          />
          <Text style={{ flex: 1 }}>{t('lowBandwidth.label')}</Text>
        </View>
      </View>

      <Pressable style={[styles.btn, styles.btnGhost]} onPress={logout}>
        <Ionicons name="log-out-outline" size={18} color={theme.colors.green} />
        <Text style={{ color: theme.colors.green, fontWeight: '700' }}>Se déconnecter</Text>
      </Pressable>

      <Pressable style={[styles.btn, styles.btnDanger]} onPress={deleteAccount}>
        <Text style={{ color: '#DC2626', fontWeight: '700' }}>Supprimer mon compte</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 16, backgroundColor: theme.colors.surface },
  header: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: theme.colors.border, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 22, fontWeight: '800', color: theme.colors.green },
  subtitle: { color: theme.colors.muted },
  badge: { alignSelf: 'flex-start', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3, marginTop: 4 },
  badgeOk: { backgroundColor: 'rgba(0,135,81,0.10)' },
  badgeWarn: { backgroundColor: 'rgba(243,146,0,0.10)' },
  badgeText: { fontSize: 12, fontWeight: '700', color: theme.colors.green },
  card: { backgroundColor: 'white', borderRadius: 16, padding: 16 },
  section: { fontSize: 16, fontWeight: '800', color: theme.colors.green },
  help: { color: theme.colors.muted, fontSize: 12, marginTop: 4 },
  label: { color: theme.colors.ink2, fontWeight: '600', marginTop: 12 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 99, borderWidth: 1, borderColor: theme.colors.border },
  chipActive: { backgroundColor: theme.colors.green, borderColor: theme.colors.green },
  chipText: { fontSize: 12, color: theme.colors.ink2 },
  btn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, padding: 14, borderRadius: 14 },
  btnGhost: { backgroundColor: 'white', borderWidth: 1, borderColor: theme.colors.green },
  btnDanger: { backgroundColor: '#FEE2E2' },
});
