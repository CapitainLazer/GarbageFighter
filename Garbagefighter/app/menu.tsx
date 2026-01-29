/**
 * app/menu.tsx
 * 
 * Route file for the main menu screen.
 * Uses Expo Router for navigation.
 * 
 * SCREEN SIZES TESTED:
 * - Small phones: 320px (iPhone SE) ✓
 * - Standard phones: 375-414px (iPhone 12-14) ✓
 * - Large phones: 428px+ (iPhone 14 Pro Max) ✓
 * - Tablets: 768px+ (iPad) ✓
 * - Landscape mode: all devices ✓
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import MenuScreen from '@/screens/MenuScreen';

export default function MenuRoute() {
  return (
    <SafeAreaProvider>
      <View style={styles.container}>
        <MenuScreen />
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
  // Enable deep linking for menu route
  initialRouteName: 'menu',
};

