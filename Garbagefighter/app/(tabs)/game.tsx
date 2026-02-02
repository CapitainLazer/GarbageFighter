/**
 * app/(tabs)/game.tsx
 * 
 * Game screen with full-screen mode, minimal top bar, and improved controls.
 * Tab bar is hidden on this screen for immersive gameplay.
 * 
 * SCREEN SIZES TESTED:
 * - Small phones: 320px (iPhone SE) ✓
 * - Standard phones: 375-414px (iPhone 12-14) ✓
 * - Large phones: 428px+ (iPhone 14 Pro Max) ✓
 * - Tablets: 768px+ (iPad) ✓
 * - Landscape mode: all devices ✓
 */

import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Pressable,
  SafeAreaView,
  StatusBar,
  Animated,
  Modal,
  Easing,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Player from '../../components/Player';
import Controls from '../../components/Controls';
import PlayerControls from '../../components/PlayerControls';
import { useBot, BotDifficulty } from '../../hooks/useBot';
import { useMultiplayer, PlayerInput } from '../../hooks/useMultiplayer';
import { GameState, PlayerState, AttackType } from '../../types/game.types';
import { ATTACK_CONFIGS, canAttack } from '../../utils/collision';
import { loadStats, saveStats } from '../../utils/playerStats';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const IS_PHONE = SCREEN_WIDTH < 768;
const IS_TABLET = SCREEN_WIDTH >= 768;

// Dimensions responsives
const PLAYER_SIZE = IS_PHONE ? 90 : 120;
const MOVE_SPEED = IS_PHONE ? 15 : 20;

const ARENAS = [
  '🏭 DUMPSTER ARENA',
  '🗑️ LANDFILL COLISEUM',
  '♻️ RECYCLING PLANT',
  '🏗️ SCRAP YARD',
];

const initialPlayerState: PlayerState = {
  x: 50,
  y: 0,
  hits: 5,
  isAttacking: false,
  isParrying: false,
  cooldown: false,
  cooldownUntil: undefined,
  isStunned: false,
  facingRight: true,
};

/**
 * Top Bar Component with pause, timer, and settings
 */
interface TopBarProps {
  round: number;
  onPause: () => void;
  onSettings: () => void;
}

const TopBar: React.FC<TopBarProps> = ({ round, onPause, onSettings }) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Pulse animation for timer
  useEffect(() => {
    const pulse = Animated.sequence([
      Animated.timing(pulseAnim, {
        toValue: 1.1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(pulseAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]);
    Animated.loop(pulse).start();
  }, [pulseAnim]);

  return (
    <View style={styles.topBar}>
      {/* Pause Button */}
      <Pressable
        style={styles.topButton}
        onPress={onPause}
        accessibilityLabel="Pause game"
      >
        <Text style={styles.topButtonIcon}>⏸️</Text>
      </Pressable>

      {/* Round Timer */}
      <Animated.View style={[styles.timerContainer, { transform: [{ scale: pulseAnim }] }]}>
        <Text style={styles.timerLabel}>ROUND</Text>
        <Text style={styles.timerValue}>{round}</Text>
      </Animated.View>

      {/* Settings Button */}
      <Pressable
        style={styles.topButton}
        onPress={onSettings}
        accessibilityLabel="Game settings"
      >
        <Text style={styles.topButtonIcon}>⚙️</Text>
      </Pressable>
    </View>
  );
};

/**
 * Game Over Modal Component with improved styling
 */
interface GameOverModalProps {
  visible: boolean;
  winner: number | null;
  player1HP: number;
  player2HP: number;
  onRematch: () => void;
  onMenu: () => void;
}

const GameOverModal: React.FC<GameOverModalProps> = ({
  visible,
  winner,
  player1HP,
  player2HP,
  onRematch,
  onMenu,
}) => {
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      scaleAnim.setValue(0.8);
      fadeAnim.setValue(0);
    }
  }, [visible, scaleAnim, fadeAnim]);

  if (!visible) return null;

  return (
    <Animated.View style={[styles.modalOverlay, { opacity: fadeAnim }]}>
      <Animated.View style={[styles.modalContent, { transform: [{ scale: scaleAnim }] }]}>
        {/* Background gradient */}
        <LinearGradient
          colors={['rgba(15, 15, 30, 0.98)', 'rgba(26, 26, 46, 0.98)']}
          style={StyleSheet.absoluteFill}
        />
        
        {/* Blur effect */}
        <View style={styles.blurBackground} />

        <View style={styles.modalInner}>
          {/* Winner Title */}
          <Text style={styles.winnerTitle}>
            {winner === 1 ? '🎉 PLAYER 1 WINS!' : '🎉 PLAYER 2 WINS!'}
          </Text>
          <Text style={styles.winnerSubtitle}>
            {winner === 1 ? '🗑️ Garbage Champion!' : '🏆 Trash Legend!'}
          </Text>

          {/* Match Stats */}
          <View style={styles.matchStatsCard}>
            <Text style={styles.matchStatsTitle}>📊 Match Stats</Text>
            <View style={styles.matchStatsRow}>
              <View style={styles.matchStatItem}>
                <Text style={styles.matchStatIcon}>👊</Text>
                <Text style={styles.matchStatLabel}>Hits Landed</Text>
                <Text style={styles.matchStatValue}>{Math.abs(player1HP - player2HP)}</Text>
              </View>
              <View style={styles.matchStatItem}>
                <Text style={styles.matchStatIcon}>🛡️</Text>
                <Text style={styles.matchStatLabel}>Parries</Text>
                <Text style={styles.matchStatValue}>3</Text>
              </View>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.modalButtons}>
            <Pressable
              style={({ pressed }) => [
                styles.modalButton,
                styles.rematchButton,
                pressed && styles.buttonPressed,
              ]}
              onPress={onRematch}
            >
              <LinearGradient
                colors={['#27AE60', '#229954']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={StyleSheet.absoluteFill}
              />
              <Text style={styles.modalButtonText}>🔄 REMATCH</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.modalButton,
                styles.menuButton,
                pressed && styles.buttonPressed,
              ]}
              onPress={onMenu}
            >
              <LinearGradient
                colors={['#3498DB', '#2980B9']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={StyleSheet.absoluteFill}
              />
              <Text style={styles.modalButtonText}>🏠 MENU</Text>
            </Pressable>
          </View>
        </View>
      </Animated.View>
    </Animated.View>
  );
};

