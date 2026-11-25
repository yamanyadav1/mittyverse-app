import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  ChoiceChip,
  Screen,
  ScreenHeader,
  SegmentedControl,
  TextField,
} from '@/components/ui';
import { useLesson } from '@/features/lessons/lessons.api';
import { useAddVideo } from '@/features/videos/videos.api';
import type { UploadFile } from '@/services/api/client';
import { useAppTheme } from '@/theme';
import { pickMedia } from '@/utils/media';

type Source = 'file' | 'link';

export default function NewVideoScreen() {
  const params = useLocalSearchParams<{ lessonId?: string; topic?: string }>();
  const lessonId = params.lessonId;
  const lesson = useLesson(lessonId ?? '');
  const [topic, setTopic] = useState<string | undefined>(params.topic);
  const { colors, spacing, radius } = useAppTheme();
  const add = useAddVideo();
  const [source, setSource] = useState<Source>('file');
  const [file, setFile] = useState<UploadFile | null>(null);
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');

  const pick = async () => {
    const picked = await pickMedia('videos');
    if (!picked) return;
    setFile(picked);
    // Pre-fill the title from the file name so the mentor can just hit Upload.
    if (!title) setTitle(picked.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' '));
  };

  const canSave =
    title.trim().length >= 2 && (source === 'file' ? !!file : /^https?:\/\//.test(url));

  const save = () =>
    add.mutate(
      {
        title: title.trim(),
        lessonId,
        topic,
        file: source === 'file' ? file : null,
        url: source === 'link' ? url.trim() : undefined,
      },
      {
        onSuccess: () => router.back(),
        onError: (e) => Alert.alert('Upload failed', e.message),
      },
    );

  return (
    <Screen scroll style={{ gap: spacing.lg }} edges={['top', 'left', 'right', 'bottom']}>
      <ScreenHeader back title="Add Video" />
      <SegmentedControl
        options={[
          { value: 'file', label: 'Upload file' },
          { value: 'link', label: 'YouTube / link' },
        ]}
        value={source}
        onChange={setSource}
      />
      {source === 'file' ? (
        <Pressable
          onPress={pick}
          accessibilityRole="button"
          style={[
            styles.drop,
            {
              borderColor: colors.primary,
              borderRadius: radius.lg,
              backgroundColor: colors.primarySoft,
              gap: spacing.sm,
            },
          ]}
        >
          <Ionicons
            name={file ? 'checkmark-circle' : 'cloud-upload-outline'}
            size={40}
            color={colors.primary}
          />
          <AppText variant="label" color={colors.primary}>
            {file ? file.name : 'Tap to choose a video'}
          </AppText>
        </Pressable>
      ) : (
        <TextField
          label="Video link"
          placeholder="https://youtube.com/..."
          autoCapitalize="none"
          keyboardType="url"
          value={url}
          onChangeText={setUrl}
        />
      )}
      <TextField label="Title" value={title} onChangeText={setTitle} />
      {lesson.data?.topics.length ? (
        <View style={{ gap: spacing.sm }}>
          <AppText variant="label">Topic</AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {lesson.data.topics.map((t) => (
              <ChoiceChip
                key={t}
                label={t}
                selected={topic === t}
                onPress={() => setTopic(topic === t ? undefined : t)}
              />
            ))}
          </View>
        </View>
      ) : null}
      <Button
        title="Upload"
        icon="cloud-upload"
        size="lg"
        disabled={!canSave}
        loading={add.isPending}
        onPress={save}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  drop: {
    borderWidth: 2,
    borderStyle: 'dashed',
    minHeight: 160,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
});
