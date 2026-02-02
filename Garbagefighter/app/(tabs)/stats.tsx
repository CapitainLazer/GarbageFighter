/**
 * app/(tabs)/stats.tsx
 * 
 * Stats screen showing player statistics, charts, and achievements.
 * Replaces the old explore.tsx with a modern, card-based design.
 * 
 * SCREEN SIZES TESTED:
 * - Small phones: 320px (iPhone SE) ✓
 * - Standard phones: 375-414px (iPhone 12-14) ✓
 * - Large phones: 428px+ (iPhone 14 Pro Max) ✓
 * - Tablets: 768px+ (iPad) ✓
 * - Landscape mode: all devices ✓
 */

import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Pressable,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Alert,
  Animated,
  TouchableOpacity,
  type ViewStyle,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { loadStats, saveStats, subscribe, DEFAULT_STATS as DEFAULT_STATS_SHARED, PlayerStats as SharedPlayerStats } from '../../utils/playerStats';
import { gamingAPI } from '@/utils/gamingApi';
import TrophyList from '@/components/TrophyList';
import AuthScreen from '@/screens/AuthScreen';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const IS_PHONE = SCREEN_WIDTH < 768;
const IS_TABLET = SCREEN_WIDTH >= 768;

// Default stats (start at zero)
type PlayerStats = SharedPlayerStats;
const DEFAULT_STATS: PlayerStats = DEFAULT_STATS_SHARED;

/**
 * Achievement Badge Component
 */
interface AchievementProps {
  icon: string;
  title: string;
  earned: boolean;
  description: string;
}

const AchievementBadge: React.FC<AchievementProps> = ({ icon, title, earned, description }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(title, description);
  }, [title, description]);

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.achievementBadge,
        !earned && styles.achievementLocked,
        pressed && { transform: [{ scale: 0.95 }] },
      ]}
      accessibilityLabel={`${title} - ${earned ? 'Earned' : 'Locked'}`}
    >
      <View style={[
        styles.achievementIcon,
        earned && styles.achievementIconEarned,
      ]}>
        <Text style={styles.achievementEmoji}>{icon}</Text>
      </View>
      <Text style={[styles.achievementTitle, !earned && styles.achievementTitleLocked]}>
        {title}
      </Text>
      {earned && (
        <View style={styles.earnedCheck}>
          <Text style={styles.earnedCheckText}>✓</Text>
        </View>
      )}
    </Pressable>
  );
};

/**
 * Stat Card Component
 */
interface StatCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: string;
  gradient?: readonly [string, string];
}

