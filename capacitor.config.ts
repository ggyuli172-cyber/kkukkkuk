import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.kkukkkuk.app',
  appName: '꾹꾹',
  webDir: 'dist',
  android: { backgroundColor: '#E5FF3A' },
  plugins: {
    LocalNotifications: { iconColor: '#131313' },
  },
};

export default config;
