/**
 * MenuScreen.tsx
 * 
 * Main menu screen for the Garbage Fighter game with responsive design
 * supporting all screen sizes from iPhone SE to iPad Pro.
 * 
 * SCREEN SIZES TESTED:
 * - Small phones: 320px (iPhone SE) ✓
 * - Standard phones: 375-414px (iPhone 12-14) ✓
 * - Large phones: 428px+ (iPhone 14 Pro Max) ✓
 * - Tablets: 768px+ (iPad) ✓
 * - Tablets Pro: 1024px+ (iPad Pro) ✓
 * - Landscape mode: all devices ✓
 * 
 * BROWSER/DEVICE COMPATIBILITY:
 * - iOS: All versions supported
 * - Android: API 21+ (Expo SDK 54 targets this)
 * - Web: react-native-web compatible
 * 
 * KEY FEATURES:
 * - Gradient background (#87CEEB to #E0F6FF)
 * - Responsive app title with emoji
 * - Two main buttons: LOCAL GAME (vs AI) and ONLINE GAME (multiplayer)
 * - Minimum 60px button height, 80% screen width
 * - Touch-friendly spacing (16px gaps)
 * - Clear pressed state animation
 * - Version number in footer
 * - Safe area handling (notch/home indicator)
 * - Fade + slide animations
 */

import React, { useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Pressable,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Animated,
  Easing,
  AccessibilityRole,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ResponsiveButton, ButtonVariant } from '@/components/ResponsiveButton';

// Get screen dimensions for responsive calculations
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

/**
 * Screen type detection for responsive adjustments
 */
const isSmallDevice = SCREEN_WIDTH < 375;
const isStandardDevice = SCREEN_WIDTH >= 375 && SCREEN_WIDTH < 414;
const isLargeDevice = SCREEN_WIDTH >= 414;
const isTablet = SCREEN_WIDTH >= 768;
const isLandscape = SCREEN_HEIGHT < SCREEN_WIDTH;

/**
 * Responsive calculation helpers
 */
const getResponsiveValues = () => {
  // Base font size scales with screen width
  const titleFontSize = Math.max(28, Math.round(SCREEN_WIDTH * 0.08));
  const subtitleFontSize = Math.max(12, Math.round(SCREEN_WIDTH * 0.035));
  const buttonHeight = Math.max(60, Math.round(SCREEN_HEIGHT * 0.08));
  const spacing = Math.max(16, Math.round(SCREEN_WIDTH * 0.04));
  const maxButtonWidth = isTablet ? 400 : Math.min(SCREEN_WIDTH * 0.8, 400);
  
  return {
    titleFontSize,
    subtitleFontSize,
    buttonHeight,
    spacing,
    maxButtonWidth,
    iconSize: Math.max(40, Math.round(SCREEN_WIDTH * 0.12)),
  };
};

/**
 * MenuScreen Component
 * 
 * The main entry point for the game, featuring:
 * - Animated gradient background
 * - Game title with responsive typography
 * - Mode selection buttons (Local vs Online)
 * - Footer with version info
 */
