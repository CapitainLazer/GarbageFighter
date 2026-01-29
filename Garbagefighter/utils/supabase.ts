import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Load credentials from Expo config (app.json/app.config.js) or process.env
const supabaseUrl: string =
  (Constants.expoConfig && (Constants.expoConfig.extra as any)?.SUPABASE_URL) ||
  process.env.SUPABASE_URL ||
  '';
const supabaseAnonKey: string =
  (Constants.expoConfig && (Constants.expoConfig.extra as any)?.SUPABASE_ANON_KEY) ||
  process.env.SUPABASE_ANON_KEY ||
  '';

if (!supabaseUrl || !supabaseAnonKey) {
  // Do not throw here to avoid crashing the app during startup.
  // Log a clear warning so developers know to configure their env.
  // Network calls will fail later if Supabase isn't configured.
  // Use `expo start --tunnel -c` after configuring env to ensure values load.
  // eslint-disable-next-line no-console
  console.warn(
    'Supabase credentials not found. Set SUPABASE_URL and SUPABASE_ANON_KEY in app config or .env.'
  );
}

let supabaseClient: SupabaseClient | null = null;
if (supabaseUrl && supabaseAnonKey) {
  supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
  // eslint-disable-next-line no-console
  console.log('Supabase client initialized.');
} else {
  // Provide a minimal stub to avoid runtime crashes when module is imported.
  // Calls to `supabase.from(...)` will throw a helpful error.
  supabaseClient = null;
}

/**
 * Exported `supabase` object. If credentials are missing, using this object will
 * throw an error with guidance.
 */
export const supabase: any = new Proxy(
  {},
  {
    get(_, prop) {
      if (supabaseClient) {
        // @ts-ignore
        return (supabaseClient as any)[prop];
      }
      return () => {
        throw new Error(
          'Supabase is not configured. Please set SUPABASE_URL and SUPABASE_ANON_KEY in your app config or environment.'
        );
      };
    },
  }
);

  // Debug helper: log which source provided the credentials (expo.extra vs process.env)
  // Do not print the full anon key for security; only show its length.
  /* eslint-disable no-console */
  const sourcedFrom = ((): string => {
    const fromExpo = !!((Constants.expoConfig && (Constants.expoConfig.extra as any)?.SUPABASE_URL));
    const fromEnv = !!process.env.SUPABASE_URL;
    if (fromExpo && fromEnv) return 'expo.extra & process.env';
    if (fromExpo) return 'expo.extra';
    if (fromEnv) return 'process.env';
    return 'none';
  })();
  console.log(`Supabase config source: ${sourcedFrom}`);
  if (supabaseUrl) {
    console.log(`Supabase URL present, length=${supabaseUrl.length}`);
  }
  if (supabaseAnonKey) {
    console.log(`Supabase ANON key present, length=${supabaseAnonKey.length}`);
  }
  /* eslint-enable no-console */
