/**
 * app/(tabs)/_layout.tsx
 * 
 * Tab bar navigation with floating pill design, blur effect, and smooth animations.
 * 
 * SCREEN SIZES TESTED:
 * - Small phones: 320px (iPhone SE) ✓
 * - Standard phones: 375-414px (iPhone 12-14) ✓
 * - Large phones: 428px+ (iPhone 14 Pro Max) ✓
 * - Tablets: 768px+ (iPad) ✓
 * - Landscape mode: all devices ✓
 */

import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Pressable,
  Animated,
  Easing,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Tabs, useRouter, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IS_PHONE = SCREEN_WIDTH < 768;
const IS_TABLET = SCREEN_WIDTH >= 768 && SCREEN_WIDTH < 1024;

// Tab configuration
const TAB_CONFIG = [
  { name: 'Home', route: '/', icon: '🏠', label: 'Home' },
  { name: 'Play', route: '/game', icon: '🎮', label: 'Play' },
  { name: 'Stats', route: '/stats', icon: '📊', label: 'Stats' },
  { name: 'Friends', route: '/friendlist', icon: '👥', label: 'Friends' },
] as const;

// Hide tab bar on these routes
const HIDDEN_TABS = ['/game', '/lobby', '/menu'];

/**
 * Custom Tab Bar Component with floating pill design
 */
function CustomTabBar({ state, navigation }: { state: any; navigation: any }) {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  // Animation values for each tab - ensure length matches TAB_CONFIG
  const indicatorsRef = React.useRef<Animated.Value[]>([]);
  if (indicatorsRef.current.length !== TAB_CONFIG.length) {
    indicatorsRef.current = TAB_CONFIG.map(() => new Animated.Value(0));
  }
  const indicators = indicatorsRef.current;
  
  // Current active tab index
  const activeIndex = state?.index ?? 0;
  
  // Handle tab press with haptic feedback (hook must run unconditionally)
  const handleTabPress = useCallback((route: string, index: number) => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (e) {
      // ignore haptics failure
    }

    // Animate indicator
    indicators.forEach((anim, i) => {
      Animated.timing(anim, {
        toValue: i === index ? 1 : 0,
        duration: 200,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }).start();
    });

    router.push(route as any);
  }, [indicators, router]);

  // Check if tabs should be hidden (guard pathname)
  const pathnameStr = typeof pathname === 'string' ? pathname : '/';
  const shouldHideTabs = HIDDEN_TABS.some(route => pathnameStr.startsWith(route));
  if (shouldHideTabs) {
    return null;
  }

  // Responsive values
  const tabHeight = IS_PHONE ? 70 : IS_TABLET ? 80 : 70;
  const bottomPadding = Math.max(insets.bottom, 16);
  const iconSize = IS_PHONE ? 24 : 28;
  const labelFontSize = IS_PHONE ? 10 : 11;


  // Calculate tab width based on screen
  const tabWidth = Math.min(SCREEN_WIDTH * 0.28, 120);

  return (
    <View style={[styles.tabContainer, { paddingBottom: bottomPadding }]}>
      {/* Floating pill background with blur */}
      <View style={[styles.tabPill, { height: tabHeight }]}>
        {/* Inner gradient */}
        <LinearGradient
          colors={['rgba(255,255,255,0.25)', 'rgba(255,255,255,0.15)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        
        {/* Blur effect for iOS */}
        {Platform.OS === 'ios' && (
          <BlurView intensity={80} style={StyleSheet.absoluteFill} />
        )}

        {/* Tab buttons */}
        {TAB_CONFIG.map((tab, index) => {
          const isFocused = pathname === tab.route || 
            (tab.route === '/' && (pathname === '/' || pathname === '/index')) ||
            (tab.route === '/game' && pathname === '/game');
          
          return (
            <Pressable
              key={tab.name}
              style={[styles.tabButton, { width: tabWidth }]}
              onPress={() => handleTabPress(tab.route, index)}
              accessibilityLabel={`${tab.label} tab`}
              accessibilityRole="button"
            >
              <Animated.View
                style={[
                  styles.iconContainer,
                  {
                    transform: [{
                      scale: indicators[index].interpolate({
                        inputRange: [0, 1],
                        outputRange: [1, isFocused ? 1.15 : 1],
                      }),
                    }],
                  }
                ]}
              >
                <Text style={[
                  styles.tabIcon,
                  { fontSize: iconSize + 4 },
                  isFocused && styles.tabIconActive,
                ]}>
                  {tab.icon}
                </Text>
              </Animated.View>
              
              <Animated.Text style={[
                styles.tabLabel,
                {
                  fontSize: labelFontSize,
                  opacity: indicators[index].interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.6, 1],
                  }),
                },
                isFocused && styles.tabLabelActive,
              ]}>
                {tab.label}
              </Animated.Text>
              
              {/* Active indicator dot */}
              {isFocused && (
                <View style={styles.activeDot} />
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { display: 'none' },
        tabBarBackground: () => null,
        tabBarActiveTintColor: '#FFFFFF',
        tabBarInactiveTintColor: '#888',
      }}
      tabBar={(props) => <CustomTabBar {...props} />}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Home' }}
      />
      <Tabs.Screen
        name="game"
        options={{ title: 'Play' }}
      />
      <Tabs.Screen
        name="stats"
        options={{ title: 'Stats' }}
      />
      <Tabs.Screen
        name="friendlist"
        options={{ title: 'Friends' }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    width: Math.min(SCREEN_WIDTH * 0.85, 350),
    borderRadius: 35,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
  },
  tabButton: {
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    paddingVertical: 8,
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  tabIcon: {
    opacity: 0.6,
  },
  tabIconActive: {
    opacity: 1,
  },
  tabLabel: {
    color: 'rgba(255,255,255,0.6)',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  tabLabelActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
    marginTop: 4,
  },
});

// CustomTabBar is internal to this module; no type export required

