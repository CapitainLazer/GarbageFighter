import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Pressable,
  SafeAreaView,
  StatusBar,
  Platform,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Player from '../../components/Player';
import Controls from '../../components/Controls';
import PlayerControls from '../../components/PlayerControls';
import { useBot } from '../../hooks/useBot';
import { useMultiplayer, PlayerInput } from '../../hooks/useMultiplayer';
import { GameState, PlayerState, AttackType } from '../../types/game.types';
import { isInRange, ATTACK_CONFIGS, canAttack } from '../../utils/collision';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const IS_PHONE = SCREEN_WIDTH < 768;

// Dimensions responsives
const PLAYER_SIZE = IS_PHONE ? 90 : 120;
const MOVE_SPEED = IS_PHONE ? 15 : 20;
const STATE_BROADCAST_INTERVAL = 100; // Host broadcasts every 100ms
const DESYNC_THRESHOLD = 50; // px - warn if states differ by this much
const HP_DESYNC_THRESHOLD = 1; // warn if HP differs
const MAX_RETRY_ATTEMPTS = 5;

const ARENAS = [
  '🏭 DUMPSTER ARENA',
  '🗑️ LANDFILL COLISEUM',
  '♻️ RECYCLING PLANT',
  '🏗️ SCRAP YARD',
  '🌊 PORT GARBAGE BAY',
];

const initialPlayerState: PlayerState = {
  x: 50,
  y: 0,
  hits: 5,
  isAttacking: false,
  isParrying: false,
  cooldown: false,
  isStunned: false,
  facingRight: true,
};

