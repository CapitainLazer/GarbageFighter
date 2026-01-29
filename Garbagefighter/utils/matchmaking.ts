import { supabase } from './supabase';
import { v4 as uuidv4 } from 'uuid';

// TypeScript types
interface Room {
  id: string;
  player1_id: string;
  player2_id: string | null;
  created_at: string;
}

// Result type for findMatch
export interface MatchResult {
  roomId: string;
  playerId: string;
}

// Generate a random anonymous player ID
const generatePlayerId = (): string => {
  return uuidv4();
};

/**
 * Find or create a match in the Supabase database.
 * 
 * Logic:
 * 1. Query 'rooms' table for rooms with player2_id = null
 * 2. If room found: update player2_id and return room id (player is GUEST)
 * 3. If no room: insert new room with player1_id and return new id (player is HOST)
 * 
 * @returns Promise<MatchResult> - The room ID and player ID
 * @throws Error if matchmaking fails
 */
export const findMatch = async (): Promise<MatchResult> => {
  try {
    const playerId = generatePlayerId();

    // Step 1: Query for available rooms (player2_id = null)
    const { data: availableRooms, error: selectError } = await supabase
      .from('rooms')
      .select('id')
      .is('player2_id', null)
      .order('created_at', { ascending: true })
      .limit(1);

    if (selectError) {
      throw new Error(`Failed to query rooms: ${selectError.message}`);
    }

    // Step 2: If room found, update player2_id and return room id (joining as player2)
    if (availableRooms && availableRooms.length > 0) {
      const room = availableRooms[0] as Pick<Room, 'id'>;
      
      const { error: updateError } = await supabase
        .from('rooms')
        .update({ player2_id: playerId })
        .eq('id', room.id);

      if (updateError) {
        throw new Error(`Failed to join room: ${updateError.message}`);
      }

      return { roomId: room.id, playerId };
    }

    // Step 3: No room available, create new room with player1_id (hosting as player1)
    const newRoomId = uuidv4();
    const newRoom: Room = {
      id: newRoomId,
      player1_id: playerId,
      player2_id: null,
      created_at: new Date().toISOString(),
    };

    const { error: insertError } = await supabase
      .from('rooms')
      .insert([newRoom]);

    if (insertError) {
      throw new Error(`Failed to create room: ${insertError.message}`);
    }

    return { roomId: newRoomId, playerId };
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

