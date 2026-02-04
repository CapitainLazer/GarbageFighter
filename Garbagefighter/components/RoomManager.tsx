import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import { findMatch, cancelMatchmaking, MatchResult, updateRoomHeartbeat } from '../utils/matchmaking';
import { v4 as uuidv4 } from 'uuid';
import { supabase } from '../utils/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getRoomUsernames, getPlayerDisplayName } from '../utils/roomInfo';

const AUTH_USER_KEY = '@garbagefighter:user';

interface RoomManagerProps {
  onGameStart: (roomId: string, isHost: boolean, player1Name?: string, player2Name?: string) => void;
}

type RoomState = 'idle' | 'creating' | 'joining' | 'waiting' | 'connected' | 'error';

export default function RoomManager({ onGameStart }: RoomManagerProps) {
  const [roomState, setRoomState] = useState<RoomState>('idle');
  const [roomId, setRoomId] = useState<string>('');
  const [joinRoomId, setJoinRoomId] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [playerId, setPlayerId] = useState<string>('');
  const [isHost, setIsHost] = useState<boolean>(false);

  // Refs for cleanup and subscription management
  const subscriptionRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const heartbeatIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Cleanup subscription and heartbeat on unmount or state change
  useEffect(() => {
    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current.unsubscribe();
      }
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
      }
    };
  }, []);

  // Heartbeat system - update room presence every 10 seconds while waiting or connected
  useEffect(() => {
    if (!roomId || (roomState !== 'waiting' && roomState !== 'connected')) {
      // Clear heartbeat if not in active state
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
        heartbeatIntervalRef.current = null;
      }
      return;
    }

    // Send initial heartbeat immediately
    updateRoomHeartbeat(roomId);

    // Set up interval to send heartbeat every 10 seconds
    heartbeatIntervalRef.current = setInterval(() => {
      updateRoomHeartbeat(roomId);
    }, 10000);

    return () => {
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
        heartbeatIntervalRef.current = null;
      }
    };
  }, [roomId, roomState]);

  // Subscribe to room updates to detect when opponent connects
  useEffect(() => {
    if (!roomId || roomState !== 'waiting') {
      return;
    }

    // Unsubscribe from any existing channel
    if (subscriptionRef.current) {
      subscriptionRef.current.unsubscribe();
    }

    const channel = supabase.channel(`room-status-${roomId}`);

    channel.on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'rooms',
      filter: `id=eq.${roomId}`,
    }, (payload: any) => {
      // Debug log payload
      console.log('RoomManager realtime payload:', payload);

      // For host: detect when player2 joins
      const newPlayer2Id = payload?.new?.player2_id;

      if (isHost && newPlayer2Id) {
        console.log('Host detected player2_id join:', newPlayer2Id);
        setRoomState('connected');
      } else if (!isHost) {
        console.log('Guest fallback connected');
        setRoomState('connected');
      }
    });

    // Subscribe to the channel. The return value/behavior can vary across
    // @supabase/supabase-js versions: some use callback-style `.subscribe(cb)`,
    // others return a subscription object or a promise. Handle all cases.
    try {
      const subResult: any = channel.subscribe();
      console.log('RoomManager subscribe result:', subResult);

      // If subscribe returned a promise-like, handle its resolved value
        if (subResult && typeof subResult.then === 'function') {
        subResult.then((res: any) => {
            console.log('RoomManager subscribe promise resolved:', res);
          const s = typeof res === 'string' ? res : (res && (res.status || res.state));
          if (s === 'SUBSCRIBED' && !isHost) setRoomState('connected');
        }).catch((err: any) => {
          console.warn('RoomManager subscribe promise error', err);
        });
      } else {
        // Otherwise try to interpret the returned object/string
        const s = typeof subResult === 'string' ? subResult : (subResult && (subResult.status || subResult.state));
        console.log('RoomManager subscribe interpreted status:', s);
        if (s === 'SUBSCRIBED' && !isHost) setRoomState('connected');
      }
    } catch (err) {
      // Some client builds accept a callback to subscribe; try that as a fallback.
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (channel as any).subscribe((status: any) => {
          try {
            const s = typeof status === 'string' ? status : (status && (status.status || status.state));
            if (s === 'SUBSCRIBED' && !isHost) setRoomState('connected');
          } catch (e) {
            console.warn('RoomManager subscribe callback handler error', e);
          }
        });
      } catch (e) {
        console.warn('RoomManager subscribe failed', e);
      }
    }

    subscriptionRef.current = channel;

    return () => {
      channel.unsubscribe();
    };
  }, [roomId, roomState, isHost]);

  const handleCreateRoom = async () => {
    try {
      setRoomState('creating');
      setErrorMessage('');
      Keyboard.dismiss();

      const result: MatchResult = await findMatch();
      setRoomId(result.roomId);
      setPlayerId(result.playerId);
      setIsHost(true);
      setRoomState('waiting');
    } catch (error) {
      setRoomState('error');
      setErrorMessage(error instanceof Error ? error.message : 'Failed to create room');
    }
  };

  const handleJoinRoom = async () => {
    try {
      if (!joinRoomId.trim()) {
        setErrorMessage('Please enter a room ID');
        return;
      }

      setRoomState('joining');
      setErrorMessage('');
      Keyboard.dismiss();

      // Generate a fresh playerId for this guest instead of calling findMatch()
      // (calling findMatch here could join a different available room accidentally)
      const playerIdForJoin = uuidv4();
      
      // Get current username if logged in
      let username: string | null = null;
      try {
        const userJson = await AsyncStorage.getItem(AUTH_USER_KEY);
        if (userJson) {
          const user = JSON.parse(userJson);
          username = user.username || null;
        }
      } catch (e) {
        console.warn('Failed to get username:', e);
      }
      
      // Verify room exists and is still active (heartbeat check)
      const { data: room, error: roomError } = await supabase
        .from('rooms')
        .select('id, player1_id, player2_id, last_heartbeat, created_at')
        .eq('id', joinRoomId.trim())
        .single();

      if (roomError || !room) {
        throw new Error('Room not found');
      }

      // Vérifier qu'il y a bien un player1 (empêche de rejoindre une room vide)
      if (!room.player1_id) {
        throw new Error('Room has no host player');
      }

      if (room.player2_id) {
        throw new Error('Room is full');
      }

      // Check if room is stale (last heartbeat > 30 seconds ago or room older than 5 minutes)
      const now = Date.now();
      const lastHeartbeat = room.last_heartbeat ? new Date(room.last_heartbeat).getTime() : new Date(room.created_at).getTime();
      const roomAge = now - new Date(room.created_at).getTime();
      
      if (now - lastHeartbeat > 30 * 1000 || roomAge > 5 * 60 * 1000) {
        // Room is stale, delete it
        await supabase.from('rooms').delete().eq('id', joinRoomId.trim());
        throw new Error('Room is no longer active');
      }

      // Update the room with player2_id, username and heartbeat
      const updateData: any = { 
        player2_id: playerIdForJoin,
        last_heartbeat: new Date().toISOString()
      };
      
      if (username) {
        updateData.player2_username = username;
      }
      
      const { error } = await supabase
        .from('rooms')
        .update(updateData)
        .eq('id', joinRoomId.trim());

      if (error) {
        throw new Error('Failed to join room');
      }

      setRoomId(joinRoomId.trim());
      setPlayerId(playerIdForJoin);
      setIsHost(false);
      
      // For guests, we're connected immediately after successful join
      setRoomState('connected');
    } catch (error) {
      setRoomState('error');
      setErrorMessage(error instanceof Error ? error.message : 'Failed to join room');
    }
  };

  const handleCancel = async () => {
    try {
      if (roomId && playerId) {
        await cancelMatchmaking(roomId, playerId);
      }
    } catch (error) {
      console.error('Error cancelling matchmaking:', error);
    }
    
    // Unsubscribe from channel
    if (subscriptionRef.current) {
      subscriptionRef.current.unsubscribe();
      subscriptionRef.current = null;
    }
    
    setRoomId('');
    setJoinRoomId('');
    setPlayerId('');
    setIsHost(false);
    setRoomState('idle');
    setErrorMessage('');
  };

  const handleStartGame = async () => {
    // Fetch usernames from room before starting
    const roomInfo = await getRoomUsernames(roomId);
    const player1Name = getPlayerDisplayName(1, roomInfo.player1_username, isHost);
    const player2Name = getPlayerDisplayName(2, roomInfo.player2_username, !isHost);
    
    onGameStart(roomId, isHost, player1Name, player2Name);
  };

  const renderIdleState = () => {
    return (
      <View style={styles.buttonContainer}>
        <Text style={styles.title}>Multiplayer</Text>
        
        <Pressable
          style={({ pressed }) => [
            styles.createButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={handleCreateRoom}
          accessibilityLabel="Create a new room"
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>Create Room</Text>
        </Pressable>

        <Text style={styles.orText}>- OR -</Text>

        <View style={styles.joinContainer}>
          <TextInput
            style={styles.input}
            placeholder="Enter Room ID"
            placeholderTextColor="#888"
            value={joinRoomId}
            onChangeText={setJoinRoomId}
            autoCapitalize="none"
            maxLength={36}
            accessibilityLabel="Room ID input"
          />
          <Pressable
            style={({ pressed }) => [
              styles.joinButton,
              pressed && styles.buttonPressed,
              !joinRoomId.trim() && styles.buttonDisabled,
            ]}
            onPress={handleJoinRoom}
            disabled={!joinRoomId.trim()}
            accessibilityLabel="Join room with entered ID"
            accessibilityRole="button"
          >
            <Text style={styles.buttonText}>Join Room</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  const renderWaitingState = () => {
    return (
      <View style={styles.statusContainer}>
        <ActivityIndicator size="large" color="#FFD700" />
        <Text style={styles.waitingText}>Waiting for opponent...</Text>
        <Text style={styles.roomIdText}>Room ID: {roomId}</Text>
        <Text style={styles.hintText}>Share this ID with your friend</Text>
        <Pressable
          style={({ pressed }) => [
            styles.cancelButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={handleCancel}
          accessibilityLabel="Cancel and return to menu"
          accessibilityRole="button"
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </Pressable>
      </View>
    );
  };

  const renderConnectedState = () => {
    return (
      <View style={styles.statusContainer}>
        <Text style={styles.connectedText}>Connected!</Text>
        <Text style={styles.roomIdText}>Room ID: {roomId}</Text>
        <Text style={styles.readyText}>
          {isHost ? 'Opponent has joined!' : 'You have joined the room!'}
        </Text>
        <Text style={styles.roleText}>
          {isHost ? 'You are the HOST' : 'You are a GUEST'}
        </Text>
        <Pressable
          style={({ pressed }) => [
            styles.startButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={handleStartGame}
          accessibilityLabel="Start the game"
          accessibilityRole="button"
        >
          <Text style={styles.startButtonText}>Start Game</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.cancelButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={handleCancel}
          accessibilityLabel="Leave the room"
          accessibilityRole="button"
        >
          <Text style={styles.cancelButtonText}>Leave Room</Text>
        </Pressable>
      </View>
    );
  };

  const renderLoadingState = () => {
    return (
      <View style={styles.statusContainer}>
        <ActivityIndicator size="large" color="#FFF" />
        <Text style={styles.loadingText}>
          {roomState === 'creating' ? 'Creating room...' : 'Joining room...'}
        </Text>
      </View>
    );
  };

  const renderErrorState = () => {
    return (
      <View style={styles.statusContainer}>
        <Text style={styles.errorText}>{errorMessage}</Text>
        <Pressable
          style={({ pressed }) => [
            styles.retryButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={() => setRoomState('idle')}
          accessibilityLabel="Try again"
          accessibilityRole="button"
        >
          <Text style={styles.retryButtonText}>Try Again</Text>
        </Pressable>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {roomState === 'idle' && renderIdleState()}
      {(roomState === 'creating' || roomState === 'joining') && renderLoadingState()}
      {roomState === 'waiting' && renderWaitingState()}
      {roomState === 'connected' && renderConnectedState()}
      {roomState === 'error' && renderErrorState()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 40,
    textAlign: 'center',
  },
  buttonContainer: {
    width: '100%',
    alignItems: 'center',
  },
  createButton: {
    backgroundColor: '#27AE60',
    paddingHorizontal: 40,
    paddingVertical: 16,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: '#229954',
    width: '80%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6,
  },
  joinContainer: {
    width: '80%',
    alignItems: 'center',
  },
  joinButton: {
    backgroundColor: '#3498DB',
    paddingHorizontal: 40,
    paddingVertical: 16,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: '#2980B9',
    width: '100%',
    alignItems: 'center',
    marginTop: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.95 }],
  },
  buttonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF',
  },
  orText: {
    fontSize: 16,
    color: '#888',
    marginVertical: 20,
  },
  input: {
    backgroundColor: '#16213e',
    borderWidth: 2,
    borderColor: '#0f3460',
    borderRadius: 25,
    paddingHorizontal: 20,
    paddingVertical: 12,
    fontSize: 16,
    color: '#FFF',
    width: '100%',
    textAlign: 'center',
    marginBottom: 15,
  },
  statusContainer: {
    alignItems: 'center',
    width: '100%',
  },
  waitingText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFD700',
    marginTop: 20,
    textAlign: 'center',
  },
  connectedText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#27AE60',
    marginBottom: 15,
  },
  roomIdText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF',
    backgroundColor: '#0f3460',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 15,
  },
  hintText: {
    fontSize: 14,
    color: '#888',
    marginTop: 10,
    textAlign: 'center',
  },
  readyText: {
    fontSize: 18,
    color: '#FFF',
    marginTop: 10,
    textAlign: 'center',
  },
  roleText: {
    fontSize: 14,
    color: '#F39C12',
    marginTop: 5,
    fontWeight: '600',
  },
  loadingText: {
    fontSize: 18,
    color: '#FFF',
    marginTop: 20,
  },
  errorText: {
    fontSize: 18,
    color: '#FF6B6B',
    textAlign: 'center',
    marginBottom: 20,
  },
  startButton: {
    backgroundColor: '#27AE60',
    paddingHorizontal: 50,
    paddingVertical: 18,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: '#229954',
    marginTop: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6,
  },
  startButtonText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFF',
  },
  cancelButton: {
    backgroundColor: '#E74C3C',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: '#C0392B',
    marginTop: 15,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF',
  },
  retryButton: {
    backgroundColor: '#3498DB',
    paddingHorizontal: 40,
    paddingVertical: 14,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: '#2980B9',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6,
  },
  retryButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF',
  },
});

