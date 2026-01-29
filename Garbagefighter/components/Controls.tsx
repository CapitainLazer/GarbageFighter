import React, { useEffect, useRef } from 'react';
import { View, Pressable, Text, StyleSheet, Dimensions, Animated } from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IS_PHONE = SCREEN_WIDTH < 768;

// Dimensions responsives
const DPAD_SIZE = IS_PHONE ? 55 : 70;
const DPAD_GAP = IS_PHONE ? 8 : 12;
const ACTION_SIZE = IS_PHONE ? 70 : 90;
const ACTION_GAP = IS_PHONE ? 10 : 12;
const PARRY_WIDTH = IS_PHONE ? 150 : 190;

interface ControlsProps {
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onLightAttack: () => void;
  onHeavyAttack: () => void;
  onParryStart: () => void;
  onParryEnd: () => void;
  disabled?: boolean;
  heavyCooldownMs?: number;
}

export default function Controls({
  onMoveLeft,
  onMoveRight,
  onLightAttack,
  onHeavyAttack,
  onParryStart,
  onParryEnd,
  disabled = false,
  heavyCooldownMs = 0,
}: ControlsProps) {
  // Refs pour le mouvement continu (multi-touch support)
  const leftPressedRef = useRef(false);
  const rightPressedRef = useRef(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Animation de mise à l'échelle
  useEffect(() => {
    if (disabled) {
      Animated.spring(scaleAnim, {
        toValue: 0.95,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
      }).start();
    }
  }, [disabled]);

  // Gérer le mouvement continu avec setInterval (supporte multi-touch)
  useEffect(() => {
    if (disabled) return;

    const moveInterval = setInterval(() => {
      if (leftPressedRef.current) {
        onMoveLeft();
      }
      if (rightPressedRef.current) {
        onMoveRight();
      }
    }, 50); // 20 movements per second

    return () => clearInterval(moveInterval);
  }, [onMoveLeft, onMoveRight, disabled]);

  const handleLeftPressIn = () => {
    if (!disabled) leftPressedRef.current = true;
  };

  const handleLeftPressOut = () => {
    leftPressedRef.current = false;
  };

  const handleRightPressIn = () => {
    if (!disabled) rightPressedRef.current = true;
  };

  const handleRightPressOut = () => {
    rightPressedRef.current = false;
  };

  return (
    <Animated.View style={[
      styles.container,
      { transform: [{ scale: scaleAnim }] },
    ]}>
      {/* D-Pad Gauche (LEFT/RIGHT uniquement) - avec support multi-touch */}
      <View style={styles.dpadContainer}>
        <Pressable
          style={({ pressed }) => [
            styles.dpadButton,
            styles.dpadLeft,
            pressed && styles.buttonPressed,
            disabled && styles.disabled,
          ]}
          onPressIn={handleLeftPressIn}
          onPressOut={handleLeftPressOut}
          disabled={disabled}
        >
          <Text style={styles.dpadText}>◀</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.dpadButton,
            styles.dpadRight,
            pressed && styles.buttonPressed,
            disabled && styles.disabled,
          ]}
          onPressIn={handleRightPressIn}
          onPressOut={handleRightPressOut}
          disabled={disabled}
        >
          <Text style={styles.dpadText}>▶</Text>
        </Pressable>
      </View>

      {/* Boutons Action Droite */}
      <View style={styles.actionContainer}>
        <View style={styles.actionRow}>
          <Pressable
            style={({ pressed }) => [
              styles.actionButton,
              styles.lightButton,
              pressed && styles.buttonPressed,
              disabled && styles.disabled,
            ]}
            onPress={onLightAttack}
            disabled={disabled}
          >
            <Text style={styles.actionEmoji}>👊</Text>
            <Text style={styles.actionLabel}>LIGHT</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.actionButton,
              styles.heavyButton,
              pressed && styles.buttonPressed,
              disabled && styles.disabled,
            ]}
            onPress={onHeavyAttack}
            disabled={disabled || (heavyCooldownMs > 0)}
          >
            <Text style={styles.actionEmoji}>💪</Text>
            <Text style={styles.actionLabel}>HEAVY</Text>
            {heavyCooldownMs > 0 && (
              <View style={styles.cooldownOverlay} pointerEvents="none">
                <Text style={styles.cooldownText}>{Math.ceil(heavyCooldownMs / 1000)}s</Text>
              </View>
            )}
          </Pressable>
        </View>
        <Pressable
          style={({ pressed }) => [
            styles.actionButton,
            styles.parryButton,
            pressed && styles.parryActive,
            disabled && styles.disabled,
          ]}
          onPressIn={onParryStart}
          onPressOut={onParryEnd}
          disabled={disabled}
        >
          <Text style={styles.actionEmoji}>🛡️</Text>
          <Text style={styles.actionLabel}>PARRY (HOLD)</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: IS_PHONE ? 20 : 30,
  },

  // D-Pad simple (LEFT/RIGHT uniquement)
  dpadContainer: {
    width: DPAD_SIZE * 2 + DPAD_GAP + 10,
    height: DPAD_SIZE + 10,
    flexDirection: 'row',
    gap: DPAD_GAP,
  },
  dpadButton: {
    width: DPAD_SIZE,
    height: DPAD_SIZE,
    backgroundColor: '#2C3E50',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#1A252F',
    borderRadius: DPAD_SIZE / 2,
  },
  dpadLeft: {},
  dpadRight: {},
  dpadText: {
    fontSize: DPAD_SIZE * 0.5,
    color: '#FFF',
    fontWeight: 'bold',
  },

  // Actions
  actionContainer: {
    gap: ACTION_GAP,
  },
  actionRow: {
    flexDirection: 'row',
    gap: ACTION_GAP,
  },
  actionButton: {
    width: ACTION_SIZE,
    height: ACTION_SIZE,
    borderRadius: ACTION_SIZE / 2,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  lightButton: {
    backgroundColor: '#3498DB',
    borderColor: '#2980B9',
  },
  heavyButton: {
    backgroundColor: '#E74C3C',
    borderColor: '#C0392B',
  },
  parryButton: {
    backgroundColor: '#F39C12',
    borderColor: '#E67E22',
    width: PARRY_WIDTH,
    borderRadius: ACTION_SIZE / 2,
  },
  parryActive: {
    backgroundColor: '#F1C40F',
    borderColor: '#F39C12',
    opacity: 0.9,
  },
  actionEmoji: {
    fontSize: ACTION_SIZE * 0.4,
  },
  actionLabel: {
    fontSize: IS_PHONE ? 9 : 12,
    fontWeight: 'bold',
    color: '#FFF',
    marginTop: 2,
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  buttonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.92 }],
  },
  disabled: {
    opacity: 0.4,
  },
  cooldownOverlay: {
    position: 'absolute',
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: ACTION_SIZE / 2,
  },
  cooldownText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: IS_PHONE ? 14 : 16,
  },
});

