import { colors } from '@/theme';
import type { Profile } from '@/types/models';
import { formatDate } from '@/utils/format';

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

const INK = '#1F1A2E';
const MUTED = '#8A8299';
const RULE = '#DCD4EA';
const SIDE = '#F5F2FA';

const CSS = `
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body {
    font-family: "Helvetica Neue", Helvetica, Arial, "Segoe UI", Roboto, sans-serif;
    color: ${INK}; font-size: 11.5px; line-height: 1.5;
    background: linear-gradient(to right, ${SIDE} 0, ${SIDE} 34%, #fff 34%, #fff 100%);
  }
  a { color: ${colors.primary}; text-decoration: none; }
  .page { display: flex; min-height: 100vh; }
  aside { width: 34%; padding: 40px 24px 32px 30px; }
  main { width: 66%; padding: 40px 34px 32px 30px; }
  .photo, .initials { width: 112px; height: 112px; border-radius: 50%; margin-bottom: 22px; }
  .photo { object-fit: cover; display: block; border: 3px solid #fff; box-shadow: 0 0 0 1px #E4DEEE; }
  .initials { background: ${colors.primary}; color: #fff; font-size: 38px; font-weight: 700;
    display: flex; align-items: center; justify-content: center; }
  h1 { font-size: 30px; line-height: 1.1; margin: 0; letter-spacing: -0.3px; }
  .title { font-size: 14px; color: ${colors.primary}; font-weight: 600; margin-top: 6px; }
  h2 { font-size: 10.5px; font-weight: 700; letter-spacing: 1.8px; text-transform: uppercase;
    color: ${colors.primary}; margin: 24px 0 9px; padding-bottom: 5px; border-bottom: 1px solid ${RULE}; }
  aside h2 { margin-top: 0; }
  aside section { margin-bottom: 22px; }
  .contact div { margin-bottom: 7px; word-break: break-word; }
  .contact small { display: block; font-size: 9px; letter-spacing: 1px; text-transform: uppercase; color: ${MUTED}; }
  ul { list-style: none; padding: 0; margin: 0; }
  .skills li { padding: 3px 0; border-bottom: 1px dotted ${RULE}; }
  .awards li { margin-bottom: 8px; }
  .awards span { display: block; color: ${MUTED}; font-size: 10.5px; }
  p { margin: 4px 0 0; }
  .summary { font-size: 12px; }
  .entry { margin-bottom: 13px; page-break-inside: avoid; break-inside: avoid; }
  .row { display: flex; justify-content: space-between; gap: 12px; align-items: baseline; }
  .what { font-weight: 700; font-size: 12.5px; }
  .when { color: ${MUTED}; font-size: 10.5px; white-space: nowrap; }
  .where { color: #5B5368; font-size: 11px; }
  .tech { color: ${colors.primary}; font-size: 10.5px; font-weight: 600; margin-top: 1px; }
  .project { display: flex; gap: 12px; }
  .project .thumb { width: 86px; height: 64px; object-fit: cover; border-radius: 4px; flex-shrink: 0; margin-top: 2px; }
  .project .body { flex: 1; }
  .links { margin-top: 3px; font-size: 10.5px; font-weight: 600; }
  .links span { color: #C9C1D6; margin: 0 6px; }
`;

/**
 * A4 resume-style profile for job, internship and course applications: only the
 * person's own details, work and background (no class or attendance records).
 */
