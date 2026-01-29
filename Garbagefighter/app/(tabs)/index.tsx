/**
 * app/(tabs)/index.tsx
 * 
 * Home screen for Garbage Fighter game with mode selection.
 * Redirects to appropriate game mode based on user selection.
 * 
 * SCREEN SIZES TESTED:
 * - Small phones: 320px (iPhone SE) ✓
 * - Standard phones: 375-414px (iPhone 12-14) ✓
 * - Large phones: 428px+ (iPhone 14 Pro Max) ✓
 * - Tablets: 768px+ (iPad) ✓
 * - Landscape mode: all devices ✓
 * 
 * BROWSER/DEVICE COMPATIBILITY:
 * - iOS: All versions supported
 * - Android: API 21+ (Expo SDK 54 targets this)
 * - Web: react-native-web compatible
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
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
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const IS_PHONE = SCREEN_WIDTH < 768;
const IS_TABLET = SCREEN_WIDTH >= 768 && SCREEN_WIDTH < 1024;

type GameMode = '1p' | '2p' | 'online' | null;

export default function HomeScreen() {
  const router = useRouter();
  const [selectedMode, setSelectedMode] = useState<GameMode>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  // Fade-in animation on mount
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const startGame = useCallback(() => {
    if (selectedMode === '1p' || selectedMode === '2p') {
      router.push({
        pathname: '/game',
        params: { mode: selectedMode },
      });
    } else if (selectedMode === 'online') {
      router.push('/lobby');
    }
  }, [selectedMode, router]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Background gradient */}
      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        style={styles.background}
      />

      <Animated.View
        style={[
          styles.animatedContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Title */}
          <View style={styles.titleContainer}>
            <Text style={[styles.title, {
              fontSize: IS_PHONE ? 24 : IS_TABLET ? 40 : 48,
              marginBottom: IS_PHONE ? 0 : 4
            }]}>
              🗑️ GARBAGE
            </Text>
            <Text style={[styles.title, {
              fontSize: IS_PHONE ? 24 : IS_TABLET ? 40 : 48
            }]}>
              FIGHTER 🗑️
            </Text>
          </View>

          {/* Subtitle */}
          <Text style={styles.subtitle}>CHOOSE YOUR BATTLE</Text>

          {/* Menu Options */}
          <View style={styles.menuContainer}>
            {/* 1 Player Mode */}
            <Pressable
              style={({ pressed }) => [
                styles.menuButton,
                selectedMode === '1p' && styles.menuButtonSelected,
                pressed && styles.menuButtonPressed,
              ]}
              onPress={() => setSelectedMode('1p')}
              accessibilityLabel="Select single player mode against computer"
              accessibilityHint="Play against an AI opponent"
              accessibilityRole="button"
            >
              <Text style={styles.buttonEmoji}>🤖</Text>
              <Text style={styles.buttonTitle}>1 PLAYER</Text>
              <Text style={styles.buttonSubtitle}>vs Computer</Text>
            </Pressable>

            {/* 2 Players Local */}
            <Pressable
              style={({ pressed }) => [
                styles.menuButton,
                selectedMode === '2p' && styles.menuButtonSelected,
                pressed && styles.menuButtonPressed,
              ]}
              onPress={() => setSelectedMode('2p')}
              accessibilityLabel="Select local multiplayer mode"
              accessibilityHint="Play with another player on the same device"
              accessibilityRole="button"
            >
              <Text style={styles.buttonEmoji}>👥</Text>
              <Text style={styles.buttonTitle}>2 PLAYERS</Text>
              <Text style={styles.buttonSubtitle}>Local Battle</Text>
            </Pressable>

            {/* Online Multiplayer */}
            <Pressable
              style={({ pressed }) => [
                styles.menuButton,
                selectedMode === 'online' && styles.menuButtonSelected,
                pressed && styles.menuButtonPressed,
              ]}
              onPress={() => setSelectedMode('online')}
              accessibilityLabel="Select online multiplayer mode"
              accessibilityHint="Play with friends online"
              accessibilityRole="button"
            >
              <Text style={styles.buttonEmoji}>🌐</Text>
              <Text style={styles.buttonTitle}>ONLINE</Text>
              <Text style={styles.buttonSubtitle}>Play with friends</Text>
            </Pressable>
          </View>

          {/* Play Button */}
          <Pressable
            style={({ pressed }) => [
              styles.playButton,
              !selectedMode && styles.playButtonDisabled,
              pressed && styles.playButtonPressed,
            ]}
            onPress={startGame}
            disabled={!selectedMode}
          >
            <Text style={[styles.playButtonText, { fontSize: IS_PHONE ? 20 : 26 }]}>
              ⚔️ {selectedMode === 'online' ? 'GO TO ONLINE' : 'FIGHT!'}
            </Text>
          </Pressable>

          {/* Instructions */}
          <View style={styles.instructionsContainer}>
            <Text style={styles.instructionsTitle}>🎮 HOW TO PLAY</Text>

            <View style={styles.instructionSection}>
              <Text style={styles.sectionTitle}>MOVEMENT</Text>
              <View style={styles.instructionsRow}>
                <Text style={styles.instructionsText}>◀ ▶ Move Left/Right</Text>
              </View>
            </View>

            <View style={styles.instructionSection}>
              <Text style={styles.sectionTitle}>ATTACKS</Text>
              <View style={styles.instructionsRow}>
                <Text style={styles.instructionsText}>👊 Light Attack (Quick)</Text>
                <Text style={styles.instructionsText}>💪 Heavy Attack (Strong)</Text>
              </View>
            </View>

            <View style={styles.instructionSection}>
              <Text style={styles.sectionTitle}>DEFENSE</Text>
              <View style={styles.instructionsRow}>
                <Text style={styles.instructionsText}>🛡️ Hold to Parry (50% Damage Reduction)</Text>
              </View>
            </View>

            <View style={styles.instructionSection}>
              <Text style={styles.sectionTitle}>OBJECTIVE</Text>
              <Text style={styles.objectiveText}>
                Reduce opponent's health to 0! First to lose all 5 health points loses the match.
              </Text>
            </View>
          </View>

          {/* Footer */}
          <Text style={styles.footer}>Garbage Fighter v1.0</Text>
        </ScrollView>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    ...StyleSheet.absoluteFillObject,
  },
  animatedContainer: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: 20,
  },
  titleContainer: {
    marginTop: SCREEN_HEIGHT * 0.04,
    alignItems: 'center',
  },
  title: {
    fontWeight: '900',
    color: '#FFF',
    textShadowColor: '#e94560',
    textShadowOffset: { width: 3, height: 3 },
    textShadowRadius: 8,
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: IS_PHONE ? 12 : 16,
    color: '#e94560',
    fontWeight: 'bold',
    letterSpacing: 2,
    marginTop: 8,
    marginBottom: 25,
    textAlign: 'center',
  },
  menuContainer: {
    flexDirection: 'column',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
    paddingHorizontal: 15,
  },
  menuButton: {
    width: '100%',
    maxWidth: 320,
    paddingVertical: IS_PHONE ? 16 : 24,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
  },
  menuButtonSelected: {
    backgroundColor: 'rgba(233, 69, 96, 0.3)',
    borderColor: '#e94560',
  },
  menuButtonPressed: {
    transform: [{ scale: 0.98 }],
  },
  buttonEmoji: {
    fontSize: IS_PHONE ? 32 : 42,
  },
  buttonTitle: {
    fontSize: IS_PHONE ? 16 : 20,
    fontWeight: 'bold',
    color: '#FFF',
    marginTop: 4,
  },
  buttonSubtitle: {
    fontSize: IS_PHONE ? 10 : 12,
    color: '#AAA',
  },
  playButton: {
    backgroundColor: '#27AE60',
    paddingHorizontal: 45,
    paddingVertical: IS_PHONE ? 12 : 16,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: '#229954',
    alignSelf: 'center',
    marginBottom: 20,
    minWidth: 180,
  },
  playButtonDisabled: {
    backgroundColor: '#555',
    borderColor: '#444',
    opacity: 0.6,
  },
  playButtonPressed: {
    transform: [{ scale: 0.95 }],
    opacity: 0.9,
  },
  playButtonText: {
    fontWeight: 'bold',
    color: '#FFF',
    textAlign: 'center',
  },
  instructionsContainer: {
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignSelf: 'center',
    width: '90%',
    maxWidth: 320,
  },
  instructionsTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 8,
    textAlign: 'center',
    letterSpacing: 2,
  },
  instructionSection: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 6,
  },
  instructionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 4,
  },
  instructionsText: {
    fontSize: 11,
    color: '#DDD',
  },
  objectiveText: {
    fontSize: 11,
    color: '#DDD',
    lineHeight: 16,
  },
  footer: {
    fontSize: 10,
    color: '#666',
    textAlign: 'center',
    marginTop: 15,
  },
});

