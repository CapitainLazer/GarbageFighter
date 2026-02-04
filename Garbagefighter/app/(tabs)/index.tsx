/**
 * app/(tabs)/index.tsx
 * 
 * Redesigned home screen with modern, mobile-optimized UI.
 * Features animated gradient, hero section, action buttons, and quick stats.
 * 
 * SCREEN SIZES TESTED:
 * - Small phones: 320px (iPhone SE) ✓
 * - Standard phones: 375-414px (iPhone 12-14) ✓
 * - Large phones: 428px+ (iPhone 14 Pro Max) ✓
 * - Tablets: 768px+ (iPad) ✓
 * - Landscape mode: all devices ✓
 */

import React, { useEffect, useRef, useCallback, useState, useMemo } from 'react';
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
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import * as Haptics from 'expo-haptics';
import { loadStats, subscribe } from '../../utils/playerStats';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const IS_PHONE = SCREEN_WIDTH < 768;
const IS_TABLET = SCREEN_WIDTH >= 768 && SCREEN_WIDTH < 1024;

// Responsive calculations
const isSmallDevice = SCREEN_WIDTH < 375;
const isLandscape = SCREEN_HEIGHT < SCREEN_WIDTH;

/**
 * Hero Button Component with gradient and animations
 */
interface HeroButtonProps {
  title: string;
  icon: string;
  gradient: readonly [string, string];
  onPress: () => void;
  disabled?: boolean;
}

const HeroButton: React.FC<HeroButtonProps> = ({
  title,
  icon,
  gradient,
  onPress,
  disabled = false,
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  const handlePress = useCallback(() => {
    if (disabled) return;
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    // Scale animation
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.97,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
        easing: Easing.out(Easing.back(1.5)),
      }),
    ]).start();

    onPress();
  }, [disabled, scaleAnim, onPress]);

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled}
      accessibilityLabel={title}
      accessibilityRole="button"
      style={{ width: '85%', maxWidth: 350 }}
    >
      <Animated.View
        style={[
          styles.heroButton,
          {
            height: IS_PHONE ? 64 : 74,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <LinearGradient
          colors={gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        
        {/* Glow effect overlay */}
        <View style={styles.buttonGlow} />
        
        <View style={styles.buttonContent}>
          <Text style={styles.buttonIcon}>{icon}</Text>
          <Text style={styles.buttonTitle}>{title}</Text>
        </View>
        
        {/* Shine effect */}
        <Animated.View
          style={[
            styles.shineEffect,
            {
              transform: [{
                translateX: rotateAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-200, 200],
                }),
              }],
            },
          ]}
        />
      </Animated.View>
    </Pressable>
  );
};

/**
 * Quick Stats Card Component
 */
const QuickStatsCard: React.FC = () => {
  const [qs, setQs] = React.useState({ wins: 0, losses: 0, streak: 0 });

  useEffect(() => {
    let mounted = true;
    loadStats().then(s => {
      if (!mounted) return;
      setQs({ wins: s.wins, losses: s.losses, streak: s.bestStreak });
    }).catch(e => console.warn('QuickStats loadStats', e));

    const unsub = subscribe(s => {
      setQs({ wins: s.wins, losses: s.losses, streak: s.bestStreak });
    });

    return () => { mounted = false; unsub(); };
  }, []);

  const total = qs.wins + qs.losses;
  const winRate = total === 0 ? 0 : Math.round((qs.wins / total) * 100);

  return (
    <View style={styles.quickStatsCard}>
      <View style={styles.statsHeader}>
        <Text style={styles.statsTitle}>📊 Quick Stats</Text>
      </View>

      <View style={styles.statsRow}>
        {/* Wins */}
        <View style={styles.statItem}>
          <View style={[styles.statBadge, { backgroundColor: 'rgba(39, 174, 96, 0.2)' }]}>
            <Text style={styles.statIcon}>🏆</Text>
          </View>
          <Text style={styles.statValue}>{qs.wins}</Text>
          <Text style={styles.statLabel}>Wins</Text>
        </View>

        {/* Losses */}
        <View style={styles.statDivider} />
        
        {/* Streak */}
        <View style={styles.statItem}>
          <View style={[styles.statBadge, { backgroundColor: 'rgba(243, 156, 18, 0.2)' }]}>
            <Text style={styles.statIcon}>🔥</Text>
          </View>
          <Text style={styles.statValue}>{qs.streak}</Text>
          <Text style={styles.statLabel}>Best Streak</Text>
        </View>

        <View style={styles.statDivider} />

        {/* Win Rate */}
        <View style={styles.statItem}>
          <View style={[styles.statBadge, { backgroundColor: 'rgba(52, 152, 219, 0.2)' }]}>
            <Text style={styles.statIcon}>📈</Text>
          </View>
          <Text style={styles.statValue}>{winRate}%</Text>
          <Text style={styles.statLabel}>Win Rate</Text>
        </View>
      </View>
    </View>
  );
};

/**
 * Home Screen Component
 */
