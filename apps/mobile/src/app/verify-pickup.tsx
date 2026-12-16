import Ionicons from '@expo/vector-icons/Ionicons';
import { useMutation } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import {
  AppText,
  Button,
  Card,
  Screen,
  ScreenHeader,
  TextField,
  ErrorView,
  LoadingView,
} from '@/components/ui';
import { FamilyPass } from '@/features/pickups/FamilyPass';
import { PickupDesk, StudentDirectory } from '@/features/pickups/PickupDesk';
import { useStudents } from '@/features/users/users.api';
import { noticeTitle, usePickupNotices, type CheckedCard } from '@/features/pickups/pickups.api';
import { api } from '@/services/api/client';
import { useAppTheme } from '@/theme';
import { confirmThen } from '@/utils/confirm';

export default function VerifyPickup() {
  const params = useLocalSearchParams<{ childId?: string }>();
  const [selected, setSelected] = useState(params.childId);
  const [codeMode, setCodeMode] = useState(false);
  const students = useStudents();
  const student = students.data?.find((s) => s.id === selected);
  if (codeMode)
    return (
      <CodeCheck
        close={() => {
          setSelected(undefined);
          setCodeMode(false);
        }}
      />
    );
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
          <PickupDesk key={student.id} student={student} openCode={() => setCodeMode(true)} />
        </>
      ) : (
        <>
          <Button
            title="Enter one-time code"
            icon="keypad-outline"
            variant="outline"
            onPress={() => setCodeMode(true)}
          />
          <StudentDirectory students={students.data} onSelect={setSelected} />
        </>
      )}
    </Screen>
  );
}

function CodeCheck({ close }: { close: () => void }) {
  const { colors, spacing } = useAppTheme();
  const notices = usePickupNotices();
  const [code, setCode] = useState('');
  const [checked, setChecked] = useState(false);
  const check = useMutation({
    mutationFn: () => api.post<CheckedCard>('/pickups/check', { code }),
    onSuccess: () => setChecked(false),
    gcTime: 0,
  });
  const collect = useMutation({
    mutationFn: ({ id, code }: { id: string; code: string }) =>
      api.post('/pickups/collect', { id, code, checkedIdentity: true }),
    onSettled: () => {
      setCode('');
      setChecked(false);
      check.reset();
      void notices.refetch();
    },
    gcTime: 0,
  });
  const card = check.data;
  const resetCheck = check.reset;
  const change = notices.data?.find((n) => n.id === card?.pass.id);
  const closed = !!(change?.cancelledAt || change?.collectedAt);
  // Avoid leaving family portraits visible on an unattended staff phone.
  useEffect(() => {
    if (!card || collect.isPending) return;
    const timeout = setTimeout(
      () => {
        resetCheck();
        setChecked(false);
        setCode('');
      },
      closed ? 0 : 120_000,
    );
    return () => clearTimeout(timeout);
  }, [card, closed, collect.isPending, resetCheck]);
  const recipient = card?.pass.guestName ?? card?.parent.name;
  const error = check.error || collect.error;
  return (
    <Screen
      scroll
      style={{ gap: spacing.md }}
      onRefresh={() => void notices.refetch()}
      refreshing={notices.isRefetching}
    >
      <ScreenHeader back title="Verify pickup" />
      <Button title="All students" icon="people-outline" variant="ghost" onPress={close} />
      {collect.isSuccess ? (
        <Card style={{ backgroundColor: colors.successSoft, gap: 4 }}>
          <AppText variant="heading">Pickup confirmed</AppText>
          <AppText>This pass has been used.</AppText>
        </Card>
      ) : null}
      {!card ? (
        <Card style={{ gap: 12 }}>
          <TextField
            label="One-time pickup code"
            keyboardType="number-pad"
            autoComplete="off"
            editable={!check.isPending}
            maxLength={12}
            placeholder="Enter 8 digits"
            value={code}
            onChangeText={(value) => {
              setCode(value.replace(/\D/g, '').slice(0, 8));
              check.reset();
              collect.reset();
            }}
          />
          <Button
            title="Check pass"
            icon="search-outline"
            disabled={code.length !== 8}
            loading={check.isPending}
            onPress={() => check.mutate()}
          />
          <AppText variant="caption" muted>
            Always check the live pass, the centre’s guardian record and the collector’s photo ID
            before handover.
          </AppText>
        </Card>
      ) : (
        <>
          <FamilyPass card={card} />
          <Card style={{ gap: 12 }}>
            <AppText variant="heading">Check {recipient}’s photo ID</AppText>
            <AppText muted>
              Check the child’s face and confirm the parent is authorized in the centre’s records.
              If anything differs, stop and call the registered guardian.
            </AppText>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              disabled={collect.isPending}
              onPress={() => setChecked(!checked)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}
            >
              <Ionicons
                name={checked ? 'checkbox' : 'square-outline'}
                size={26}
                color={colors.primary}
              />
              <AppText variant="label" style={{ flex: 1 }}>
                I checked the guardian record, child, collector and photo ID.
              </AppText>
            </Pressable>
            <Button
              title="Confirm pickup"
              disabled={!checked || closed}
              loading={collect.isPending}
              onPress={() =>
                confirmThen(
                  'Confirm pickup?',
                  'Release ' +
                    card.child.name +
                    ' to ' +
                    recipient +
                    ' only after the app confirms success.',
                  'Confirm',
                  () => collect.mutate({ id: card.pass.id, code }),
                )
              }
            />
            <Button
              title="Close without pickup"
              variant="ghost"
              disabled={collect.isPending}
              onPress={() => {
                check.reset();
                setChecked(false);
                setCode('');
              }}
            />
          </Card>
        </>
      )}
      {error ? (
        <AppText accessibilityRole="alert" color={colors.danger}>
          Pickup not confirmed. {error.message}
        </AppText>
      ) : null}
      {!card ? (
        <View style={{ gap: 12 }}>
          <AppText variant="heading">Today’s alternate pickups</AppText>
          {notices.isError ? (
            <AppText color={colors.danger}>Unable to refresh. Pull down to retry.</AppText>
          ) : notices.data?.length ? (
            notices.data.map((n) => (
              <Card key={n.id} style={{ gap: 4 }}>
                <AppText variant="label" color={n.cancelledAt ? colors.danger : colors.primaryDark}>
                  {noticeTitle(n)}
                </AppText>
                <AppText variant="caption" muted>
                  {new Date(n.updatedAt).toLocaleTimeString('en-IN', {
                    hour: 'numeric',
                    minute: '2-digit',
                    timeZone: 'Asia/Kolkata',
                  })}{' '}
                  IST
                </AppText>
              </Card>
            ))
          ) : (
            <AppText muted>
              {notices.isPending ? 'Checking…' : 'No alternate pickups today.'}
            </AppText>
          )}
        </View>
      ) : null}
    </Screen>
  );
}