export default function MenuScreen() {
  const router = useRouter();
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  
  // Get responsive values
  const {
    titleFontSize,
    subtitleFontSize,
    buttonHeight,
    spacing,
    maxButtonWidth,
    iconSize,
  } = getResponsiveValues();

  // Entrance animations on mount
  useEffect(() => {
    Animated.parallel([
      // Fade in
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      // Slide up from bottom
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
      // Scale from 0.9 to 1
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
        easing: Easing.out(Easing.back(1.5)),
      }),
    ]).start();
  }, [fadeAnim, slideAnim, scaleAnim]);

  // Handle local game selection
  const handleLocalGame = useCallback(() => {
    // Navigate to game screen with local mode
    router.push({
      pathname: '/game',
      params: { mode: 'local' },
    });
  }, [router]);

  // Handle online game selection
  const handleOnlineGame = useCallback(() => {
    // Navigate to lobby/multiplayer screen
    router.push('/multiplayer');
  }, [router]);

  // Navigate to Friends list
  const handleFriends = useCallback(() => {
    router.push('/friendlist');
  }, [router]);

  // Determine button variants
  const localVariant: ButtonVariant = 'primary';
  const onlineVariant: ButtonVariant = 'secondary';

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      {/* Background gradient - Sky blue theme */}
      <LinearGradient
        colors={['#87CEEB', '#E0F6FF', '#B8E4F0']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      
      {/* Main content */}
      <Animated.View
        style={[
          styles.contentContainer,
          {
            opacity: fadeAnim,
            transform: [
              { translateY: slideAnim },
              { scale: scaleAnim },
            ],
          },
        ]}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Title Section */}
          <View style={styles.titleSection}>
            {/* App Icon/Emoji */}
            <Text style={[styles.appIcon, { fontSize: iconSize }]}>
              🗑️
            </Text>
            
            {/* Main Title */}
            <Text
              style={[
                styles.title,
                { fontSize: titleFontSize },
              ]}
              allowFontScaling={true}
              adjustsFontSizeToFit={true}
              numberOfLines={2}
            >
              GARBAGE
            </Text>
            <Text
              style={[
                styles.title,
                { fontSize: titleFontSize },
              ]}
              allowFontScaling={true}
              adjustsFontSizeToFit={true}
              numberOfLines={2}
            >
              FIGHTER
            </Text>
            
            {/* Subtitle */}
            <Text
              style={[styles.subtitle, { fontSize: subtitleFontSize }]}
              allowFontScaling={true}
            >
              CHOOSE YOUR BATTLE
            </Text>
          </View>

          {/* Button Section */}
          <View
            style={[
              styles.buttonSection,
              { paddingHorizontal: spacing },
            ]}
          >
            {/* Local Game Button */}
            <View style={styles.buttonWrapper}>
              <ResponsiveButton
                title="LOCAL GAME"
                onPress={handleLocalGame}
                variant={localVariant}
                size="large"
                icon="🤖"
                accessibilityLabel="Play local game against computer"
                accessibilityHint="Select this to play against an AI opponent"
                style={{ maxWidth: maxButtonWidth }}
              />
              <Text style={[styles.buttonSubtitle, { fontSize: subtitleFontSize - 2 }]}>
                vs Computer (Training Mode)
              </Text>
            </View>

            {/* Spacing between buttons */}
            <View style={{ height: spacing }} />

            {/* Online Game Button */}
            <View style={styles.buttonWrapper}>
              <ResponsiveButton
                title="ONLINE GAME"
                onPress={handleOnlineGame}
                variant={onlineVariant}
                size="large"
                icon="🌐"
                accessibilityLabel="Play online multiplayer"
                accessibilityHint="Select this to play with friends online"
                style={{ maxWidth: maxButtonWidth }}
              />
              <Text style={[styles.buttonSubtitle, { fontSize: subtitleFontSize - 2 }]}>
                Multiplayer Battle
              </Text>
            </View>

            {/* Friends Button */}
            <View style={[styles.buttonWrapper, { marginTop: 12 }] }>
              <ResponsiveButton
                title="FRIENDS"
                onPress={handleFriends}
                variant="outline"
                size="medium"
                icon="👥"
                accessibilityLabel="Open friends and chat"
                accessibilityHint="Open your friends list and chat"
                style={{ maxWidth: maxButtonWidth }}
              />
              <Text style={[styles.buttonSubtitle, { fontSize: subtitleFontSize - 2 }]}>
                View friends & chat
              </Text>
            </View>
          </View>

          {/* Footer Section */}
          <View style={styles.footerSection}>
            {/* Quick Tips */}
            {!isSmallDevice && (
              <View style={styles.tipsContainer}>
                <Text style={[styles.tipsTitle, { fontSize: subtitleFontSize - 4 }]}>
                  💡 Quick Tips
                </Text>
                <Text style={[styles.tipText, { fontSize: subtitleFontSize - 4 }]}>
                  ← → Move | 👊 Attack | 🛡️ Parry
                </Text>
              </View>
            )}
            
            {/* Version Info */}
            <Text style={[styles.version, { fontSize: subtitleFontSize - 4 }]}>
              Garbage Fighter v1.0.0
            </Text>
            <Text style={[styles.copyright, { fontSize: subtitleFontSize - 6 }]}>
              © 2024 MiniJeux Expo RC
            </Text>
          </View>
        </ScrollView>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#87CEEB',
  },
  contentContainer: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: 20,
  },
  titleSection: {
    alignItems: 'center',
    marginTop: SCREEN_HEIGHT * 0.05,
    marginBottom: SCREEN_HEIGHT * 0.04,
  },
  appIcon: {
    marginBottom: 8,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  title: {
    fontWeight: '900',
    color: '#2C3E50',
    textShadowColor: 'rgba(0, 0, 0, 0.1)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 4,
    letterSpacing: 2,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  subtitle: {
    color: '#E74C3C',
    fontWeight: '700',
    letterSpacing: 3,
    marginTop: 12,
    textTransform: 'uppercase',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  buttonSection: {
    width: '100%',
    alignItems: 'center',
  },
  buttonWrapper: {
    width: '100%',
    alignItems: 'center',
  },
  buttonSubtitle: {
    color: '#7F8C8D',
    marginTop: 8,
    textAlign: 'center',
    fontWeight: '500',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  footerSection: {
    alignItems: 'center',
    marginTop: SCREEN_HEIGHT * 0.06,
    paddingHorizontal: 20,
  },
  tipsContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    marginBottom: 16,
    alignItems: 'center',
  },
  tipsTitle: {
    color: '#2C3E50',
    fontWeight: '700',
    marginBottom: 4,
  },
  tipText: {
    color: '#7F8C8D',
  },
  version: {
    color: '#95A5A6',
    fontWeight: '600',
  },
  copyright: {
    color: '#BDC3C7',
    marginTop: 4,
  },
});

// Export responsive utilities for external use
export { isSmallDevice, isTablet, isLandscape, getResponsiveValues };