const StatCard: React.FC<StatCardProps> = ({ title, value, subtitle, icon, gradient }) => {
  const content = (
    <View style={[styles.statCard, gradient && { overflow: 'hidden' }]}>
      {gradient && (
        <LinearGradient
          colors={gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      )}
      
      <View style={styles.statCardContent}>
        <Text style={styles.statCardIcon}>{icon}</Text>
        <Text style={styles.statCardValue}>{value}</Text>
        <Text style={styles.statCardTitle}>{title}</Text>
        {subtitle && (
          <Text style={styles.statCardSubtitle}>{subtitle}</Text>
        )}
      </View>
    </View>
  );

  return content;
};

/**
 * Win Rate Chart Component (Simple bar chart)
 */
const WinRateChart: React.FC<{ data: readonly (0 | 1)[] }> = ({ data }) => {
  const wins = data.filter(r => r === 1).length;
  const total = data.length;
  const winRate = total === 0 ? 0 : Math.round((wins / total) * 100);

  return (
    <View style={styles.chartCard}>
      <Text style={styles.chartTitle}>📈 Win Rate (Last 10 Games)</Text>

      <View style={styles.chartContainer}>
        {/* Bar chart */}
        {total === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 12 }}>
            <Text style={{ color: '#B0B0B0' }}>No games played yet</Text>
          </View>
        ) : (
          <View style={styles.barChart}>
            {data.map((result, index) => (
              <View key={index} style={styles.barContainer}>
                <View style={[
                  styles.bar,
                  result === 1 ? styles.barWin : styles.barLoss,
                ]} />
                <Text style={styles.barLabel}>{index + 1}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Summary */}
        <View style={styles.chartSummary}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{wins}</Text>
            <Text style={styles.summaryLabel}>Wins</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{total - wins}</Text>
            <Text style={styles.summaryLabel}>Losses</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryValue, { color: '#27AE60' }]}>{winRate}%</Text>
            <Text style={styles.summaryLabel}>Rate</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

/**
 * Attack Distribution Component (Simple pie chart visualization)
 */
const AttackDistributionChart: React.FC<{ distribution: { light: number; heavy: number; parry: number } }> = ({ distribution }) => {
  const total = distribution.light + distribution.heavy + distribution.parry;
  const pct = (n: number) => (total === 0 ? 0 : Math.round((n / total) * 100));

  return (
    <View style={styles.chartCard}>
      <Text style={styles.chartTitle}>⚔️ Attack Distribution</Text>

      <View style={styles.attackDistribution}>
        {/* Pie chart visualization */}
        <View style={styles.pieContainer}>
          <View style={[
            styles.pieSlice,
            { 
              backgroundColor: '#3498DB',
              width: `${pct(distribution.light)}%`,
            }
          ]} />
          <View style={[
            styles.pieSlice,
            { 
              backgroundColor: '#E74C3C',
              width: `${pct(distribution.heavy)}%`,
            }
          ]} />
          <View style={[
            styles.pieSlice,
            { 
              backgroundColor: '#9B59B6',
              width: `${pct(distribution.parry)}%`,
            }
          ]} />
        </View>

        {/* Legend */}
        <View style={styles.attackLegend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: '#3498DB' }]} />
            <Text style={styles.legendLabel}>Light Attack</Text>
            <Text style={styles.legendValue}>{pct(distribution.light)}%</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: '#E74C3C' }]} />
            <Text style={styles.legendLabel}>Heavy Attack</Text>
            <Text style={styles.legendValue}>{pct(distribution.heavy)}%</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: '#9B59B6' }]} />
            <Text style={styles.legendLabel}>Parry</Text>
            <Text style={styles.legendValue}>{pct(distribution.parry)}%</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

/**
 * Main Stats Screen Component
 */
