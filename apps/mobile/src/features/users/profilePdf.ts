import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { colors } from '@/theme';
import type { Profile } from '@/types/models';
import { formatDate } from '@/utils/format';

import { PDF_LOGO } from './pdfLogo';

const esc = (v: string | null | undefined) =>
  (v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const monthYear = (iso: string) => formatDate(iso, { day: undefined });

/** Smaller, JPEG versions of Cloudinary photos keep the PDF light. */
const sized = (url: string, width: number) =>
  url.includes('res.cloudinary.com') && url.includes('/upload/')
    ? url.replace('/upload/', `/upload/w_${width},c_limit,q_auto,f_jpg/`)
    : url;

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function toBase64(bytes: Uint8Array) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i]!;
    const b = bytes[i + 1];
    const c = bytes[i + 2];
    out += B64[a >> 2]! + B64[((a & 3) << 4) | ((b ?? 0) >> 4)]!;
    out += b === undefined ? '=' : B64[((b & 15) << 2) | ((c ?? 0) >> 6)]!;
    out += c === undefined ? '=' : B64[c & 63]!;
  }
  return out;
}

/**
 * Photos are embedded into the PDF so they always show up (the print engine does
 * not wait for remote images). Anything that fails to load keeps its web address.
 */
async function embed(urls: string[]) {
  const map = new Map<string, string>();
  await Promise.all(
    [...new Set(urls)].map(async (url) => {
      try {
        const res = await fetch(url);
        if (!res.ok) return;
        const type = res.headers.get('content-type') ?? 'image/jpeg';
        const bytes = new Uint8Array(await res.arrayBuffer());
        map.set(url, `data:${type};base64,${toBase64(bytes)}`);
      } catch {
        // keep the URL
      }
    }),
  );
  return (url: string) => map.get(url) ?? url;
}

