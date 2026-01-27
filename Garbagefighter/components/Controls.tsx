import React from 'react';
import { View, Pressable, Text, StyleSheet, Dimensions } from 'react-native';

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
}

export default function Controls({
  onMoveLeft,
  onMoveRight,
  onLightAttack,
  onHeavyAttack,
  onParryStart,
  onParryEnd,
  disabled = false,
}: ControlsProps) {
  return (
    <View style={styles.container}>
      {/* D-Pad Gauche (LEFT/RIGHT uniquement) */}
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

      {/* Boutons Action Droite */}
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
            <Text style={styles.actionLabel}>LIGHT</Text>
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
            <Text style={styles.actionLabel}>HEAVY</Text>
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
          <Text style={styles.actionLabel}>PARRY (HOLD)</Text>
        </Pressable>
      </View>
    </View>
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
  dpadLeft: {
    /* LEFT positionné à gauche */
  },
  dpadRight: {
    /* RIGHT positionné à droite */
  },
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
  pressed: {
    opacity: 0.7,
    transform: [{ scale: 0.92 }],
  },
  disabled: {
    opacity: 0.4,
  },
});

