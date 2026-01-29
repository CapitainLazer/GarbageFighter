import { Tabs, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  Dimensions,
  SafeAreaView,
  ScrollView,
  Animated,
  Easing,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { HapticTab } from '@/components/haptic-tab';
import TabBarBackground from '@/components/ui/tab-bar-background';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IS_PHONE = SCREEN_WIDTH < 768;

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const [menuVisible, setMenuVisible] = useState(false);
  const [animation] = useState(new Animated.Value(0));

  const menuOptions = [
    { name: 'Home', route: 'index', icon: 'house.fill', color: '#3498DB' },
    { name: 'Fight', route: 'game', icon: 'gamecontroller.fill', color: '#E74C3C' },
    { name: 'Friends', route: 'friendlist', icon: 'person.2.fill', color: '#9B59B6' },
    { name: 'Chat', route: 'online', icon: 'bubble.left.and.bubble.right.fill', color: '#2ECC71' },
  ];

  const handleMenuPress = (route: string) => {
    Animated.timing(animation, {
      toValue: 0,
      duration: 200,
      useNativeDriver: false,
    }).start(() => {
      setMenuVisible(false);
      router.push(route as any);
    });
  };

  const openMenu = () => {
    setMenuVisible(true);
    Animated.timing(animation, {
      toValue: 1,
      duration: 300,
      useNativeDriver: false,
      easing: Easing.out(Easing.cubic),
    }).start();
  };

  const closeMenu = () => {
    Animated.timing(animation, {
      toValue: 0,
      duration: 250,
      useNativeDriver: false,
      easing: Easing.in(Easing.cubic),
    }).start(() => {
      setMenuVisible(false);
    });
  };

  // Animated styles
  const backdropOpacity = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.7],
  });

  const menuTranslateX = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [-SCREEN_WIDTH * 0.85, 0],
  });

  const menuScale = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 1],
  });

  return (
    <>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
          headerShown: true,
          headerStyle: {
            backgroundColor: 'transparent',
            height: 50,
          },
          headerTintColor: '#FFF',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
          headerLeft: () => (
            <Pressable
              style={styles.burgerButton}
              onPress={openMenu}
              accessibilityLabel="Open navigation menu"
              accessibilityHint="Tap to open the app navigation menu"
            >
              <Animated.View style={{ transform: [{ rotate: animation.interpolate({
                inputRange: [0, 1],
                outputRange: ['0deg', '90deg'],
              }) }] }}>
                <IconSymbol size={24} name="line.horizontal.3" color="#FFF" />
              </Animated.View>
            </Pressable>
          ),
          headerRight: () => (
            <View style={styles.headerRight}>
              <Text style={styles.headerSubtitle}>🗑️ Garbage Fighter</Text>
            </View>
          ),
          headerBackground: () => (
            <LinearGradient
              colors={['#1a1a2e', '#16213e', '#0f3460']}
              style={StyleSheet.absoluteFill}
            />
          ),
          tabBarButton: HapticTab,
          tabBarBackground: TabBarBackground,
          tabBarStyle: {
            position: 'absolute',
            bottom: 8,
            alignSelf: 'center',
            width: IS_PHONE ? Math.min(SCREEN_WIDTH * 0.85, 200) : 220,
            height: IS_PHONE ? 50 : 56,
            backgroundColor: 'rgba(30, 30, 40, 0.95)',
            borderRadius: 28,
            borderTopWidth: 0,
            paddingBottom: 0,
            paddingTop: 0,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 10,
          },
          tabBarLabelStyle: {
            fontSize: 9,
            fontWeight: '600',
            marginBottom: 2,
          },
          tabBarItemStyle: {
            padding: 2,
          },
          tabBarInactiveTintColor: '#888',
        }}>
        <Tabs.Screen
          name="index"
          options={{
            title: 'HOME',
            tabBarIcon: ({ color }) => <IconSymbol size={18} name="house.fill" color={color} />,
          }}
        />
        <Tabs.Screen
          name="game"
          options={{
            title: 'GAME',
            tabBarIcon: ({ color }) => <IconSymbol size={18} name="gamecontroller.fill" color={color} />,
            headerShown: false, // Hide header for game screen
          }}
        />
        <Tabs.Screen
          name="friendlist"
          options={{
            title: 'FRIENDS',
            tabBarIcon: ({ color }) => <IconSymbol size={18} name="person.2.fill" color={color} />,
          }}
        />
        <Tabs.Screen
          name="online"
          options={{
            title: 'CHAT',
            tabBarIcon: ({ color }) => <IconSymbol size={18} name="bubble.left.and.bubble.right.fill" color={color} />,
          }}
        />
      </Tabs>

      <Modal
        visible={menuVisible}
        transparent={true}
        animationType="none"
        presentationStyle="overFullScreen"
        onRequestClose={closeMenu}
      >
        <Animated.View style={[styles.modalOverlay, { opacity: backdropOpacity }]}>
          <Pressable style={styles.modalPressArea} onPress={closeMenu} />
        </Animated.View>
        
        <Animated.View style={[styles.menuContainer, {
          transform: [{ translateX: menuTranslateX }, { scale: menuScale }],
        }]}>
          <LinearGradient
            colors={['#1a1a2e', '#16213e', '#0f3460']}
            style={styles.menuGradient}
          />
          <View style={styles.menuContent}>
            <View style={styles.menuHeader}>
              <View style={styles.menuHeaderLeft}>
                <View style={styles.avatarContainer}>
                  <Text style={styles.avatarEmoji}>🗑️</Text>
                </View>
                <View>
                  <Text style={styles.menuTitle}>Garbage Fighter</Text>
                  <Text style={styles.menuSubtitle}>Navigate</Text>
                </View>
              </View>
              <Pressable
                style={styles.closeButton}
                onPress={closeMenu}
                accessibilityLabel="Close menu"
              >
                <View style={styles.closeButtonInner}>
                  <IconSymbol size={20} name="xmark" color="#FFF" />
                </View>
              </Pressable>
            </View>

            <View style={styles.menuBody}>
              {menuOptions.map((option, index) => (
                <Animated.View
                  key={index}
                  style={{
                    opacity: animation.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, 1],
                      extrapolate: 'clamp',
                    }),
                    transform: [{
                      translateX: animation.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-50 + (index * 10), 0],
                        extrapolate: 'clamp',
                      }),
                    }],
                  }}
                >
                  <Pressable
                    style={({ pressed }) => [
                      styles.menuItem,
                      pressed && styles.menuItemPressed,
                    ]}
                    onPress={() => handleMenuPress(option.route)}
                    accessibilityLabel={`Navigate to ${option.name}`}
                  >
                    <LinearGradient
                      colors={[option.color + '30', option.color + '10']}
                      style={styles.menuItemIcon}
                    >
                      <IconSymbol size={24} name={option.icon as any} color={option.color} />
                    </LinearGradient>
                    <Text style={styles.menuItemText}>{option.name}</Text>
                    <View style={[styles.menuItemAccent, { backgroundColor: option.color }]} />
                    <Animated.View style={[styles.chevronContainer, {
                      opacity: animation.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, 1],
                      }),
                    }]}>
                      <IconSymbol size={14} name="chevron.right" color={option.color} />
                    </Animated.View>
                  </Pressable>
                </Animated.View>
              ))}
            </View>

            <View style={styles.menuFooter}>
              <LinearGradient
                colors={['rgba(255,255,255,0.1)', 'transparent']}
                style={styles.footerGradient}
              >
                <View style={styles.footerContent}>
                  <View style={styles.footerStats}>
                    <View style={styles.statItem}>
                      <Text style={styles.statValue}>v1.0</Text>
                      <Text style={styles.statLabel}>Version</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                      <Text style={styles.statValue}>🎮</Text>
                      <Text style={styles.statLabel}>Play</Text>
                    </View>
                  </View>
                </View>
              </LinearGradient>
            </View>
          </View>
        </Animated.View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  burgerButton: {
    marginLeft: 12,
    padding: 8,
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerRight: {
    marginRight: 15,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#FFF',
    opacity: 0.8,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  modalPressArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  menuGradient: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 20,
  },
  menuContainer: {
    width: '85%',
    maxWidth: 320,
    marginLeft: 0,
    marginTop: 60,
    marginBottom: 60,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.5,
    shadowRadius: 30,
    elevation: 20,
    overflow: 'hidden',
  },
  menuContent: {
    position: 'relative',
    zIndex: 1,
  },
  menuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  menuHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  avatarEmoji: {
    fontSize: 24,
  },
  menuTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF',
  },
  menuSubtitle: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  closeButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  closeButtonInner: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuBody: {
    paddingVertical: 15,
    paddingHorizontal: 10,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 15,
    marginHorizontal: 5,
    marginVertical: 3,
    borderRadius: 14,
    position: 'relative',
    overflow: 'hidden',
  },
  menuItemPressed: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    transform: [{ scale: 0.98 }],
  },
  menuItemIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  menuItemText: {
    fontSize: 16,
    color: '#FFF',
    fontWeight: '600',
    flex: 1,
  },
  menuItemAccent: {
    position: 'absolute',
    left: 0,
    top: '30%',
    bottom: '30%',
    width: 3,
    borderRadius: 2,
  },
  chevronContainer: {
    marginLeft: 8,
  },
  menuFooter: {
    paddingTop: 15,
    paddingHorizontal: 0,
  },
  footerGradient: {
    paddingVertical: 20,
    paddingHorizontal: 25,
  },
  footerContent: {
    alignItems: 'center',
  },
  footerStats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 25,
  },
  statItem: {
    alignItems: 'center',
    paddingHorizontal: 15,
  },
  statDivider: {
    width: 1,
    height: 25,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginHorizontal: 10,
  },
  statValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFF',
  },
  statLabel: {
    fontSize: 10,
    color: '#888',
    marginTop: 2,
  },
  versionText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
  },
});

