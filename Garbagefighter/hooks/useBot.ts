import { useEffect, useRef, useCallback } from 'react';
import { PlayerState } from '../types/game.types';
import { calculateDistance, canAttack, ATTACK_CONFIGS } from '../utils/collision';

export type BotDifficulty = 'easy' | 'normal' | 'hard';

interface DifficultySettings {
  reactionTime: number;      // Delay before action (ms)
  lightAttackChance: number;  // Probability of light attack
  parryChance: number;        // Probability of parry
  updateInterval: number;     // AI decision frequency (ms)
}

const DIFFICULTY_SETTINGS: Record<BotDifficulty, DifficultySettings> = {
  easy: {
    reactionTime: 500,
    lightAttackChance: 0.8,
    parryChance: 0.05,
    updateInterval: 800,
  },
  normal: {
    reactionTime: 300,
    lightAttackChance: 0.7,
    parryChance: 0.15,
    updateInterval: 500,
  },
  hard: {
    reactionTime: 100,
    lightAttackChance: 0.6,
    parryChance: 0.25,
    updateInterval: 300,
  },
};

interface UseBotProps {
  botState: PlayerState;
  playerState: PlayerState;
  onMove: (direction: 'left' | 'right') => void;
  onAttack: (type: 'light' | 'heavy') => void;
  onParryStart: () => void;
  onParryEnd: () => void;
  gameOver: boolean;
  disabled?: boolean;
  difficulty?: BotDifficulty;
}

export const useBot = ({
  botState,
  playerState,
  onMove,
  onAttack,
  onParryStart,
  onParryEnd,
  gameOver,
  disabled = false,
  difficulty = 'normal',
}: UseBotProps) => {
  const settings = DIFFICULTY_SETTINGS[difficulty];
  const lastActionTime = useRef(0);
  const nextParryTime = useRef(Date.now() + Math.random() * 2000 + 1000);
  const isParrying = useRef(false);
  const attackInProgress = useRef(false);

  // Keep refs in sync with props
  const botStateRef = useRef(botState);
  const playerStateRef = useRef(playerState);

  useEffect(() => {
    botStateRef.current = botState;
    playerStateRef.current = playerState;
  }, [botState, playerState]);

  // AI Decision Loop - FIXED: Properly synchronized with state
  useEffect(() => {
    if (gameOver || disabled) return;

    const interval = setInterval(() => {
      const now = Date.now();
      const currentBotState = botStateRef.current;
      const currentPlayerState = playerStateRef.current;

      // Validate states to prevent crashes
      if (!currentBotState || !currentPlayerState) {
        return;
      }

      // Skip if bot is busy
      if (!canAttack(currentBotState) || isParrying.current || attackInProgress.current) {
        return;
      }

      const distance = calculateDistance(currentBotState, currentPlayerState);

      // Decision making based on distance
      if (distance > ATTACK_CONFIGS.heavy.range + 20) {
        // Too far - move closer
        if (currentBotState.x < currentPlayerState.x) {
          onMove('right');
        } else {
          onMove('left');
        }
      } else if (distance < ATTACK_CONFIGS.light.range) {
        // In attack range - attack or parry
        const timeSinceLastAction = now - lastActionTime.current;
        const minAttackInterval = ATTACK_CONFIGS.heavy.cooldown + 100;

        if (timeSinceLastAction > minAttackInterval) {
          // Random attack decision with reaction delay (based on difficulty)
          attackInProgress.current = true;
          const attackType = Math.random() < settings.lightAttackChance ? 'light' : 'heavy';

          setTimeout(() => {
            // Double-check game state before executing
            if (!gameOver && !disabled) {
              onAttack(attackType);
              lastActionTime.current = now;
            }
            attackInProgress.current = false;
          }, Math.random() * settings.reactionTime + 100);
        }

        // Occasionally parry when player is close (based on difficulty)
        if (now > nextParryTime.current && Math.random() < settings.parryChance) {
          isParrying.current = true;
          onParryStart();
          nextParryTime.current = now + Math.random() * 3000 + 2000;

          // Parry duration
          setTimeout(() => {
            // Check game state before releasing parry
            if (!gameOver && !disabled) {
              onParryEnd();
            }
            isParrying.current = false;
          }, Math.random() * 500 + 500);
        }
      } else {
        // In between - try to maintain optimal distance
        const optimalDistance = ATTACK_CONFIGS.heavy.range - 10;
        if (Math.abs(distance - optimalDistance) > 20) {
          if (currentBotState.x < currentPlayerState.x) {
            onMove('right');
          } else {
            onMove('left');
          }
        }
      }
    }, settings.updateInterval); // Update frequency based on difficulty

    return () => clearInterval(interval);
  }, [gameOver, disabled, difficulty, onMove, onAttack, onParryStart, onParryEnd, settings]);
};
