/// <reference types="node" />
import fs from 'node:fs';
import type { ConfigContext, ExpoConfig } from 'expo/config';

/** Firebase Android client config comes from an EAS file variable; never an admin private key. */
export default ({ config }: ConfigContext): ExpoConfig => {
  const services =
    process.env.GOOGLE_SERVICES_JSON ??
    (fs.existsSync('./google-services.json') ? './google-services.json' : undefined);
  if (process.env.EAS_BUILD_PLATFORM === 'android' && process.env.EAS_BUILD === 'true' && !services)
    throw new Error(
      'Set the production EAS file variable GOOGLE_SERVICES_JSON before building the notification-enabled APK.',
    );
  if (services) {
    const firebase = JSON.parse(fs.readFileSync(services, 'utf8')) as {
      client?: { client_info?: { android_client_info?: { package_name?: string } } }[];
      private_key?: string;
    };
    if (
      firebase.private_key ||
      !firebase.client?.some(
        (client) =>
          client.client_info?.android_client_info?.package_name === config.android?.package,
      )
    )
      throw new Error(
        'Use the Firebase Android google-services.json for com.mittyverse.app, not a service-account key.',
      );
  }
  return {
    ...config,
    android: { ...config.android, ...(services ? { googleServicesFile: services } : {}) },
  } as ExpoConfig;
};
