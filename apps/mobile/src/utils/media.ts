import * as ImagePicker from 'expo-image-picker';

import type { UploadFile } from '@/services/api/client';

/**
 * Opens the system picker in one tap and returns a file ready for upload,
 * or null if the user cancelled.
 */
export async function pickMedia(kind: 'images' | 'videos' | 'all'): Promise<UploadFile | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: kind === 'all' ? ['images', 'videos'] : [kind],
    quality: 0.8,
    allowsEditing: kind === 'images',
  });
  const asset = result.canceled ? null : result.assets[0];
  if (!asset) return null;
  const isVideo = asset.type === 'video' || kind === 'videos';
  const fallbackType = isVideo ? 'video/mp4' : 'image/jpeg';
  const type = asset.mimeType ?? fallbackType;
  const ext = type.split('/')[1] ?? (isVideo ? 'mp4' : 'jpg');
  return { uri: asset.uri, type, name: asset.fileName ?? `upload-${Date.now()}.${ext}` };
}

/** Pick several photos at once (up to `limit`); empty when the user cancelled. */
export async function pickImages(limit: number): Promise<UploadFile[]> {
  if (limit <= 0) return [];
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.8,
    allowsMultipleSelection: true,
    selectionLimit: limit,
    orderedSelection: true,
  });
  if (result.canceled) return [];
  return result.assets.slice(0, limit).map((asset, i) => {
    const type = asset.mimeType ?? 'image/jpeg';
    const ext = type.split('/')[1] ?? 'jpg';
    return { uri: asset.uri, type, name: asset.fileName ?? `photo-${Date.now()}-${i}.${ext}` };
  });
}
