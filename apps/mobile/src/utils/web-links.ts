import * as Linking from 'expo-linking';
import { Alert } from 'react-native';

export function isWebLink(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}

/** Also protects links saved before server-side scheme validation was added. */
export async function openWebLink(value: string) {
  try {
    if (!isWebLink(value)) throw new Error('Invalid web link');
    await Linking.openURL(new URL(value).toString());
  } catch {
    Alert.alert('Cannot open link', 'Use a valid HTTP or HTTPS web link.');
  }
}
