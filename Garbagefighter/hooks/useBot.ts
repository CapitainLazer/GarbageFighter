import { useEffect, useRef, useCallback } from 'react';
import { PlayerState } from '../types/game.types';
import { calculateDistance, canAttack, ATTACK_CONFIGS } from '../utils/collision';

interface UseBotProps {
  botState: PlayerState;
  playerState: PlayerState;
  onMove: (direction: 'left' | 'right') => void;
  onAttack: (type: 'light' | 'heavy') => void;
  onParryStart: () => void;
  onParryEnd: () => void;
  gameOver: boolean;
  disabled?: boolean;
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
}: UseBotProps) => {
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
          // Random attack decision with reaction delay
          attackInProgress.current = true;
          const attackType = Math.random() < 0.7 ? 'light' : 'heavy';

          setTimeout(() => {
            onAttack(attackType);
            lastActionTime.current = now;
            attackInProgress.current = false;
          }, Math.random() * 200 + 100);
        }

        // Occasionally parry when player is close
        if (now > nextParryTime.current && Math.random() < 0.15) {
          isParrying.current = true;
          onParryStart();
          nextParryTime.current = now + Math.random() * 3000 + 2000;

          // Parry duration
          setTimeout(() => {
            isParrying.current = false;
            onParryEnd();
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
    }, 50); // 20 updates per second for smoother AI

    return () => clearInterval(interval);
  }, [gameOver, disabled, onMove, onAttack, onParryStart, onParryEnd]);
};
