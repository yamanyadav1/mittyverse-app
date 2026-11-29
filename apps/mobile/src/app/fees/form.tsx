import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  ChoiceChip,
  LoadingView,
  Screen,
  ScreenHeader,
  SegmentedControl,
  TextField,
} from '@/components/ui';
import { useSaveFee, useStudentFees } from '@/features/fees/fees.api';
import { useAppTheme } from '@/theme';
import type { Fee } from '@/types/models';
import { toIsoDate } from '@/utils/format';
import { dmyToIso, isoToDmy, maskDate } from '@/utils/maskInput';

const QUICK_TITLES = ['Monthly Fee', 'Term Fee', 'Admission Fee', 'Kit Fee', 'Workshop Fee'];

type PaidStatus = 'PENDING' | 'PAID';

/** Date box with the "/" added while typing and a number keypad. */
function DateField({
  label,
  value,
  onChange,
  error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  return (
    <TextField
      label={label}
      icon="calendar-outline"
      placeholder="DD/MM/YYYY"
      keyboardType="number-pad"
      inputMode="numeric"
      maxLength={10}
      value={value}
      onChangeText={(t) => onChange(maskDate(t, value))}
      error={error}
    />
  );
}

function FeeForm({ studentId, fee }: { studentId: string; fee?: Fee }) {
  const { spacing } = useAppTheme();
  const save = useSaveFee();
  const [title, setTitle] = useState(fee?.title ?? 'Monthly Fee');
  const [amount, setAmount] = useState(fee ? String(fee.amount / 100) : '');
  const [from, setFrom] = useState(isoToDmy(fee?.periodStart));
  const [to, setTo] = useState(isoToDmy(fee?.periodEnd));
  const [due, setDue] = useState(isoToDmy(fee?.dueDate ?? toIsoDate(new Date())));
  const [status, setStatus] = useState<PaidStatus>(fee?.status === 'PAID' ? 'PAID' : 'PENDING');
  const [reference, setReference] = useState(fee?.reference ?? '');

  const rupees = Number(amount);
  const fromIso = from ? dmyToIso(from) : null;
  const toIso = to ? dmyToIso(to) : null;
  const dueIso = dmyToIso(due);
  const badDate = 'Enter a real date as DD/MM/YYYY';
  const errors = {
    amount: amount && !(rupees > 0) ? 'Enter the amount in rupees' : undefined,
    from: from && !fromIso ? badDate : undefined,
    to:
      to && !toIso
        ? badDate
        : fromIso && toIso && toIso < fromIso
          ? 'The period must end after it starts'
          : undefined,
    due: due && !dueIso ? badDate : undefined,
  };
  const canSave =
    title.trim().length >= 2 && rupees > 0 && !!dueIso && !Object.values(errors).some(Boolean);

  const submit = () =>
    save.mutate(
      {
        id: fee?.id,
        studentId,
        input: {
          title: title.trim(),
          amount: Math.round(rupees * 100),
          dueDate: dueIso!,
          periodStart: fromIso,
          periodEnd: toIso,
          status,
          reference: reference.trim() || null,
        },
      },
      {
        onSuccess: () => router.back(),
        onError: (e) => Alert.alert('Save failed', e.message),
      },
    );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Screen
        scroll
        style={{ gap: spacing.md }}
        edges={['top', 'left', 'right', 'bottom']}
        footer={
          <Button
            title={fee ? 'Save changes' : 'Add fee'}
            size="lg"
            disabled={!canSave}
            loading={save.isPending}
            onPress={submit}
          />
        }
      >
        <ScreenHeader back title={fee ? 'Edit Fee' : 'Add Fee'} />

        <TextField label="Fee name" value={title} onChangeText={setTitle} />
        <View style={[styles.wrap, { gap: spacing.sm }]}>
          {QUICK_TITLES.map((t) => (
            <ChoiceChip key={t} label={t} selected={title === t} onPress={() => setTitle(t)} />
          ))}
        </View>

        <TextField
          label="Amount (₹)"
          icon="cash-outline"
          placeholder="e.g. 4999"
          keyboardType="number-pad"
          inputMode="numeric"
          value={amount}
          onChangeText={(t) => setAmount(t.replace(/[^\d]/g, '').slice(0, 7))}
          error={errors.amount}
        />

        <AppText variant="label">Fee is for the period</AppText>
        <View style={[styles.row, { gap: spacing.sm }]}>
          <View style={{ flex: 1 }}>
            <DateField label="From" value={from} onChange={setFrom} error={errors.from} />
          </View>
          <View style={{ flex: 1 }}>
            <DateField label="To" value={to} onChange={setTo} error={errors.to} />
          </View>
        </View>

        <DateField label="Due date" value={due} onChange={setDue} error={errors.due} />

        <AppText variant="label">Status</AppText>
        <SegmentedControl
          options={[
            { value: 'PENDING', label: 'Not paid', icon: 'time-outline' },
            { value: 'PAID', label: 'Paid', icon: 'checkmark-circle-outline' },
          ]}
          value={status}
          onChange={setStatus}
        />
        {status === 'PAID' ? (
          <TextField
            label="Receipt / reference (optional)"
            placeholder="e.g. UPI ref or receipt number"
            value={reference}
            onChangeText={setReference}
          />
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}

/** Mentors add a fee for a student, or edit one (`feeId`). */
export default function FeeFormScreen() {
  const { studentId, feeId } = useLocalSearchParams<{ studentId: string; feeId?: string }>();
  const q = useStudentFees(studentId);
  if (feeId && q.isPending)
    return (
      <Screen>
        <LoadingView />
      </Screen>
    );
  const fee = feeId ? q.data?.items.find((f) => f.id === feeId) : undefined;
  return <FeeForm key={fee?.id ?? 'new'} studentId={studentId} fee={fee} />;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
});
