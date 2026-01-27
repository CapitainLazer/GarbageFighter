import { useEffect, useRef, useCallback } from 'react';
import { useWindowDimensions } from 'react-native';

interface TouchState {
  left: boolean;
  right: boolean;
}

interface UseMultiTouchInputProps {
  playerNumber: 1 | 2;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  disabled?: boolean;
}

// Stockage global des états de touch par joueur
const globalTouchStates: Record<number, TouchState> = {
  1: { left: false, right: false },
  2: { left: false, right: false },
};

// Instance partagée pour la boucle de mouvement
let isRunning = false;
const movementCallbacks: Map<number, () => void> = new Map();

const startMovementLoop = () => {
  if (isRunning) return;
  isRunning = true;

  const loop = () => {
    // Vérifier chaque joueur
    for (const [playerId, state] of Object.entries(globalTouchStates)) {
      const id = parseInt(playerId, 10);
      const moveCallback = movementCallbacks.get(id);
      
      if (moveCallback) {
        if (state.left) moveCallback();
        if (state.right) moveCallback();
      }
    }
    
    requestAnimationFrame(loop);
  };
  
  requestAnimationFrame(loop);
};

export const useMultiTouchInput = ({
  playerNumber,
  onMoveLeft,
  onMoveRight,
  disabled = false,
}: UseMultiTouchInputProps) => {
  const { width: SCREEN_WIDTH } = useWindowDimensions();
  const isLeftSide = playerNumber === 1;

  // Définir les limites de la zone de touch pour ce joueur
  const getTouchZone = useCallback(() => {
    if (isLeftSide) {
      return { minX: 0, maxX: SCREEN_WIDTH * 0.5 };
    } else {
      return { minX: SCREEN_WIDTH * 0.5, maxX: SCREEN_WIDTH };
    }
  }, [isLeftSide, SCREEN_WIDTH]);

  // Enregistrer les callbacks de mouvement
  useEffect(() => {
    if (disabled) return;
    
    movementCallbacks.set(playerNumber, () => {
      const state = globalTouchStates[playerNumber];
      if (state.left) onMoveLeft();
      if (state.right) onMoveRight();
    });

    // Démarrer la boucle si pas déjà démarrée
    startMovementLoop();

    return () => {
      movementCallbacks.delete(playerNumber);
    };
  }, [playerNumber, onMoveLeft, onMoveRight, disabled]);

  const handlePressIn = useCallback((direction: 'left' | 'right') => {
    if (disabled) return;
    globalTouchStates[playerNumber][direction] = true;
  }, [playerNumber, disabled]);

  const handlePressOut = useCallback((direction: 'left' | 'right') => {
    if (disabled) return;
    globalTouchStates[playerNumber][direction] = false;
  }, [playerNumber, disabled]);

  const handleMove = useCallback((event: any) => {
    if (disabled) return;
    
    const touch = event.nativeEvent;
    if (!touch) return;
    
    const { minX, maxX } = getTouchZone();
    const x = touch.locationX;
    
    // Vérifier si le touch est dans notre zone
    if (x >= minX && x <= maxX) {
      const state = globalTouchStates[playerNumber];
      const prevLeft = state.left;
      const prevRight = state.right;
      
      // Déterminer la nouvelle direction basée sur la position
      const centerX = (minX + maxX) / 2;
      if (x < centerX - 30) {
        state.left = true;
        state.right = false;
      } else if (x > centerX + 30) {
        state.left = false;
        state.right = true;
      } else {
        // Zone centrale - aucun mouvement
        state.left = false;
        state.right = false;
      }
    }
  }, [playerNumber, disabled, getTouchZone]);

  return {
    handleLeftPressIn: () => handlePressIn('left'),
    handleLeftPressOut: () => handlePressOut('left'),
    handleRightPressIn: () => handlePressIn('right'),
    handleRightPressOut: () => handlePressOut('right'),
    handleMove,
  };
};

