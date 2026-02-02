import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
// removed expo-font usage because the referenced font file may be missing in assets
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { useUpdateChecker } from '@/hooks/useUpdateChecker';
import { gamingAPI } from '@/utils/gamingApi';
import { trophyManager } from '@/utils/trophyManager';
import AuthScreen from '@/screens/AuthScreen';

const AUTH_TOKEN_KEY = '@garbagefighter:auth_token';
const AUTH_USER_KEY = '@garbagefighter:user';

SplashScreen.preventAutoHideAsync();

export const unstable_settings = {
  // Start at home tab by default
  initialRouteName: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  // Skip loading a custom font here to avoid a bundling failure when the asset is missing
  const loaded = true;

  const { checking, updateInfo } = useUpdateChecker();

  useEffect(() => {
    // Vérifier si l'utilisateur est déjà connecté
    async function checkAuth() {
      try {
        const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY);
        const userJson = await AsyncStorage.getItem(AUTH_USER_KEY);
        
        if (token && userJson) {
          gamingAPI.setToken(token);
          setIsAuthenticated(true);
          
          // Initialiser le système de trophées (non-bloquant)
          try {
            await gamingAPI.ensureGameExists();
            await trophyManager.initialize();
          } catch (apiError) {
            // Si l'API n'est pas disponible, l'app continue de fonctionner
            console.warn('Gaming API unavailable, working in offline mode:', apiError);
          }
        }
      } catch (error) {
        console.error('Auth check error:', error);
        // En cas d'erreur critique, on réinitialise l'auth
        await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
        await AsyncStorage.removeItem(AUTH_USER_KEY);
      } finally {
        setAuthLoading(false);
      }
    }
    
    checkAuth();
  }, []);

  useEffect(() => {
    if (loaded && !authLoading) {
      SplashScreen.hideAsync();
    }
  }, [loaded, authLoading]);

  if (!loaded || authLoading) return null;

  // Afficher l'écran d'authentification si non connecté
  if (!isAuthenticated) {
    return (
      <AuthScreen 
        onAuthSuccess={async () => {
          setIsAuthenticated(true);
          // Initialisation non-bloquante
          try {
            await gamingAPI.ensureGameExists();
            await trophyManager.initialize();
          } catch (error) {
            console.warn('Failed to initialize gaming features:', error);
            // L'utilisateur peut quand même jouer en mode local
          }
        }} 
      />
    );
  }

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