export async function buildProfileHtml(p: Profile) {
  const initials = p.name
    .split(' ')
    .map((s) => s[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  // Only public projects go into a document meant to be shared.
  const projects = p.projects.filter((pr) => pr.visibility === 'PUBLIC');

  const src = await embed([
    ...(p.avatarUrl ? [sized(p.avatarUrl, 300)] : []),
    ...projects.flatMap((pr) => (pr.coverUrl ? [sized(pr.coverUrl, 360)] : [])),
  ]);
  const img = (url: string, width: number) => esc(src(sized(url, width)));
  const bare = (url: string) => esc(url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''));
  const link = (url: string) => `<a href="${esc(url)}">${bare(url)}</a>`;

  const contact = [
    { label: 'Email', html: `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>` },
    p.location ? { label: 'Location', html: esc(p.location) } : null,
    p.linkedinUrl ? { label: 'LinkedIn', html: link(p.linkedinUrl) } : null,
    p.githubUrl ? { label: 'GitHub', html: link(p.githubUrl) } : null,
    p.websiteUrl ? { label: 'Website', html: link(p.websiteUrl) } : null,
  ].filter((c) => c !== null);

  const range = (start: string, end: string | null) =>
    `${monthYear(start)} – ${end ? monthYear(end) : 'Present'}`;

  const experience = p.experiences
    .map(
      (x) => `<div class="entry">
        <div class="row"><div class="what">${esc(x.title)}</div><div class="when">${range(x.startDate, x.endDate)}</div></div>
        <div class="where">${[x.company, x.employmentType, x.location].filter(Boolean).map(esc).join(' · ')}</div>
        ${x.description ? `<p>${esc(x.description)}</p>` : ''}
      </div>`,
    )
    .join('');

  const projectList = projects
    .map((pr) => {
      const links = [
        pr.demoUrl ? `<a href="${esc(pr.demoUrl)}">Live demo</a>` : null,
        pr.repoUrl ? `<a href="${esc(pr.repoUrl)}">Source code</a>` : null,
      ].filter(Boolean);
      return `<div class="entry project">
        ${pr.coverUrl ? `<img class="thumb" src="${img(pr.coverUrl, 360)}" />` : ''}
        <div class="body">
          <div class="row"><div class="what">${esc(pr.title)}</div><div class="when">${monthYear(pr.createdAt)}</div></div>
          ${pr.techStack.length ? `<div class="tech">${pr.techStack.map(esc).join(' · ')}</div>` : ''}
          <p>${esc(pr.description)}</p>
          ${links.length ? `<div class="links">${links.join('<span>|</span>')}</div>` : ''}
        </div>
      </div>`;
    })
    .join('');

  const education = p.educations
    .map(
      (x) => `<div class="entry">
        <div class="row"><div class="what">${esc(x.school)}</div><div class="when">${[x.startYear, x.endYear].filter(Boolean).join(' – ')}</div></div>
        ${x.degree || x.field ? `<div class="where">${esc([x.degree, x.field].filter(Boolean).join(', '))}</div>` : ''}
        ${x.activities ? `<p>${esc(x.activities)}</p>` : ''}
      </div>`,
    )
    .join('');

  const awards = p.achievements
    .map((x) => {
      const title = x.url ? `<a href="${esc(x.url)}">${esc(x.title)}</a>` : esc(x.title);
      const meta = [x.issuer, x.date ? monthYear(x.date) : null]
        .filter(Boolean)
        .map((v) => esc(String(v)))
        .join(' · ');
      return `<li><b>${title}</b>${meta ? `<span>${meta}</span>` : ''}</li>`;
    })
    .join('');

  return `<!doctype html>
<html><head><meta charset="utf-8" /><title>${esc(p.name)}</title><style>${CSS}</style></head>
<body>
  <div class="page">
    <aside>
      ${p.avatarUrl ? `<img class="photo" src="${img(p.avatarUrl, 300)}" />` : `<div class="initials">${initials}</div>`}
      <section class="contact"><h2>Contact</h2>
        ${contact.map((c) => `<div><small>${c.label}</small>${c.html}</div>`).join('')}
      </section>
      ${p.skills.length ? `<section><h2>Skills</h2><ul class="skills">${p.skills.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></section>` : ''}
      ${p.achievements.length ? `<section><h2>Achievements</h2><ul class="awards">${awards}</ul></section>` : ''}
    </aside>
    <main>
      <h1>${esc(p.name)}</h1>
      ${p.headline ? `<div class="title">${esc(p.headline)}</div>` : ''}
      ${p.bio ? `<h2>Profile</h2><p class="summary">${esc(p.bio)}</p>` : ''}
      ${p.experiences.length ? `<h2>Experience</h2>${experience}` : ''}
      ${projects.length ? `<h2>Projects</h2>${projectList}` : ''}
      ${p.educations.length ? `<h2>Education</h2>${education}` : ''}
    </main>
  </div>
</body></html>`;
}