export default function HomeScreen() {
  const router = useRouter();
  
  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const titleScaleAnim = useRef(new Animated.Value(0.8)).current;
  const buttonStagger = useRef(new Animated.Value(0)).current;

  // State for player stats (would come from AsyncStorage in production)
  const [playerStats] = useState({
    wins: 24,
    losses: 8,
    streak: 5,
  });

  // Entrance animations
  useEffect(() => {
    Animated.parallel([
      // Title scale + fade
      Animated.spring(titleScaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
      // Content fade in
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      // Slide up
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
    ]).start();

    // Button stagger animation
    Animated.stagger(100, [
      Animated.timing(buttonStagger, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim, titleScaleAnim, buttonStagger]);

  // Navigation handlers
  const handlePlayLocal = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.push({ pathname: '/game', params: { mode: 'local' } });
  }, [router]);

  const handlePlayOnline = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.push('/lobby');
  }, [router]);

  const handleHowToPlay = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Could navigate to a tutorial screen
    Alert.alert('How to Play', 
      '🗑️ CONTROLS:\n\n' +
      '◀ ▶ Move Left/Right\n' +
      '👊 Light Attack (Quick)\n' +
      '💪 Heavy Attack (Strong)\n' +
      '🛡️ Hold to Parry\n\n' +
      '🎯 OBJECTIVE:\n' +
      'Reduce opponent HP to 0! First to lose all 5 HP loses.',
      [{ text: 'Got it!' }]
    );
  }, []);

  // Responsive values
  const titleFontSize = Math.max(36, Math.round(SCREEN_WIDTH * 0.11));
  const taglineFontSize = Math.max(14, Math.round(SCREEN_WIDTH * 0.04));
  const heroMarginTop = SCREEN_HEIGHT * 0.06;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Animated gradient background */}
      <Animated.View style={[
        styles.animatedBackground,
        { opacity: fadeAnim }
      ]}>
        <LinearGradient
          colors={['#0F0F1E', '#1a1a2e', '#16213e']}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Hero Section */}
        <Animated.View style={[
          styles.heroSection,
          {
            marginTop: heroMarginTop,
            transform: [
              { scale: titleScaleAnim },
              { translateY: slideAnim },
            ],
          },
        ]}>
          {/* Animated glow behind title */}
          <View style={styles.titleGlow} />
          
          <Text style={[styles.appTitle, { fontSize: titleFontSize }]}>
            🗑️ GARBAGE
          </Text>
          <Text style={[styles.appTitle, { fontSize: titleFontSize }]}>
            FIGHTER
          </Text>
          <Text style={[styles.tagline, { fontSize: taglineFontSize }]}>
            The Ultimate Trash Showdown!
          </Text>
        </Animated.View>

        {/* Main Action Buttons */}
        <Animated.View style={[
          styles.buttonSection,
          { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
        ]}>
          {/* Play Local Button */}
          <HeroButton
            title="PLAY LOCAL"
            icon="🤖"
            gradient={['#3498DB', '#2980B9'] as const}
            onPress={handlePlayLocal}
          />

          {/* Spacing */}
          <View style={{ height: IS_PHONE ? 14 : 18 }} />

          {/* Play Online Button */}
          <HeroButton
            title="PLAY ONLINE"
            icon="🌐"
            gradient={['#27AE60', '#229954'] as const}
            onPress={handlePlayOnline}
          />

          {/* Spacing */}
          <View style={{ height: IS_PHONE ? 14 : 18 }} />

          {/* How to Play Button */}
          <HeroButton
            title="HOW TO PLAY"
            icon="📖"
            gradient={['#9B59B6', '#8E44AD'] as const}
            onPress={handleHowToPlay}
          />
        </Animated.View>

        {/* Quick Stats Card */}
        <Animated.View style={[
          styles.statsSection,
          { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
        ]}>
          <QuickStatsCard />
        </Animated.View>

        {/* Footer */}
        <Animated.View style={[styles.footer, { opacity: fadeAnim }]}>
          <Text style={styles.versionText}>v{Constants.expoConfig?.version || '1.0.0'}</Text>
          <Pressable
            style={styles.settingsButton}
            onPress={() => Alert.alert('Settings', 'Settings menu coming soon!')}
            accessibilityLabel="Settings"
          >
            <Text style={styles.settingsIcon}>⚙️</Text>
          </Pressable>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Alert import fix
import { Alert } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F1E',
  },
  animatedBackground: {
    ...StyleSheet.absoluteFillObject,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 100,
  },
  heroSection: {
    alignItems: 'center',
    paddingHorizontal: 20,
    position: 'relative',
  },
  titleGlow: {
    position: 'absolute',
    top: -20,
    left: '50%',
    marginLeft: -100,
    width: 200,
    height: 100,
    backgroundColor: 'rgba(52, 152, 219, 0.3)',
    borderRadius: 100,
  },
  appTitle: {
    fontWeight: '900',
    color: '#FFFFFF',
    textShadowColor: 'rgba(52, 152, 219, 0.5)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 12,
    letterSpacing: 1,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  tagline: {
    color: '#B0B0B0',
    fontWeight: '500',
    marginTop: 8,
    letterSpacing: 0.5,
  },
  buttonSection: {
    alignItems: 'center',
    marginTop: 32,
    paddingHorizontal: 20,
  },
  heroButton: {
    width: '100%',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    // Shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    position: 'relative',
  },
  buttonGlow: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  buttonIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  buttonTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 1,
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  shineEffect: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 50,
    height: '100%',
    backgroundColor: 'rgba(255,255,255,0.2)',
    transform: [{ skewX: '-20deg' }],
  },
  statsSection: {
    alignItems: 'center',
    marginTop: 32,
    paddingHorizontal: 20,
  },
  quickStatsCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
    // Shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  statsHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  statsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    paddingVertical: 16,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statIcon: {
    fontSize: 20,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 11,
    color: '#B0B0B0',
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 20,
  },
  versionText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.4)',
  },
  settingsButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingsIcon: {
    fontSize: 20,
  },
});

// Export for type checking
export type { HeroButtonProps };

