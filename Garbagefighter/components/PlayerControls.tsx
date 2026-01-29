import React, { useEffect, useRef, useCallback } from 'react';
import { View, Pressable, Text, StyleSheet, Dimensions, Animated } from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IS_PHONE = SCREEN_WIDTH < 768;

// Dimensions responsives
const DPAD_SIZE = IS_PHONE ? 50 : 65;
const DPAD_GAP = IS_PHONE ? 6 : 10;
const ACTION_SIZE = IS_PHONE ? 60 : 85;
const ACTION_GAP = IS_PHONE ? 8 : 12;
const PARRY_WIDTH = IS_PHONE ? 130 : 180;

interface PlayerControlsProps {
  playerNumber: 1 | 2;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onLightAttack: () => void;
  onHeavyAttack: () => void;
  onParryStart: () => void;
  onParryEnd: () => void;
  disabled?: boolean;
  heavyCooldownMs?: number;
}

export default function PlayerControls({
  playerNumber,
  onMoveLeft,
  onMoveRight,
  onLightAttack,
  onHeavyAttack,
  onParryStart,
  onParryEnd,
  disabled = false,
  heavyCooldownMs = 0,
}: PlayerControlsProps) {
  const isLeftSide = playerNumber === 1;
  const emoji = isLeftSide ? '🗑️' : '🤖';
  const label = isLeftSide ? 'P1' : 'P2';

  // Refs séparés pour chaque instance du composant
  const leftPressedRef = useRef(false);
  const rightPressedRef = useRef(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Démarrer/arrêter le mouvement continu
  useEffect(() => {
    if (disabled) return;

    const intervalId = setInterval(() => {
      if (leftPressedRef.current) {
        onMoveLeft();
      }
      if (rightPressedRef.current) {
        onMoveRight();
      }
    }, 30); // ~33 updates per second pour un mouvement fluide

    return () => clearInterval(intervalId);
  }, [onMoveLeft, onMoveRight, disabled]);

  // Animation de mise à l'échelle
  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: disabled ? 0.95 : 1,
      useNativeDriver: true,
    }).start();
  }, [disabled, scaleAnim]);

  // Enhanced press animation
  const handlePressIn = useCallback((buttonType: string) => {
    const anim = buttonType === 'dpad' ? scaleAnim : scaleAnim;
    Animated.spring(anim, {
      toValue: 0.85,
      friction: 3,
      tension: 100,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim]);

  const handlePressOut = useCallback((buttonType: string) => {
    const anim = buttonType === 'dpad' ? scaleAnim : scaleAnim;
    Animated.spring(anim, {
      toValue: disabled ? 0.95 : 1,
      friction: 3,
      tension: 100,
      useNativeDriver: true,
    }).start();
  }, [disabled, scaleAnim]);

  const handleLeftPressIn = useCallback(() => {
    if (!disabled) leftPressedRef.current = true;
  }, [disabled]);

  const handleLeftPressOut = useCallback(() => {
    leftPressedRef.current = false;
  }, []);

  const handleRightPressIn = useCallback(() => {
    if (!disabled) rightPressedRef.current = true;
  }, [disabled]);

  const handleRightPressOut = useCallback(() => {
    rightPressedRef.current = false;
  }, []);

  return (
    <Animated.View style={[
      styles.container,
      isLeftSide ? styles.containerLeft : styles.containerRight,
      { transform: [{ scale: scaleAnim }] },
    ]}>
      {/* Label du joueur - MIRRORED pour P2 */}
      <Text style={[
        styles.playerLabel,
        !isLeftSide && styles.playerLabelMirrored,
      ]}>{emoji} {label}</Text>

      {/* D-Pad avec support multi-touch */}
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

      {/* Actions */}
      <View style={styles.actionContainer}>
        <View style={styles.actionRow}>
          <Pressable
            style={({ pressed }) => [
              styles.actionButton,
              styles.lightButton,
              pressed && styles.buttonPressed,
              disabled && styles.disabled,
            ]}
            onPressIn={() => handlePressIn('action')}
            onPressOut={() => handlePressOut('action')}
            onPress={onLightAttack}
            disabled={disabled}
            accessibilityLabel={`Light attack for ${isLeftSide ? 'Player 1' : 'Player 2'}`}
            accessibilityHint="Perform a quick light attack"
            accessibilityRole="button"
          >
            <Text style={styles.actionEmoji}>👊</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.actionButton,
              styles.heavyButton,
              pressed && styles.buttonPressed,
              disabled && styles.disabled,
            ]}
            onPressIn={() => handlePressIn('action')}
            onPressOut={() => handlePressOut('action')}
            onPress={onHeavyAttack}
            disabled={disabled || (heavyCooldownMs > 0)}
            accessibilityLabel={`Heavy attack for ${isLeftSide ? 'Player 1' : 'Player 2'}`}
            accessibilityHint="Perform a powerful heavy attack"
            accessibilityRole="button"
          >
            <Text style={styles.actionEmoji}>💪</Text>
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
          onPressIn={() => {
            handlePressIn('parry');
            onParryStart();
          }}
          onPressOut={() => {
            handlePressOut('parry');
            onParryEnd();
          }}
          disabled={disabled}
        >
          <Text style={styles.actionEmoji}>🛡️</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    zIndex: 50,
  },
  containerLeft: {
    left: 0,
  },
  containerRight: {
    right: 0,
  },
  playerLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFF',
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 3,
    marginBottom: 8,
    textAlign: 'center',
  },
  playerLabelMirrored: {
    transform: [{ scaleX: -1 }],
  },
  dpadContainer: {
    flexDirection: 'row',
    gap: DPAD_GAP,
    marginBottom: 10,
    justifyContent: 'center',
  },
  dpadButton: {
    width: DPAD_SIZE,
    height: DPAD_SIZE,
    backgroundColor: '#2C3E50',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#1A252F',
    borderRadius: DPAD_SIZE / 2,
  },
  dpadLeft: {},
  dpadRight: {},
  dpadText: {
    fontSize: DPAD_SIZE * 0.45,
    color: '#FFF',
    fontWeight: 'bold',
  },
  actionContainer: {
    gap: ACTION_GAP,
  },
  actionRow: {
    flexDirection: 'row',
    gap: ACTION_GAP,
    justifyContent: 'center',
  },
  actionButton: {
    width: ACTION_SIZE,
    height: ACTION_SIZE,
    borderRadius: ACTION_SIZE / 2,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6,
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
    fontSize: IS_PHONE ? 12 : 14,
  },
});

