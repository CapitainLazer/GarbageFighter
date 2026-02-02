import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { trophyManager } from '@/utils/trophyManager';
import type { Trophy, UserTrophy } from '@/utils/gamingApi';

export default function TrophyList() {
  const [trophies, setTrophies] = useState<Trophy[]>([]);
  const [userTrophies, setUserTrophies] = useState<Map<string, UserTrophy>>(new Map());

  useEffect(() => {
    loadTrophies();
  }, []);

  const loadTrophies = async () => {
    const allTrophies = trophyManager.getTrophies();
    const userTrophiesArray = trophyManager.getUserTrophies();
    
    setTrophies(allTrophies);
    
    const map = new Map<string, UserTrophy>();
    userTrophiesArray.forEach(ut => map.set(ut.trophy_id, ut));
    setUserTrophies(map);
  };

  const getTrophyIcon = (trophyName: string): string => {
    const iconMap: Record<string, string> = {
      'First Victory': '🏆',
      'Warrior': '⚔️',
      'Champion': '👑',
      'Legend': '🌟',
      'Perfect Fighter': '💎',
      'Comeback King': '🔥',
      'Speedster': '⚡',
    };
    return iconMap[trophyName] || '🏅';
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Trophées</Text>
      <Text style={styles.subtitle}>
        {trophyManager.getUnlockedCount()} / {trophies.length} débloqués
      </Text>
      <Text style={styles.points}>
        {trophyManager.getTotalPoints()} points
      </Text>

      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {trophies.map(trophy => {
          const userTrophy = userTrophies.get(trophy.id);
          const isUnlocked = !!userTrophy?.unlocked_at;
          const progress = userTrophy?.progress || 0;

          return (
            <View
              key={trophy.id}
              style={[
                styles.trophyCard,
                isUnlocked && styles.trophyCardUnlocked,
              ]}
            >
              <Text style={styles.trophyIcon}>
                {isUnlocked ? getTrophyIcon(trophy.name) : '🔒'}
              </Text>
              <View style={styles.trophyInfo}>
                <Text
                  style={[
                    styles.trophyName,
                    !isUnlocked && styles.trophyNameLocked,
                  ]}
                >
                  {trophy.name}
                </Text>
                <Text style={styles.trophyDescription}>
                  {trophy.description}
                </Text>
                {!isUnlocked && progress > 0 && (
                  <View style={styles.progressBar}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${progress}%` },
                      ]}
                    />
                    <Text style={styles.progressText}>{Math.round(progress)}%</Text>
                  </View>
                )}
              </View>
              <Text style={styles.trophyPoints}>{trophy.points}pts</Text>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#aaa',
    marginBottom: 2,
  },
  points: {
    fontSize: 18,
    color: '#e94560',
    fontWeight: '600',
    marginBottom: 16,
  },
  list: {
    flex: 1,
  },
  trophyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  trophyCardUnlocked: {
    backgroundColor: 'rgba(233, 69, 96, 0.1)',
    borderColor: 'rgba(233, 69, 96, 0.3)',
  },
  trophyIcon: {
    fontSize: 32,
    marginRight: 12,
  },
  trophyInfo: {
    flex: 1,
  },
  trophyName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 2,
  },
  trophyNameLocked: {
    color: '#666',
  },
  trophyDescription: {
    fontSize: 13,
    color: '#aaa',
  },
  trophyPoints: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#e94560',
    marginLeft: 8,
  },
  progressBar: {
    height: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 10,
    marginTop: 6,
    overflow: 'hidden',
    position: 'relative',
  },
  progressFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: '#e94560',
    borderRadius: 10,
  },
  progressText: {
    position: 'absolute',
    width: '100%',
    textAlign: 'center',
    fontSize: 11,
    color: '#fff',
    fontWeight: 'bold',
    lineHeight: 20,
  },
});
