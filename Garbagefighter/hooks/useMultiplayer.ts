import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '../utils/supabase';
import { PlayerState, GameState } from '../types/game.types';

// Interpolation configuration
const INTERPOLATION_DELAY = 100; // ms - delay before showing opponent position
const INTERPOLATION_SPEED = 0.15; // lerp factor (0-1) - higher = faster smoothing
const SNAP_THRESHOLD = 20; // px - if closer than this, snap to position

// Reconnection configuration
const MAX_RETRY_ATTEMPTS = 5;
const INITIAL_RETRY_DELAY = 1000; // 1 second
const MAX_RETRY_DELAY = 8000; // 8 seconds

interface PendingMove {
  state: PlayerState;
  timestamp: number;
}

interface UseMultiplayerReturn {
  opponentState: PlayerState | null;
  interpolatedState: PlayerState | null;
  sendMove: (state: PlayerState) => void;
  sendInput: (input: PlayerInput) => void;
  sendGameState: (state: GameState) => void;
  error: string | null;
  pendingCount: number;
  isHost: boolean;
  connectionState: 'connecting' | 'connected' | 'disconnected' | 'reconnecting' | 'failed';
  latestGameState: GameState | null;
  pendingInputs: PlayerInput[];
  retryCount: number;
  reconnect: () => void;
}

// Player input for sending to host
export interface PlayerInput {
  direction?: 'left' | 'right' | null;
  attackType?: 'light' | 'heavy' | null;
  parrying?: boolean;
  parryStart?: boolean;
  parryEnd?: boolean;
}

