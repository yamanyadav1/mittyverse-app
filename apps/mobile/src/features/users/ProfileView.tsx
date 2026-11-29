import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState, type ComponentProps, type PropsWithChildren, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText, Avatar } from '@/components/ui';
import { VISIBILITY_META } from '@/features/projects/projects.api';
import { useResponsive } from '@/hooks/useResponsive';
import { fonts, useAppTheme } from '@/theme';
import type { Achievement, Education, Experience, Profile, Project } from '@/types/models';
import { formatDateTime } from '@/utils/format';
import { pickMedia } from '@/utils/media';

import type { SectionKind } from './profileSections.api';
import { useUploadAvatar, useUploadCover } from './users.api';

type IconName = ComponentProps<typeof Ionicons>['name'];

const PROJECT_FALLBACK = require('../../../assets/brand/robotics-pro.jpg');

interface ProfileViewProps {
  profile: Profile;
  isOwn: boolean;
  /** Extra sections (e.g. attendance + fees when a mentor views a student). */
  extra?: ReactNode;
}

const editSection = (kind: SectionKind, id?: string) =>
  router.push({ pathname: '/profile/section', params: { kind, ...(id ? { id } : {}) } });

const monthYear = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' });

/** "6 mos", "2 yrs 1 mo" between two dates (end = today when current). */
function span(startIso: string, endIso: string | null) {
  const s = new Date(startIso);
  const e = endIso ? new Date(endIso) : new Date();
  const months = Math.max(
    1,
    (e.getUTCFullYear() - s.getUTCFullYear()) * 12 + e.getUTCMonth() - s.getUTCMonth() + 1,
  );
  const y = Math.floor(months / 12);
  const m = months % 12;
  return [y ? `${y} yr${y > 1 ? 's' : ''}` : '', m ? `${m} mo${m > 1 ? 's' : ''}` : '']
    .filter(Boolean)
    .join(' ');
}

function IconBtn({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.5 : 1 }]}
    >
      <Ionicons name={icon} size={22} color={colors.text} />
    </Pressable>
  );
}

