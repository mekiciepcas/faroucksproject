import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { theme } from '@/lib/theme';

const slides = ['slide1', 'slide2', 'slide3', 'slide4'] as const;

export default function Onboarding() {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const router = useRouter();

  const finish = async () => {
    await AsyncStorage.setItem('alumni-onboarded', '1');
    router.replace('/(tabs)');
  };

  return (
    <View style={styles.container}>
      <View style={styles.dots}>
        {slides.map((_, i) => (
          <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
        ))}
      </View>
      <View style={styles.center}>
        <Text style={styles.title}>{t(`onboarding.${slides[index]}.title`)}</Text>
        <Text style={styles.body}>{t(`onboarding.${slides[index]}.body`)}</Text>
      </View>
      <View style={styles.actions}>
        <Pressable onPress={finish}>
          <Text style={styles.skip}>{t('onboarding.skip')}</Text>
        </Pressable>
        {index < slides.length - 1 ? (
          <Pressable style={[styles.btn, styles.btnPrimary]} onPress={() => setIndex((i) => i + 1)}>
            <Text style={[styles.btnText, { color: 'white' }]}>{t('common.next')}</Text>
          </Pressable>
        ) : (
          <Pressable style={[styles.btn, styles.btnPrimary]} onPress={finish}>
            <Text style={[styles.btnText, { color: 'white' }]}>{t('onboarding.getStarted')}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, backgroundColor: 'white' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 16 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.colors.border },
  dotActive: { backgroundColor: theme.colors.orange },
  center: { flex: 1, justifyContent: 'center', gap: 8 },
  title: { fontSize: 24, fontWeight: '800', color: theme.colors.green, textAlign: 'center' },
  body: { color: theme.colors.ink2, textAlign: 'center', fontSize: 16 },
  actions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 24 },
  btn: { paddingVertical: 12, paddingHorizontal: 24, borderRadius: 16 },
  btnPrimary: { backgroundColor: theme.colors.orange },
  btnText: { fontWeight: '700' },
  skip: { color: theme.colors.green, fontWeight: '600' },
});
