import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Pressable,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Player from '../../components/Player';
import Controls from '../../components/Controls';
import { useBot } from '../../hooks/useBot';
import { GameState, PlayerState, AttackType } from '../../types/game.types';
import { isInRange, ATTACK_CONFIGS, canAttack } from '../../utils/collision';

const SCREEN_WIDTH = Dimensions.get('window').width;
const MOVE_SPEED = 20;
const PLAYER_WIDTH = 120;

const initialPlayerState: PlayerState = {
  x: 50,
  hits: 5,
  isAttacking: false,
  isParrying: false,
  cooldown: false,
  isStunned: false,
  facingRight: true,
};

export default function GameScreen() {
  const [gameState, setGameState] = useState<GameState>({
    player1: { ...initialPlayerState, x: 80 },
    player2: { ...initialPlayerState, x: SCREEN_WIDTH - 200, facingRight: false },
    gameOver: false,
    winner: null,
  });

  // Mouvement Joueur 1
  const movePlayer1 = useCallback((direction: 'left' | 'right') => {
    setGameState((prev) => {
      if (prev.gameOver || prev.player1.isStunned) return prev;

      const newX =
        direction === 'left'
          ? Math.max(0, prev.player1.x - MOVE_SPEED)
          : Math.min(SCREEN_WIDTH - PLAYER_WIDTH, prev.player1.x + MOVE_SPEED);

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

  // Mouvement Bot
  const movePlayer2 = useCallback((direction: 'left' | 'right') => {
    setGameState((prev) => {
      if (prev.gameOver) return prev;

      const newX =
        direction === 'left'
          ? Math.max(0, prev.player2.x - MOVE_SPEED)
          : Math.min(SCREEN_WIDTH - PLAYER_WIDTH, prev.player2.x + MOVE_SPEED);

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

  // Bot AI
  useBot({
    botState: gameState.player2,
    playerState: gameState.player1,
    onMove: movePlayer2,
    onAttack: (type) => handleAttack('player2', type),
    onParryStart: () => handleParryStart('player2'),
    onParryEnd: () => handleParryEnd('player2'),
    gameOver: gameState.gameOver,
  });

  // Reset
  const resetGame = () => {
    setGameState({
      player1: { ...initialPlayerState, x: 80 },
      player2: { ...initialPlayerState, x: SCREEN_WIDTH - 200, facingRight: false },
      gameOver: false,
      winner: null,
    });
  };

  return (
    <View style={styles.container}>
      {/* Background dégradé */}
      <LinearGradient
        colors={['#87CEEB', '#E0F6FF', '#8B7355']}
        style={styles.background}
        locations={[0, 0.6, 1]}
      />

      {/* Sol */}
      <View style={styles.ground}>
        <View style={styles.groundLine} />
      </View>

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>🗑️ GARBAGE FIGHTER 🗑️</Text>
        <Text style={styles.subtitle}>FIGHT FOR GLORY!</Text>
      </View>

      {/* Players */}
      <Player player={gameState.player1} playerNumber={1} />
      <Player player={gameState.player2} playerNumber={2} isBot />

      {/* Game Over Modal */}
      {gameState.gameOver && (
        <View style={styles.gameOverContainer}>
          <View style={styles.gameOverPanel}>
            <Text style={styles.gameOverTitle}>
              {gameState.winner === 1 ? '🎉 VICTORY! 🎉' : '💀 DEFEAT 💀'}
            </Text>
            <Text style={styles.gameOverText}>
              {gameState.winner === 1
                ? "You've crushed the bot!"
                : 'The bot destroyed you!'}
            </Text>
            <View style={styles.statsContainer}>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>PLAYER:</Text>
                <Text style={styles.statValue}>{gameState.player1.hits} HP</Text>
              </View>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>BOT:</Text>
                <Text style={styles.statValue}>{gameState.player2.hits} HP</Text>
              </View>
            </View>
            <Pressable
              style={({ pressed }) => [
                styles.restartButton,
                pressed && styles.restartPressed,
              ]}
              onPress={resetGame}
            >
              <Text style={styles.restartButtonText}>🔄 FIGHT AGAIN</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Controls */}
      <Controls
        onMoveLeft={() => movePlayer1('left')}
        onMoveRight={() => movePlayer1('right')}
        onLightAttack={() => handleAttack('player1', 'light')}
        onHeavyAttack={() => handleAttack('player1', 'heavy')}
        onParryStart={() => handleParryStart('player1')}
        onParryEnd={() => handleParryEnd('player1')}
        disabled={gameState.gameOver}
      />
    </View>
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
  ground: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 220,
    backgroundColor: '#8B4513',
  },
  groundLine: {
    height: 6,
    backgroundColor: '#654321',
  },
  header: {
    paddingTop: 50,
    alignItems: 'center',
    zIndex: 10,
  },
  title: {
    fontSize: 40,
    fontWeight: '900',
    color: '#FFF',
    textShadowColor: '#000',
    textShadowOffset: { width: 4, height: 4 },
    textShadowRadius: 8,
    letterSpacing: 3,
  },
  subtitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFD700',
    marginTop: 8,
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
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
    padding: 40,
    borderRadius: 25,
    alignItems: 'center',
    borderWidth: 6,
    borderColor: '#2C3E50',
    minWidth: 350,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 20,
  },
  gameOverTitle: {
    fontSize: 42,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  gameOverText: {
    fontSize: 22,
    marginBottom: 25,
    color: '#7F8C8D',
    textAlign: 'center',
  },
  statsContainer: {
    backgroundColor: '#ECF0F1',
    padding: 20,
    borderRadius: 15,
    width: '100%',
    marginBottom: 30,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  statLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2C3E50',
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#27AE60',
  },
  restartButton: {
    backgroundColor: '#27AE60',
    paddingHorizontal: 50,
    paddingVertical: 18,
    borderRadius: 15,
    borderWidth: 4,
    borderColor: '#229954',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  restartPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.95 }],
  },
  restartButtonText: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#FFF',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
});