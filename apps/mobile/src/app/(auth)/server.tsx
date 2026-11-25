import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { AppText, Button, Chip, Screen, ScreenHeader, TextField } from '@/components/ui';
import { env } from '@/config/env';
import { serverUrl } from '@/services/storage/serverUrl';
import { useAppTheme } from '@/theme';

type Check = 'idle' | 'checking' | 'ok' | 'fail';

/** Lets testers point the app at any API (laptop on Wi-Fi, staging, production) without a rebuild. */
export default function ServerSettingsScreen() {
  const { spacing } = useAppTheme();
  const [url, setUrl] = useState('');
  const [check, setCheck] = useState<Check>('idle');

  useEffect(() => {
    void serverUrl.get().then(setUrl);
  }, []);

  const test = async () => {
    setCheck('checking');
    setCheck((await serverUrl.test(url)) ? 'ok' : 'fail');
  };

  const save = async () => {
    await serverUrl.set(url);
    router.back();
  };

  const reset = async () => {
    await serverUrl.reset();
    setUrl(env.apiUrl);
    setCheck('idle');
  };

  return (
    <Screen scroll style={{ gap: spacing.lg, maxWidth: 520 }}>
      <ScreenHeader back title="Server Settings" />
      <AppText muted>
        The address of the Mittyverse server. Only change this if your administrator asks you to,
        for example http://192.168.1.5:4000/api/v1
      </AppText>
      <TextField
        label="API URL"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        value={url}
        onChangeText={(t) => {
          setUrl(t);
          setCheck('idle');
        }}
      />
      {check === 'ok' ? <Chip tone="success" icon="checkmark-circle" label="Connected" /> : null}
      {check === 'fail' ? (
        <Chip
          tone="danger"
          icon="close-circle"
          label="Could not reach the server. Check the URL and your connection."
        />
      ) : null}
      <View style={{ gap: spacing.sm }}>
        <Button
          title="Test connection"
          variant="outline"
          icon="pulse"
          loading={check === 'checking'}
          onPress={() => void test()}
        />
        <Button
          title="Save"
          size="lg"
          disabled={!/^https?:\/\/.+/.test(url)}
          onPress={() => void save()}
        />
        <Button title={`Reset to default`} variant="ghost" onPress={() => void reset()} />
      </View>
      <AppText variant="caption" muted>
        Default: {env.apiUrl}
      </AppText>
    </Screen>
  );
}
