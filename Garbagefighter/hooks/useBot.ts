import { useEffect, useRef } from 'react';
import { PlayerState } from '../types/game.types';
import { calculateDistance, canAttack } from '../utils/collision';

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
  const nextParryTime = useRef(Date.now() + Math.random() * 3000 + 2000);
  
  // Utilise des refs pour éviter les re-renders
  const botStateRef = useRef(botState);
  const playerStateRef = useRef(playerState);
  
  useEffect(() => {
    botStateRef.current = botState;
    playerStateRef.current = playerState;
  });

  useEffect(() => {
    if (gameOver || disabled) return;

    const interval = setInterval(() => {
      const now = Date.now();
      const currentBotState = botStateRef.current;
      const currentPlayerState = playerStateRef.current;
      const distance = calculateDistance(currentBotState, currentPlayerState);
      
      // Parade aléatoire
      if (now > nextParryTime.current && Math.random() < 0.3) {
        onParryStart();
        nextParryTime.current = now + Math.random() * 4000 + 3000;
        
        // Arrêter la parade après 1 seconde
        setTimeout(() => {
          onParryEnd();
        }, 1000);
        
        return;
      }

      // Mouvement : se rapprocher du joueur
      if (distance > 90 && !currentBotState.isAttacking) {
        if (currentBotState.x < currentPlayerState.x) {
          onMove('right');
        } else {
          onMove('left');
        }
      }

      // Attaque si à portée
      if (distance < 100 && canAttack(currentBotState) && now - lastActionTime.current > 1200) {
        const attackType = Math.random() < 0.7 ? 'light' : 'heavy';
        onAttack(attackType);
        lastActionTime.current = now;
      }
    }, 100);

    return () => clearInterval(interval);
  }, [gameOver, onMove, onAttack, onParryStart, onParryEnd]); // Dépendances minimales
};
