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
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const bounceAnim = useRef(new Animated.Value(0)).current;
  const particleAnim1 = useRef(new Animated.Value(0)).current;
  const particleAnim2 = useRef(new Animated.Value(0)).current;
  const particleAnim3 = useRef(new Animated.Value(0)).current;

  // Animation flash + shake quand touché
  useEffect(() => {
    if (player.hits < 5) {
      Animated.parallel([
        Animated.sequence([
          Animated.timing(flashAnim, {
            toValue: 0.3,
            duration: 80,
            useNativeDriver: true,
          }),
          Animated.timing(flashAnim, {
            toValue: 1,
            duration: 80,
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(shakeAnim, {
            toValue: 10,
            duration: 40,
            useNativeDriver: true,
          }),
          Animated.timing(shakeAnim, {
            toValue: -10,
            duration: 40,
            useNativeDriver: true,
          }),
          Animated.timing(shakeAnim, {
            toValue: 0,
            duration: 40,
            useNativeDriver: true,
          }),
        ]),
      ]).start();
    }
  }, [player.hits]);

  // Animation attaque
  useEffect(() => {
    if (player.isAttacking) {
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1.15,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [player.isAttacking]);

  // Animation idle (bounce léger)
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(bounceAnim, {
          toValue: -5,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(bounceAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const backgroundColor = playerNumber === 1 ? '#FF6B6B' : '#4ECDC4';
  const borderColor = playerNumber === 1 ? '#E74C3C' : '#3498DB';
  const emoji = playerNumber === 1 ? '🗑️' : '🤖';

  return (
    <Animated.View
      style={[
        styles.container,
        {
          left: player.x,
          backgroundColor,
          borderColor,
          opacity: flashAnim,
          transform: [
            { scaleX: player.facingRight ? 1 : -1 },
            { scale: scaleAnim },
            { translateX: shakeAnim },
            { translateY: bounceAnim },
          ],
        },
      ]}
    >
      {/* Ombre */}
      <View style={styles.shadow} />

      {/* Corps principal */}
      <View style={styles.body}>
        <Text style={styles.emoji}>{emoji}</Text>

        {/* Effet stun */}
        {player.isStunned && (
          <View style={styles.stunContainer}>
            <Text style={styles.stunIcon}>💫</Text>
          </View>
        )}

        {/* Bouclier parade */}
        {player.isParrying && (
          <Animated.View style={styles.shieldContainer}>
            <Text style={styles.shieldIcon}>🛡️</Text>
          </Animated.View>
        )}

        {/* Effet d'attaque */}
        {player.isAttacking && (
          <View
            style={[
              styles.attackContainer,
              player.facingRight ? styles.attackRight : styles.attackLeft,
            ]}
          >
            <Text style={styles.attackIcon}>💥</Text>
            {/* Particle effects */}
            <Animated.View
              style={[
                styles.particle,
                styles.particle1,
                {
                  opacity: particleAnim1,
                  transform: [
                    {
                      translateX: particleAnim1.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, player.facingRight ? 30 : -30],
                      }),
                    },
                    {
                      translateY: particleAnim1.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, -20],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Text style={styles.particleText}>✨</Text>
            </Animated.View>
            <Animated.View
              style={[
                styles.particle,
                styles.particle2,
                {
                  opacity: particleAnim2,
                  transform: [
                    {
                      translateX: particleAnim2.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, player.facingRight ? 25 : -25],
                      }),
                    },
                    {
                      translateY: particleAnim2.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, -15],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Text style={styles.particleText}>💫</Text>
            </Animated.View>
            <Animated.View
              style={[
                styles.particle,
                styles.particle3,
                {
                  opacity: particleAnim3,
                  transform: [
                    {
                      translateX: particleAnim3.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, player.facingRight ? 20 : -20],
                      }),
                    },
                    {
                      translateY: particleAnim3.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, -25],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Text style={styles.particleText}>⚡</Text>
            </Animated.View>
          </View>
        )}
      </View>

      {/* Barre de vie moderne */}
      <View style={styles.healthBarContainer}>
        <View style={styles.healthBarBackground}>
          {[...Array(5)].map((_, i) => (
            <View
              key={i}
              style={[
                styles.healthSegment,
                {
                  backgroundColor: i < player.hits ? '#27AE60' : '#34495E',
                  opacity: i < player.hits ? 1 : 0.4,
                },
              ]}
            />
          ))}
        </View>
      </View>

      {/* Label joueur */}
      <View style={[styles.label, { backgroundColor: borderColor }]}>
        <Text style={styles.labelText}>
          {playerNumber === 1 ? 'PLAYER' : 'BOT'}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    width: 120,
    height: 140,
    bottom: 60,
    borderRadius: 15,
    borderWidth: 4,
  },
  shadow: {
    position: 'absolute',
    bottom: -20,
    left: 15,
    right: 15,
    height: 12,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 50,
    zIndex: -1,
  },
  body: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emoji: {
    fontSize: 60,
  },
  stunContainer: {
    position: 'absolute',
    top: -15,
  },
  stunIcon: {
    fontSize: 35,
  },
  shieldContainer: {
    position: 'absolute',
    top: -20,
    left: -15,
  },
  shieldIcon: {
    fontSize: 40,
  },
  attackContainer: {
    position: 'absolute',
    top: 30,
  },
  attackRight: {
    right: -45,
  },
  attackLeft: {
    left: -45,
  },
  attackIcon: {
    fontSize: 40,
  },
  healthBarContainer: {
    position: 'absolute',
    bottom: -35,
    left: 10,
    right: 10,
  },
  healthBarBackground: {
    flexDirection: 'row',
    gap: 3,
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 4,
    borderRadius: 8,
  },
  healthSegment: {
    flex: 1,
    height: 8,
    borderRadius: 4,
  },
  label: {
    position: 'absolute',
    top: -25,
    left: 20,
    right: 20,
    paddingVertical: 4,
    borderRadius: 8,
    alignItems: 'center',
  },
  labelText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  // Particle effects for attacks
  particle: {
    position: 'absolute',
  },
  particle1: {
    top: 10,
    left: 5,
  },
  particle2: {
    top: 25,
    left: 10,
  },
  particle3: {
    top: 5,
    left: 20,
  },
  particleText: {
    fontSize: 16,
  },
});
