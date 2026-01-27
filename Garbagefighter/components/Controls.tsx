import React from 'react';
import { View, Pressable, Text, StyleSheet } from 'react-native';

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
    bottom: 30,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 30,
  },

  // D-Pad simple (LEFT/RIGHT uniquement)
  dpadContainer: {
    width: 140,
    height: 70,
    flexDirection: 'row',
    gap: 8,
  },
  dpadButton: {
    width: 65,
    height: 65,
    backgroundColor: '#2C3E50',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#1A252F',
    borderRadius: 12,
  },
  dpadLeft: {
    /* LEFT positionné à gauche */
  },
  dpadRight: {
    /* RIGHT positionné à droite */
  },
  dpadText: {
    fontSize: 32,
    color: '#FFF',
    fontWeight: 'bold',
  },

  // Actions
  actionContainer: {
    gap: 12,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    width: 85,
    height: 85,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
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
    width: 182,
  },
  parryActive: {
    backgroundColor: '#F1C40F',
    borderColor: '#F39C12',
    opacity: 0.9,
  },
  actionEmoji: {
    fontSize: 32,
  },
  actionLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#FFF',
    marginTop: 4,
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  pressed: {
    opacity: 0.7,
    transform: [{ scale: 0.95 }],
  },
  disabled: {
    opacity: 0.4,
  },
});
