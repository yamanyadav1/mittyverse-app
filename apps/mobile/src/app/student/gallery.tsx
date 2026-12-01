import { useState } from 'react';
import { Alert, View } from 'react-native';

import { Button, EmptyState, ErrorView, LoadingView, Screen, ScreenHeader } from '@/components/ui';
import { useAuthStore } from '@/features/auth';
import { AppBar } from '@/features/home/HomeParts';
import { MediaViewer } from '@/features/gallery/MediaViewer';
import { PhotoGrid } from '@/features/gallery/PhotoGrid';
import { UploadSheet } from '@/features/gallery/UploadSheet';
import { useGallery, useUploadMedia } from '@/features/gallery/gallery.api';
import { useResponsive } from '@/hooks/useResponsive';
import type { UploadFile } from '@/services/api/client';
import { useAppTheme } from '@/theme';
import type { GalleryItem } from '@/types/models';
import { pickMedia } from '@/utils/media';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** The student's own photos and videos; only they upload here. */
export default function StudentGallery() {
  const { spacing } = useAppTheme();
  const { isTablet } = useResponsive();
  const userId = useAuthStore((s) => s.user?.id);
  const [preview, setPreview] = useState<GalleryItem | null>(null);
  const q = useGallery(userId);
  const upload = useUploadMedia();

  const [picked, setPicked] = useState<UploadFile | null>(null);

  // Pick a photo or video, then add a caption in the sheet before uploading.
  const onAdd = async () => {
    const file = await pickMedia('all');
    if (file) setPicked(file);
  };

  const onUpload = (caption: string) => {
    if (!picked) return;
    upload.mutate(
      { file: picked, caption: caption || undefined },
      {
        onSuccess: () => setPicked(null),
        onError: (e) => Alert.alert('Upload failed', e.message),
      },
    );
  };

  const items = q.data ?? [];
  const photos = items.filter((g) => g.mediaType === 'IMAGE').length;
  const videos = items.length - photos;

  return (
    <View style={{ flex: 1 }}>
      <Screen
        scroll
        onRefresh={() => void q.refetch()}
        refreshing={q.isRefetching}
        style={{ gap: spacing.md }}
        header={<AppBar title="Gallery" />}
      >
        <ScreenHeader
          title="My Gallery"
          subtitle={
            items.length
              ? `${plural(photos, 'photo')} · ${plural(videos, 'video')}`
              : 'Photos and videos of your work'
          }
          right={
            <Button
              title="Upload"
              icon="cloud-upload-outline"
              accessibilityLabel="Upload photo or video"
              loading={upload.isPending}
              onPress={() => void onAdd()}
              style={{ paddingHorizontal: spacing.md, minHeight: 44 }}
            />
          }
        />
        {q.isPending ? (
          <LoadingView />
        ) : q.isError ? (
          <ErrorView error={q.error} onRetry={() => void q.refetch()} />
        ) : items.length ? (
          <PhotoGrid items={items} onPressItem={setPreview} columns={isTablet ? 5 : 3} showDates />
        ) : (
          <EmptyState
            icon="images-outline"
            title="No uploads yet"
            message="Share photos and videos of your work with your mentors."
            actionLabel="Upload"
            onAction={onAdd}
          />
        )}
      </Screen>
      <UploadSheet
        file={picked}
        uploading={upload.isPending}
        onCancel={() => setPicked(null)}
        onUpload={onUpload}
      />
      <MediaViewer item={preview} onClose={() => setPreview(null)} editable />
    </View>
  );
}