export const useMultiplayer = (
  roomId: string, 
  isHost: boolean = false,
  onConnectionChange?: (state: 'connecting' | 'connected' | 'disconnected' | 'reconnecting' | 'failed') => void,
  onReconnectSuccess?: () => void
): UseMultiplayerReturn => {
  // Latest confirmed state from server
  const [opponentState, setOpponentState] = useState<PlayerState | null>(null);
  
  // Smoothly interpolated state for display
  const [interpolatedState, setInterpolatedState] = useState<PlayerState | null>(null);
  
  // Error state
  const [error, setError] = useState<string | null>(null);
  
  // Count of pending moves
  const [pendingCount, setPendingCount] = useState(0);
  
  // Connection state with reconnection support
  const [connectionState, setConnectionState] = useState<'connecting' | 'connected' | 'disconnected' | 'reconnecting' | 'failed'>('connecting');
  
  // Latest game state from host (for guests)
  const [latestGameState, setLatestGameState] = useState<GameState | null>(null);
  
  // Pending inputs queue (guest sends to host)
  const [pendingInputs, setPendingInputs] = useState<PlayerInput[]>([]);
  
  // Retry tracking
  const [retryCount, setRetryCount] = useState(0);

  // Refs for interpolation
  const lastServerState = useRef<PlayerState | null>(null);
  const targetState = useRef<PlayerState | null>(null);
  const animationFrameId = useRef<number | null>(null);
  const lastUpdateTime = useRef<number>(0);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const retryTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  // Reconnection state refs
  const retryAttempts = useRef(0);
  const lastGameStateRef = useRef<GameState | null>(null);
  const isRetryingRef = useRef(false);

  // Pending moves queue for reconciliation
  const pendingMoves = useRef<PendingMove[]>([]);

  /**
   * Calculate retry delay with exponential backoff
   */
  const getRetryDelay = useCallback((attempt: number): number => {
    const delay = INITIAL_RETRY_DELAY * Math.pow(2, attempt);
    return Math.min(delay, MAX_RETRY_DELAY);
  }, []);

  /**
   * Attempt to reconnect with exponential backoff
   */
  const attemptReconnect = useCallback(() => {
    if (!roomId || retryAttempts.current >= MAX_RETRY_ATTEMPTS) {
      setConnectionState('failed');
      onConnectionChange?.('failed');
      return;
    }

    const delay = getRetryDelay(retryAttempts.current);
    retryAttempts.current++;
    setRetryCount(retryAttempts.current);
    setConnectionState('reconnecting');
    onConnectionChange?.('reconnecting');

    console.log(`Attempting reconnection ${retryAttempts.current}/${MAX_RETRY_ATTEMPTS} in ${delay}ms`);

    retryTimeoutRef.current = setTimeout(() => {
      if (isRetryingRef.current) return;
      reconnectToChannel();
    }, delay);
  }, [roomId, getRetryDelay, onConnectionChange]);

  /**
   * Reconnect to Supabase channel
   */
  const reconnectToChannel = useCallback(() => {
    if (!roomId) return;

    // Clean up existing channel
    if (channelRef.current) {
      channelRef.current.unsubscribe();
      channelRef.current = null;
    }

    let channel: any;
    try {
      channel = supabase.channel(`room-${roomId}-${Date.now()}`);
      channelRef.current = channel;
    } catch (err) {
      console.error('Failed to create Supabase channel during reconnect:', err);
      setError('Failed to reconnect: Supabase not configured or unreachable');
      setConnectionState('failed');
      onConnectionChange?.('failed');
      return;
    }

    // Set retry flag
    isRetryingRef.current = true;

    channel
      .on('broadcast', { event: 'player-move' }, (payload: any) => {
        try {
          const receivedState: PlayerState = payload.payload;
          setOpponentState(receivedState);
          startInterpolation(receivedState);
        } catch (err) {
          console.error('Error parsing opponent state:', err);
        }
      })
      .on('broadcast', { event: 'game-state' }, (payload: any) => {
        try {
          const receivedGameState: GameState = payload.payload;
          setLatestGameState(receivedGameState);
          lastGameStateRef.current = receivedGameState;
          
          if (!isHost) {
            startInterpolation(receivedGameState.player2);
            startInterpolation(receivedGameState.player1);
          }
        } catch (err) {
          console.error('Error parsing game state:', err);
        }
      })
      .on('broadcast', { event: 'player-input' }, (payload: any) => {
        try {
          const input: PlayerInput = payload.payload;
          setPendingInputs(prev => [...prev.slice(-49), input]);
          
          if (isHost && onGuestInputRef.current) {
            onGuestInputRef.current(input);
          }
        } catch (err) {
          console.error('Error parsing player input:', err);
        }
      })
      .subscribe((status: string) => {
        if (status === 'SUBSCRIBED') {
          console.log('Reconnected successfully!');
          isRetryingRef.current = false;
          retryAttempts.current = 0;
          setRetryCount(0);
          setConnectionState('connected');
          onConnectionChange?.('connected');
          onReconnectSuccess?.();
          
          // Resume broadcasting if host
          if (isHost && lastGameStateRef.current) {
            // Host will continue broadcasting from game.tsx
          }
        } else if (status === 'CHANNEL_ERROR') {
          console.error('Channel error during reconnection');
          if (isRetryingRef.current) {
            attemptReconnect();
          }
        } else if (status === 'TIMED_OUT') {
          console.error('Connection timed out during reconnection');
          if (isRetryingRef.current) {
            attemptReconnect();
          }
        } else if (status === 'CLOSED') {
          console.error('Channel closed during reconnection');
          if (isRetryingRef.current) {
            attemptReconnect();
          }
        }
      });
  }, [roomId, isHost, attemptReconnect, onConnectionChange, onReconnectSuccess]);

  /**
   * Manual reconnect trigger
   */
  const reconnect = useCallback(() => {
    // Clear any pending retry
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current);
      retryTimeoutRef.current = null;
    }
    
    retryAttempts.current = 0;
    setRetryCount(0);
    isRetryingRef.current = false;
    
    attemptReconnect();
  }, [attemptReconnect]);

  /**
   * Set local game state (host only) for broadcasting
   */
  const setLocalGameState = useCallback((state: GameState) => {
    lastGameStateRef.current = state;
  }, []);

  /**
   * Interpolate towards target state for smooth movement.
   * Uses requestAnimationFrame for 60fps smooth updates.
   */
  const interpolateState = useCallback(() => {
    if (!targetState.current || !lastServerState.current) {
      return;
    }

    const target = targetState.current;
    const current = lastServerState.current;

    // Calculate interpolation factor based on time elapsed
    const now = Date.now();
    const elapsed = now - lastUpdateTime.current;
    const factor = Math.min(1, elapsed / INTERPOLATION_DELAY + INTERPOLATION_SPEED);

    // Linear interpolation for position
    const newX = current.x + (target.x - current.x) * factor;
    
    // Smooth other state properties
    const newState: PlayerState = {
      ...target,
      x: newX,
    };

    // Snap to target if close enough
    if (Math.abs(newX - target.x) < SNAP_THRESHOLD) {
      newState.x = target.x;
    }

    // Update server state reference
    lastServerState.current = newState;
    setInterpolatedState(newState);

    // Continue animation if not at target
    if (Math.abs(newX - target.x) >= SNAP_THRESHOLD) {
      animationFrameId.current = requestAnimationFrame(interpolateState);
    }
  }, []);

  /**
   * Start interpolation towards new server state.
   */
  const startInterpolation = useCallback((newState: PlayerState) => {
    // Cancel any existing animation
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
    }

    // Initialize server state on first update
    if (!lastServerState.current) {
      lastServerState.current = newState;
      setInterpolatedState(newState);
      return;
    }

    // Set target and start animation
    targetState.current = newState;
    lastUpdateTime.current = Date.now();
    animationFrameId.current = requestAnimationFrame(interpolateState);
  }, [interpolateState]);

  /**
   * Send complete game state (host only)
   */
  const sendGameState = useCallback((state: GameState) => {
    if (!roomId || !isHost) return;
    if (connectionState !== 'connected' && connectionState !== 'reconnecting') return;

    // Store last game state for reconnection
    lastGameStateRef.current = state;

    // Send complete game state as broadcast
    channelRef.current?.send({
      type: 'broadcast',
      event: 'game-state',
      payload: state,
    });
  }, [roomId, isHost, connectionState]);

  useEffect(() => {
    if (!roomId) return;

    // Reset retry state
    retryAttempts.current = 0;
    setRetryCount(0);
    isRetryingRef.current = false;

    // Clean up existing channel
    if (channelRef.current) {
      try {
        channelRef.current.unsubscribe();
      } catch (e) {
        console.warn('Error unsubscribing previous channel:', e);
      }
      channelRef.current = null;
    }

    let channel: any;
    try {
      channel = supabase.channel(`room-${roomId}`);
      channelRef.current = channel;
    } catch (err) {
      console.error('Failed to create Supabase channel:', err);
      setError('Multiplayer disabled: Supabase not configured or unavailable');
      setConnectionState('failed');
      onConnectionChange?.('failed');
      return;
    }

    // Subscribe to player-move events
    channel
      .on('broadcast', { event: 'player-move' }, (payload: any) => {
        try {
          const receivedState: PlayerState = payload.payload;
          setOpponentState(receivedState);
          startInterpolation(receivedState);
        } catch (err) {
          console.error('Error parsing opponent state:', err);
          setError('Failed to parse opponent state');
        }
      })
      // Subscribe to game-state events (authoritative state from host)
      .on('broadcast', { event: 'game-state' }, (payload: any) => {
        try {
          const receivedGameState: GameState = payload.payload;
          setLatestGameState(receivedGameState);
          lastGameStateRef.current = receivedGameState;
          
          if (!isHost) {
            startInterpolation(receivedGameState.player2);
            startInterpolation(receivedGameState.player1);
          }
        } catch (err) {
          console.error('Error parsing game state:', err);
          setError('Failed to parse game state');
        }
      })
      // Subscribe to player-input events
      .on('broadcast', { event: 'player-input' }, (payload: any) => {
        try {
          const input: PlayerInput = payload.payload;
          setPendingInputs(prev => [...prev.slice(-49), input]);
          
          if (isHost && onGuestInputRef.current) {
            onGuestInputRef.current(input);
          }
        } catch (err) {
          console.error('Error parsing player input:', err);
        }
      })
      .subscribe((status: string) => {
        if (status === 'SUBSCRIBED') {
          console.log('Subscribed to multiplayer channel');
          setConnectionState('connected');
          onConnectionChange?.('connected');
        } else if (status === 'CHANNEL_ERROR') {
          console.error('Channel error - attempting reconnection...');
          setError('Connection error detected');
          attemptReconnect();
        } else if (status === 'TIMED_OUT') {
          console.error('Connection timed out - attempting reconnection...');
          attemptReconnect();
        } else if (status === 'CLOSED') {
          console.error('Channel closed - attempting reconnection...');
          attemptReconnect();
        }
      });

    // Cleanup on unmount
    return () => {
      try {
        if (channel) channel.unsubscribe();
      } catch (e) {
        console.warn('Error unsubscribing channel on cleanup:', e);
      }
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
    };
  }, [roomId, isHost, startInterpolation, attemptReconnect, onConnectionChange]);

  // Ref to store guest input callback
  const onGuestInputRef = useRef<((input: PlayerInput) => void) | null>(null);

  /**
   * Register callback for guest input (host only)
   */
  const onGuestInput = useCallback((callback: (input: PlayerInput) => void) => {
    onGuestInputRef.current = callback;
  }, []);

  /**
   * Send player input to host (guest only)
   */
  const sendInput = useCallback(
    (input: PlayerInput) => {
      if (!roomId) return;
      if (connectionState !== 'connected' && connectionState !== 'reconnecting') {
        console.warn('Cannot send input: not connected');
        return;
      }

      // Add to pending inputs queue
      setPendingInputs(prev => [...prev.slice(-49), input]);

      // Send to host via broadcast
      channelRef.current?.send({
        type: 'broadcast',
        event: 'player-input',
        payload: input,
      });
    },
    [roomId, connectionState]
  );

  /**
   * Send move to opponent.
   */
  const sendMove = useCallback(
    (state: PlayerState) => {
      if (!roomId) return;
      if (connectionState !== 'connected' && connectionState !== 'reconnecting') {
        console.warn('Cannot send move: not connected');
        return;
      }

      // Add to pending queue for reconciliation
      const pendingMove: PendingMove = {
        state,
        timestamp: Date.now(),
      };
      pendingMoves.current.push(pendingMove);
      setPendingCount(pendingMoves.current.length);

      // Send to server
      channelRef.current?.send({
        type: 'broadcast',
        event: 'player-move',
        payload: state,
      })
      .then(() => {
        const index = pendingMoves.current.findIndex(
          (m) => m.state.x === state.x && m.timestamp === pendingMove.timestamp
        );
        if (index > -1) {
          pendingMoves.current.splice(index, 1);
          setPendingCount(pendingMoves.current.length);
        }
      })
      .catch((err: any) => {
        console.error('Error sending move:', err);
        setError('Failed to send move');
        const index = pendingMoves.current.findIndex(
          (m) => m.state.x === state.x && m.timestamp === pendingMove.timestamp
        );
        if (index > -1) {
          pendingMoves.current.splice(index, 1);
          setPendingCount(pendingMoves.current.length);
        }
      });
    },
    [roomId, connectionState]
  );

  return {
    opponentState,
    interpolatedState,
    sendMove,
    sendInput,
    sendGameState,
    error,
    pendingCount,
    isHost,
    connectionState,
    latestGameState,
    pendingInputs,
    retryCount,
    reconnect,
  };
};

