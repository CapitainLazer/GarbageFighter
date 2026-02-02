import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
// removed expo-font usage because the referenced font file may be missing in assets
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { useUpdateChecker } from '@/hooks/useUpdateChecker'; // ← AJOUTER

SplashScreen.preventAutoHideAsync();

export const unstable_settings = {
  // Start at home tab by default
  initialRouteName: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  // Skip loading a custom font here to avoid a bundling failure when the asset is missing
  const loaded = true;

  // ← AJOUTER
  const { checking, updateInfo } = useUpdateChecker();

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) return null;

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen 
          name="lobby" 
          options={{ 
            headerShown: false,
            presentation: 'card',
            animation: 'slide_from_right'
          }} 
        />
        <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
        <Stack.Screen name="+not-found" options={{ headerShown: false }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
