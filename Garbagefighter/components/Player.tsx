import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { PlayerState } from '../types/game.types';

interface PlayerProps {
  player: PlayerState;
  playerNumber: 1 | 2;
  isBot?: boolean;
}

export default function Player({ player, playerNumber, isBot }: PlayerProps) {
  const flashAnim = useRef(new Animated.Value(1)).current;

  // Animation de flash quand le joueur perd un hit
  useEffect(() => {
    if (player.hits < 5) {
      Animated.sequence([
        Animated.timing(flashAnim, {
          toValue: 0.3,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(flashAnim, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [player.hits]);

  const backgroundColor = playerNumber === 1 ? '#FF6B6B' : '#4ECDC4';
  const emoji = playerNumber === 1 ? '🗑️' : '🤖';

  return (
    <Animated.View
      style={[
        styles.container,
        {
          left: player.x,
          backgroundColor,
          opacity: flashAnim,
          transform: [{ scaleX: player.facingRight ? 1 : -1 }],
        },
      ]}
    >
      <Text style={styles.emoji}>{emoji}</Text>
      
      {player.isParrying && (
        <View style={styles.shield}>
          <Text style={styles.shieldIcon}>🛡️</Text>
        </View>
      )}
      
      {player.isAttacking && (
        <View style={styles.attackIndicator}>
          <Text style={styles.attackIcon}>💥</Text>
        </View>
      )}
      
      <View style={styles.hitsContainer}>
        <Text style={styles.hitsText}>
          {'❤️'.repeat(player.hits)}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    width: 100,
    height: 120,
    bottom: 50,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#000',
  },
  emoji: {
    fontSize: 50,
  },
  shield: {
    position: 'absolute',
    top: -10,
    left: -10,
  },
  shieldIcon: {
    fontSize: 30,
  },
  attackIndicator: {
    position: 'absolute',
    right: -30,
  },
  attackIcon: {
    fontSize: 35,
  },
  hitsContainer: {
    position: 'absolute',
    bottom: -25,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  hitsText: {
    fontSize: 14,
  },
});