/** White card section: serif title, optional + / edit / View All on the right. */
function Section({
  title,
  onAdd,
  onEdit,
  action,
  onAction,
  children,
}: PropsWithChildren<{
  title: string;
  onAdd?: () => void;
  onEdit?: () => void;
  action?: string;
  onAction?: () => void;
}>) {
  const { colors, spacing, radius } = useAppTheme();
  return (
    <View
      style={[
        styles.card,
        {
          borderColor: colors.border,
          borderRadius: radius.lg,
          padding: spacing.md,
          gap: spacing.md,
        },
      ]}
    >
      <View style={[styles.row, { gap: 4 }]}>
        <AppText
          style={{
            flex: 1,
            fontFamily: fonts.display,
            fontWeight: '700',
            fontSize: 22,
            lineHeight: 27,
          }}
        >
          {title}
        </AppText>
        {onAdd ? <IconBtn icon="add" label={`Add to ${title}`} onPress={onAdd} /> : null}
        {onEdit ? <IconBtn icon="pencil-outline" label={`Edit ${title}`} onPress={onEdit} /> : null}
        {action && onAction ? (
          <Pressable
            onPress={onAction}
            accessibilityRole="button"
            hitSlop={8}
            style={[styles.row, { gap: 4, marginLeft: 6 }]}
          >
            <AppText variant="label" color={colors.primary}>
              {action}
            </AppText>
            <Ionicons name="arrow-forward" size={16} color={colors.primary} />
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/** Text clamped to a few lines with "…more" / "Show less". */
function MoreText({ text, lines = 4 }: { text: string; lines?: number }) {
  const { colors } = useAppTheme();
  const [open, setOpen] = useState(false);
  const long = text.length > lines * 45;
  return (
    <View style={{ gap: 2 }}>
      <AppText numberOfLines={open || !long ? undefined : lines} style={{ lineHeight: 22 }}>
        {text}
      </AppText>
      {long ? (
        <AppText color={colors.textMuted} onPress={() => setOpen((o) => !o)}>
          {open ? 'Show less' : '…more'}
        </AppText>
      ) : null}
    </View>
  );
}

function OrgBadge({ name }: { name: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.org, { backgroundColor: colors.primarySoft }]}>
      <AppText variant="label" color={colors.primary} style={{ fontSize: 18 }}>
        {name.trim().charAt(0).toUpperCase()}
      </AppText>
    </View>
  );
}

function ProjectCard({ project, width }: { project: Project; width: number }) {
  const { colors, radius } = useAppTheme();
  const vis = VISIBILITY_META[project.visibility];
  const link = project.demoUrl ?? project.repoUrl;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/projects/[id]', params: { id: project.id } })}
      accessibilityRole="button"
      accessibilityLabel={`Open project ${project.title}`}
      style={[
        styles.project,
        {
          width,
          borderRadius: radius.lg,
          borderColor: colors.border,
          backgroundColor: colors.surface,
        },
      ]}
    >
      <View style={styles.projectImg}>
        <Image
          source={project.coverUrl ? { uri: project.coverUrl } : PROJECT_FALLBACK}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
        <View style={[styles.visPill, { backgroundColor: '#fff' }]}>
          <Ionicons name={vis.icon} size={13} color={colors.text} />
          <AppText variant="caption" style={{ fontWeight: '600' }}>
            {vis.label}
          </AppText>
        </View>
        {link ? (
          <View style={styles.linkBadge}>
            <Ionicons name="open-outline" size={13} color="#fff" />
          </View>
        ) : null}
      </View>
      <View style={{ padding: 12, gap: 6 }}>
        <AppText variant="label" style={{ fontSize: 16 }} numberOfLines={1}>
          {project.title}
        </AppText>
        <AppText variant="caption" muted numberOfLines={2} style={{ fontSize: 13, lineHeight: 18 }}>
          {project.description}
        </AppText>
        <AppText variant="caption" muted style={{ fontSize: 11 }}>
          {formatDateTime(project.createdAt)}
        </AppText>
        {project.techStack.length ? (
          <View style={[styles.row, { gap: 6, flexWrap: 'wrap' }]}>
            {project.techStack.slice(0, 3).map((t) => (
              <View key={t} style={[styles.tag, { backgroundColor: colors.primarySoft }]}>
                <AppText variant="caption" color={colors.primary} style={{ fontWeight: '600' }}>
                  {t}
                </AppText>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

function ExperienceItem({ x, onEdit }: { x: Experience; onEdit?: () => void }) {
  const { colors } = useAppTheme();
  const current = !x.endDate;
  return (
    <Pressable disabled={!onEdit} onPress={onEdit} style={[styles.row, styles.item]}>
      <OrgBadge name={x.company} />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={[styles.row, { gap: 8 }]}>
          <AppText variant="label" style={{ flex: 1, fontSize: 16 }}>
            {x.title}
          </AppText>
          {current ? (
            <View style={[styles.tag, { backgroundColor: colors.successSoft }]}>
              <AppText variant="caption" color={colors.success} style={{ fontWeight: '700' }}>
                Present
              </AppText>
            </View>
          ) : null}
        </View>
        <AppText>{[x.company, x.employmentType].filter(Boolean).join(' · ')}</AppText>
        <AppText variant="caption" muted>
          {monthYear(x.startDate)} – {x.endDate ? monthYear(x.endDate) : 'Present'} ·{' '}
          {span(x.startDate, x.endDate)}
        </AppText>
        {x.location || x.workMode ? (
          <AppText variant="caption" muted>
            {[x.location, x.workMode].filter(Boolean).join(' · ')}
          </AppText>
        ) : null}
        {x.description ? (
          <View style={{ marginTop: 4 }}>
            <MoreText text={`• ${x.description}`} lines={2} />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

function EducationItem({ x, onEdit }: { x: Education; onEdit?: () => void }) {
  const years = [x.startYear, x.endYear].filter(Boolean).join(' – ');
  return (
    <Pressable disabled={!onEdit} onPress={onEdit} style={[styles.row, styles.item]}>
      <OrgBadge name={x.school} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="label" style={{ fontSize: 16 }}>
          {x.school}
        </AppText>
        {x.degree || x.field ? (
          <AppText>{[x.degree, x.field].filter(Boolean).join(', ')}</AppText>
        ) : null}
        {years ? (
          <AppText variant="caption" muted>
            {years}
          </AppText>
        ) : null}
        {x.activities ? (
          <AppText style={{ marginTop: 2 }}>Activities and societies: {x.activities}</AppText>
        ) : null}
      </View>
    </Pressable>
  );
}

function AchievementItem({ x, onEdit }: { x: Achievement; onEdit?: () => void }) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onEdit ?? (() => x.url && void Linking.openURL(x.url))}
      disabled={!onEdit && !x.url}
      style={[styles.row, styles.item]}
    >
      <View style={[styles.org, { backgroundColor: colors.primarySoft }]}>
        <Ionicons name="ribbon" size={22} color={colors.primary} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="label" style={{ fontSize: 16 }}>
          {x.title}
        </AppText>
        <AppText variant="caption" muted>
          {[x.issuer, x.date ? monthYear(x.date) : null].filter(Boolean).join(' · ')}
        </AppText>
      </View>
      {x.url && !onEdit ? (
        <Ionicons name="open-outline" size={16} color={colors.textMuted} />
      ) : null}
    </Pressable>
  );
}

/** Profile in the LinkedIn-style layout: banner, identity, About, Projects, Experience… */
export function ProfileView({ profile, isOwn, extra }: ProfileViewProps) {
  const { colors, spacing, radius } = useAppTheme();
  const { contentWidth } = useResponsive();
  const uploadAvatar = useUploadAvatar();
  const uploadCover = useUploadCover();
  const [allSkills, setAllSkills] = useState(false);
  const isStudent = profile.role === 'STUDENT';

  const changeImage = async (kind: 'avatar' | 'cover') => {
    const file = await pickMedia('images');
    if (!file) return;
    (kind === 'avatar' ? uploadAvatar : uploadCover).mutate(file, {
      onError: (e) => Alert.alert('Upload failed', e.message),
    });
  };

  const currentJob = profile.experiences.find((x) => !x.endDate) ?? profile.experiences[0];
  const school = profile.educations[0];
  const projectWidth = Math.min(320, contentWidth - spacing.md * 2 - 40);
  const skills = allSkills ? profile.skills : profile.skills.slice(0, 6);
  const divider = (i: number) =>
    i > 0 ? [styles.divider, { borderTopColor: colors.border }] : null;

  return (
    <View style={{ gap: spacing.md }}>
      {/* Banner + photo */}
      <View>
        <View style={[styles.cover, { marginHorizontal: -spacing.md }]}>
          {profile.coverUrl ? (
            <Image
              source={{ uri: profile.coverUrl }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
            />
          ) : (
            <>
              <LinearGradient
                colors={['#120A2E', '#2A1452', colors.primary]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={[styles.glow, { backgroundColor: '#7C3AED' }]} />
              <View style={styles.coverText}>
                <AppText color="#fff" style={styles.coverLine}>
                  Building Solutions.
                </AppText>
                <AppText color="#fff" style={styles.coverLine}>
                  Creating{' '}
                  <AppText color="#B794F6" style={styles.coverLine}>
                    Impact.
                  </AppText>
                </AppText>
              </View>
            </>
          )}
          {isOwn ? (
            <Pressable
              onPress={() => void changeImage('cover')}
              accessibilityRole="button"
              accessibilityLabel="Change cover photo"
              style={styles.coverEdit}
            >
              {uploadCover.isPending ? (
                <ActivityIndicator color={colors.text} />
              ) : (
                <Ionicons name="pencil" size={18} color={colors.text} />
              )}
            </Pressable>
          ) : null}
        </View>
        <Pressable
          onPress={isOwn ? () => void changeImage('avatar') : undefined}
          disabled={!isOwn}
          accessibilityLabel={isOwn ? 'Change profile photo' : profile.name}
          style={[styles.avatarWrap, { borderColor: colors.background }]}
        >
          <Avatar name={profile.name} uri={profile.avatarUrl} size={128} />
          {isOwn ? (
            <View
              style={[
                styles.camera,
                { backgroundColor: colors.primary, borderColor: colors.background },
              ]}
            >
              {uploadAvatar.isPending ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Ionicons name="camera-outline" size={16} color="#fff" />
              )}
            </View>
          ) : null}
        </Pressable>
      </View>

      {/* Identity */}
      <View style={{ gap: 6, marginTop: -4 }}>
        <View style={[styles.row, { gap: 8 }]}>
          <AppText
            style={{
              fontFamily: fonts.display,
              fontWeight: '700',
              fontSize: 30,
              lineHeight: 35,
              flexShrink: 1,
            }}
          >
            {profile.name}
          </AppText>
          <Ionicons
            name="checkmark-circle"
            size={24}
            color={colors.primary}
            accessibilityLabel="Verified"
          />
        </View>
        <AppText style={{ fontSize: 17, lineHeight: 23 }}>
          {profile.headline ??
            (isStudent ? 'Young Maker @ Mittyverse Makerspace' : 'Mentor @ Mittyverse')}
        </AppText>
        <View style={[styles.row, { gap: 8, flexWrap: 'wrap' }]}>
          <Ionicons name="briefcase-outline" size={17} color={colors.text} />
          <AppText>{currentJob?.company ?? 'Mittyverse Makerspace'}</AppText>
          {school ? (
            <>
              <AppText muted>·</AppText>
              <Ionicons name="school-outline" size={17} color={colors.text} />
              <AppText style={{ textTransform: 'uppercase' }}>{school.school}</AppText>
            </>
          ) : null}
        </View>
        {profile.location ? (
          <View style={[styles.row, { gap: 8 }]}>
            <Ionicons name="location-outline" size={17} color={colors.text} />
            <AppText>{profile.location}</AppText>
          </View>
        ) : null}
        <AppText variant="label" color={colors.primary}>
          {[
            `${profile._count.projects} project${profile._count.projects === 1 ? '' : 's'}`,
            isStudent
              ? `${profile.mentors.length} mentor${profile.mentors.length === 1 ? '' : 's'}`
              : null,
            isStudent ? `${profile.stats.classesAttended} classes attended` : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </AppText>
      </View>

      {extra ? <View style={{ gap: spacing.md }}>{extra}</View> : null}

      {profile.bio || isOwn ? (
        <Section title="About" onEdit={isOwn ? () => router.push('/profile/edit') : undefined}>
          {profile.bio ? (
            <MoreText text={profile.bio} lines={5} />
          ) : (
            <AppText muted>
              Add a short bio: what you like to build and what you are learning.
            </AppText>
          )}
        </Section>
      ) : null}

      {isStudent || profile.projects.length ? (
        <Section
          title={`Projects (${profile._count.projects})`}
          onAdd={isOwn ? () => router.push('/projects/new') : undefined}
          action={profile.projects.length > 1 ? 'View All' : undefined}
          onAction={() =>
            router.push({ pathname: '/projects/all', params: { userId: profile.id } })
          }
        >
          {profile.projects.length ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing.md, paddingBottom: 4 }}
            >
              {profile.projects.map((p) => (
                <ProjectCard key={p.id} project={p} width={projectWidth} />
              ))}
            </ScrollView>
          ) : (
            <AppText muted>
              {isOwn
                ? 'Add your first project to showcase what you have built.'
                : 'No projects yet.'}
            </AppText>
          )}
        </Section>
      ) : null}

      {profile.experiences.length || isOwn ? (
        <Section title="Experience" onAdd={isOwn ? () => editSection('experience') : undefined}>
          {profile.experiences.length ? (
            profile.experiences.map((x, i) => (
              <View key={x.id} style={divider(i)}>
                <ExperienceItem
                  x={x}
                  onEdit={isOwn ? () => editSection('experience', x.id) : undefined}
                />
              </View>
            ))
          ) : (
            <AppText muted>Add internships, jobs or volunteering roles.</AppText>
          )}
        </Section>
      ) : null}

      {profile.educations.length || isOwn ? (
        <Section title="Education" onAdd={isOwn ? () => editSection('education') : undefined}>
          {profile.educations.length ? (
            profile.educations.map((x, i) => (
              <View key={x.id} style={divider(i)}>
                <EducationItem
                  x={x}
                  onEdit={isOwn ? () => editSection('education', x.id) : undefined}
                />
              </View>
            ))
          ) : (
            <AppText muted>Add your school or university.</AppText>
          )}
        </Section>
      ) : null}

      {profile.skills.length || isOwn ? (
        <Section
          title={`Skills (${profile.skills.length})`}
          onEdit={isOwn ? () => router.push('/profile/edit') : undefined}
        >
          {profile.skills.length ? (
            <>
              <View style={[styles.row, { flexWrap: 'wrap', gap: 8 }]}>
                {skills.map((s) => (
                  <View
                    key={s}
                    style={[
                      styles.skill,
                      { borderColor: colors.border, borderRadius: radius.pill },
                    ]}
                  >
                    <AppText variant="label" style={{ fontSize: 14 }}>
                      {s}
                    </AppText>
                  </View>
                ))}
              </View>
              {profile.skills.length > 6 ? (
                <Pressable
                  onPress={() => setAllSkills((v) => !v)}
                  style={[styles.row, { gap: 4, alignSelf: 'center' }]}
                >
                  <AppText variant="label" color={colors.primary}>
                    {allSkills ? 'Show fewer skills' : 'Show all skills'}
                  </AppText>
                  <Ionicons
                    name={allSkills ? 'chevron-up' : 'arrow-forward'}
                    size={16}
                    color={colors.primary}
                  />
                </Pressable>
              ) : null}
            </>
          ) : (
            <AppText muted>Add your skills from Edit Profile.</AppText>
          )}
        </Section>
      ) : null}

      {profile.achievements.length || isOwn ? (
        <Section
          title="Achievements & Certificates"
          onAdd={isOwn ? () => editSection('achievements') : undefined}
        >
          {profile.achievements.length ? (
            profile.achievements.map((x, i) => (
              <View key={x.id} style={divider(i)}>
                <AchievementItem
                  x={x}
                  onEdit={isOwn ? () => editSection('achievements', x.id) : undefined}
                />
              </View>
            ))
          ) : (
            <AppText muted>Add competitions, awards and certificates.</AppText>
          )}
        </Section>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  card: {
    borderWidth: 1,
    backgroundColor: '#fff',
    shadowColor: '#2E1065',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  cover: { height: 170, overflow: 'hidden' },
  glow: {
    position: 'absolute',
    right: -60,
    top: -40,
    width: 260,
    height: 260,
    borderRadius: 130,
    opacity: 0.35,
  },
  coverText: { position: 'absolute', left: 20, top: 22 },
  coverLine: { fontSize: 24, lineHeight: 30, fontWeight: '800' },
  coverEdit: {
    position: 'absolute',
    right: 14,
    top: 14,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarWrap: {
    marginTop: -70,
    marginLeft: 4,
    borderWidth: 4,
    borderRadius: 70,
    alignSelf: 'flex-start',
  },
  camera: {
    position: 'absolute',
    right: 2,
    bottom: 6,
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  project: { borderWidth: 1, overflow: 'hidden' },
  projectImg: { height: 150, overflow: 'hidden' },
  visPill: {
    position: 'absolute',
    left: 10,
    top: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  linkBadge: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 6,
    padding: 5,
  },
  tag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  item: { alignItems: 'flex-start', gap: 12 },
  org: { width: 48, height: 48, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  divider: { borderTopWidth: 1, paddingTop: 14 },
  skill: { borderWidth: 1.5, paddingHorizontal: 14, paddingVertical: 8 },
});
