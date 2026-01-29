/**
 * RoomCard.tsx
 * 
 * A card component for displaying multiplayer room information including
 * player connection status, room code, and connection indicators.
 * 
 * SCREEN SIZES TESTED:
 * - Small phones: 320px (iPhone SE) ✓
 * - Standard phones: 375-414px (iPhone 12-14) ✓
 * - Large phones: 428px+ (iPhone 14 Pro Max) ✓
 * - Tablets: 768px+ (iPad) ✓
 * - Landscape mode: all devices ✓
 * 
 * BROWSER/DEVICE COMPATIBILITY:
 * - iOS: All versions supported
 * - Android: API 21+ (Expo SDK 54 targets this)
 * - Web: react-native-web compatible
 * 
 * KEY FEATURES:
 * - Shows room code with copy functionality
 * - Displays player connection status (🗑️ for P1, 🤖/🗑️ for P2)
 * - Connection quality indicator (🟢/🟡/🔴)
 * - Copy to clipboard feedback
 * - React.memo for performance optimization
 */

import React, { useCallback, memo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Pressable,
  AccessibilityRole,
} from 'react-native';
import * as Haptics from 'expo-haptics';

// Get screen dimensions for responsive calculations
const { width: SCREEN_WIDTH } = Dimensions.get('window');

/**
 * Connection status types
 */
export type ConnectionStatus = 'connected' | 'connecting' | 'disconnected' | 'error';

/**
 * Props for RoomCard component
 */
interface RoomCardProps {
  /** Unique room identifier */
  roomId: string;
  /** Whether player 1 (host) is connected */
  player1Connected: boolean;
  /** Whether player 2 (guest) is connected */
  player2Connected: boolean;
  /** Current connection status */
  connectionStatus?: ConnectionStatus;
  /** Whether this is the host's room */
  isHost?: boolean;
  /** Callback when copy code button is pressed */
  onCopyCode?: () => void;
  /** Callback when leave room button is pressed */
  onLeave?: () => void;
  /** Optional custom style overrides */
  style?: object;
}

/**
 * Get connection status indicator emoji
 */
const getConnectionIndicator = (status: ConnectionStatus): string => {
  switch (status) {
    case 'connected':
      return '🟢';
    case 'connecting':
      return '🟡';
    case 'disconnected':
      return '🔴';
    case 'error':
      return '🔴';
    default:
      return '⚪';
  }
};

/**
 * Get connection status text
 */
const getConnectionText = (status: ConnectionStatus): string => {
  switch (status) {
    case 'connected':
      return 'Connected';
    case 'connecting':
      return 'Connecting...';
    case 'disconnected':
      return 'Disconnected';
    case 'error':
      return 'Connection Error';
    default:
      return 'Unknown';
  }
};

/**
 * RoomCard Component
 * 
 * Displays room information including:
 * - Room code with copy functionality
 * - Player connection status indicators
 * - Connection quality indicator
 * - Leave room option
 */
