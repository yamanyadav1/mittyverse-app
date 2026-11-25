import { useState } from 'react';
import { Alert, View } from 'react-native';

import {
  EmptyState,
  ErrorView,
  Fab,
  LoadingView,
  Screen,
  ScreenHeader,
  SegmentedControl,
} from '@/components/ui';
import { useAuthStore } from '@/features/auth';
import { MediaViewer } from '@/features/gallery/MediaViewer';
import { PhotoGrid } from '@/features/gallery/PhotoGrid';
import { useGallery, useUploadMedia } from '@/features/gallery/gallery.api';
import { useResponsive } from '@/hooks/useResponsive';
import { useAppTheme } from '@/theme';
import type { GalleryItem } from '@/types/models';
import { pickMedia } from '@/utils/media';

type Scope = 'mine' | 'all';

export default function StudentGallery() {
  const { spacing } = useAppTheme();
  const { isTablet } = useResponsive();
  const userId = useAuthStore((s) => s.user?.id);
  const [scope, setScope] = useState<Scope>('mine');
  const [preview, setPreview] = useState<GalleryItem | null>(null);
  const q = useGallery(scope === 'mine' ? userId : undefined);
  const upload = useUploadMedia();

  // One tap: open picker (photos + videos) -> upload. No extra form in the way.
  const onAdd = async () => {
    const file = await pickMedia('all');
    if (!file) return;
    upload.mutate({ file }, { onError: (e) => Alert.alert('Upload failed', e.message) });
  };

  return (
    <View style={{ flex: 1 }}>
      <Screen
        scroll
        onRefresh={() => void q.refetch()}
        refreshing={q.isRefetching}
        style={{ gap: spacing.md, paddingBottom: 96 }}
      >
        <ScreenHeader title="Gallery" />
        <SegmentedControl
          options={[
            { value: 'mine', label: 'My Work' },
            { value: 'all', label: 'Makerspace' },
          ]}
          value={scope}
          onChange={setScope}
        />
        {q.isPending ? (
          <LoadingView />
        ) : q.isError ? (
          <ErrorView error={q.error} onRetry={() => void q.refetch()} />
        ) : q.data.length ? (
          <PhotoGrid items={q.data} onPressItem={setPreview} columns={isTablet ? 4 : 2} />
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
      <MediaViewer item={preview} onClose={() => setPreview(null)} />
    </View>
  );
}
