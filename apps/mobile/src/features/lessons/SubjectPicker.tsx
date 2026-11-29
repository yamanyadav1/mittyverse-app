import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, ChoiceChip, TextField } from '@/components/ui';
import { useAppTheme } from '@/theme';

import { SUBJECTS, SUBJECT_GROUPS, subjectById } from './subjects';

interface SubjectPickerProps {
  /** Catalogue ids and at most one typed-in class type. */
  value: string[];
  onChange: (value: string[]) => void;
}

/**
 * "What class was this?": pick any number of Mittyverse programs, levels, add-ons and
 * events (e.g. Robotics + Explorer Program + Workshop), and/or type your own.
 */
export function SubjectPicker({ value, onChange }: SubjectPickerProps) {
  const { spacing } = useAppTheme();
  const picked = value.filter((v) => subjectById(v));
  const typed = value.find((v) => !subjectById(v)) ?? '';
  const [custom, setCustom] = useState(!!typed);

  const emit = (ids: string[], text: string) => onChange([...ids, ...(text.trim() ? [text] : [])]);

  const toggle = (id: string) =>
    emit(picked.includes(id) ? picked.filter((p) => p !== id) : [...picked, id], typed);

  return (
    <View style={{ gap: spacing.md }}>
      <View style={{ gap: 2 }}>
        <AppText variant="label">Class type</AppText>
        <AppText variant="caption" muted>
          Pick everything that fits, e.g. a program and a level. The class photo follows it.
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
                selected={picked.includes(s.id)}
                onPress={() => toggle(s.id)}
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
            if (custom) emit(picked, '');
            setCustom((c) => !c);
          }}
        />
      </View>
      {custom ? (
        <TextField
          label="Type the class type"
          placeholder="e.g. Space Science, Solar Car"
          maxLength={60}
          autoFocus
          value={typed}
          onChangeText={(t) => emit(picked, t)}
          hint="The photo is picked from what you choose and type, the title and the topics."
        />
      ) : null}
      {picked.length ? (
        <AppText variant="caption" muted>
          {picked.length} selected
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
});
