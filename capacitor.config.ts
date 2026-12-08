import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.lmsinovasia',
  appName: 'Course Inovasia',
  webDir: 'out',
  server: {
    url: 'https://course-inovasia-seven.vercel.app',
    cleartext: true,
  },
};

export default config;
