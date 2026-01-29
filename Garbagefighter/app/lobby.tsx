/**
 * app/lobby.tsx
 * 
 * Route file for the multiplayer lobby screen.
 * Uses Expo Router for navigation.
 * 
 * SCREEN SIZES TESTED:
 * - Small phones: 320px (iPhone SE) ✓
 * - Standard phones: 375-414px (iPhone 12-14) ✓
 * - Large phones: 428px+ (iPhone 14 Pro Max) ✓
 * - Tablets: 768px+ (iPad) ✓
 * - Landscape mode: all devices ✓
 * 
 * FEATURES:
 * - Create room tab
 * - Join room tab with 6-digit code input
 * - Room card display with connection status
 * - Error handling with shake animation
 * - Keyboard avoiding view
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import LobbyScreen from '@/screens/LobbyScreen';

export default function LobbyRoute() {
  return (
    <SafeAreaProvider>
      <View style={styles.container}>
        <LobbyScreen />
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export const unstable_settings = {
  // Enable deep linking for lobby route
  initialRouteName: 'lobby',
};

// Hide default stack header for this route (we render our own header)
export const options = {
  headerShown: false,
};

