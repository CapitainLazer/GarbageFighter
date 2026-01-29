import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Placeholder values - replace with your actual Supabase project URL and anon key
const supabaseUrl: string = 'YOUR_SUPABASE_URL';
const supabaseAnonKey: string = 'YOUR_SUPABASE_ANON_KEY';

// Validate environment variables
if (!supabaseUrl || supabaseUrl === 'YOUR_SUPABASE_URL') {
  throw new Error('Please set your SUPABASE_URL environment variable or replace the placeholder.');
}

if (!supabaseAnonKey || supabaseAnonKey === 'YOUR_SUPABASE_ANON_KEY') {
  throw new Error('Please set your SUPABASE_ANON_KEY environment variable or replace the placeholder.');
}

// Create and configure the Supabase client
export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Optional: Add error handling for client initialization
try {
  // Client is initialized successfully
  console.log('Supabase client initialized successfully.');
} catch (error) {
  console.error('Error initializing Supabase client:', error);
  throw error;
}
