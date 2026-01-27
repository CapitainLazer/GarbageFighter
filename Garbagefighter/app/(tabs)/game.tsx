import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Pressable,
  SafeAreaView,
  StatusBar,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Player from '../../components/Player';
import Controls from '../../components/Controls';
import PlayerControls from '../../components/PlayerControls';
import { useBot } from '../../hooks/useBot';
import { GameState, PlayerState, AttackType } from '../../types/game.types';
import { isInRange, ATTACK_CONFIGS, canAttack } from '../../utils/collision';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const IS_PHONE = SCREEN_WIDTH < 768;

// Dimensions responsives
const PLAYER_SIZE = IS_PHONE ? 90 : 120;
const MOVE_SPEED = IS_PHONE ? 15 : 20;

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
  const router = useRouter();
  const gameMode = (params.mode as string) || '1p';
  const isTwoPlayer = gameMode === '2p';

  // Choisir un arena aléatoire
  const [currentArena] = useState(() => 
    ARENAS[Math.floor(Math.random() * ARENAS.length)]
  );

  const [gameState, setGameState] = useState<GameState>({
    player1: { ...initialPlayerState, x: IS_PHONE ? 30 : 80 },
    player2: { ...initialPlayerState, x: SCREEN_WIDTH - (IS_PHONE ? 120 : 200), facingRight: false },
    gameOver: false,
    winner: null,
  });

  // Réinitialiser la position des joueurs en mode 2P (arène centrale)
  useEffect(() => {
    if (isTwoPlayer) {
      const centerX = SCREEN_WIDTH / 2 - PLAYER_SIZE / 2;
      setGameState({
        player1: { ...initialPlayerState, x: centerX - 100, facingRight: true },
        player2: { ...initialPlayerState, x: centerX + 100, facingRight: false },
        gameOver: false,
        winner: null,
      });
    }
  }, [isTwoPlayer]);

  // Mouvement Joueur 1
  const movePlayer1 = useCallback((direction: 'left' | 'right') => {
    setGameState((prev) => {
      if (prev.gameOver || prev.player1.isStunned) return prev;

      const newX =
        direction === 'left'
          ? Math.max(0, prev.player1.x - MOVE_SPEED)
          : Math.min(SCREEN_WIDTH - PLAYER_SIZE, prev.player1.x + MOVE_SPEED);

      return {
        ...prev,
        player1: {
          ...prev.player1,
          x: newX,
          facingRight: newX > prev.player2.x ? false : true,
        },
      };
    });
  }, []);

  // Mouvement Joueur 2
  const movePlayer2 = useCallback((direction: 'left' | 'right') => {
    setGameState((prev) => {
      if (prev.gameOver) return prev;

      const newX =
        direction === 'left'
          ? Math.max(0, prev.player2.x - MOVE_SPEED)
          : Math.min(SCREEN_WIDTH - PLAYER_SIZE, prev.player2.x + MOVE_SPEED);

      return {
        ...prev,
        player2: {
          ...prev.player2,
          x: newX,
          facingRight: newX > prev.player1.x ? false : true,
        },
      };
    });
  }, []);

  // Attaque
  const handleAttack = useCallback((attacker: 'player1' | 'player2', attackType: AttackType) => {
    setGameState((prev) => {
      if (prev.gameOver) return prev;

      const attackerState = prev[attacker];
      const defender = attacker === 'player1' ? 'player2' : 'player1';
      const defenderState = prev[defender];

      if (!canAttack(attackerState)) return prev;

      const newState = {
        ...prev,
        [attacker]: { ...prev[attacker], isAttacking: true, cooldown: true },
      };

      setTimeout(() => {
        setGameState((current) => {
          const currentDefender = current[defender];

          if (isInRange(attackerState, defenderState, attackType)) {
            if (currentDefender.isParrying) {
              // Parry: 50% damage reduction
              const damage = Math.floor(ATTACK_CONFIGS[attackType].damage / 2);
              const newHits = Math.max(0, currentDefender.hits - damage);
              const isGameOver = newHits === 0;

              return {
                ...current,
                [defender]: { ...current[defender], hits: newHits },
                gameOver: isGameOver,
                winner: isGameOver ? (attacker === 'player1' ? 1 : 2) : null,
              };
            } else {
              const damage = ATTACK_CONFIGS[attackType].damage;
              const newHits = Math.max(0, currentDefender.hits - damage);
              const isGameOver = newHits === 0;

              return {
                ...current,
                [defender]: { ...current[defender], hits: newHits },
                gameOver: isGameOver,
                winner: isGameOver ? (attacker === 'player1' ? 1 : 2) : null,
              };
            }
          }

          return current;
        });

        setGameState((s) => ({
          ...s,
          [attacker]: { ...s[attacker], isAttacking: false },
        }));
      }, 150);

      setTimeout(() => {
        setGameState((s) => ({
          ...s,
          [attacker]: { ...s[attacker], cooldown: false },
        }));
      }, ATTACK_CONFIGS[attackType].cooldown);

      return newState;
    });
  }, []);

  // Parade - hold to parry (50% damage reduction)
  const handleParryStart = useCallback((player: 'player1' | 'player2') => {
    setGameState((prev) => {
      if (prev.gameOver || prev[player].cooldown) return prev;

      return {
        ...prev,
        [player]: { ...prev[player], isParrying: true, cooldown: true },
      };
    });
  }, []);

  const handleParryEnd = useCallback((player: 'player1' | 'player2') => {
    setGameState((prev) => {
      if (prev.gameOver || !prev[player].isParrying) return prev;

      return {
        ...prev,
        [player]: { ...prev[player], isParrying: false },
      };
    });

    // Reset cooldown after parry ends
    setTimeout(() => {
      setGameState((s) => ({
        ...s,
        [player]: { ...s[player], cooldown: false },
      }));
    }, 500);
  }, []);

  // Bot AI (uniquement en mode 1J)
  useBot({
    botState: gameState.player2,
    playerState: gameState.player1,
    onMove: movePlayer2,
    onAttack: (type) => handleAttack('player2', type),
    onParryStart: () => handleParryStart('player2'),
    onParryEnd: () => handleParryEnd('player2'),
    gameOver: gameState.gameOver,
    disabled: isTwoPlayer,
  });

  // Reset
  const resetGame = () => {
    if (isTwoPlayer) {
      const centerX = SCREEN_WIDTH / 2 - PLAYER_SIZE / 2;
      setGameState({
        player1: { ...initialPlayerState, x: centerX - 100, facingRight: true },
        player2: { ...initialPlayerState, x: centerX + 100, facingRight: false },
        gameOver: false,
        winner: null,
      });
    } else {
      setGameState({
        player1: { ...initialPlayerState, x: IS_PHONE ? 30 : 80 },
        player2: { ...initialPlayerState, x: SCREEN_WIDTH - (IS_PHONE ? 120 : 200), facingRight: false },
        gameOver: false,
        winner: null,
      });
    }
  };

  const goToMenu = () => {
    router.push('/');
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Background dégradé */}
      <LinearGradient
        colors={['#87CEEB', '#E0F6FF', '#8B7355']}
        style={styles.background}
        locations={[0, 0.6, 1]}
      />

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
          {isTwoPlayer ? '👥 2 PLAYERS - SPLIT CONTROLS' : '🤖 1 PLAYER vs BOT'}
        </Text>
      </View>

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
            >
              <Text style={styles.restartButtonText}>🔄 REMATCH</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.backButton,
                pressed && styles.backButtonPressed,
              ]}
              onPress={goToMenu}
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
});

