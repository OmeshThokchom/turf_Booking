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
    LocalNotifications: {
      smallIcon: 'ic_stat_ilsa',
      iconColor: '#2bb673',
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
    CapacitorUpdater: {
      autoUpdate: false,
      resetWhenUpdate: true,
      statsUrl: '',
    },
  },
};

export default config;
