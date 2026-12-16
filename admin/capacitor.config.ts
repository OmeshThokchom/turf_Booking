import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ilsa.turfadmin',
  appName: 'ILSA Turf Admin',
  webDir: 'dist',
  android: {
    backgroundColor: '#141415',
    allowMixedContent: false,
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#141415',
    },
  },
};

export default config;
