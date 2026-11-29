import { useState } from 'react';
import { Alert, View } from 'react-native';

import { EmptyState, ErrorView, Fab, LoadingView, Screen, ScreenHeader } from '@/components/ui';
import { useAuthStore } from '@/features/auth';
import { MediaViewer } from '@/features/gallery/MediaViewer';
import { PhotoGrid } from '@/features/gallery/PhotoGrid';
import { useGallery, useUploadMedia } from '@/features/gallery/gallery.api';
import { useResponsive } from '@/hooks/useResponsive';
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

  // One tap: open picker (photos + videos) -> upload. No extra form in the way.
  const onAdd = async () => {
    const file = await pickMedia('all');
    if (!file) return;
    upload.mutate({ file }, { onError: (e) => Alert.alert('Upload failed', e.message) });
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
        style={{ gap: spacing.md, paddingBottom: 96 }}
      >
        <ScreenHeader
          title="My Gallery"
          subtitle={
            items.length
              ? `${plural(photos, 'photo')} · ${plural(videos, 'video')}`
              : 'Photos and videos of your work'
          }
        />
        {q.isPending ? (
          <LoadingView />
        ) : q.isError ? (
          <ErrorView error={q.error} onRetry={() => void q.refetch()} />
        ) : items.length ? (
          <PhotoGrid items={items} onPressItem={setPreview} columns={isTablet ? 4 : 2} />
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
      <Fab
        icon="add"
        label="Upload photo or video"
        round
        onPress={onAdd}
        loading={upload.isPending}
      />
      <MediaViewer item={preview} onClose={() => setPreview(null)} editable />
    </View>
  );
}
