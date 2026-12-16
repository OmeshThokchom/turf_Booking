import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ilsa.turfadmin',
  appName: 'ILSA Turf Admin',
  webDir: 'dist',
  android: {
    backgroundColor: '#07100c',
    allowMixedContent: false,
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#07100c',
    },
  },
};

export default config;
