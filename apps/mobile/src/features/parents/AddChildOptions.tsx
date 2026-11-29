import { useState } from 'react';
import { View } from 'react-native';

import { AppText, SegmentedControl } from '@/components/ui';
import { ADULT_AGE } from '@/features/auth';
import { useAppTheme } from '@/theme';

import { CreateChildForm } from './CreateChildForm';
import { LinkChildForm } from './LinkChildForm';

type Mode = 'create' | 'code';

/**
 * How a parent adds a child: under 18 the parent creates the profile;
 * 18 or older the student has their own account and shares a code.
 */
export function AddChildOptions({
  onCreated,
  onLinked,
}: {
  onCreated?: (child: { name: string; email: string }) => void;
  onLinked?: (name: string) => void;
}) {
  const { spacing } = useAppTheme();
  const [mode, setMode] = useState<Mode>('create');
  return (
    <View style={{ gap: spacing.lg }}>
      <SegmentedControl
        options={[
          { value: 'create', label: `Under ${ADULT_AGE}` },
          { value: 'code', label: `${ADULT_AGE} or older` },
        ]}
        value={mode}
        onChange={setMode}
      />
      <AppText muted>
        {mode === 'create'
          ? 'Create your child’s profile. You set up their login, and they can use the app with it.'
          : 'Your child already has their own Mittyverse account. Enter the code from their app.'}
      </AppText>
      {mode === 'create' ? (
        <CreateChildForm onCreated={onCreated} />
      ) : (
        <LinkChildForm onLinked={onLinked} />
      )}
    </View>
  );
}
