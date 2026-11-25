import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Alert, View } from 'react-native';

import { AppText, Button, TextField } from '@/components/ui';
import { useAppTheme } from '@/theme';

import { useAddHoliday, useHolidays, useRemoveHoliday } from './attendance.api';

/**
 * Mentor control on the attendance screen: mark the selected day as a holiday
 * (it then shows on every student's calendar) or remove it again.
 */
export function HolidayToggle({ date }: { date: string }) {
  const { colors, spacing, radius } = useAppTheme();
  const holidays = useHolidays(date, date);
  const add = useAddHoliday();
  const remove = useRemoveHoliday();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('Makerspace closed');
  const holiday = holidays.data?.[0];

  if (holiday) {
    return (
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          padding: spacing.md,
          borderRadius: radius.md,
          backgroundColor: colors.primarySoft,
        }}
      >
        <Ionicons name="sunny" size={20} color={colors.primary} />
        <AppText variant="label" style={{ flex: 1 }}>
          Holiday · {holiday.name}
        </AppText>
        <Button
          title="Remove"
          variant="ghost"
          loading={remove.isPending}
          onPress={() => remove.mutate(holiday.id)}
        />
      </View>
    );
  }

  if (!editing) {
    return (
      <Button
        title="Mark as holiday"
        icon="sunny-outline"
        variant="ghost"
        onPress={() => setEditing(true)}
      />
    );
  }

  return (
    <View style={{ gap: spacing.sm }}>
      <TextField label="Holiday name" value={name} onChangeText={setName} autoFocus />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Button
          title="Cancel"
          variant="outline"
          onPress={() => setEditing(false)}
          style={{ flex: 1 }}
        />
        <Button
          title="Save holiday"
          icon="sunny"
          loading={add.isPending}
          disabled={name.trim().length < 2}
          style={{ flex: 1 }}
          onPress={() =>
            add.mutate(
              { date, name: name.trim() },
              {
                onSuccess: () => setEditing(false),
                onError: (e) => Alert.alert('Save failed', e.message),
              },
            )
          }
        />
      </View>
    </View>
  );
}
