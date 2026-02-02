// Vérification des variables d'environnement critiques
if (!process.env.GAMING_API_KEY) {
  console.warn('⚠️  GAMING_API_KEY not set - Gaming API features will not work');
}

export default {
  expo: {
    name: "Garbage Fighter",
    slug: "garbage-fighter",
    version: "1.0.0",
    orientation: "landscape",
    extra: {
      supabaseUrl: process.env.SUPABASE_URL,
      supabaseAnonKey: process.env.SUPABASE_ANON_KEY,
      gamingApiUrl: process.env.GAMING_API_URL || 'https://mobile-hackathon.aubin-riout.fr',
      gamingApiKey: process.env.GAMING_API_KEY || '',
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