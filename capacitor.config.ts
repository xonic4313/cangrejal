import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.cangrejal.santuario',
  appName: 'Cangrejal',
  webDir: 'dist',
  backgroundColor: '#0F2D33',
  android: {
    // Allow the WebView to run in immersive fullscreen.
    backgroundColor: '#0F2D33',
  },
  plugins: {
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#0F2D33',
    },
  },
};

export default config;
