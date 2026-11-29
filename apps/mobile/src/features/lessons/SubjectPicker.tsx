import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, ChoiceChip, TextField } from '@/components/ui';
import { useAppTheme } from '@/theme';

import { SUBJECTS, SUBJECT_GROUPS, subjectById } from './subjects';

interface SubjectPickerProps {
  /** A catalogue id, the mentor's own words, or undefined when not chosen yet. */
  value?: string;
  onChange: (value: string | undefined) => void;
}

/** "What class was this?": Mittyverse programs, levels and add-ons, or type your own. */
export function SubjectPicker({ value, onChange }: SubjectPickerProps) {
  const { spacing } = useAppTheme();
  const isCustomValue = !!value && !subjectById(value);
  const [custom, setCustom] = useState(isCustomValue);

  const pick = (id: string) => {
    setCustom(false);
    onChange(value === id ? undefined : id);
  };

  return (
    <View style={{ gap: spacing.md }}>
      <View style={{ gap: 2 }}>
        <AppText variant="label">Class type</AppText>
        <AppText variant="caption" muted>
          Pick what this class was. The class photo follows it.
        </AppText>
      </View>

      {SUBJECT_GROUPS.map((group) => (
        <View key={group} style={{ gap: spacing.sm }}>
          <AppText variant="overline" muted>
            {group}
          </AppText>
          <View style={[styles.wrap, { gap: spacing.sm }]}>
            {SUBJECTS.filter((s) => s.group === group).map((s) => (
              <ChoiceChip
                key={s.id}
                label={s.label}
                selected={!custom && value === s.id}
                onPress={() => pick(s.id)}
              />
            ))}
          </View>
        </View>
      ))}

      <View style={[styles.wrap, { gap: spacing.sm }]}>
        <ChoiceChip
          label="Something else"
          icon="create-outline"
          selected={custom}
          onPress={() => {
            setCustom(true);
            onChange(isCustomValue ? value : undefined);
          }}
        />
      </View>
      {custom ? (
        <TextField
          label="Type the class type"
          placeholder="e.g. Space Science, Solar Car"
          maxLength={60}
          autoFocus
          value={isCustomValue ? value : ''}
          onChangeText={(t) => onChange(t.trim() ? t : undefined)}
          hint="The photo is picked from the words you type, the title and the topics."
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
});
