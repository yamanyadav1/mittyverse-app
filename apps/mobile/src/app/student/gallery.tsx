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
import { useAppTheme } from '@/theme';
import type { GalleryItem } from '@/types/models';
import { pickMedia } from '@/utils/media';

type Scope = 'mine' | 'all';
type Kind = 'ALL' | 'IMAGE' | 'VIDEO';

export default function StudentGallery() {
  const { spacing } = useAppTheme();
  const userId = useAuthStore((s) => s.user?.id);
  const [scope, setScope] = useState<Scope>('mine');
  const [kind, setKind] = useState<Kind>('ALL');
  const [preview, setPreview] = useState<GalleryItem | null>(null);
  const q = useGallery(scope === 'mine' ? userId : undefined, kind === 'ALL' ? undefined : kind);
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
        <ScreenHeader
          overline="Makerspace"
          title="Gallery"
          subtitle="Apne kaam ki photos aur videos"
        />
        <SegmentedControl
          options={[
            { value: 'mine', label: 'My work' },
            { value: 'all', label: 'Everyone' },
          ]}
          value={scope}
          onChange={setScope}
        />
        <SegmentedControl
          options={[
            { value: 'ALL', label: 'All' },
            { value: 'IMAGE', label: 'Photos' },
            { value: 'VIDEO', label: 'Videos' },
          ]}
          value={kind}
          onChange={setKind}
        />
        {q.isPending ? (
          <LoadingView />
        ) : q.isError ? (
          <ErrorView error={q.error} onRetry={() => void q.refetch()} />
        ) : q.data.length ? (
          <PhotoGrid items={q.data} onPressItem={setPreview} />
        ) : (
          <EmptyState
            icon="images-outline"
            title="Abhi kuch nahi"
            message="Apne kaam ki photo ya video daalo, ek tap mein."
            actionLabel="Upload"
            onAction={onAdd}
          />
        )}
      </Screen>
      <Fab icon="cloud-upload" label="Photo / Video" onPress={onAdd} loading={upload.isPending} />
      <MediaViewer item={preview} onClose={() => setPreview(null)} />
    </View>
  );
}
