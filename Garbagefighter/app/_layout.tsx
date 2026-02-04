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
import UpdateModal from '@/components/UpdateModal';

const AUTH_TOKEN_KEY = '@garbagefighter:auth_token';
const AUTH_USER_KEY = '@garbagefighter:user';

SplashScreen.preventAutoHideAsync();

export const unstable_settings = {
  // Start at home tab by default
  initialRouteName: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [appReady, setAppReady] = useState(false);
  // Skip loading a custom font here to avoid a bundling failure when the asset is missing
  const loaded = true;

  const { checking, updateInfo, dismissModal, downloadAndApplyUpdate } = useUpdateChecker();

  useEffect(() => {
    // Mode OFFLINE-FIRST : Vérifier l'auth en arrière-plan (non-bloquant)
    async function initializeApp() {
      try {
        const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY);
        const userJson = await AsyncStorage.getItem(AUTH_USER_KEY);
        
        if (token && userJson) {
          // Connexion détectée : essayer de se connecter à l'API (non-bloquant)
          gamingAPI.setToken(token);
          
          // Restaurer l'utilisateur depuis le stockage local
          try {
            const user = JSON.parse(userJson);
            gamingAPI.setCurrentUser(user);
            console.log('✅ User session restored:', user.username);
          } catch (parseError) {
            console.warn('⚠️ Failed to parse user data:', parseError);
          }
          
          // Initialiser en arrière-plan sans bloquer l'app
          setTimeout(async () => {
            try {
              await gamingAPI.ensureGameExists();
              await trophyManager.initialize();
              console.log('✅ Gaming API connected - online features enabled');
            } catch (apiError) {
              console.warn('⚠️ Gaming API unavailable - working in offline mode');
            }
          }, 100);
        } else {
          console.log('ℹ️ No account - playing in offline mode');
        }
      } catch (error) {
        console.error('App initialization error:', error);
        // L'app continue quand même
      } finally {
        setAppReady(true);
      }
    }
    
    initializeApp();
  }, []);

  useEffect(() => {
    if (loaded && appReady) {
      SplashScreen.hideAsync();
    }
  }, [loaded, appReady]);

  if (!loaded || !appReady) return null;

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
      
      {/* Update Modal */}
      <UpdateModal
        visible={updateInfo.showModal}
        isDownloading={updateInfo.isDownloading}
        onUpdate={downloadAndApplyUpdate}
        onDismiss={dismissModal}
      />
    </ThemeProvider>
  );
}
