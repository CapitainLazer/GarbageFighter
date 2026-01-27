import { BlurView } from 'expo-blur';
import { StyleSheet, Platform } from 'react-native';

export default function TabBarBackground() {
  return (
    <BlurView
      // System chrome material automatically adapts to the system's theme
      // and matches the native tab bar appearance on iOS.
      tint="systemChromeMaterial"
      intensity={80}
      style={StyleSheet.absoluteFill}
    />
  );
}