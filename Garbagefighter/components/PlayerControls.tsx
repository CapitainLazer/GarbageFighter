import React from 'react';
import { View, Pressable, Text, StyleSheet, Dimensions } from 'react-native';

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
}: PlayerControlsProps) {
  const isLeftSide = playerNumber === 1;
  const emoji = isLeftSide ? '🗑️' : '🤖';
  const label = isLeftSide ? 'P1' : 'P2';

  return (
    <View style={[
      styles.container,
      isLeftSide ? styles.containerLeft : styles.containerRight,
    ]}>
      {/* Label du joueur */}
      <Text style={styles.playerLabel}>{emoji} {label}</Text>

      {/* D-Pad */}
      <View style={styles.dpadContainer}>
        <Pressable
          style={({ pressed }) => [
            styles.dpadButton,
            styles.dpadLeft,
            pressed && styles.pressed,
            disabled && styles.disabled,
          ]}
          onPress={onMoveLeft}
          disabled={disabled}
        >
          <Text style={styles.dpadText}>◀</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.dpadButton,
            styles.dpadRight,
            pressed && styles.pressed,
            disabled && styles.disabled,
          ]}
          onPress={onMoveRight}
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
              pressed && styles.pressed,
              disabled && styles.disabled,
            ]}
            onPress={onLightAttack}
            disabled={disabled}
          >
            <Text style={styles.actionEmoji}>👊</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.actionButton,
              styles.heavyButton,
              pressed && styles.pressed,
              disabled && styles.disabled,
            ]}
            onPress={onHeavyAttack}
            disabled={disabled}
          >
            <Text style={styles.actionEmoji}>💪</Text>
          </Pressable>
        </View>
        <Pressable
          style={({ pressed }) => [
            styles.actionButton,
            styles.parryButton,
            (pressed) && styles.parryActive,
            disabled && styles.disabled,
          ]}
          onPressIn={onParryStart}
          onPressOut={onParryEnd}
          disabled={disabled}
        >
          <Text style={styles.actionEmoji}>🛡️</Text>
        </Pressable>
      </View>
    </View>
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
  pressed: {
    opacity: 0.7,
    transform: [{ scale: 0.92 }],
  },
  disabled: {
    opacity: 0.4,
  },
});