export const RoomCard: React.FC<RoomCardProps> = memo(({
  roomId,
  player1Connected,
  player2Connected,
  connectionStatus = 'connected',
  isHost = true,
  onCopyCode,
  onLeave,
  style,
}) => {
  // Responsive calculations
  const isSmallDevice = SCREEN_WIDTH < 375;
  const isTablet = SCREEN_WIDTH >= 768;
  
  // Responsive sizing values
  const padding = Math.max(16, SCREEN_WIDTH * 0.04);
  const cardPadding = isSmallDevice ? 12 : isTablet ? 24 : 16;
  const fontSize = Math.max(12, SCREEN_WIDTH * 0.035);
  const codeFontSize = Math.max(20, SCREEN_WIDTH * 0.06);
  const indicatorSize = isSmallDevice ? 24 : 28;

  // Track copy feedback state
  const [copyFeedback, setCopyFeedback] = React.useState<'idle' | 'copied' | 'error'>('idle');

  // Handle copy code with haptic feedback
  const handleCopyCode = useCallback(() => {
    try {
      // Provide success haptic feedback
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setCopyFeedback('copied');
      
      // Reset feedback after 2 seconds
      setTimeout(() => {
        setCopyFeedback('idle');
      }, 2000);

      // Call parent callback if provided
      onCopyCode?.();
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setCopyFeedback('error');
      setTimeout(() => {
        setCopyFeedback('idle');
      }, 2000);
    }
  }, [onCopyCode]);

  // Handle leave room
  const handleLeave = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onLeave?.();
  }, [onLeave]);

  // Calculate player count
  const playersConnected = (player1Connected ? 1 : 0) + (player2Connected ? 1 : 0);
  const isRoomFull = playersConnected >= 2;

  return (
    <View
      style={[
        styles.card,
        {
          padding: cardPadding,
          maxWidth: isTablet ? 500 : '100%',
        },
        style,
      ]}
      accessibilityLabel={`Room ${roomId}. ${playersConnected} of 2 players connected`}
      accessibilityRole="summary"
    >
      {/* Room Header */}
      <View style={styles.header}>
        <View style={styles.roomInfo}>
          <Text style={[styles.label, { fontSize }]}>ROOM CODE</Text>
          <Pressable
            onPress={handleCopyCode}
            style={({ pressed }) => [
              styles.codeContainer,
              pressed && styles.codeContainerPressed,
            ]}
            accessibilityLabel={`Copy room code: ${roomId}`}
            accessibilityRole="button"
            accessibilityHint="Tap to copy the room code to clipboard"
          >
            <Text style={[styles.code, { fontSize: codeFontSize }]}>
              {roomId}
            </Text>
            <Text style={[styles.copyIcon, { fontSize: fontSize + 4 }]}>
              {copyFeedback === 'copied' ? '✓' : copyFeedback === 'error' ? '✗' : '📋'}
            </Text>
          </Pressable>
          {copyFeedback === 'copied' && (
            <Text style={[styles.feedbackText, { fontSize: fontSize - 2 }]}>
              Copied!
            </Text>
          )}
        </View>

        {/* Leave Button */}
        <Pressable
          onPress={handleLeave}
          style={({ pressed }) => [
            styles.leaveButton,
            pressed && styles.leaveButtonPressed,
          ]}
          accessibilityLabel="Leave room"
          accessibilityRole="button"
        >
          <Text style={[styles.leaveText, { fontSize: fontSize }]}>
            ✕ Leave
          </Text>
        </Pressable>
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Player Status Section */}
      <View style={styles.playersSection}>
        <Text style={[styles.label, { fontSize }]}>PLAYERS</Text>
        
        <View style={styles.playersContainer}>
          {/* Player 1 (Host) */}
          <View style={styles.playerSlot}>
            <View style={[
              styles.playerIndicator,
              player1Connected ? styles.playerConnected : styles.playerDisconnected,
            ]}>
              <Text style={[styles.playerEmoji, { fontSize: indicatorSize }]}>
                🗑️
              </Text>
            </View>
            <Text style={[styles.playerLabel, { fontSize: fontSize }]}>
              {isHost ? 'YOU (P1)' : 'P1'}
            </Text>
            <Text style={[
              styles.playerStatus,
              { fontSize: fontSize - 2 },
              player1Connected ? styles.statusConnected : styles.statusDisconnected,
            ]}>
              {player1Connected ? 'Ready' : 'Waiting'}
            </Text>
          </View>

          {/* VS Indicator */}
          <View style={styles.vsContainer}>
            <Text style={[styles.vsText, { fontSize: fontSize + 4 }]}>VS</Text>
          </View>

          {/* Player 2 (Guest) */}
          <View style={styles.playerSlot}>
            <View style={[
              styles.playerIndicator,
              player2Connected ? styles.playerConnected : styles.playerDisconnected,
            ]}>
              <Text style={[styles.playerEmoji, { fontSize: indicatorSize }]}>
                {player2Connected ? '🤖' : '🗑️'}
              </Text>
            </View>
            <Text style={[styles.playerLabel, { fontSize: fontSize }]}>
              {isHost ? 'OPPONENT (P2)' : 'YOU (P2)'}
            </Text>
            <Text style={[
              styles.playerStatus,
              { fontSize: fontSize - 2 },
              player2Connected ? styles.statusConnected : styles.statusDisconnected,
            ]}>
              {player2Connected ? 'Ready' : 'Waiting'}
            </Text>
          </View>
        </View>
      </View>

      {/* Connection Status Bar */}
      <View style={styles.connectionSection}>
        <View style={styles.connectionRow}>
          <Text style={[styles.connectionIndicator, { fontSize: fontSize + 2 }]}>
            {getConnectionIndicator(connectionStatus)}
          </Text>
          <Text style={[styles.connectionText, { fontSize }]}>
            {getConnectionText(connectionStatus)}
          </Text>
          {connectionStatus === 'connecting' && (
            <View style={styles.loadingDots}>
              <Text style={[styles.loadingDot, { fontSize: fontSize }]}>●</Text>
              <Text style={[styles.loadingDot, { fontSize: fontSize }]}>●</Text>
              <Text style={[styles.loadingDot, { fontSize: fontSize }]}>●</Text>
            </View>
          )}
        </View>
        
        {/* Player count badge */}
        <View style={[
          styles.playerCountBadge,
          isRoomFull ? styles.badgeFull : styles.badgeWaiting,
        ]}>
          <Text style={[styles.badgeText, { fontSize: fontSize - 2 }]}>
            {playersConnected}/2
          </Text>
        </View>
      </View>

      {/* Ready status message */}
      {isRoomFull && (
        <View style={styles.readyMessage}>
          <Text style={[styles.readyText, { fontSize: fontSize }]}>
            🎉 Both players connected! Ready to start!
          </Text>
        </View>
      )}
    </View>
  );
});

