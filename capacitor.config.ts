import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ifcdc.barbersapp',
  appName: 'IFCDC Barbers',
  webDir: 'dist/public',
  server: {
    androidScheme: 'https'
  }
};

export default config;