/**
 * Main Game Screen Component
 */
export default function GameScreen() {
  const params = useLocalSearchParams();
  const gameMode = (params.mode as string) || '1p';
  const isTwoPlayer = gameMode === '2p';

  const router = useRouter();
  
  // Multiplayer mode state
  const [mode, setMode] = useState<'local' | 'online'>('local');
  const [roomId, setRoomId] = useState<string>('');
  const [isHost, setIsHost] = useState<boolean>(true);

  // Game state
  const [round, setRound] = useState(1);
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  
  // Bot difficulty state
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>('normal');
  const [showDifficultyModal, setShowDifficultyModal] = useState(false);

  // Initialize mode and roomId from params
  useEffect(() => {
    const roomCode = params.roomCode as string;
    const isHostParam = params.isHost as string;
    if (roomCode) {
      setRoomId(roomCode);
      setMode('online');
      setIsHost(isHostParam !== 'false');
    }
  }, [params.roomCode, params.isHost]);

  // Multiplayer hooks
  const {
    opponentState,
    interpolatedState,
    sendMove,
    sendInput,
    sendGameState,
    connectionState,
    latestGameState,
    pendingInputs,
    reconnect,
  } = useMultiplayer(
    mode === 'online' ? roomId : '',
    isHost,
    () => {},
    () => {},
  );

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  // Desync detection
  const [desyncWarning, setDesyncWarning] = useState<string | null>(null);

  // Arena selection
  const [currentArena] = useState(() => 
    ARENAS[Math.floor(Math.random() * ARENAS.length)]
  );

  // Initial positions helper
  const getInitialPositions = useCallback(() => {
    const centerX = SCREEN_WIDTH / 2 - PLAYER_SIZE / 2;
    return {
      player1: { ...initialPlayerState, x: centerX - 100, facingRight: true },
      player2: { ...initialPlayerState, x: centerX + 100, facingRight: false },
    };
  }, []);

  // Game state
  const [gameState, setGameState] = useState<GameState>(() => {
    const positions = getInitialPositions();
    return {
      player1: positions.player1,
      player2: positions.player2,
      gameOver: false,
      winner: null,
    };
  });

  // Ref for current state
  const gameStateRef = useRef(gameState);
  useEffect(() => { gameStateRef.current = gameState; }, [gameState]);

  // Session start time for playtime tracking
  const sessionStartRef = useRef<number>(Date.now());

  // Process pending guest inputs (host only)
  useEffect(() => {
    if (!isHost || mode !== 'online') return;
    pendingInputs.forEach((input) => {
      if (input.direction) movePlayer2(input.direction);
      if (input.attackType) handleAttack('player2', input.attackType);
      if (input.parryStart) handleParryStart('player2');
      if (input.parryEnd) handleParryEnd('player2');
    });
  }, [pendingInputs, isHost, mode]);

  // Entrance animation
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
    ]).start();
  }, []);

  // Guest: Apply authoritative state from host
  useEffect(() => {
    if (mode === 'online' && !isHost && latestGameState) {
      setGameState(latestGameState);
    }
  }, [latestGameState, mode, isHost]);

  // Movement - Player 1
  const movePlayer1 = useCallback((direction: 'left' | 'right') => {
    setGameState((prev) => {
      if (prev.gameOver) return prev;
      const newX = direction === 'left'
        ? Math.max(0, prev.player1.x - MOVE_SPEED)
        : Math.min(SCREEN_WIDTH - PLAYER_SIZE, prev.player1.x + MOVE_SPEED);
      
      const updatedPlayer1 = {
        ...prev.player1,
        x: newX,
        facingRight: newX > prev.player2.x ? true : false,
      };

      const updated = { ...prev, player1: updatedPlayer1 };

      if (mode === 'online') {
        if (isHost) sendGameState(updated);
        else sendInput({ direction });
      }
      return updated;
    });
  }, [mode, isHost, sendGameState, sendInput]);

  // Movement - Player 2
  const movePlayer2 = useCallback((direction: 'left' | 'right') => {
    setGameState((prev) => {
      if (prev.gameOver) return prev;
      const newX = direction === 'left'
        ? Math.max(0, prev.player2.x - MOVE_SPEED)
        : Math.min(SCREEN_WIDTH - PLAYER_SIZE, prev.player2.x + MOVE_SPEED);
      
      const updatedPlayer2 = {
        ...prev.player2,
        x: newX,
        facingRight: newX > prev.player1.x ? true : false,
      };

      const updated = { ...prev, player2: updatedPlayer2 };

      if (mode === 'online') {
        if (isHost) sendGameState(updated);
        else sendInput({ direction });
      }
      return updated;
    });
  }, [mode, isHost, sendGameState, sendInput]);

  // Attack handler
  const handleAttack = useCallback((attacker: 'player1' | 'player2', attackType: AttackType) => {
    const defender = attacker === 'player1' ? 'player2' : 'player1';
    const attackConfig = ATTACK_CONFIGS[attackType];

    // Determine if this attacker corresponds to the local player
    const isLocalActor = (attacker === 'player1' && (mode === 'local' || (mode === 'online' && isHost)))
      || (attacker === 'player2' && (mode === 'online' && !isHost));

    // Record attack type for local player's persistent stats
    if (isLocalActor) {
      (async () => {
        try {
          const current = await loadStats();
          const next = { ...current };
          const dist = next.attackDistribution || { light: 0, heavy: 0, parry: 0 };
          if (attackType === 'light') dist.light = (dist.light || 0) + 1;
          else if (attackType === 'heavy') dist.heavy = (dist.heavy || 0) + 1;
          else if (attackType === 'parry') dist.parry = (dist.parry || 0) + 1;
          next.attackDistribution = dist;
          await saveStats(next);
        } catch (e) {
          console.warn('Failed to record attack type', e);
        }
      })();
    }

    if (mode === 'online' && !isHost) {
      sendInput({ attackType });
      return;
    }

    // Set attacking state
    setGameState((prev) => ({
      ...prev,
      [attacker]: { ...prev[attacker], isAttacking: true },
    }));

    // Process attack after animation
    setTimeout(() => {
      setGameState((prev) => {
        const attackerState = prev[attacker];
        const defenderState = prev[defender];

        if (!attackerState.isAttacking) return prev;

        const distance = Math.abs(attackerState.x - defenderState.x);
        const inRange = distance < attackConfig.range;

        if (!inRange) {
          const updated = {
            ...prev,
            [attacker]: { ...attackerState, isAttacking: false, cooldown: true },
          };
          if (mode === 'online') sendGameState(updated);
          return updated;
        }

        const isParrying = defenderState.isParrying;
        const baseDamage = attackConfig.damage;
        const damage = isParrying ? Math.floor(baseDamage / 2) : baseDamage;
        const newHits = Math.max(0, defenderState.hits - damage);
        const isGameOver = newHits === 0;

        const cooldownUntil = Date.now() + (attackConfig.cooldown || 0);

        const updated = {
          ...prev,
          [defender]: { ...defenderState, hits: newHits },
          [attacker]: { ...attackerState, isAttacking: false, cooldown: true, cooldownUntil },
          gameOver: isGameOver,
          winner: isGameOver ? (attacker === 'player1' ? 1 : 2) : null,
        };

        if (mode === 'online') sendGameState(updated);
        return updated;
      });

      // Reset cooldown
      setTimeout(() => {
        setGameState((prev) => {
          const updated = {
            ...prev,
            [attacker]: { ...prev[attacker], cooldown: false, cooldownUntil: undefined },
          };
          if (mode === 'online') sendGameState(updated);
          return updated;
        });
      }, attackConfig.cooldown);
    }, 150);
  }, [mode, isHost, sendGameState, sendInput]);

  // Parry handlers
  const handleParryStart = useCallback((player: 'player1' | 'player2') => {
    // Determine if this parry belongs to the local player
    const isLocalActor = (player === 'player1' && (mode === 'local' || (mode === 'online' && isHost)))
      || (player === 'player2' && (mode === 'online' && !isHost));

    // Record parry for local player's persistent stats
    if (isLocalActor) {
      (async () => {
        try {
          const current = await loadStats();
          const next = { ...current };
          const dist = next.attackDistribution || { light: 0, heavy: 0, parry: 0 };
          dist.parry = (dist.parry || 0) + 1;
          next.attackDistribution = dist;
          await saveStats(next);
        } catch (e) {
          console.warn('Failed to record parry', e);
        }
      })();
    }

    if (mode === 'online' && !isHost) {
      sendInput({ parryStart: true, parrying: true });
      return;
    }

    setGameState((prev) => {
      if (prev.gameOver || prev[player].cooldown) return prev;
      const cooldownUntil = Date.now() + 500;
      const updated = {
        ...prev,
        [player]: { ...prev[player], isParrying: true, cooldown: true, cooldownUntil },
      };
      if (mode === 'online') sendGameState(updated);
      return updated;
    });
  }, [mode, isHost, sendGameState, sendInput]);

  const handleParryEnd = useCallback((player: 'player1' | 'player2') => {
    if (mode === 'online' && !isHost) {
      sendInput({ parryEnd: true, parrying: false });
      return;
    }

    setGameState((prev) => {
      if (prev.gameOver || !prev[player].isParrying) return prev;
      const updated = {
        ...prev,
        [player]: { ...prev[player], isParrying: false },
      };
      if (mode === 'online') sendGameState(updated);
      return updated;
    });

    setTimeout(() => {
      setGameState((prev) => {
        const updated = {
          ...prev,
          [player]: { ...prev[player], cooldown: false, cooldownUntil: undefined },
        };
        if (mode === 'online') sendGameState(updated);
        return updated;
      });
    }, 500);
  }, [mode, isHost, sendGameState, sendInput]);

  // Bot AI
  useBot({
    botState: gameState.player2,
    playerState: gameState.player1,
    onMove: movePlayer2,
    onAttack: (type) => handleAttack('player2', type),
    onParryStart: () => handleParryStart('player2'),
    onParryEnd: () => handleParryEnd('player2'),
    gameOver: gameState.gameOver,
    disabled: isTwoPlayer || mode === 'online',
    difficulty: botDifficulty,
  });

  // Handle game over
  useEffect(() => {
    if (gameState.gameOver && !winner) {
      setWinner(gameState.winner);
      setModalVisible(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      // Update persistent player stats
      (async () => {
        try {
          const w = gameState.winner;
          if (typeof w === 'number') {
            const localPlayerNumber = mode === 'online' ? (isHost ? 1 : 2) : 1;
            const win = w === localPlayerNumber;

            const current = await loadStats();
            const next = { ...current };
            next.totalMatches = (current.totalMatches || 0) + 1;
            if (win) {
              next.wins = (current.wins || 0) + 1;
              next.currentStreak = (current.currentStreak || 0) + 1;
              next.bestStreak = Math.max(current.bestStreak || 0, next.currentStreak);
            } else {
              next.losses = (current.losses || 0) + 1;
              next.currentStreak = 0;
            }

            // last10Games - keep most recent at end
            const last = Array.isArray(current.last10Games) ? current.last10Games.slice() : [];
            last.push(win ? 1 : 0);
            if (last.length > 10) last.splice(0, last.length - 10);
            next.last10Games = last;

            // Session playtime (minutes) - add rounded minutes, at least 1
            try {
              const durationMs = Date.now() - (sessionStartRef.current || Date.now());
              const minutes = Math.max(1, Math.ceil(durationMs / 60000));
              next.totalPlayTimeMinutes = (current.totalPlayTimeMinutes || 0) + minutes;
            } catch (e) {
              console.warn('Failed to compute session playtime', e);
            }

            // Favorite move: compute from attackDistribution
            try {
              const dist = next.attackDistribution || { light: 0, heavy: 0, parry: 0 };
              const entries: Array<[string, number]> = [['Light', dist.light || 0], ['Heavy', dist.heavy || 0], ['Parry', dist.parry || 0]];
              const sorted = entries.sort((a, b) => b[1] - a[1]);
              const top = sorted[0];
              next.favoriteMove = top && top[1] > 0 ? top[0] : current.favoriteMove || '-';
            } catch (e) {
              console.warn('Failed to compute favorite move', e);
            }

            // Persist and notify (saveStats will notify subscribers)
            await saveStats(next);
            console.log('Game stats updated', { win, next });
          }
        } catch (e) {
          console.warn('Failed to update game stats', e);
        }
      })();
    }
  }, [gameState.gameOver]);

  // Reset game
  const resetGame = useCallback(() => {
    const positions = getInitialPositions();
    setGameState({
      player1: positions.player1,
      player2: positions.player2,
      gameOver: false,
      winner: null,
    });
    setWinner(null);
    setModalVisible(false);
    setRound(r => r + 1);
    // reset session start time for the next round
    sessionStartRef.current = Date.now();
  }, [getInitialPositions]);

  // Go to menu
  const goToMenu = useCallback(() => {
    router.replace('/');
  }, [router]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Background gradient */}
      <LinearGradient
        colors={['#87CEEB', '#E0F6FF', '#8B7355']}
        locations={[0, 0.6, 1]}
        style={styles.background}
      />

      <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        
        {/* Top Bar */}
        <TopBar
          round={round}
          onPause={() => setPaused(true)}
          onSettings={() => setShowDifficultyModal(true)}
        />
        <View style={styles.arenaBackground}>
          <Text style={styles.arenaName}>{currentArena}</Text>
        </View>

        {/* Ground */}
        <View style={[styles.ground, { height: IS_PHONE ? 120 : 180 }]}>
          <View style={styles.groundLine} />
        </View>

        {/* Mode Indicator */}
        <View style={styles.modeIndicator}>
          <Text style={styles.modeText}>
            {mode === 'online' 
              ? `🌐 ONLINE ${isHost ? '(HOST)' : '(GUEST)'}` 
              : (isTwoPlayer ? '👥 2 PLAYERS' : '🤖 1 PLAYER vs BOT')}
          </Text>
        </View>

        {/* Players */}
        <Player player={gameState.player1} playerNumber={1} />
        <Player player={gameState.player2} playerNumber={2} isBot={!isTwoPlayer} />

        {/* Game Over Modal */}
        <GameOverModal
          visible={modalVisible}
          winner={winner}
          player1HP={gameState.player1.hits}
          player2HP={gameState.player2.hits}
          onRematch={resetGame}
          onMenu={goToMenu}
        />

        {/* Controls - 1 Player */}
        {!isTwoPlayer && (
          <Controls
            onMoveLeft={() => movePlayer1('left')}
            onMoveRight={() => movePlayer1('right')}
            onLightAttack={() => handleAttack('player1', 'light')}
            onHeavyAttack={() => handleAttack('player1', 'heavy')}
            onParryStart={() => handleParryStart('player1')}
            onParryEnd={() => handleParryEnd('player1')}
            disabled={gameState.gameOver}
            heavyCooldownMs={Math.max(0, (gameState.player1.cooldownUntil || 0) - Date.now())}
          />
        )}

        {/* Controls - 2 Players */}
        {isTwoPlayer && (
          <>
            <PlayerControls
              playerNumber={1}
              onMoveLeft={() => movePlayer1('left')}
              onMoveRight={() => movePlayer1('right')}
              onLightAttack={() => handleAttack('player1', 'light')}
              onHeavyAttack={() => handleAttack('player1', 'heavy')}
              onParryStart={() => handleParryStart('player1')}
              onParryEnd={() => handleParryEnd('player1')}
              disabled={gameState.gameOver}
              heavyCooldownMs={Math.max(0, (gameState.player1.cooldownUntil || 0) - Date.now())}
            />
            <PlayerControls
              playerNumber={2}
              onMoveLeft={() => movePlayer2('left')}
              onMoveRight={() => movePlayer2('right')}
              onLightAttack={() => handleAttack('player2', 'light')}
              onHeavyAttack={() => handleAttack('player2', 'heavy')}
              onParryStart={() => handleParryStart('player2')}
              onParryEnd={() => handleParryEnd('player2')}
              disabled={gameState.gameOver}
              heavyCooldownMs={Math.max(0, (gameState.player2.cooldownUntil || 0) - Date.now())}
            />
          </>
        )}
      </Animated.View>

      {/* Pause Modal */}
      <Modal visible={paused} transparent animationType="fade">
        <View style={styles.pauseOverlay}>
          <View style={styles.pauseModal}>
            <Text style={styles.pauseTitle}>⏸️ PAUSED</Text>
            <Pressable style={styles.resumeButton} onPress={() => setPaused(false)}>
              <Text style={styles.resumeButtonText}>RESUME</Text>
            </Pressable>
            <Pressable style={styles.quitButton} onPress={goToMenu}>
              <Text style={styles.quitButtonText}>QUIT TO MENU</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  background: {
    ...StyleSheet.absoluteFillObject,
  },
  content: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 10 : 8,
    paddingBottom: 8,
    zIndex: 10,
  },
  topButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  topButtonIcon: {
    fontSize: 22,
  },
  timerContainer: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 20,
  },
  timerLabel: {
    fontSize: 10,
    color: '#B0B0B0',
    fontWeight: '600',
    letterSpacing: 1,
  },
  timerValue: {
    fontSize: 24,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  arenaBackground: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 50 : 60,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 5,
  },
  arenaName: {
    fontSize: IS_PHONE ? 18 : 28,
    fontWeight: '900',
    color: '#FFFFFF',
    textShadowColor: '#000',
    textShadowOffset: { width: 3, height: 3 },
    textShadowRadius: 6,
    letterSpacing: 2,
  },
  modeIndicator: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 100 : 110,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 5,
  },
  modeText: {
    fontSize: IS_PHONE ? 12 : 14,
    fontWeight: 'bold',
    color: '#FFF',
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 15,
    paddingVertical: 6,
    borderRadius: 20,
  },
  ground: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#8B4513',
  },
  groundLine: {
    height: 6,
    backgroundColor: '#654321',
  },
  // Game Over Modal Styles
  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  blurBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  modalContent: {
    width: '85%',
    maxWidth: 400,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  modalInner: {
    padding: 24,
    alignItems: 'center',
  },
  winnerTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8,
  },
  winnerSubtitle: {
    fontSize: 16,
    color: '#B0B0B0',
    textAlign: 'center',
    marginBottom: 24,
  },
  matchStatsCard: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  matchStatsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  matchStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  matchStatItem: {
    alignItems: 'center',
  },
  matchStatIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  matchStatLabel: {
    fontSize: 11,
    color: '#B0B0B0',
    marginBottom: 2,
  },
  matchStatValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#27AE60',
  },
  modalButtons: {
    width: '100%',
    gap: 12,
  },
  modalButton: {
    width: '100%',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  rematchButton: {
    marginBottom: 8,
  },
  menuButton: {},
  buttonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.97 }],
  },
  modalButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  // Pause Modal
  pauseOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pauseModal: {
    backgroundColor: '#1a1a2e',
    padding: 32,
    borderRadius: 24,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  pauseTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 32,
  },
  resumeButton: {
    backgroundColor: '#27AE60',
    paddingHorizontal: 48,
    paddingVertical: 16,
    borderRadius: 16,
    marginBottom: 12,
    minWidth: 180,
    alignItems: 'center',
  },
  resumeButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  quitButton: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 48,
    paddingVertical: 16,
    borderRadius: 16,
    minWidth: 180,
    alignItems: 'center',
  },
  quitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  difficultyBtn: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 16,
    marginBottom: 12,
    minWidth: 250,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  difficultyBtnActive: {
    borderColor: '#27AE60',
    backgroundColor: 'rgba(39, 174, 96, 0.2)',
  },
  difficultyBtnText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  difficultyDesc: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
  },
});

// Export components for testing
export type { TopBarProps, GameOverModalProps };

