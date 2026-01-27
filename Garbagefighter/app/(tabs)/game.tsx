import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Pressable,
  ImageBackground,
} from 'react-native';
import Player from '../../components/Player';
import Controls from '../../components/Controls';
import { useBot } from '../../hooks/useBot';
import { GameState, PlayerState, AttackType } from '../../types/game.types';
import { isInRange, ATTACK_CONFIGS, canAttack } from '../../utils/collision';

const SCREEN_WIDTH = Dimensions.get('window').width;
const MOVE_SPEED = 15;
const PLAYER_WIDTH = 100;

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
    player1: { ...initialPlayerState, x: 50 },
    player2: { ...initialPlayerState, x: SCREEN_WIDTH - 150, facingRight: false },
    gameOver: false,
    winner: null,
  });

  // Mouvement Joueur 1
  const movePlayer1 = useCallback((direction: 'left' | 'right') => {
    if (gameState.gameOver || gameState.player1.isStunned) return;

    setGameState((prev) => {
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
  }, [gameState.gameOver, gameState.player1.isStunned]);

  // Mouvement Bot (Joueur 2)
  const movePlayer2 = useCallback((direction: 'left' | 'right') => {
    if (gameState.gameOver) return;

    setGameState((prev) => {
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
  }, [gameState.gameOver]);

  // Attaque générique
  const handleAttack = useCallback(
    (attacker: 'player1' | 'player2', attackType: AttackType) => {
      if (gameState.gameOver) return;

      const attackerState = gameState[attacker];
      const defender = attacker === 'player1' ? 'player2' : 'player1';
      const defenderState = gameState[defender];

      if (!canAttack(attackerState)) return;

      setGameState((prev) => ({
        ...prev,
        [attacker]: { ...prev[attacker], isAttacking: true, cooldown: true },
      }));

      // Vérifier si touche
      setTimeout(() => {
        if (isInRange(attackerState, defenderState, attackType)) {
          // Si defender parade, stun l'attaquant
          if (defenderState.isParrying) {
            setGameState((prev) => ({
              ...prev,
              [attacker]: { ...prev[attacker], isStunned: true },
            }));

            setTimeout(() => {
              setGameState((prev) => ({
                ...prev,
                [attacker]: { ...prev[attacker], isStunned: false },
              }));
            }, 400);
          } else {
            // Infliger dégâts
            const damage = ATTACK_CONFIGS[attackType].damage;
            setGameState((prev) => {
              const newHits = Math.max(0, prev[defender].hits - damage);
              const isGameOver = newHits === 0;

              return {
                ...prev,
                [defender]: { ...prev[defender], hits: newHits },
                gameOver: isGameOver,
                winner: isGameOver ? (attacker === 'player1' ? 1 : 2) : null,
              };
            });
          }
        }

        setGameState((prev) => ({
          ...prev,
          [attacker]: { ...prev[attacker], isAttacking: false },
        }));
      }, 150);

      // Cooldown
      setTimeout(() => {
        setGameState((prev) => ({
          ...prev,
          [attacker]: { ...prev[attacker], cooldown: false },
        }));
      }, ATTACK_CONFIGS[attackType].cooldown);
    },
    [gameState]
  );

  // Parade
  const handleParry = useCallback((player: 'player1' | 'player2') => {
    if (gameState.gameOver || gameState[player].cooldown) return;

    setGameState((prev) => ({
      ...prev,
      [player]: { ...prev[player], isParrying: true, cooldown: true },
    }));

    setTimeout(() => {
      setGameState((prev) => ({
        ...prev,
        [player]: { ...prev[player], isParrying: false },
      }));
    }, 500);

    setTimeout(() => {
      setGameState((prev) => ({
        ...prev,
        [player]: { ...prev[player], cooldown: false },
      }));
    }, 800);
  }, [gameState]);

  // Bot AI
  useBot({
    botState: gameState.player2,
    playerState: gameState.player1,
    onMove: movePlayer2,
    onAttack: (type) => handleAttack('player2', type),
    onParry: () => handleParry('player2'),
    gameOver: gameState.gameOver,
  });

  // Reset
  const resetGame = () => {
    setGameState({
      player1: { ...initialPlayerState, x: 50 },
      player2: { ...initialPlayerState, x: SCREEN_WIDTH - 150, facingRight: false },
      gameOver: false,
      winner: null,
    });
  };

  return (
    <View style={styles.container}>
      <ImageBackground
        source={require('../../assets/images/react-logo.png')}
        style={styles.background}
        imageStyle={{ opacity: 0.1 }}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>🗑️ GARBAGE FIGHTER 🗑️</Text>
        </View>

        {/* Players */}
        <Player player={gameState.player1} playerNumber={1} />
        <Player player={gameState.player2} playerNumber={2} isBot />

        {/* Game Over */}
        {gameState.gameOver && (
          <View style={styles.gameOverContainer}>
            <View style={styles.gameOverPanel}>
              <Text style={styles.gameOverTitle}>
                {gameState.winner === 1 ? '🎉 VICTOIRE! 🎉' : '💀 DÉFAITE 💀'}
              </Text>
              <Text style={styles.gameOverText}>
                {gameState.winner === 1
                  ? 'Tu as écrasé le bot!'
                  : 'Le bot t\'a détruit!'}
              </Text>
              <Pressable style={styles.restartButton} onPress={resetGame}>
                <Text style={styles.restartButtonText}>🔄 REJOUER</Text>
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
          onParry={() => handleParry('player1')}
          disabled={gameState.gameOver}
        />
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    flex: 1,
    backgroundColor: '#87CEEB',
  },
  header: {
    paddingTop: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2C3E50',
    textShadowColor: '#FFF',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 3,
  },
  gameOverContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gameOverPanel: {
    backgroundColor: '#FFF',
    padding: 40,
    borderRadius: 20,
    alignItems: 'center',
    borderWidth: 5,
    borderColor: '#2C3E50',
  },
  gameOverTitle: {
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  gameOverText: {
    fontSize: 20,
    marginBottom: 30,
    color: '#7F8C8D',
  },
  restartButton: {
    backgroundColor: '#27AE60',
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: '#229954',
  },
  restartButtonText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
  },
});