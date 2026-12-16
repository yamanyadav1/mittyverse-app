import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Button, Screen, ScreenHeader, ErrorView, LoadingView } from '@/components/ui';
import { PickupDesk, StudentDirectory } from '@/features/pickups/PickupDesk';
import { useStudents } from '@/features/users/users.api';

export default function VerifyPickup() {
  const params = useLocalSearchParams<{ childId?: string }>();
  const [selected, setSelected] = useState(params.childId);
  const students = useStudents();
  const student = students.data?.find((s) => s.id === selected);
  return (
    <Screen
      key={selected ?? 'list'}
      scroll
      style={{ gap: 16 }}
      onRefresh={() => void students.refetch()}
      refreshing={students.isRefetching}
    >
      <ScreenHeader back title={student ? 'Verify pickup' : 'Pickup cards'} />
      {students.isError ? (
        <ErrorView error={students.error} onRetry={() => void students.refetch()} />
      ) : students.isPending ? (
        <LoadingView />
      ) : student ? (
        <>
          <Button
            title="All students"
            icon="arrow-back"
            variant="ghost"
            onPress={() => setSelected(undefined)}
          />
          <PickupDesk key={student.id} student={student} />
        </>
      ) : (
        <>
          <StudentDirectory students={students.data} onSelect={setSelected} />
        </>
      )}
    </Screen>
  );
}
