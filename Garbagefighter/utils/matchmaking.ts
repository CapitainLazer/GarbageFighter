import { supabase } from './supabase';
import { v4 as uuidv4 } from 'uuid';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AUTH_USER_KEY = '@garbagefighter:user';

// TypeScript types
interface Room {
  id: string;
  player1_id: string;
  player1_username?: string;
  player2_id: string | null;
  player2_username?: string;
  created_at: string;
  last_heartbeat?: string;
}

// Result type for findMatch
export interface MatchResult {
  roomId: string;
  playerId: string;
  username?: string;
}

// Get current logged in username
const getCurrentUsername = async (): Promise<string | null> => {
  try {
    const userJson = await AsyncStorage.getItem(AUTH_USER_KEY);
    if (userJson) {
      const user = JSON.parse(userJson);
      return user.username || null;
    }
  } catch (error) {
    console.warn('Failed to get username:', error);
  }
  return null;
};

// Generate a random anonymous player ID
const generatePlayerId = (): string => {
  return uuidv4();
};

/**
 * Clean up stale rooms (older than 5 minutes or with inactive players)
 */
const cleanupStaleRooms = async (): Promise<void> => {
  try {
    // Delete rooms older than 5 minutes that are still waiting for player2
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    await supabase
      .from('rooms')
      .delete()
      .is('player2_id', null)
      .lt('created_at', fiveMinutesAgo);

    // Also clean up rooms where last_heartbeat is older than 30 seconds
    const thirtySecondsAgo = new Date(Date.now() - 30 * 1000).toISOString();
    await supabase
      .from('rooms')
      .delete()
      .lt('last_heartbeat', thirtySecondsAgo);
  } catch (error) {
    console.warn('Failed to cleanup stale rooms:', error);
  }
};

/**
 * Update heartbeat timestamp for a room to indicate active players
 */
export const updateRoomHeartbeat = async (roomId: string): Promise<void> => {
  try {
    await supabase
      .from('rooms')
      .update({ last_heartbeat: new Date().toISOString() })
      .eq('id', roomId);
  } catch (error) {
    console.warn('Failed to update room heartbeat:', error);
  }
};

/**
 * Find or create a match in the Supabase database.
 * 
 * Logic:
 * 1. Clean up stale rooms first
 * 2. Query 'rooms' table for rooms with player2_id = null
 * 3. If room found: update player2_id and return room id (player is GUEST)
 * 4. If no room: insert new room with player1_id and return new id (player is HOST)
 * 
 * @returns Promise<MatchResult> - The room ID and player ID
 * @throws Error if matchmaking fails
 */
export const findMatch = async (): Promise<MatchResult> => {
  try {
    const playerId = generatePlayerId();
    const username = await getCurrentUsername();

    // Step 0: Clean up stale rooms before searching
    await cleanupStaleRooms();

    // Step 1: Query for available rooms (player2_id = null)
    const { data: availableRooms, error: selectError } = await supabase
      .from('rooms')
      .select('id, created_at, last_heartbeat')
      .is('player2_id', null)
      .order('created_at', { ascending: true })
      .limit(1);

    if (selectError) {
      throw new Error(`Failed to query rooms: ${selectError.message}`);
    }

    // Step 2: If room found, verify it's still valid and update player2_id
    if (availableRooms && availableRooms.length > 0) {
      const room = availableRooms[0] as Pick<Room, 'id' | 'created_at' | 'last_heartbeat'>;
      
      // Verify room is not too old (less than 5 minutes)
      const roomAge = Date.now() - new Date(room.created_at).getTime();
      if (roomAge > 5 * 60 * 1000) {
        // Room is too old, delete it and create a new one instead
        await supabase.from('rooms').delete().eq('id', room.id);
        // Continue to step 3 to create new room
      } else {
        // Room is valid, join it
        const updateData: any = { 
          player2_id: playerId,
          last_heartbeat: new Date().toISOString()
        };
        
        if (username) {
          updateData.player2_username = username;
        }
        
        const { error: updateError } = await supabase
          .from('rooms')
          .update(updateData)
          .eq('id', room.id)
          .is('player2_id', null); // Ensure room is still available

        if (updateError) {
          throw new Error(`Failed to join room: ${updateError.message}`);
        }

        return { roomId: room.id, playerId, username: username || undefined };
      }
    }

    // Step 3: No room available, create new room with player1_id (hosting as player1)
    const newRoomId = uuidv4();
    const now = new Date().toISOString();
    const newRoom: any = {
      id: newRoomId,
      player1_id: playerId,
      player2_id: null,
      created_at: now,
      last_heartbeat: now,
    };
    
    if (username) {
      newRoom.player1_username = username;
    }

    const { error: insertError } = await supabase
      .from('rooms')
      .insert([newRoom]);

    if (insertError) {
      throw new Error(`Failed to create room: ${insertError.message}`);
    }

    return { roomId: newRoomId, playerId, username: username || undefined };
  } catch (error) {
    if (error instanceof Error) {
      console.error('Matchmaking error:', error.message);
      throw error;
    }
    throw new Error('Unknown matchmaking error occurred');
  }
};

/**
 * Cancel matchmaking by cleaning up room state
 */
export const cancelMatchmaking = async (roomId: string, playerId: string): Promise<void> => {
  try {
    // Check if player is player1 (host) - delete the room
    const { data: room } = await supabase
      .from('rooms')
      .select('player1_id, player2_id')
      .eq('id', roomId)
      .single();

    if (room) {
      if (room.player1_id === playerId) {
        // Host leaving - delete the room
        await supabase.from('rooms').delete().eq('id', roomId);
      } else if (room.player2_id === playerId) {
        // Guest leaving - clear player2_id
        await supabase
          .from('rooms')
          .update({ player2_id: null })
          .eq('id', roomId);
      }
    }
  } catch (error) {
    console.error('Error cancelling matchmaking:', error);
    throw error;
  }
};