/** A4 portfolio in the Mittyverse purple + white style, ready to print or share. */
export async function buildProfileHtml(p: Profile) {
  const initials = p.name
    .split(' ')
    .map((s) => s[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const isStudent = p.role === 'STUDENT';
  // Only public projects go into a document meant to be shared.
  const projects = p.projects.filter((pr) => pr.visibility === 'PUBLIC');
  const photos = p.gallery.filter((g) => g.mediaType === 'IMAGE').slice(0, 8);
  const projectPhotos = (pr: Profile['projects'][number]) =>
    [...new Set([pr.coverUrl, ...(pr.images ?? []).map((i) => i.url)].filter(Boolean))] as string[];

  const src = await embed([
    ...(p.avatarUrl ? [sized(p.avatarUrl, 300)] : []),
    ...projects.flatMap((pr) =>
      projectPhotos(pr)
        .slice(0, 4)
        .map((u, i) => sized(u, i === 0 ? 700 : 300)),
    ),
    ...photos.map((g) => sized(g.url, 400)),
  ]);
  const img = (url: string, width: number) => esc(src(sized(url, width)));
  const logo = PDF_LOGO;

  const links = [
    p.linkedinUrl && { label: 'LinkedIn', url: p.linkedinUrl },
    p.githubUrl && { label: 'GitHub', url: p.githubUrl },
    p.websiteUrl && { label: 'Website', url: p.websiteUrl },
  ].filter(Boolean) as { label: string; url: string }[];

  const stats = [
    { value: String(projects.length), label: projects.length === 1 ? 'Project' : 'Projects' },
    ...(isStudent ? [{ value: String(p.stats.classesAttended), label: 'Classes attended' }] : []),
    { value: String(p.skills.length), label: p.skills.length === 1 ? 'Skill' : 'Skills' },
    ...(p.achievements.length
      ? [{ value: String(p.achievements.length), label: 'Achievements' }]
      : []),
    { value: monthYear(p.stats.memberSince), label: 'Member since' },
  ];

  const projectCards = projects
    .map((pr) => {
      const all = projectPhotos(pr);
      const [cover, ...more] = all;
      const linksHtml = [
        pr.demoUrl && `<a href="${esc(pr.demoUrl)}">Live demo &#8599;</a>`,
        pr.repoUrl && `<a href="${esc(pr.repoUrl)}">Source code &#8599;</a>`,
      ]
        .filter(Boolean)
        .join('');
      return `
      <div class="project">
        ${cover ? `<img class="cover" src="${img(cover, 700)}" />` : ''}
        <div class="project-body">
          <div class="project-top">
            <h3>${esc(pr.title)}</h3>
            <span class="date">${monthYear(pr.createdAt)}</span>
          </div>
          <p>${esc(pr.description)}</p>
          ${pr.techStack.length ? `<div class="chips small">${pr.techStack.map((t) => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
          ${linksHtml ? `<div class="links">${linksHtml}</div>` : ''}
          ${
            more.length
              ? `<div class="strip">${more
                  .slice(0, 3)
                  .map((u) => `<img src="${img(u, 300)}" />`)
                  .join('')}</div>`
              : ''
          }
        </div>
      </div>`;
    })
    .join('');

  const timeline = (items: { title: string; sub: string; when: string; text?: string | null }[]) =>
    `<div class="timeline">${items
      .map(
        (x) => `<div class="tl-item">
          <div class="tl-dot"></div>
          <div><div class="tl-title">${x.title}</div><div class="tl-sub">${x.sub}</div>
          <div class="date">${x.when}</div>${x.text ? `<p>${esc(x.text)}</p>` : ''}</div>
        </div>`,
      )
      .join('')}</div>`;

  return `<!doctype html>
<html><head><meta charset="utf-8" />
<title>${esc(p.name)} - Portfolio</title>
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { font-family: -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: ${colors.text}; font-size: 12.5px; line-height: 1.55; }
  a { color: ${colors.primary}; text-decoration: none; }
  .hero { background: linear-gradient(135deg, ${colors.primaryDark} 0%, ${colors.primary} 100%); color: #fff; padding: 34px 40px 30px; position: relative; }
  .hero .logo { position: absolute; top: 26px; right: 40px; height: 22px; opacity: .95; }
  .hero .kicker { font-size: 10px; letter-spacing: 2.5px; text-transform: uppercase; font-weight: 700; opacity: .75; }
  .who { display: flex; gap: 22px; align-items: center; margin-top: 18px; }
  .avatar { width: 104px; height: 104px; border-radius: 50%; border: 4px solid rgba(255,255,255,.9); object-fit: cover; flex-shrink: 0; background: rgba(255,255,255,.15); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 36px; font-weight: 700; }
  h1 { font-family: Georgia, 'Times New Roman', serif; font-size: 32px; line-height: 1.15; margin: 0; }
  .headline { font-size: 15px; margin-top: 4px; opacity: .95; }
  .meta { font-size: 12px; opacity: .8; margin-top: 6px; }
  .contact { margin-top: 10px; font-size: 11.5px; }
  .contact a, .contact span { color: #fff; margin-right: 14px; white-space: nowrap; }
  .stats { display: flex; margin: 0 40px; transform: translateY(-16px); background: #fff; border-radius: 12px; box-shadow: 0 4px 18px rgba(42,20,82,.14); }
  .stat { flex: 1; padding: 12px 8px; text-align: center; border-left: 1px solid ${colors.border}; }
  .stat:first-child { border-left: 0; }
  .stat b { display: block; font-family: Georgia, serif; font-size: 19px; color: ${colors.primary}; line-height: 1.2; }
  .stat span { font-size: 10px; letter-spacing: .5px; text-transform: uppercase; color: ${colors.textMuted}; }
  main { padding: 4px 40px 30px; }
  h2 { font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: ${colors.primary}; margin: 22px 0 10px; display: flex; align-items: center; gap: 10px; }
  h2::after { content: ''; flex: 1; height: 2px; background: ${colors.primarySoft}; }
  h3 { font-family: Georgia, serif; font-size: 16px; margin: 0; }
  p { margin: 5px 0; }
  .two { display: flex; gap: 28px; }
  .two > div:first-child { flex: 1.6; }
  .two > div:last-child { flex: 1; }
  .chips span { display: inline-block; background: ${colors.primarySoft}; color: ${colors.primary}; border-radius: 999px; padding: 4px 11px; margin: 0 6px 6px 0; font-size: 11.5px; font-weight: 700; }
  .chips.small span { font-size: 10.5px; padding: 2px 9px; }
  .project { border: 1px solid ${colors.border}; border-radius: 12px; overflow: hidden; margin-bottom: 14px; page-break-inside: avoid; break-inside: avoid; }
  .project .cover { width: 100%; height: 180px; object-fit: cover; display: block; }
  .project-body { padding: 12px 16px 14px; }
  .project-top { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
  .date { color: ${colors.textMuted}; font-size: 11px; white-space: nowrap; }
  .links a { display: inline-block; font-weight: 700; font-size: 11.5px; margin: 2px 16px 0 0; }
  .strip { display: flex; gap: 8px; margin-top: 10px; }
  .strip img { width: 32%; height: 90px; object-fit: cover; border-radius: 8px; }
  .timeline { border-left: 2px solid ${colors.primarySoft}; margin-left: 5px; padding-left: 18px; }
  .tl-item { position: relative; margin-bottom: 12px; page-break-inside: avoid; }
  .tl-dot { position: absolute; left: -25px; top: 4px; width: 12px; height: 12px; border-radius: 50%; background: ${colors.primary}; border: 2px solid #fff; }
  .tl-title { font-weight: 700; font-size: 13px; }
  .tl-sub { color: ${colors.text}; }
  .award { display: flex; gap: 10px; align-items: baseline; margin-bottom: 6px; }
  .award i { color: ${colors.star}; font-style: normal; }
  .gallery { display: flex; flex-wrap: wrap; gap: 8px; }
  .gallery img { width: calc(25% - 6px); height: 120px; object-fit: cover; border-radius: 8px; }
  footer { margin: 26px 40px 24px; padding-top: 10px; border-top: 1px solid ${colors.border}; display: flex; justify-content: space-between; font-size: 10px; color: ${colors.textMuted}; }
</style></head>
<body>
  <div class="hero">
    ${logo ? `<img class="logo" src="${logo}" />` : ''}
    <div class="kicker">${isStudent ? 'Student Portfolio' : 'Portfolio'} · Mittyverse Makerspace</div>
    <div class="who">
      ${p.avatarUrl ? `<img class="avatar" src="${img(p.avatarUrl, 300)}" />` : `<div class="avatar">${initials}</div>`}
      <div>
        <h1>${esc(p.name)}</h1>
        ${p.headline ? `<div class="headline">${esc(p.headline)}</div>` : ''}
        <div class="meta">${[p.batch?.name, p.location].filter(Boolean).map(esc).join(' · ')}</div>
        <div class="contact">
          <span>&#9993; ${esc(p.email)}</span>
          ${links.map((l) => `<a href="${esc(l.url)}">${l.label} &#8599;</a>`).join('')}
        </div>
      </div>
    </div>
  </div>

  <div class="stats">
    ${stats.map((s) => `<div class="stat"><b>${esc(s.value)}</b><span>${s.label}</span></div>`).join('')}
  </div>

  <main>
    ${
      p.bio || p.skills.length
        ? `<div class="two">
            <div>${p.bio ? `<h2>About</h2><p>${esc(p.bio)}</p>` : ''}</div>
            <div>${p.skills.length ? `<h2>Skills</h2><div class="chips">${p.skills.map((s) => `<span>${esc(s)}</span>`).join('')}</div>` : ''}</div>
          </div>`
        : ''
    }

    ${projects.length ? `<h2>Projects</h2>${projectCards}` : ''}

    ${
      p.experiences.length
        ? `<h2>Experience</h2>${timeline(
            p.experiences.map((x) => ({
              title: esc(x.title),
              sub: [x.company, x.employmentType, x.location].filter(Boolean).map(esc).join(' · '),
              when: `${monthYear(x.startDate)} – ${x.endDate ? monthYear(x.endDate) : 'Present'}`,
              text: x.description,
            })),
          )}`
        : ''
    }

    ${
      p.educations.length
        ? `<h2>Education</h2>${timeline(
            p.educations.map((x) => ({
              title: esc(x.school),
              sub: esc([x.degree, x.field].filter(Boolean).join(', ')),
              when: [x.startYear, x.endYear].filter(Boolean).join(' – '),
            })),
          )}`
        : ''
    }

    ${
      p.achievements.length
        ? `<h2>Achievements &amp; Certificates</h2>${p.achievements
            .map(
              (x) =>
                `<div class="award"><i>&#9733;</i><div><b>${esc(x.title)}</b> <span class="date">${[
                  x.issuer,
                  x.date ? monthYear(x.date) : null,
                ]
                  .filter(Boolean)
                  .map((v) => esc(String(v)))
                  .join(' · ')}</span></div></div>`,
            )
            .join('')}`
        : ''
    }

    ${
      isStudent && p.recentClasses.length
        ? `<h2>Recent classes</h2>${p.recentClasses
            .slice(0, 6)
            .map(
              (c) =>
                `<div class="award"><i>&#9679;</i><div><b>${esc(c.title)}</b> <span class="date">${formatDate(c.date)} · with ${esc(c.mentor.name)}</span></div></div>`,
            )
            .join('')}`
        : ''
    }

    ${
      photos.length
        ? `<h2>Work gallery</h2><div class="gallery">${photos
            .map((g) => `<img src="${img(g.url, 400)}" />`)
            .join('')}</div>`
        : ''
    }
  </main>
  <footer>
    <span>Mittyverse Makerspace · mittyverse.com</span>
    <span>Updated ${formatDate(new Date().toISOString())}</span>
  </footer>
</body></html>`;
}

const fileName = (p: Profile) =>
  `${
    p.name
      .replace(/[^\w\- ]+/g, '')
      .trim()
      .replace(/\s+/g, '-') || 'Mittyverse'
  }-Portfolio.pdf`;

/** Renders the portfolio to a PDF file named after the person (phones only). */
async function makePdf(profile: Profile) {
  const html = await buildProfileHtml(profile);
  const { uri } = await Print.printToFileAsync({ html, width: 595, height: 842 }); // A4
  const out = new File(Paths.cache, fileName(profile));
  if (out.exists) out.delete();
  await new File(uri).move(out);
  return out;
}

/**
 * Web: print the portfolio from a hidden frame, so the browser's dialog offers
 * "Save as PDF" of the portfolio (expo-print on web would print the app screen).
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

/** Share the portfolio PDF (WhatsApp, email, Drive...). */
export async function shareProfilePdf(profile: Profile) {
  if (Platform.OS === 'web') return printOnWeb(profile);
  const pdf = await makePdf(profile);
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available here');
  await Sharing.shareAsync(pdf.uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: `${profile.name} - Portfolio`,
  });
}

/**
 * Save the portfolio PDF on the phone. Android asks which folder (e.g. Downloads);
 * iOS opens the share sheet, where "Save to Files" is the option.
 * Returns false when the person cancels.
 */
export async function downloadProfilePdf(profile: Profile) {
  if (Platform.OS === 'web') {
    await printOnWeb(profile);
    return true;
  }
  const pdf = await makePdf(profile);
  if (Platform.OS !== 'android') {
    await Sharing.shareAsync(pdf.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
    return true;
  }
  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch {
    return false; // picker closed
  }
  const target = folder.createFile(fileName(profile), 'application/pdf');
  await target.write(await pdf.bytes());
  return true;
}
