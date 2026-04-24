import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { directory as directoryResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { theme } from '@/lib/theme';

/**
 * Masked-email contact sheet (FSD §Screen 3 + Expert Note 3).
 */
export function ContactSheet({
  toUserId,
  toName,
  onClose,
}: {
  toUserId: string;
  toName: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  return (
    <Modal animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.title}>{t('contactRequest.title')}</Text>
          <Text style={styles.subtitle}>
            À {toName}. {t('contactRequest.subtitle')}
          </Text>

          {done ? (
            <View style={styles.success}>
              <Text style={{ color: theme.colors.green, fontWeight: '700' }}>{t('contactRequest.sent')}</Text>
            </View>
          ) : (
            <>
              <TextInput
                multiline
                numberOfLines={6}
                value={message}
                onChangeText={setMessage}
                style={styles.input}
                placeholder={t('contactRequest.placeholder')}
                placeholderTextColor={theme.colors.muted}
              />
              <Pressable
                style={[styles.btnPrimary, message.trim().length < 20 && { opacity: 0.6 }]}
                disabled={message.trim().length < 20 || loading}
                onPress={async () => {
                  setLoading(true);
                  try {
                    await directoryResource(api).contact({ toUserId, message });
                    setDone(true);
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                <Text style={{ color: 'white', fontWeight: '700' }}>{t('contactRequest.send')}</Text>
              </Pressable>
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: 'white', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12 },
  title: { fontSize: 18, fontWeight: '800', color: theme.colors.green },
  subtitle: { color: theme.colors.muted, fontSize: 13 },
  input: {
    minHeight: 140,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    padding: 12,
    textAlignVertical: 'top',
  },
  btnPrimary: { backgroundColor: theme.colors.orange, paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  success: { padding: 14, backgroundColor: 'rgba(0,135,81,0.10)', borderRadius: 12 },
});
