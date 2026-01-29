import 'dotenv/config';

export default {
  expo: {
    name: "Garbage Fighter",
    slug: "garbage-fighter",
    version: "1.0.0",
    orientation: "landscape",
    userInterfaceStyle: "light",
    icon: "./assets/images/icon.png",
    scheme: "garbagefighter",
    platforms: ["ios", "android", "web"],
    splash: {
      image: "./assets/images/splash-icon.png",
      resizeMode: "contain",
      backgroundColor: "#0F0F1E"
    },
    assetBundlePatterns: ["**/*"],
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.garbagefighter.app"
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/images/adaptive-icon.png",
        backgroundColor: "#0F0F1E"
      },
      package: "com.garbagefighter.app",
      versionCode: 1,
      permissions: ["VIBRATE"]
    },
    web: {
      bundler: "metro",
      output: "static",
      favicon: "./assets/images/favicon.png"
    },
    plugins: ["expo-router"],
    updates: {
      enabled: false
    },
    extra: {
      router: {
        origin: false
      },
      eas: {
        projectId: "912ce541-9bbc-45d9-a801-f4f57d0bd66c"
      },
      supabaseUrl: process.env.SUPABASE_URL || "https://placeholder.supabase.co",
      supabaseAnonKey: process.env.SUPABASE_ANON_KEY || "placeholder-key",
    }
  }
};