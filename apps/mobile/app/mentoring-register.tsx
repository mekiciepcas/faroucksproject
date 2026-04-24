import { useRouter, Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { mentoring as mentoringResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { theme } from '@/lib/theme';

export default function RegisterMentor() {
  const router = useRouter();
  const [areas, setAreas] = useState('');
  const [hours, setHours] = useState('2');
  const [langs, setLangs] = useState('fr,en');
  const [bio, setBio] = useState('');

  return (
    <>
      <Stack.Screen options={{ title: 'Devenir mentor' }} />
      <View style={styles.container}>
        <Text style={styles.label}>Domaines (virgules)</Text>
        <TextInput style={styles.input} value={areas} onChangeText={setAreas} />
        <Text style={styles.label}>Heures / mois</Text>
        <TextInput style={styles.input} keyboardType="numeric" value={hours} onChangeText={setHours} />
        <Text style={styles.label}>Langues</Text>
        <TextInput style={styles.input} value={langs} onChangeText={setLangs} />
        <Text style={styles.label}>Bio</Text>
        <TextInput style={[styles.input, { minHeight: 100, textAlignVertical: 'top' }]} multiline value={bio} onChangeText={setBio} />
        <Pressable
          style={styles.btn}
          onPress={async () => {
            await mentoringResource(api).registerMentor({
              expertiseAreas: areas.split(',').map((s) => s.trim()).filter(Boolean),
              availabilityPerMonth: Number(hours) || 2,
              languages: langs.split(',').map((s) => s.trim()).filter(Boolean),
              shortBio: bio,
            });
            router.back();
          }}
        >
          <Text style={{ color: 'white', fontWeight: '700' }}>Je m&rsquo;inscris</Text>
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