export default function StatsScreen() {
  const [stats, setStats] = useState<PlayerStats>(DEFAULT_STATS);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Vérifier si l'utilisateur est connecté
  useEffect(() => {
    checkLoginStatus();
  }, []);

  const checkLoginStatus = async () => {
    try {
      const token = await AsyncStorage.getItem('@garbagefighter:auth_token');
      setIsLoggedIn(!!token && !!gamingAPI.getCurrentUser());
    } catch (error) {
      console.error('Check login status error:', error);
      setIsLoggedIn(false);
    }
  };

  // derived values
  const winRate = useMemo(() => {
    if (stats.totalMatches === 0) return 0;
    return Math.round((stats.wins / Math.max(1, stats.totalMatches)) * 100);
  }, [stats.wins, stats.totalMatches]);

  // load stats and subscribe to updates
  useEffect(() => {
    let mounted = true;
    loadStats().then(s => {
      if (mounted) setStats(s);
    }).catch(e => console.warn('loadStats error', e));

    const unsub = subscribe((s) => {
      setStats(s);
    });

    return () => { mounted = false; unsub(); };
  }, []);

  // Handle reset stats
  const handleResetStats = useCallback(() => {
    Alert.alert(
      'Reset Statistics',
      'Are you sure you want to reset all your statistics? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Reset', 
          style: 'destructive',
          onPress: async () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            const zeroed = { ...DEFAULT_STATS };
            setStats(zeroed);
            await saveStats(zeroed);
          }
        },
      ]
    );
  }, []);

  // Handle logout
  const handleLogout = useCallback(() => {
    Alert.alert(
      'Déconnexion',
      'Vos stats locales seront conservées, mais vous ne pourrez plus synchroniser avec le serveur.',
      [
        { text: 'Annuler', style: 'cancel' },
        { 
          text: 'Déconnexion', 
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.removeItem('@garbagefighter:auth_token');
            await AsyncStorage.removeItem('@garbagefighter:user');
            gamingAPI.logout();
            setIsLoggedIn(false);
            Alert.alert('Déconnecté', 'Vous jouez maintenant en mode hors ligne');
          }
        },
      ]
    );
  }, []);

  // Handle login
  const handleLogin = useCallback(() => {
    setShowAuthModal(true);
  }, []);

  const handleAuthSuccess = useCallback(async () => {
    setShowAuthModal(false);
    setIsLoggedIn(true);
    
    // Synchroniser en arrière-plan
    try {
      await gamingAPI.ensureGameExists();
      await gamingAPI.submitScore(stats.wins, {
        totalMatches: stats.totalMatches,
        winRate: stats.totalMatches > 0 ? (stats.wins / stats.totalMatches) * 100 : 0,
      });
      Alert.alert('✅ Connecté', 'Vos stats ont été synchronisées avec le serveur');
    } catch (error) {
      console.warn('Sync error:', error);
      Alert.alert('✅ Connecté', 'Connexion réussie (synchronisation en cours...)');
    }
  }, [stats]);

  // Responsive values
  const cardPadding = IS_PHONE ? 16 : 24;
  const maxWidth = IS_TABLET ? 600 : SCREEN_WIDTH - 32;

  // card style: 4 cards on same line, responsive
  const cardWrapperStyle: ViewStyle = {
    flex: 1,
    aspectRatio: 1,
    marginHorizontal: IS_PHONE ? 4 : 8,
    minWidth: IS_PHONE ? 70 : 100,
  } as ViewStyle;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Background gradient */}
      <View style={styles.background}>
        <LinearGradient
          colors={['#0F0F1E', '#1a1a2e', '#16213e']}
          style={StyleSheet.absoluteFill}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>📊 Your Stats</Text>
            <Text style={styles.headerSubtitle}>
              {isLoggedIn ? '✅ Mode en ligne' : '📴 Mode hors ligne'}
            </Text>
          </View>
          <TouchableOpacity
            onPress={isLoggedIn ? handleLogout : handleLogin}
            style={[styles.logoutButton, !isLoggedIn && styles.loginButton]}
          >
            <Text style={styles.logoutText}>
              {isLoggedIn ? '🚪 Logout' : '🔑 Login'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Main Stats Grid - 4 cards on SAME LINE */}
        <View style={[styles.statsRow, { paddingHorizontal: cardPadding }]}>
          {/* Total Matches */}
          <View style={cardWrapperStyle}>
            <StatCard
              title="Matches"
              value={stats.totalMatches.toString()}
              subtitle={`${stats.wins}W-${stats.losses}L`}
              icon="🎮"
              gradient={['#3498DB', '#2980B9'] as const}
            />
          </View>

          {/* Best Streak */}
          <View style={cardWrapperStyle}>
            <StatCard
              title="Streak"
              value={stats.bestStreak.toString()}
              subtitle="best"
              icon="🔥"
              gradient={['#F39C12', '#E67E22'] as const}
            />
          </View>

          {/* Win Rate */}
          <View style={cardWrapperStyle}>
            <StatCard
              title="Win Rate"
              value={`${winRate}%`}
              icon="🏆"
              gradient={['#27AE60', '#229954'] as const}
            />
          </View>

          {/* Play Time */}
          <View style={cardWrapperStyle}>
            <StatCard
              title="Time"
              value={`${Math.floor(stats.totalPlayTimeMinutes / 60)}h`}
              subtitle={`${stats.totalPlayTimeMinutes % 60}m`}
              icon="⏱️"
              gradient={['#9B59B6', '#8E44AD'] as const}
            />
          </View>
        </View>

        {/* Win Rate Chart */}
        <View style={[styles.chartSection, { paddingHorizontal: cardPadding }]}>
          <WinRateChart data={stats.last10Games} />
        </View>

        {/* Attack Distribution */}
        <View style={[styles.chartSection, { paddingHorizontal: cardPadding }]}>
          <AttackDistributionChart distribution={stats.attackDistribution} />
        </View>

        {/* Achievements Section */}
        <View style={styles.achievementsSection}>
          <Text style={styles.sectionTitle}>🏆 Achievements</Text>
          
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.achievementsScroll}
          >
            <AchievementBadge
              icon="🏆"
              title="First Win"
              earned={stats.wins >= 1}
              description="Win your first match!"
            />
            <AchievementBadge
              icon="⭐"
              title="10 Wins"
              earned={stats.wins >= 10}
              description="Win 10 matches total."
            />
            <AchievementBadge
              icon="�"
              title="50 Wins"
              earned={stats.wins >= 50}
              description="Win 50 matches - you're a legend!"
            />
            <AchievementBadge
              icon="🔥"
              title="Hot Streak"
              earned={stats.bestStreak >= 5}
              description="Win 5 matches in a row!"
            />
            <AchievementBadge
              icon="🚀"
              title="Unbeatable"
              earned={stats.bestStreak >= 10}
              description="Win 10 matches in a row - unstoppable!"
            />
            <AchievementBadge
              icon="🛡️"
              title="Parry Novice"
              earned={stats.attackDistribution.parry >= 10}
              description="Parry 10 times in total."
            />
            <AchievementBadge
              icon="🛡️"
              title="Parry Master"
              earned={stats.attackDistribution.parry >= 50}
              description="Parry 50 times - defense expert!"
            />
            <AchievementBadge
              icon="👊"
              title="Brawler"
              earned={stats.attackDistribution.light >= 50}
              description="Throw 50 light attacks!"
            />
            <AchievementBadge
              icon="💥"
              title="Heavy Hitter"
              earned={stats.attackDistribution.heavy >= 30}
              description="Land 30 heavy attacks!"
            />
            <AchievementBadge
              icon="⚡"
              title="Speed Demon"
              earned={stats.totalMatches >= 20}
              description="Play 20 matches."
            />
            <AchievementBadge
              icon="🎯"
              title="Dedicated"
              earned={stats.totalMatches >= 50}
              description="Play 50 matches total!"
            />
            <AchievementBadge
              icon="⏰"
              title="Time Invested"
              earned={stats.totalPlayTimeMinutes >= 60}
              description="Play for at least 1 hour total!"
            />
            <AchievementBadge
              icon="🏅"
              title="Champion"
              earned={winRate >= 70 && stats.totalMatches >= 10}
              description="Maintain 70%+ win rate with 10+ matches!"
            />
          </ScrollView>
        </View>

        {/* Reset Stats Button */}
        <View style={[styles.resetSection, { paddingHorizontal: cardPadding }]}>
          <Pressable
            style={({ pressed }) => [
              styles.resetButton,
              pressed && styles.resetButtonPressed,
            ]}
            onPress={handleResetStats}
          >
            <Text style={styles.resetButtonText}>🗑️ Reset Statistics</Text>
          </Pressable>
          <Text style={styles.resetWarning}>
            This will erase all your progress
          </Text>
        </View>

        {/* Trophy List */}
        <View style={{ marginTop: 24, paddingHorizontal: cardPadding }}>
          <TrophyList />
        </View>

        {/* Bottom spacing for tab bar */}
        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* Auth Modal */}
      {showAuthModal && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <AuthScreen 
              onAuthSuccess={handleAuthSuccess}
            />
            <TouchableOpacity
              style={styles.closeModalButton}
              onPress={() => setShowAuthModal(false)}
            >
              <Text style={styles.closeModalText}>✕ Fermer</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  background: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  header: {
    paddingHorizontal: 20,
    marginBottom: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#B0B0B0',
  },
  logoutButton: {
    backgroundColor: 'rgba(233, 69, 96, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(233, 69, 96, 0.4)',
  },
  loginButton: {
    backgroundColor: 'rgba(34, 211, 238, 0.2)',
    borderColor: 'rgba(34, 211, 238, 0.4)',
  },
  logoutText: {
    color: '#e94560',
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modalContainer: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  closeModalButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    zIndex: 1001,
  },
  closeModalText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statCardWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  statCard: {
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
    // Shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  statCardContent: {
    alignItems: 'center',
    zIndex: 1,
  },
  statCardIcon: {
    fontSize: IS_PHONE ? 24 : 32,
    marginBottom: IS_PHONE ? 4 : 8,
  },
  statCardValue: {
    fontSize: IS_PHONE ? 20 : 28,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  statCardTitle: {
    fontSize: IS_PHONE ? 10 : 13,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '600',
    textAlign: 'center',
  },
  statCardSubtitle: {
    fontSize: IS_PHONE ? 9 : 11,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 2,
    textAlign: 'center',
  },
  chartSection: {
    marginTop: 24,
    alignItems: 'center',
  },
  chartCard: {
    width: '100%',
    maxWidth: 500,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 20,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  chartContainer: {
    alignItems: 'center',
  },
  barChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    height: 60,
    marginBottom: 16,
  },
  barContainer: {
    alignItems: 'center',
    marginHorizontal: 4,
  },
  bar: {
    width: 24,
    borderRadius: 6,
    marginBottom: 4,
  },
  barWin: {
    backgroundColor: '#27AE60',
    height: 50,
  },
  barLoss: {
    backgroundColor: '#E74C3C',
    height: 30,
  },
  barLabel: {
    fontSize: 10,
    color: '#B0B0B0',
  },
  chartSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: 12,
    padding: 12,
    width: '100%',
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  summaryLabel: {
    fontSize: 11,
    color: '#B0B0B0',
  },
  attackDistribution: {
    alignItems: 'center',
  },
  pieContainer: {
    flexDirection: 'row',
    height: 20,
    borderRadius: 10,
    overflow: 'hidden',
    width: '100%',
    marginBottom: 16,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  pieSlice: {
    height: '100%',
  },
  attackLegend: {
    width: '100%',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 10,
  },
  legendLabel: {
    flex: 1,
    fontSize: 13,
    color: '#B0B0B0',
  },
  legendValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  achievementsSection: {
    marginTop: 32,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  achievementsScroll: {
    paddingRight: 20,
  },
  achievementBadge: {
    width: 100,
    marginRight: 16,
    alignItems: 'center',
    padding: 12,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    position: 'relative',
  },
  achievementLocked: {
    opacity: 0.5,
  },
  achievementIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  achievementIconEarned: {
    backgroundColor: 'rgba(39, 174, 96, 0.2)',
    borderWidth: 2,
    borderColor: '#27AE60',
  },
  achievementEmoji: {
    fontSize: 28,
  },
  achievementTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  achievementTitleLocked: {
    color: '#666',
  },
  earnedCheck: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#27AE60',
    justifyContent: 'center',
    alignItems: 'center',
  },
  earnedCheckText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  resetSection: {
    marginTop: 32,
    alignItems: 'center',
  },
  resetButton: {
    backgroundColor: 'rgba(231, 76, 60, 0.2)',
    borderWidth: 2,
    borderColor: 'rgba(231, 76, 60, 0.5)',
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 16,
  },
  resetButtonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.97 }],
  },
  resetButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#E74C3C',
  },
  resetWarning: {
    fontSize: 11,
    color: '#666',
    marginTop: 8,
  },
  bottomSpacing: {
    height: 100,
  },
});

// Export types
export type { AchievementProps, StatCardProps };

