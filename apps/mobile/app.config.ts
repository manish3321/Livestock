import { existsSync } from 'fs';
import type { ConfigContext, ExpoConfig } from 'expo/config';

// EAS provides the file via the GOOGLE_SERVICES_JSON file env var; locally it sits next to this config.
const googleServicesFile =
  process.env.GOOGLE_SERVICES_JSON ??
  (existsSync('./google-services.json') ? './google-services.json' : undefined);

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Evoqed Farm Management',
  slug: 'farm-shed',
  owner: 'evoqed',
  version: '0.2.5',
  orientation: 'portrait',
  icon: './assets/icon.png',
  splash: {
    image: './assets/splash-icon.png',
    resizeMode: 'contain',
    backgroundColor: '#1B4332',
  },
  scheme: 'farmshed',
  userInterfaceStyle: 'light',
  newArchEnabled: true,
  platforms: ['ios', 'android'],
  ios: {
    bundleIdentifier: 'np.evoqed.farm.shed',
    supportsTablet: false,
    infoPlist: {
      NSCameraUsageDescription: 'The camera reads ear-tag QR codes in the shed.',
      UIBackgroundModes: ['remote-notification'],
    },
  },
  android: {
    package: 'np.evoqed.farm.shed',
    // versionCode is managed remotely by EAS (eas.json appVersionSource + production autoIncrement).
    ...(googleServicesFile ? { googleServicesFile } : {}),
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#1B4332',
    },
    permissions: ['CAMERA', 'VIBRATE', 'POST_NOTIFICATIONS', 'RECEIVE_BOOT_COMPLETED'],
    // Dev API is http:// on LAN / 10.0.2.2 — required outside Expo Go.
    usesCleartextTraffic: true,
  },
  plugins: [
    [
      'expo-build-properties',
      {
        android: {
          // Google Play requires target API 36+ for new releases (Nov 2026).
          compileSdkVersion: 36,
          targetSdkVersion: 36,
          buildToolsVersion: '36.0.0',
          // R8 minify/obfuscation — Play flags DEX optimization below 25%.
          enableMinifyInReleaseBuilds: true,
          enableShrinkResourcesInReleaseBuilds: true,
          extraProguardRules: [
            '-keep class com.facebook.react.** { *; }',
            '-keep class com.facebook.hermes.** { *; }',
            '-keep class com.facebook.jni.** { *; }',
            '-keep class expo.modules.** { *; }',
            '-dontwarn com.facebook.react.**',
            '-dontwarn com.facebook.hermes.**',
          ].join('\n'),
        },
      },
    ],
    [
      'expo-camera',
      {
        cameraPermission: 'The camera reads ear-tag QR codes in the shed.',
      },
    ],

    [
      'expo-image-picker',
      {
        photosPermission: 'Allow access to photos for animal and receipt images.',
      },
    ],
    [
      'expo-notifications',
      {
        icon: './assets/notification-icon.png',
        color: '#1B4332',
        sounds: [],
      },
    ],
    'expo-asset',
    'expo-secure-store',
    'expo-sqlite',
    'expo-font',
  ],
  extra: {
    apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'https://evoqedlivestockfarm.vercel.app',
    eas: {
      projectId: process.env.EAS_PROJECT_ID ?? '572fb3bd-6f2d-450d-a637-3330f89f9d11',
    },
  },
  notification: {
    color: '#1B4332',
  },
});
