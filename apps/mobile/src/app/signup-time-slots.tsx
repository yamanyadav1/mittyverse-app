import { useState } from 'react';
import { KeyboardAvoidingView, View } from 'react-native';

import { AppText, Button, ErrorView, LoadingView, Screen, ScreenHeader } from '@/components/ui';
import { TimeField, to24Hour, type ClockTime } from '@/features/lessons/TimeField';
import { TIME_SLOTS, type Slot, type TimeRange } from '@/features/onboarding/onboarding.data';
import {
  useSaveSignupTimeSlot,
  useSignupTimeSlots,
} from '@/features/onboarding/signupTimeSlots.api';
import { surfaceCard, useAppTheme } from '@/theme';

function toClockTime(time: string): ClockTime {
  const hour = Number(time.slice(0, 2));
  return { text: `${hour % 12 || 12}:${time.slice(3)}`, period: hour < 12 ? 'AM' : 'PM' };
}

function toStoredTime(time: ClockTime) {
  const parsed = to24Hour(time);
  if (!parsed) return null;
  const two = (n: number) => String(n).padStart(2, '0');
  return `${two(parsed.hours)}:${two(parsed.minutes)}`;
}

function SlotEditor({ code, label, range }: { code: Slot; label: string; range: TimeRange }) {
  const { colors, radius, spacing } = useAppTheme();
  const save = useSaveSignupTimeSlot(code);
  const [draft, setDraft] = useState<{ start: ClockTime; end: ClockTime }>();
  const current = draft ?? { start: toClockTime(range.startTime), end: toClockTime(range.endTime) };
  const startTime = toStoredTime(current.start);
  const endTime = toStoredTime(current.end);
  const inOrder = !!startTime && !!endTime && startTime < endTime;
  const changed = startTime !== range.startTime || endTime !== range.endTime;
  const endError = !endTime
    ? 'Enter a valid end time'
    : startTime && !inOrder
      ? 'End time must be after the start time'
      : undefined;

  const onSave = () => {
    if (!startTime || !endTime || !inOrder) return;
    save.mutate(
      { startTime, endTime },
      {
        onSuccess: () => setDraft((latest) => (latest === draft ? undefined : latest)),
      },
    );
  };

  return (
    <View style={{ ...surfaceCard, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm }}>
      <AppText variant="heading">{label}</AppText>
      <TimeField
        label="Start time"
        value={current.start}
        onChange={(start) => setDraft({ ...current, start })}
        error={draft && !startTime ? 'Enter a valid start time' : undefined}
      />
      <TimeField
        label="End time"
        value={current.end}
        onChange={(end) => setDraft({ ...current, end })}
        error={draft ? endError : undefined}
      />
      {save.error ? <AppText color={colors.danger}>{save.error.message}</AppText> : null}
      {save.isSuccess && !draft ? (
        <AppText variant="caption" color={colors.success} accessibilityLiveRegion="polite">
          Saved
        </AppText>
      ) : null}
      <Button
        title={`Save ${label}`}
        disabled={!changed || !inOrder}
        loading={save.isPending}
        onPress={onSave}
        style={{ alignSelf: 'flex-start', marginTop: spacing.xs }}
      />
    </View>
  );
}

export default function SignupTimeSlotsScreen() {
  const { spacing } = useAppTheme();
  const slots = useSignupTimeSlots();
  const ranges = slots.data;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Screen
        scroll
        edges={['top', 'bottom', 'left', 'right']}
        style={{ gap: spacing.md, maxWidth: 560 }}
      >
        <ScreenHeader
          back
          title="Preferred Time Slots"
          subtitle="Edit the times shown during student signup. All times are in IST."
        />
        {slots.isPending ? <LoadingView /> : null}
        {slots.isError ? (
          <ErrorView error={slots.error} onRetry={() => void slots.refetch()} />
        ) : null}
        {ranges
          ? TIME_SLOTS.map(({ value, label }) =>
              value === 'WEEKEND' ? null : (
                <SlotEditor key={value} code={value} label={label} range={ranges[value]} />
              ),
            )
          : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}
