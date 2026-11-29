import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, View } from 'react-native';

import {
  AppText,
  Button,
  ChoiceChip,
  ErrorView,
  LoadingView,
  Screen,
  ScreenHeader,
  TextField,
} from '@/components/ui';
import { useLesson } from '@/features/lessons/lessons.api';
import {
  isExternalVideo,
  useDeleteVideo,
  useUpdateVideo,
  useVideos,
} from '@/features/videos/videos.api';
import { useAppTheme } from '@/theme';
import type { Video } from '@/types/models';
import { confirmThen } from '@/utils/confirm';

function EditForm({ video, topics }: { video: Video; topics: string[] }) {
  const { spacing } = useAppTheme();
  const update = useUpdateVideo(video.id);
  const remove = useDeleteVideo();
  const external = isExternalVideo(video.url);
  const [title, setTitle] = useState(video.title);
  const [description, setDescription] = useState(video.description ?? '');
  const [topic, setTopic] = useState(video.topic ?? null);
  const [url, setUrl] = useState(video.url);

  const urlOk = !external || /^https?:\/\//.test(url.trim());
  const canSave = title.trim().length >= 2 && urlOk;

  const save = () =>
    update.mutate(
      {
        title: title.trim(),
        description: description.trim() || null,
        ...(topics.length ? { topic } : {}),
        ...(external && url.trim() !== video.url ? { url: url.trim() } : {}),
      },
      {
        onSuccess: () => router.back(),
        onError: (e) => Alert.alert('Save failed', e.message),
      },
    );

  const del = () =>
    confirmThen(`Delete "${video.title}"?`, 'Students will not see it any more.', 'Delete', () =>
      remove.mutate(video.id, {
        onSuccess: () => router.back(),
        onError: (e) => Alert.alert('Delete failed', e.message),
      }),
    );

  return (
    <>
      {external ? (
        <TextField
          label="Video link"
          autoCapitalize="none"
          keyboardType="url"
          value={url}
          onChangeText={setUrl}
          error={urlOk ? undefined : 'Enter a link starting with https://'}
        />
      ) : (
        <AppText variant="caption" muted>
          Uploaded video. To replace the file, delete this one and upload again.
        </AppText>
      )}
      <TextField label="Title" value={title} onChangeText={setTitle} maxLength={150} />
      <TextField
        label="Description (optional)"
        multiline
        value={description}
        onChangeText={setDescription}
        maxLength={2000}
      />
      {topics.length ? (
        <View style={{ gap: spacing.sm }}>
          <AppText variant="label">Topic</AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {topics.map((t) => (
              <ChoiceChip
                key={t}
                label={t}
                selected={topic === t}
                onPress={() => setTopic(topic === t ? null : t)}
              />
            ))}
          </View>
        </View>
      ) : null}
      <Button
        title="Save changes"
        size="lg"
        disabled={!canSave}
        loading={update.isPending}
        onPress={save}
      />
      <Button
        title="Delete video"
        icon="trash-outline"
        variant="danger"
        loading={remove.isPending}
        onPress={del}
      />
    </>
  );
}

/** Mentors and the admin: change a video's details, or delete it. */
export default function EditVideoScreen() {
  const { id, lessonId } = useLocalSearchParams<{ id: string; lessonId?: string }>();
  const { spacing } = useAppTheme();
  // Session videos come with the session; others from the videos list.
  const lesson = useLesson(lessonId ?? '');
  const list = useVideos(60);
  const video = lesson.data?.videos.find((v) => v.id === id) ?? list.data?.find((v) => v.id === id);
  const pending = lessonId ? lesson.isPending : list.isPending;
  const error = lessonId ? lesson.error : list.error;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Screen scroll style={{ gap: spacing.lg }} edges={['top', 'left', 'right', 'bottom']}>
        <ScreenHeader back title="Edit Video" />
        {video ? (
          <EditForm video={video} topics={lesson.data?.topics ?? []} />
        ) : pending ? (
          <LoadingView />
        ) : error ? (
          <ErrorView error={error} />
        ) : (
          <AppText muted>This video was deleted.</AppText>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}