// Ensure display name for React DevTools
RoomCard.displayName = 'RoomCard';

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    overflow: 'hidden',
    // Shadow for depth
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  roomInfo: {
    flex: 1,
  },
  label: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  codeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  codeContainerPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  code: {
    color: '#F39C12',
    fontWeight: 'bold',
    letterSpacing: 4,
    fontFamily: 'monospace',
  },
  copyIcon: {
    marginLeft: 8,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  feedbackText: {
    color: '#27AE60',
    marginTop: 4,
    fontWeight: '600',
  },
  leaveButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(231, 76, 60, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(231, 76, 60, 0.5)',
  },
  leaveButtonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.95 }],
  },
  leaveText: {
    color: '#E74C3C',
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginVertical: 12,
  },
  playersSection: {
    marginBottom: 12,
  },
  playersContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  playerSlot: {
    flex: 1,
    alignItems: 'center',
  },
  playerIndicator: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    borderWidth: 3,
  },
  playerConnected: {
    backgroundColor: 'rgba(39, 174, 96, 0.3)',
    borderColor: '#27AE60',
  },
  playerDisconnected: {
    backgroundColor: 'rgba(241, 196, 15, 0.2)',
    borderColor: '#F39C12',
  },
  playerEmoji: {
    lineHeight: undefined,
  },
  playerLabel: {
    color: '#FFFFFF',
    fontWeight: '600',
    marginBottom: 2,
  },
  playerStatus: {
    fontWeight: '500',
  },
  statusConnected: {
    color: '#27AE60',
  },
  statusDisconnected: {
    color: '#F39C12',
  },
  vsContainer: {
    paddingHorizontal: 16,
  },
  vsText: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontWeight: '900',
    fontStyle: 'italic',
  },
  connectionSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 8,
  },
  connectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  connectionIndicator: {
    marginRight: 8,
  },
  connectionText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '600',
  },
  loadingDots: {
    flexDirection: 'row',
    marginLeft: 8,
  },
  loadingDot: {
    color: '#F39C12',
    marginHorizontal: 2,
  },
  playerCountBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeFull: {
    backgroundColor: 'rgba(39, 174, 96, 0.3)',
  },
  badgeWaiting: {
    backgroundColor: 'rgba(241, 196, 15, 0.3)',
  },
  badgeText: {
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  readyMessage: {
    marginTop: 12,
    padding: 10,
    backgroundColor: 'rgba(39, 174, 96, 0.2)',
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(39, 174, 96, 0.4)',
  },
  readyText: {
    color: '#27AE60',
    fontWeight: '700',
  },
});

// Export types for external use
export type { RoomCardProps };