export default function GameScreen() {
  const params = useLocalSearchParams();
  const gameMode = (params.mode as string) || '1p';
  const isTwoPlayer = gameMode === '2p';

  // Multiplayer mode state
  const [mode, setMode] = useState<'local' | 'online'>('local');
  const [roomId, setRoomId] = useState<string>('');
  const [isHost, setIsHost] = useState<boolean>(true);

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

  // Generate room ID when switching to online mode
  const generateRoomId = useCallback(() => {
    const id = Math.random().toString(36).substring(2, 15);
    setRoomId(id);
    return id;
  }, []);

  // Connection change handler
  const handleConnectionChange = useCallback((state: 'connecting' | 'connected' | 'disconnected' | 'reconnecting' | 'failed') => {
    console.log('Connection state changed:', state);
  }, []);

  // Reconnect success handler
  const handleReconnectSuccess = useCallback(() => {
    setDesyncWarning('Reconnected! Resuming game...');
    setTimeout(() => setDesyncWarning(null), 2000);
  }, []);

  // Multiplayer hook with host/guest logic
  const { 
    opponentState, 
    interpolatedState, 
    sendMove, 
    sendInput,
    sendGameState,
    error, 
    pendingCount,
    connectionState,
    latestGameState,
    pendingInputs,
    retryCount,
    reconnect,
  } = useMultiplayer(
    mode === 'online' ? roomId : '', 
    isHost,
    handleConnectionChange,
    handleReconnectSuccess
  );

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const loadingAnim = useRef(new Animated.Value(0)).current;
  const [isLoading, setIsLoading] = useState(true);

  // Desync detection
  const [desyncWarning, setDesyncWarning] = useState<string | null>(null);

  // Choisir un arena aléatoire
  const [currentArena] = useState(() => 
    ARENAS[Math.floor(Math.random() * ARENAS.length)]
  );

  // Helper to get initial positions based on mode
  const getInitialPositions = useCallback(() => {
    if (isTwoPlayer) {
      const centerX = SCREEN_WIDTH / 2 - PLAYER_SIZE / 2;
      return {
        player1: { ...initialPlayerState, x: centerX - 100, facingRight: true },
        player2: { ...initialPlayerState, x: centerX + 100, facingRight: false },
      };
    } else {
      return {
        player1: { ...initialPlayerState, x: 50, facingRight: true },
        player2: { ...initialPlayerState, x: SCREEN_WIDTH - 150, facingRight: false },
      };
    }
  }, [isTwoPlayer]);

  const [gameState, setGameState] = useState<GameState>(() => {
    const positions = getInitialPositions();
    return {
      player1: positions.player1,
      player2: positions.player2,
      gameOver: false,
      winner: null,
    };
  });

  // Reference to current state for broadcasting
  const gameStateRef = useRef(gameState);
  // Track processed inputs to avoid duplicates
  const processedInputIds = useRef<Set<string>>(new Set());

  // Update ref when state changes
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  // Process pending guest inputs (host only)
  useEffect(() => {
    if (!isHost || mode !== 'online') return;

    pendingInputs.forEach((input) => {
      // Create unique ID for input to avoid duplicates
      const inputId = `${input.direction}-${input.attackType}-${input.parryStart}-${input.parryEnd}`;
      
      if (processedInputIds.current.has(inputId)) return;
      processedInputIds.current.add(inputId);

      // Process movement input
      if (input.direction) {
        movePlayer2(input.direction);
      }

      // Process attack input
      if (input.attackType) {
        handleAttack('player2', input.attackType);
      }

      // Process parry start
      if (input.parryStart) {
        handleParryStart('player2');
      }

      // Process parry end
      if (input.parryEnd) {
        handleParryEnd('player2');
      }
    });
  }, [pendingInputs, isHost, mode]);

  // Initialize positions after component mounts and loading completes
  useEffect(() => {
    if (!isLoading) {
      const positions = getInitialPositions();
      setGameState((prev) => {
        // Only update if positions are different to avoid unnecessary renders
        if (Math.abs(prev.player1.x - positions.player1.x) > 10 ||
            Math.abs(prev.player2.x - positions.player2.x) > 10) {
          return {
            ...prev,
            player1: positions.player1,
            player2: positions.player2,
          };
        }
        return prev;
      });
    }
  }, [isLoading, getInitialPositions]);

  // Loading and fade-in animations
  useEffect(() => {
    // Animate loading bar
    Animated.loop(
      Animated.timing(loadingAnim, {
        toValue: 1,
        duration: 1500,
        useNativeDriver: false,
      })
    ).start();

    // Simulate loading time
    const loadingTimer = setTimeout(() => {
      setIsLoading(false);
      // Start fade-in animation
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
        }),
      ]).start();
    }, 2000);

    return () => clearTimeout(loadingTimer);
  }, []);

  // Mouvement Joueur 1 (local player)
  const movePlayer1 = useCallback((direction: 'left' | 'right') => {
    setGameState((prev) => {
      if (prev.gameOver || prev.player1.isStunned) return prev;

      const newX =
        direction === 'left'
          ? Math.max(0, prev.player1.x - MOVE_SPEED)
          : Math.min(SCREEN_WIDTH - PLAYER_SIZE, prev.player1.x + MOVE_SPEED);

      const updatedPlayer1 = {
        ...prev.player1,
        x: newX,
        facingRight: newX > prev.player2.x ? false : true,
      };

      const updated: GameState = {
        ...prev,
        player1: updatedPlayer1,
      };

      // Host broadcasts state, guest sends input to host
      if (mode === 'online') {
        if (isHost) {
          // Host: update local state and broadcast
          sendGameState(updated);
        } else {
          // Guest: send input to host
          sendInput({ direction });
        }
      }

      return updated;
    });
  }, [mode, isHost, sendMove, sendInput, sendGameState]);

  // Mouvement Joueur 2 (local player in 2P mode)
  const movePlayer2 = useCallback((direction: 'left' | 'right') => {
    setGameState((prev) => {
      if (prev.gameOver) return prev;

      const newX =
        direction === 'left'
          ? Math.max(0, prev.player2.x - MOVE_SPEED)
          : Math.min(SCREEN_WIDTH - PLAYER_SIZE, prev.player2.x + MOVE_SPEED);

      const updatedPlayer2 = {
        ...prev.player2,
        x: newX,
        facingRight: newX > prev.player1.x ? false : true,
      };

      const updated = {
        ...prev,
        player2: updatedPlayer2,
      };

      // Host broadcasts state, guest sends input to host
      if (mode === 'online') {
        if (isHost) {
          // Host: broadcast player2 state from guest input
          sendGameState(updated);
        } else {
          // Guest: send input to host
          sendInput({ direction });
        }
      }

      return updated;
    });
  }, [mode, isHost, sendInput, sendGameState]);

  // Attaque - Only host runs game logic
  const handleAttack = useCallback((attacker: 'player1' | 'player2', attackType: AttackType) => {
    const defender = attacker === 'player1' ? 'player2' : 'player1';
    const attackConfig = ATTACK_CONFIGS[attackType];

    // Only host runs attack logic
    if (mode === 'online' && !isHost) {
      // Guest: send attack input to host
      sendInput({ attackType });
      return;
    }

    // Host: Run game logic
    // First, check if attack is valid and set attacking state
    setGameState((prev) => {
      if (prev.gameOver) return prev;
      
      const attackerState = prev[attacker];
      if (!canAttack(attackerState)) return prev;

      return {
        ...prev,
        [attacker]: { ...attackerState, isAttacking: true },
      };
    });

    // After animation delay, process attack with fresh state
    setTimeout(() => {
      setGameState((prev) => {
        const attackerState = prev[attacker];
        const defenderState = prev[defender];

        // Check if attacker is still in valid state to hit
        if (!attackerState.isAttacking) return prev;

        // Check range with current positions
        const distance = Math.abs(attackerState.x - defenderState.x);
        const inRange = distance < attackConfig.range;

        if (!inRange) {
          // Attack missed - just clear attacking flag
          const updated = {
            ...prev,
            [attacker]: { ...attackerState, isAttacking: false, cooldown: true },
          };

          // Broadcast updated state in online mode
          if (mode === 'online') {
            sendGameState(updated);
          }
          return updated;
        }

        // Hit detected - calculate damage
        const isParrying = defenderState.isParrying;
        const baseDamage = attackConfig.damage;
        const damage = isParrying ? Math.floor(baseDamage / 2) : baseDamage;
        const newHits = Math.max(0, defenderState.hits - damage);
        const isGameOver = newHits === 0;

        const updated = {
          ...prev,
          [defender]: { ...defenderState, hits: newHits },
          [attacker]: { ...attackerState, isAttacking: false, cooldown: true },
          gameOver: isGameOver,
          winner: isGameOver ? (attacker === 'player1' ? 1 : 2) : null,
        };

        // Broadcast updated state in online mode
        if (mode === 'online') {
          sendGameState(updated);
        }
        return updated;
      });

      const cooldownTimeout = setTimeout(() => {
        setGameState((prev) => {
          const updated = {
            ...prev,
            [attacker]: { ...prev[attacker], cooldown: false },
          };
          // Broadcast updated state
          if (mode === 'online') {
            sendGameState(updated);
          }
          return updated;
        });
      }, attackConfig.cooldown);

      return () => clearTimeout(cooldownTimeout);
    }, 150); // Attack animation duration
  }, [mode, isHost, sendGameState, sendInput]);

  // Parade - Only host runs game logic
  const handleParryStart = useCallback((player: 'player1' | 'player2') => {
    // Guest: send parry input to host
    if (mode === 'online' && !isHost) {
      sendInput({ parryStart: true, parrying: true });
      return;
    }

    // Host: Run game logic
    setGameState((prev) => {
      if (prev.gameOver || prev[player].cooldown) return prev;

      const updated = {
        ...prev,
        [player]: { ...prev[player], isParrying: true, cooldown: true },
      };

      // Broadcast updated state in online mode
      if (mode === 'online') {
        sendGameState(updated);
      }
      return updated;
    });
  }, [mode, isHost, sendGameState, sendInput]);

  const handleParryEnd = useCallback((player: 'player1' | 'player2') => {
    // Guest: send parry end input to host
    if (mode === 'online' && !isHost) {
      sendInput({ parryEnd: true, parrying: false });
      return;
    }

    // Host: Run game logic
    setGameState((prev) => {
      if (prev.gameOver || !prev[player].isParrying) return prev;

      const updated = {
        ...prev,
        [player]: { ...prev[player], isParrying: false },
      };

      // Broadcast updated state
      if (mode === 'online') {
        sendGameState(updated);
      }
      return updated;
    });

    // Reset cooldown after parry ends
    setTimeout(() => {
      setGameState((s) => {
        const updated = {
          ...s,
          [player]: { ...s[player], cooldown: false },
        };
        // Broadcast updated state
        if (mode === 'online') {
          sendGameState(updated);
        }
        return updated;
      });
    }, 500);
  }, [mode, isHost, sendGameState, sendInput]);

  // Bot AI (uniquement en mode 1J et pas en online)
  useBot({
    botState: gameState.player2,
    playerState: gameState.player1,
    onMove: movePlayer2,
    onAttack: (type) => handleAttack('player2', type),
    onParryStart: () => handleParryStart('player2'),
    onParryEnd: () => handleParryEnd('player2'),
    gameOver: gameState.gameOver,
    disabled: isTwoPlayer || mode === 'online',
  });

  // Guest: Apply authoritative game state from host
  useEffect(() => {
    if (mode === 'online' && !isHost && latestGameState) {
      // Apply complete authoritative state from host
      setGameState((prev) => {
        // Desync detection: compare local state with authoritative state
        const hpDiff = Math.abs(prev.player1.hits - latestGameState.player1.hits);
        const p2HpDiff = Math.abs(prev.player2.hits - latestGameState.player2.hits);
        const xDiff = Math.abs(prev.player1.x - latestGameState.player1.x);
        const p2XDiff = Math.abs(prev.player2.x - latestGameState.player2.x);

        if (hpDiff > HP_DESYNC_THRESHOLD || p2HpDiff > HP_DESYNC_THRESHOLD) {
          const msg = `HP mismatch! P1: ${hpDiff}, P2: ${p2HpDiff} - Resyncing...`;
          setDesyncWarning(msg);
          setTimeout(() => setDesyncWarning(null), 3000);
        }

        if (xDiff > DESYNC_THRESHOLD || p2XDiff > DESYNC_THRESHOLD) {
          const msg = `Position desync! X diff: ${xDiff.toFixed(0)} - Resyncing...`;
          setDesyncWarning(msg);
          setTimeout(() => setDesyncWarning(null), 3000);
        }

        // Apply authoritative state
        return latestGameState;
      });
    }
  }, [latestGameState, mode, isHost]);

  // Reset
  const resetGame = useCallback(() => {
    const positions = getInitialPositions();
    const newState: GameState = {
      player1: positions.player1,
      player2: positions.player2,
      gameOver: false,
      winner: null as 1 | 2 | null,
    };
    setGameState(newState);
    setDesyncWarning(null);
    processedInputIds.current.clear();
  }, [getInitialPositions]);

  const goToMenu = () => {
    // Clear refs on exit
    processedInputIds.current.clear();
  };

  // Loading screen
  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />
        <LinearGradient
          colors={['#1a1a2e', '#16213e', '#0f3460']}
          style={styles.background}
        />
        <View style={styles.loadingContainer}>
          <Animated.Text
            style={[
              styles.loadingText,
              {
                transform: [{ scale: loadingAnim.interpolate({
                  inputRange: [0, 0.5, 1],
                  outputRange: [1, 1.2, 1],
                }) }],
                opacity: loadingAnim,
              },
            ]}
          >
            LOADING ARENA...
          </Animated.Text>
          <Animated.View
            style={[
              styles.loadingBar,
              {
                width: loadingAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%'],
                }),
              },
            ]}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Background dégradé */}
      <LinearGradient
        colors={['#87CEEB', '#E0F6FF', '#8B7355']}
        style={styles.background}
        locations={[0, 0.6, 1]}
      />

      <Animated.View
        style={[
          styles.animatedContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >

      {/* Arrière-plan de l'arène */}
      <View style={styles.arenaBackground}>
        <Text style={styles.arenaName}>{currentArena}</Text>
        <Text style={styles.arenaSubtitle}>BATTLE ARENA</Text>
      </View>

      {/* Sol */}
      <View style={[styles.ground, { height: IS_PHONE ? 120 : 180 }]}>
        <View style={styles.groundLine} />
      </View>

      {/* Mode indicator */}
      <View style={styles.modeIndicator}>
        <Text style={styles.modeText}>
          {mode === 'online' 
            ? `🌐 ONLINE ${isHost ? '(HOST)' : '(GUEST)'} - ROOM: ${roomId}` 
            : (isTwoPlayer ? '👥 2 PLAYERS - SPLIT CONTROLS' : '🤖 1 PLAYER vs BOT')}
        </Text>
        
        {mode === 'online' && (
          <View style={styles.statusContainer}>
            {/* Connection status indicator */}
            <View style={styles.statusRow}>
              <View style={[
                styles.statusDot,
                connectionState === 'connected' && styles.connectedDot,
                connectionState === 'connecting' && styles.connectingDot,
                connectionState === 'reconnecting' && styles.reconnectingDot,
                connectionState === 'disconnected' && styles.disconnectedDot,
                connectionState === 'failed' && styles.failedDot,
              ]} />
              <Text style={styles.connectionStatus}>
                {connectionState === 'connected' ? 'Connected' :
                 connectionState === 'connecting' ? 'Connecting...' :
                 connectionState === 'reconnecting' ? `Reconnecting... (${retryCount}/${MAX_RETRY_ATTEMPTS})` :
                 connectionState === 'disconnected' ? 'Disconnected' :
                 'Connection Lost'}
              </Text>
            </View>
            
            {/* Pending sync indicator */}
            {mode === 'online' && pendingCount > 0 && (
              <Text style={styles.pendingText}>📡 Syncing... ({pendingCount} pending)</Text>
            )}
            
            {/* Desync warning */}
            {desyncWarning && (
              <Text style={styles.desyncWarning}>{desyncWarning}</Text>
            )}
            
            {/* Reconnection failed - show return button */}
            {connectionState === 'failed' && (
              <Pressable
                style={styles.returnButton}
                onPress={goToMenu}
              >
                <Text style={styles.returnButtonText}>🏠 Return to Menu</Text>
              </Pressable>
            )}
            
            {/* Reconnecting - show manual retry */}
            {connectionState === 'reconnecting' && retryCount > 0 && (
              <Pressable
                style={styles.retryButton}
                onPress={reconnect}
              >
                <Text style={styles.retryButtonText}>🔄 Retry Now</Text>
              </Pressable>
            )}
            
            {/* Host broadcasting indicator */}
            {isHost && connectionState === 'connected' && (
              <Text style={styles.hostInfo}>📡 Broadcasting state...</Text>
            )}
          </View>
        )}
      </View>

      {/* Mode toggle button */}
      <Pressable
        style={styles.modeToggleButton}
        onPress={() => {
          if (mode === 'local') {
            setMode('online');
            generateRoomId();
          } else {
            setMode('local');
            setRoomId('');
          }
        }}
      >
        <Text style={styles.modeToggleText}>
          {mode === 'local' ? '🌐 GO ONLINE' : '🏠 GO LOCAL'}
        </Text>
      </Pressable>

      {/* Players */}
      <Player player={gameState.player1} playerNumber={1} />
      <Player player={gameState.player2} playerNumber={2} isBot={!isTwoPlayer} />

      {/* Game Over Modal */}
      {gameState.gameOver && (
        <View style={styles.gameOverContainer}>
          <View style={styles.gameOverPanel}>
            <Text style={styles.gameOverTitle}>
              {gameState.winner === 1 ? '🎉 P1 WINS!' : '🎉 P2 WINS!'}
            </Text>
            <Text style={styles.gameOverSubtitle}>
              {gameState.winner === 1 ? 'Garbage Champion!' : 'Trash Legend!'}
            </Text>
            <View style={styles.statsContainer}>
              <View style={styles.statRow}>
                <Text style={[styles.statLabel, { color: '#FF6B6B' }]}>🗑️ P1 HP:</Text>
                <Text style={styles.statValue}>{gameState.player1.hits}</Text>
              </View>
              <View style={styles.statRow}>
                <Text style={[styles.statLabel, { color: '#4ECDC4' }]}>🤖 P2 HP:</Text>
                <Text style={styles.statValue}>{gameState.player2.hits}</Text>
              </View>
            </View>
            <Pressable
              style={({ pressed }) => [
                styles.restartButton,
                pressed && styles.restartPressed,
              ]}
              onPress={resetGame}
              accessibilityLabel="Restart the current match"
              accessibilityHint="Start a new round with the same players"
              accessibilityRole="button"
            >
              <Text style={styles.restartButtonText}>🔄 REMATCH</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.backButton,
                pressed && styles.backButtonPressed,
              ]}
              onPress={goToMenu}
              accessibilityLabel="Return to main menu"
              accessibilityHint="Go back to the game mode selection screen"
              accessibilityRole="button"
            >
              <Text style={styles.backButtonText}>🏠 MENU</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Mode 1J: Contrôles normaux en bas */}
      {!isTwoPlayer && (
        <Controls
          onMoveLeft={() => movePlayer1('left')}
          onMoveRight={() => movePlayer1('right')}
          onLightAttack={() => handleAttack('player1', 'light')}
          onHeavyAttack={() => handleAttack('player1', 'heavy')}
          onParryStart={() => handleParryStart('player1')}
          onParryEnd={() => handleParryEnd('player1')}
          disabled={gameState.gameOver}
        />
      )}

      {/* Mode 2J: Contrôles séparés (P1 à gauche, P2 à droite) */}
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
          />
        </>
      )}
      </Animated.View>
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
  animatedContainer: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 30,
    textShadowColor: '#0f3460',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  loadingBar: {
    height: 8,
    backgroundColor: '#0f3460',
    borderRadius: 4,
    width: '60%',
  },
  arenaBackground: {
    position: 'absolute',
    top: Platform?.OS === 'android' ? 50 : 20,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 5,
  },
  arenaName: {
    fontSize: IS_PHONE ? 18 : 28,
    fontWeight: '900',
    color: '#FFF',
    textShadowColor: '#000',
    textShadowOffset: { width: 3, height: 3 },
    textShadowRadius: 6,
    letterSpacing: 2,
  },
  arenaSubtitle: {
    fontSize: IS_PHONE ? 12 : 16,
    color: '#FFD700',
    fontWeight: 'bold',
    marginTop: 4,
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  modeIndicator: {
    position: 'absolute',
    top: Platform?.OS === 'android' ? 90 : 70,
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
  pendingText: {
    fontSize: IS_PHONE ? 10 : 12,
    fontWeight: 'bold',
    color: '#F39C12',
    marginTop: 5,
  },
  desyncWarning: {
    fontSize: IS_PHONE ? 10 : 12,
    fontWeight: 'bold',
    color: '#FF6B6B',
    marginTop: 5,
    backgroundColor: 'rgba(255,0,0,0.3)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    textAlign: 'center',
  },
  connectionStatus: {
    fontSize: IS_PHONE ? 10 : 12,
    fontWeight: 'bold',
    color: '#27AE60',
  },
  connectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 5,
  },
  hostInfo: {
    fontSize: IS_PHONE ? 10 : 12,
    fontWeight: 'bold',
    color: '#3498DB',
  },
  statusContainer: {
    alignItems: 'center',
    marginTop: 8,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  connectedDot: {
    backgroundColor: '#27AE60',
  },
  connectingDot: {
    backgroundColor: '#F39C12',
  },
  reconnectingDot: {
    backgroundColor: '#3498DB',
  },
  disconnectedDot: {
    backgroundColor: '#E74C3C',
  },
  failedDot: {
    backgroundColor: '#C0392B',
  },
  returnButton: {
    backgroundColor: '#E74C3C',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
    borderWidth: 3,
    borderColor: '#C0392B',
    marginTop: 10,
  },
  returnButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFF',
  },
  retryButton: {
    backgroundColor: '#3498DB',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
    borderWidth: 3,
    borderColor: '#2980B9',
    marginTop: 10,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFF',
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
  gameOverContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  gameOverPanel: {
    backgroundColor: '#FFF',
    padding: 30,
    borderRadius: 25,
    alignItems: 'center',
    borderWidth: 5,
    borderColor: '#2C3E50',
    width: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 15,
    elevation: 15,
  },
  gameOverTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 5,
    textAlign: 'center',
  },
  gameOverSubtitle: {
    fontSize: 16,
    color: '#7F8C8D',
    marginBottom: 20,
    textAlign: 'center',
  },
  statsContainer: {
    backgroundColor: '#ECF0F1',
    padding: 15,
    borderRadius: 12,
    width: '100%',
    marginBottom: 20,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  statLabel: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#27AE60',
  },
  restartButton: {
    backgroundColor: '#27AE60',
    paddingHorizontal: 40,
    paddingVertical: 14,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: '#229954',
    marginBottom: 12,
    minWidth: 160,
  },
  restartPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.95 }],
  },
  restartButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF',
    textAlign: 'center',
  },
  backButton: {
    backgroundColor: '#3498DB',
    paddingHorizontal: 35,
    paddingVertical: 12,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: '#2980B9',
  },
  backButtonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.95 }],
  },
  backButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF',
    textAlign: 'center',
  },
  modeToggleButton: {
    position: 'absolute',
    top: Platform?.OS === 'android' ? 115 : 95,
    right: 15,
    backgroundColor: '#9B59B6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#8E44AD',
    zIndex: 6,
  },
  modeToggleText: {
    fontSize: IS_PHONE ? 10 : 12,
    fontWeight: 'bold',
    color: '#FFF',
  },
});

