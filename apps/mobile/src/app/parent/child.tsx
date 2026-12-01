import { ErrorView, LoadingView, Screen } from '@/components/ui';
import { AppBar } from '@/features/home/HomeParts';
import { ChildSwitcher } from '@/features/parents/ChildSwitcher';
import { useChildStore } from '@/features/parents/childStore';
import { ProfileView } from '@/features/users/ProfileView';
import { usePortfolioPdf } from '@/features/users/usePortfolioPdf';
import { useProfile } from '@/features/users/users.api';
import { useAppTheme } from '@/theme';

/** Centre tab for parents: the selected child's profile, projects and work. */
export default function ChildProfile() {
  const { spacing } = useAppTheme();
  const childId = useChildStore((s) => s.childId) ?? undefined;
  const q = useProfile(childId);
  const pdf = usePortfolioPdf(q.data);

  return (
    <Screen
      scroll
      onRefresh={() => void q.refetch()}
      refreshing={q.isRefetching}
      style={{ gap: spacing.md }}
      header={<AppBar title="Child" />}
    >
      <ChildSwitcher />
      {q.isPending ? (
        <LoadingView />
      ) : q.isError ? (
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      ) : (
        <ProfileView
          profile={q.data}
          isOwn={false}
          menu={[
            {
              label: pdf.busy === 'share' ? 'Preparing PDF…' : 'Share as PDF',
              icon: 'share-social-outline',
              onPress: pdf.share,
            },
            {
              label: pdf.busy === 'download' ? 'Preparing PDF…' : 'Download as PDF',
              icon: 'download-outline',
              onPress: pdf.download,
            },
          ]}
        />
      )}
    </Screen>
  );
}
