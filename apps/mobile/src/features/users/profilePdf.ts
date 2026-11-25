import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { colors } from '@/theme';
import type { Profile } from '@/types/models';
import { formatDate } from '@/utils/format';

const esc = (v: string | null | undefined) =>
  (v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** One-page, print-friendly portfolio in the Mittyverse purple + white style. */
export function buildProfileHtml(p: Profile) {
  const initials = p.name
    .split(' ')
    .map((s) => s[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const links = [
    p.linkedinUrl && `LinkedIn: ${esc(p.linkedinUrl)}`,
    p.githubUrl && `GitHub: ${esc(p.githubUrl)}`,
    p.websiteUrl && `Website: ${esc(p.websiteUrl)}`,
  ].filter(Boolean);

  const photos = p.gallery.filter((g) => g.mediaType === 'IMAGE');
  // Only public projects go into a document meant to be shared.
  const publicProjects = p.projects.filter((pr) => pr.visibility === 'PUBLIC');
  const projects = publicProjects
    .map(
      (pr) => `
      <div class="project">
        ${pr.coverUrl ? `<img class="thumb" src="${esc(pr.coverUrl)}" />` : ''}
        <div>
          <h3>${esc(pr.title)}</h3>
          <div class="muted">${formatDate(pr.createdAt, { day: undefined })}${
            pr.techStack.length ? ` · ${pr.techStack.map(esc).join(', ')}` : ''
          }</div>
          <p>${esc(pr.description)}</p>
          ${[pr.demoUrl && `Demo: ${esc(pr.demoUrl)}`, pr.repoUrl && `Code: ${esc(pr.repoUrl)}`]
            .filter(Boolean)
            .map((l) => `<div class="link">${l}</div>`)
            .join('')}
        </div>
      </div>`,
    )
    .join('');

  return `<!doctype html>
<html><head><meta charset="utf-8" />
<style>
  @page { margin: 28px; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: ${colors.text}; margin: 0; }
  .banner { background: ${colors.primary}; color: #fff; padding: 28px 28px 56px; border-radius: 14px; }
  .banner small { letter-spacing: 2px; text-transform: uppercase; opacity: .85; font-weight: 700; font-size: 11px; }
  .head { display: flex; gap: 18px; align-items: flex-end; margin: -44px 0 0 24px; }
  .avatar { width: 96px; height: 96px; border-radius: 50%; border: 4px solid #fff; object-fit: cover; background: ${colors.primaryDark}; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 34px; font-weight: 700; }
  h1 { font-family: Georgia, serif; font-size: 28px; margin: 14px 0 2px; }
  h2 { font-size: 12px; letter-spacing: 1.5px; text-transform: uppercase; color: ${colors.primary}; border-bottom: 2px solid ${colors.primarySoft}; padding-bottom: 6px; margin: 26px 0 12px; }
  h3 { font-family: Georgia, serif; font-size: 16px; margin: 0 0 2px; }
  p { margin: 6px 0; line-height: 1.5; }
  .muted { color: ${colors.textMuted}; font-size: 12px; }
  .headline { font-size: 15px; margin: 2px 0; }
  .chips span { display: inline-block; background: ${colors.primarySoft}; color: ${colors.primary}; border-radius: 999px; padding: 4px 10px; margin: 0 6px 6px 0; font-size: 12px; font-weight: 700; }
  .project { display: flex; gap: 14px; padding: 10px 0; border-bottom: 1px solid ${colors.border}; page-break-inside: avoid; }
  .thumb { width: 84px; height: 84px; border-radius: 8px; object-fit: cover; flex-shrink: 0; }
  .link { font-size: 12px; color: ${colors.primary}; }
  .gallery img { width: 23%; aspect-ratio: 1; object-fit: cover; border-radius: 6px; margin: 0 1% 8px 0; }
  footer { margin-top: 28px; font-size: 11px; color: ${colors.textMuted}; text-align: center; }
</style></head>
<body>
  <div class="banner"><small>Mittyverse Makerspace · Student Portfolio</small></div>
  <div class="head">
    ${p.avatarUrl ? `<img class="avatar" src="${esc(p.avatarUrl)}" />` : `<div class="avatar">${initials}</div>`}
  </div>
  <div style="padding: 0 8px">
    <h1>${esc(p.name)}</h1>
    ${p.headline ? `<div class="headline">${esc(p.headline)}</div>` : ''}
    <div class="muted">${['Mittyverse Makerspace', p.batch?.name, p.location].filter(Boolean).map(esc).join(' · ')}</div>
    <div class="muted">${esc(p.email)}${links.length ? ` · ${links.join(' · ')}` : ''}</div>

    ${p.bio ? `<h2>About</h2><p>${esc(p.bio)}</p>` : ''}
    ${p.skills.length ? `<h2>Skills</h2><div class="chips">${p.skills.map((s) => `<span>${esc(s)}</span>`).join('')}</div>` : ''}
    ${
      p.role === 'STUDENT'
        ? `<h2>At Mittyverse</h2><p>Member since ${formatDate(p.stats.memberSince, { day: undefined })} · ${p.stats.classesAttended} classes attended · ${publicProjects.length} projects</p>`
        : ''
    }
    ${publicProjects.length ? `<h2>Projects (${publicProjects.length})</h2>${projects}` : ''}
    ${
      p.experiences.length
        ? `<h2>Experience</h2>${p.experiences
            .map(
              (x) =>
                `<p><b>${esc(x.title)}</b> · ${esc(x.company)}${x.employmentType ? ` · ${esc(x.employmentType)}` : ''}<br/><span class="muted">${formatDate(x.startDate, { day: undefined })} – ${x.endDate ? formatDate(x.endDate, { day: undefined }) : 'Present'}${x.location ? ` · ${esc(x.location)}` : ''}</span>${x.description ? `<br/>${esc(x.description)}` : ''}</p>`,
            )
            .join('')}`
        : ''
    }
    ${
      p.educations.length
        ? `<h2>Education</h2>${p.educations
            .map(
              (x) =>
                `<p><b>${esc(x.school)}</b>${x.degree || x.field ? ` · ${esc([x.degree, x.field].filter(Boolean).join(', '))}` : ''}<br/><span class="muted">${[x.startYear, x.endYear].filter(Boolean).join(' – ')}</span></p>`,
            )
            .join('')}`
        : ''
    }
    ${
      p.achievements.length
        ? `<h2>Achievements &amp; Certificates</h2>${p.achievements
            .map(
              (x) =>
                `<p><b>${esc(x.title)}</b> <span class="muted">${[
                  x.issuer,
                  x.date ? formatDate(x.date, { day: undefined }) : null,
                ]
                  .filter(Boolean)
                  .map((v) => esc(String(v)))
                  .join(' · ')}</span></p>`,
            )
            .join('')}`
        : ''
    }
    ${
      p.recentClasses.length
        ? `<h2>Recent classes</h2>${p.recentClasses.map((c) => `<p><b>${esc(c.title)}</b> <span class="muted">· ${formatDate(c.date)} · with ${esc(c.mentor.name)}</span></p>`).join('')}`
        : ''
    }
    ${
      p.gallery.length
        ? `<h2>Work gallery</h2><div class="gallery">${photos
            .slice(0, 8)
            .map((g) => `<img src="${esc(g.url)}" />`)
            .join('')}</div>`
        : ''
    }
    <footer>Generated from the Mittyverse app on ${formatDate(new Date().toISOString())}</footer>
  </div>
</body></html>`;
}

/**
 * Creates the PDF and opens the system share sheet (save to Files / Drive, WhatsApp, email...).
 * On web it opens the browser print dialog, where "Save as PDF" is available.
 */
export async function downloadProfilePdf(profile: Profile) {
  const html = buildProfileHtml(profile);
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return;
  }
  const { uri } = await Print.printToFileAsync({ html, width: 595, height: 842 }); // A4
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      UTI: 'com.adobe.pdf',
      dialogTitle: `${profile.name} - Mittyverse profile`,
    });
  }
}
