import { requireOptionalNativeModule } from 'expo';
import { Directory, File } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';

/** Native helper in modules/mitty-downloads (missing on app builds older than it). */
const native = requireOptionalNativeModule<{
  saveToDownloads(sourceUri: string, fileName: string, mimeType: string): Promise<string>;
}>('MittyDownloads');

const FOLDER_KEY = 'mittyverse.saveFolder';

async function writeTo(folder: Directory, file: File, mimeType: string) {
  const target = folder.createFile(file.name, mimeType);
  await target.write(await file.bytes());
}

/**
 * Android: save a file the app made where the person can find it.
 * Newer app builds put it straight into Downloads. Older builds ask for a folder
 * the first time only and then keep saving there.
 * Returns where it went, or null if the person closed the folder picker.
 */
export async function saveToDevice(file: File, mimeType: string) {
  if (native) {
    try {
      await native.saveToDownloads(file.uri, file.name, mimeType);
      return 'Downloads';
    } catch {
      // Android 9 or older: fall through to the folder.
    }
  }

  const remembered = await SecureStore.getItemAsync(FOLDER_KEY);
  if (remembered) {
    try {
      await writeTo(new Directory(remembered), file, mimeType);
      return 'your saved folder';
    } catch {
      // Folder deleted or access removed: ask again.
      await SecureStore.deleteItemAsync(FOLDER_KEY);
    }
  }

  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch {
    return null;
  }
  await writeTo(folder, file, mimeType);
  await SecureStore.setItemAsync(FOLDER_KEY, folder.uri);
  return 'the folder you picked';
}
