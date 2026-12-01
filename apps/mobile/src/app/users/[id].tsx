import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { ChoiceChip, ErrorView, LoadingView, Screen, SectionHeader } from '@/components/ui';
import { useStudentAttendance } from '@/features/attendance/attendance.api';
import { AttendanceReportView } from '@/features/attendance/AttendanceReportView';
import { useRole } from '@/features/auth';
import { FeeList } from '@/features/fees/FeeList';
import { useStudentFees } from '@/features/fees/fees.api';
import { ProfileTopBar } from '@/features/users/ProfileTopBar';
import { ProfileView } from '@/features/users/ProfileView';
import { StudentDetails } from '@/features/users/StudentDetails';
import { useBatches, useProfile, useSetStudentBatch } from '@/features/users/users.api';
import { useAppTheme } from '@/theme';

/** Mentors see a student's attendance and fees too. */
function MentorExtras({ studentId, batchId }: { studentId: string; batchId?: string }) {
  const { spacing } = useAppTheme();
  const attendance = useStudentAttendance(studentId);
  const fees = useStudentFees(studentId);
  const batches = useBatches();
  const setBatch = useSetStudentBatch(studentId);
  return (
    <View style={{ gap: spacing.lg }}>
      <SectionHeader title="Batch" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {batches.data?.map((b) => (
          <ChoiceChip
            key={b.id}
            label={b.name}
            selected={b.id === batchId}
            onPress={() => setBatch.mutate(b.id === batchId ? null : b.id)}
          />
        ))}
      </View>
      <SectionHeader title="Attendance" />
      {attendance.data ? (
        <AttendanceReportView
          report={{ ...attendance.data, records: attendance.data.records.slice(0, 5) }}
        />
      ) : (
        <LoadingView />
      )}
      <SectionHeader
        title="Fees"
        actionLabel="Manage"
        onAction={() => router.push({ pathname: '/fees/[studentId]', params: { studentId } })}
      />
      {fees.data ? (
        <FeeList
          items={fees.data.items}
          onPressItem={() => router.push({ pathname: '/fees/[studentId]', params: { studentId } })}
        />
      ) : (
        <LoadingView />
      )}
    </View>
  );
}

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { spacing } = useAppTheme();
  const role = useRole();
  const q = useProfile(id);

  return (
    <Screen scroll style={{ gap: spacing.md }}>
      <ProfileTopBar />
      {q.isPending ? (
        <LoadingView />
      ) : q.isError ? (
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      ) : (
        <ProfileView
          profile={q.data}
          isOwn={false}
          extra={
            role === 'MENTOR' && q.data.role === 'STUDENT' ? (
              <MentorExtras studentId={q.data.id} batchId={q.data.batch?.id} />
            ) : null
          }
          footer={
            role === 'MENTOR' && q.data.role === 'STUDENT' ? (
              <StudentDetails profile={q.data} />
            ) : null
          }
        />
      )}
    </Screen>
  );
}
