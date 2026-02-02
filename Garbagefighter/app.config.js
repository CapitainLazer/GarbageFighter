export default {
  expo: {
    name: "Garbage Fighter",
    slug: "garbage-fighter",
    version: "1.0.0",
    orientation: "landscape",
    extra: {
      supabaseUrl: process.env.SUPABASE_URL,
      supabaseAnonKey: process.env.SUPABASE_ANON_KEY,
      gamingApiUrl: process.env.GAMING_API_URL || 'https://gaming-api.example.com',
      gamingApiKey: process.env.GAMING_API_KEY || 'TOTO',
      eas: {
        projectId: "912ce541-9bbc-45d9-a801-f4f57d0bd66c" // Trouvable dans ton dashboard Expo
      }
    },
    updates: {
      url: "https://u.expo.dev/912ce541-9bbc-45d9-a801-f4f57d0bd66c"
    },
    runtimeVersion: {
      policy: "appVersion"
    }
    ,
    android: {
      package: "com.garbagefighter.app",
      versionCode: 1
    }
  }
};