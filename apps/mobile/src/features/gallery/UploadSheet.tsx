import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText, Button, TextField } from '@/components/ui';
import type { UploadFile } from '@/services/api/client';
import { useAppTheme } from '@/theme';

interface UploadSheetProps {
  /** The picked photo or video; the sheet is open while this is set. */
  file: UploadFile | null;
  uploading: boolean;
  onCancel: () => void;
  onUpload: (caption: string) => void;
}

/** After picking a photo or video: preview it, add a caption, then upload. */
export function UploadSheet({ file, uploading, onCancel, onUpload }: UploadSheetProps) {
  const { colors, spacing, radius } = useAppTheme();
  const [caption, setCaption] = useState('');
  const isVideo = file?.type.startsWith('video') ?? false;

  const close = () => {
    if (uploading) return;
    setCaption('');
    onCancel();
  };

  return (
    <Modal visible={!!file} transparent animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView style={styles.backdrop} behavior="padding">
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Cancel" />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderTopLeftRadius: radius.lg + 8,
              borderTopRightRadius: radius.lg + 8,
            },
          ]}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: spacing.md, padding: spacing.lg }}
          >
            <View style={[styles.handle, { backgroundColor: colors.border }]} />
            <AppText variant="heading">{isVideo ? 'New video' : 'New photo'}</AppText>
            {file ? (
              isVideo ? (
                <View
                  style={[
                    styles.preview,
                    styles.video,
                    { borderRadius: radius.lg, backgroundColor: colors.primaryDark },
                  ]}
                >
                  <Ionicons name="videocam" size={44} color="#fff" />
                  <AppText color="#fff" numberOfLines={1}>
                    {file.name}
                  </AppText>
                </View>
              ) : (
                <Image
                  source={{ uri: file.uri }}
                  style={[styles.preview, { borderRadius: radius.lg }]}
                  contentFit="cover"
                />
              )
            ) : null}
            <TextField
              label="Caption (optional)"
              placeholder="What is this? e.g. First test of my line follower"
              multiline
              maxLength={500}
              value={caption}
              onChangeText={setCaption}
            />
            <View style={[styles.row, { gap: spacing.sm }]}>
              <View style={{ flex: 1 }}>
                <Button title="Cancel" variant="outline" onPress={close} disabled={uploading} />
              </View>
              <View style={{ flex: 1.4 }}>
                <Button
                  title="Upload"
                  icon="cloud-upload-outline"
                  loading={uploading}
                  onPress={() => onUpload(caption.trim())}
                />
              </View>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(15,5,30,0.55)' },
  sheet: { maxHeight: '92%' },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3 },
  preview: { width: '100%', aspectRatio: 4 / 3 },
  video: { alignItems: 'center', justifyContent: 'center', gap: 8, padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center' },
});
