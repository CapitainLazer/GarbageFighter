import React from 'react';
import { View, Pressable, Text, StyleSheet } from 'react-native';

interface ControlsProps {
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onLightAttack: () => void;
  onHeavyAttack: () => void;
  onParry: () => void;
  disabled?: boolean;
}

export default function Controls({
  onMoveLeft,
  onMoveRight,
  onLightAttack,
  onHeavyAttack,
  onParry,
  disabled = false,
}: ControlsProps) {
  return (
    <View style={styles.container}>
      {/* Contrôles de mouvement (gauche) */}
      <View style={styles.moveControls}>
        <Pressable
          style={({ pressed }) => [
            styles.moveButton,
            pressed && styles.pressed,
            disabled && styles.disabled,
          ]}
          onPress={onMoveLeft}
          disabled={disabled}
        >
          <Text style={styles.moveButtonText}>←</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.moveButton,
            pressed && styles.pressed,
            disabled && styles.disabled,
          ]}
          onPress={onMoveRight}
          disabled={disabled}
        >
          <Text style={styles.moveButtonText}>→</Text>
        </Pressable>
      </View>

      {/* Contrôles d'action (droite) */}
      <View style={styles.actionControls}>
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
            <Text style={styles.actionButtonText}>👊</Text>
            <Text style={styles.actionLabel}>Light</Text>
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
            <Text style={styles.actionButtonText}>💪</Text>
            <Text style={styles.actionLabel}>Heavy</Text>
          </Pressable>
        </View>
        <Pressable
          style={({ pressed }) => [
            styles.actionButton,
            styles.parryButton,
            pressed && styles.pressed,
            disabled && styles.disabled,
          ]}
          onPress={onParry}
          disabled={disabled}
        >
          <Text style={styles.actionButtonText}>🛡️</Text>
          <Text style={styles.actionLabel}>Parry</Text>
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
    paddingHorizontal: 20,
  },
  moveControls: {
    flexDirection: 'row',
    gap: 15,
  },
  moveButton: {
    width: 70,
    height: 70,
    backgroundColor: '#2C3E50',
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#34495E',
  },
  moveButtonText: {
    fontSize: 32,
    color: '#ECF0F1',
  },
  actionControls: {
    gap: 10,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionButton: {
    width: 70,
    height: 70,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#000',
  },
  lightButton: {
    backgroundColor: '#3498DB',
  },
  heavyButton: {
    backgroundColor: '#E74C3C',
  },
  parryButton: {
    backgroundColor: '#F39C12',
    width: 150,
  },
  actionButtonText: {
    fontSize: 28,
  },
  actionLabel: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#FFF',
    marginTop: 2,
  },
  pressed: {
    opacity: 0.6,
    transform: [{ scale: 0.95 }],
  },
  disabled: {
    opacity: 0.3,
  },
});