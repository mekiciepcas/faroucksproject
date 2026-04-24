import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { mentoring as mentoringResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { theme } from '@/lib/theme';

export default function FindMentor() {
  const router = useRouter();
  const [field, setField] = useState('');
  const [duration, setDuration] = useState('6');
  const [objectives, setObjectives] = useState('');
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <Stack.Screen options={{ title: 'Trouver un mentor' }} />
      <View style={styles.container}>
        <Text style={styles.label}>Domaine d&rsquo;intérêt</Text>
        <TextInput style={styles.input} value={field} onChangeText={setField} />
        <Text style={styles.label}>Durée (mois)</Text>
        <TextInput style={styles.input} keyboardType="numeric" value={duration} onChangeText={setDuration} />
        <Text style={styles.label}>Objectifs</Text>
        <TextInput style={[styles.input, { minHeight: 120, textAlignVertical: 'top' }]} multiline value={objectives} onChangeText={setObjectives} />
        {error && <Text style={{ color: '#DC2626' }}>{error}</Text>}
        <Pressable
          style={styles.btn}
          onPress={async () => {
            try {
              await mentoringResource(api).requestMentorship({
                fieldOfInterest: field,
                durationMonths: Number(duration) || 6,
                objectives,
              });
              router.back();
            } catch {
              setError('Aucun mentor disponible.');
            }
          }}
        >
          <Text style={{ color: 'white', fontWeight: '700' }}>Trouver un mentor</Text>
        </Pressable>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 8, backgroundColor: theme.colors.surface, flex: 1 },
  label: { fontWeight: '600', color: theme.colors.ink2, marginTop: 8 },
  input: { borderWidth: 1, borderColor: theme.colors.border, borderRadius: 12, padding: 12, backgroundColor: 'white' },
  btn: { backgroundColor: theme.colors.orange, padding: 14, borderRadius: 14, alignItems: 'center', marginTop: 16 },
});
