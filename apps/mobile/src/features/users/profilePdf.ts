import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { saveToDevice } from '@/services/storage/downloads';
import type { Profile } from '@/types/models';

import { buildProfileHtml } from './resumeHtml';

const fileName = (p: Profile) =>
  `${
    p.name
      .replace(/[^\w\- ]+/g, '')
      .trim()
      .replace(/\s+/g, '-') || 'Mittyverse'
  }-Profile.pdf`;

/** Renders the profile to a PDF file named after the person (phones only). */
async function makePdf(profile: Profile) {
  const html = await buildProfileHtml(profile);
  const { uri } = await Print.printToFileAsync({ html, width: 595, height: 842 }); // A4
  const out = new File(Paths.cache, fileName(profile));
  if (out.exists) out.delete();
  await new File(uri).move(out);
  return out;
}

/**
 * Web: print the profile from a hidden frame, so the browser's dialog offers
 * "Save as PDF" of the profile (expo-print on web would print the app screen).
 */
async function printOnWeb(profile: Profile) {
  const html = await buildProfileHtml(profile);
  const doc = globalThis.document;
  const frame = doc.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  doc.body.appendChild(frame);
  await new Promise<void>((resolve) => {
    frame.onload = () => resolve();
    frame.srcdoc = html;
  });
  const win = frame.contentWindow;
  if (!win) throw new Error('Printing is not available in this browser');
  // Let embedded photos finish decoding before the dialog opens.
  await new Promise((r) => setTimeout(r, 300));
  win.focus();
  win.print();
  setTimeout(() => frame.remove(), 60_000);
}

/** Share the profile PDF (WhatsApp, email, Drive...). */
export async function shareProfilePdf(profile: Profile) {
  if (Platform.OS === 'web') return printOnWeb(profile);
  const pdf = await makePdf(profile);
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available here');
  await Sharing.shareAsync(pdf.uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: `${profile.name} - Profile`,
  });
}

/**
 * Save the profile PDF on the phone: Android puts it in Downloads (see saveToDevice);
 * iOS opens the share sheet, where "Save to Files" is the option; web prints it.
 * Returns where it was saved, or null when the person cancelled.
 */
export async function downloadProfilePdf(profile: Profile): Promise<string | null> {
  if (Platform.OS === 'web') {
    await printOnWeb(profile);
    return null;
  }
  const pdf = await makePdf(profile);
  if (Platform.OS !== 'android') {
    await Sharing.shareAsync(pdf.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
    return null;
  }
  return saveToDevice(pdf, 'application/pdf');
}
