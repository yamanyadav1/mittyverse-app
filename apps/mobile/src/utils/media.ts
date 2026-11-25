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
