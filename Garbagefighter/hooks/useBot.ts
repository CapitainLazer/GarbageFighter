import { useEffect, useRef } from 'react';
import { PlayerState } from '../types/game.types';
import { calculateDistance, canAttack } from '../utils/collision';

interface UseBotProps {
  botState: PlayerState;
  playerState: PlayerState;
  onMove: (direction: 'left' | 'right') => void;
  onAttack: (type: 'light' | 'heavy') => void;
  onParry: () => void;
  gameOver: boolean;
}

export const useBot = ({
  botState,
  playerState,
  onMove,
  onAttack,
  onParry,
  gameOver,
}: UseBotProps) => {
  const lastActionTime = useRef(0);
  const nextParryTime = useRef(Date.now() + Math.random() * 3000 + 2000);

  useEffect(() => {
    if (gameOver) return;

    const interval = setInterval(() => {
      const now = Date.now();
      const distance = calculateDistance(botState, playerState);
      
      // Parade aléatoire
      if (now > nextParryTime.current && Math.random() < 0.3) {
        onParry();
        nextParryTime.current = now + Math.random() * 4000 + 3000;
        return;
      }

      // Mouvement : se rapprocher du joueur
      if (distance > 90 && !botState.isAttacking) {
        if (botState.x < playerState.x) {
          onMove('right');
        } else {
          onMove('left');
        }
      }

      // Attaque si à portée
      if (distance < 100 && canAttack(botState) && now - lastActionTime.current > 1200) {
        const attackType = Math.random() < 0.7 ? 'light' : 'heavy';
        onAttack(attackType);
        lastActionTime.current = now;
      }
    }, 100);

    return () => clearInterval(interval);
  }, [botState, playerState, gameOver]);
};