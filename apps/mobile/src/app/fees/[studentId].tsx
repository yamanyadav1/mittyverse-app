import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Avatar,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorView,
  LoadingView,
  Screen,
  ScreenHeader,
  StatTile,
} from '@/components/ui';
import {
  FEE_TONE,
  feePeriod,
  useDeleteFee,
  useSetFeeStatus,
  useStudentFees,
} from '@/features/fees/fees.api';
import { useProfile } from '@/features/users/users.api';
import { useAppTheme } from '@/theme';
import type { Fee } from '@/types/models';
import { formatDate, formatMoney } from '@/utils/format';

function confirm(title: string, message: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${title}\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: onYes },
  ]);
}

/** Mentors: one student's fees: what each pays for, paid or not, and changes. */
export default function StudentFeesScreen() {
  const { studentId } = useLocalSearchParams<{ studentId: string }>();
  const { colors, spacing } = useAppTheme();
  const profile = useProfile(studentId);
  const q = useStudentFees(studentId);
  const setStatus = useSetFeeStatus();
  const remove = useDeleteFee();

  const openForm = (fee?: Fee) =>
    router.push({
      pathname: '/fees/form',
      params: { studentId, ...(fee ? { feeId: fee.id } : {}) },
    });

  const togglePaid = (fee: Fee) =>
    setStatus.mutate(
      { id: fee.id, status: fee.status === 'PAID' ? 'PENDING' : 'PAID' },
      { onError: (e) => Alert.alert('Could not update', e.message) },
    );

  return (
    <Screen
      scroll
      style={{ gap: spacing.lg }}
      onRefresh={() => void q.refetch()}
      refreshing={q.isRefetching}
    >
      <ScreenHeader back title="Student Fees" />
      {profile.data ? (
        <View style={[styles.row, { gap: spacing.md }]}>
          <Avatar name={profile.data.name} uri={profile.data.avatarUrl} size={52} />
          <View style={{ flex: 1 }}>
            <AppText variant="heading">{profile.data.name}</AppText>
            <AppText variant="caption" muted>
              {profile.data.batch?.name ?? 'No batch'}
            </AppText>
          </View>
        </View>
      ) : null}

      {q.isPending ? (
        <LoadingView />
      ) : q.isError ? (
        <ErrorView error={q.error} onRetry={() => void q.refetch()} />
      ) : (
        <>
          <View style={[styles.row, { gap: spacing.sm }]}>
            <View style={{ flex: 1 }}>
              <StatTile
                icon="alert-circle-outline"
                label="Due"
                value={formatMoney(q.data.summary.due)}
                tone={q.data.summary.due ? colors.warning : colors.success}
              />
            </View>
            <View style={{ flex: 1 }}>
              <StatTile
                icon="checkmark-circle-outline"
                label="Paid"
                value={formatMoney(q.data.summary.paid)}
                tone={colors.success}
              />
            </View>
          </View>

          <Button title="Add Fee" icon="add" size="lg" onPress={() => openForm()} />

          {q.data.items.length ? (
            <View style={{ gap: spacing.sm }}>
              {q.data.items.map((fee) => {
                const period = feePeriod(fee);
                const paid = fee.status === 'PAID';
                return (
                  <Card key={fee.id} style={{ gap: spacing.sm }}>
                    <View style={[styles.row, { gap: spacing.md }]}>
                      <View style={{ flex: 1, gap: 3 }}>
                        <AppText variant="label">{fee.title}</AppText>
                        <AppText variant="caption">
                          {period ? `For ${period}` : 'No period set'}
                        </AppText>
                        <AppText variant="caption" muted>
                          {paid && fee.paidAt
                            ? `Paid on ${formatDate(fee.paidAt)}${fee.reference ? ` · ${fee.reference}` : ''}`
                            : `Due ${formatDate(fee.dueDate)}`}
                        </AppText>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 6 }}>
                        <AppText variant="heading">{formatMoney(fee.amount, fee.currency)}</AppText>
                        <Chip label={fee.status} tone={FEE_TONE[fee.status]} />
                      </View>
                    </View>
                    <View style={[styles.row, { gap: spacing.sm }]}>
                      <View style={{ flex: 1.3 }}>
                        <Button
                          title={paid ? 'Mark unpaid' : 'Mark paid'}
                          icon={paid ? 'close-circle-outline' : 'checkmark-circle-outline'}
                          variant={paid ? 'outline' : 'primary'}
                          loading={setStatus.isPending && setStatus.variables?.id === fee.id}
                          onPress={() => togglePaid(fee)}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Button
                          title="Edit"
                          icon="create-outline"
                          variant="outline"
                          onPress={() => openForm(fee)}
                        />
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Delete ${fee.title}`}
                        hitSlop={6}
                        style={[styles.trash, { borderColor: colors.dangerSoft }]}
                        onPress={() =>
                          confirm(`Delete ${fee.title}?`, 'This fee record will be removed.', () =>
                            remove.mutate(fee.id, {
                              onError: (e) => Alert.alert('Delete failed', e.message),
                            }),
                          )
                        }
                      >
                        <Ionicons name="trash-outline" size={20} color={colors.danger} />
                      </Pressable>
                    </View>
                  </Card>
                );
              })}
            </View>
          ) : (
            <EmptyState
              icon="wallet-outline"
              title="No fees yet"
              message="Add the first fee for this student."
            />
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  trash: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
