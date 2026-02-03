import { supabase } from './supabase';

export interface RoomInfo {
  player1_username?: string;
  player2_username?: string;
}

/**
 * Get player usernames from a room
 */
export const getRoomUsernames = async (roomId: string): Promise<RoomInfo> => {
  try {
    const { data, error } = await supabase
      .from('rooms')
      .select('player1_username, player2_username')
      .eq('id', roomId)
      .single();

    if (error || !data) {
      console.warn('Failed to get room usernames:', error);
      return {};
    }

    return {
      player1_username: data.player1_username || undefined,
      player2_username: data.player2_username || undefined,
    };
  } catch (error) {
    console.warn('Error getting room usernames:', error);
    return {};
  }
};

/**
 * Get display name for a player (returns username if logged in, otherwise generic name)
 */
export const getPlayerDisplayName = (
  playerNumber: 1 | 2,
  username?: string,
  isHost?: boolean
): string => {
  if (username) {
    return username;
  }
  
  // Fallback to generic names
  if (playerNumber === 1) {
    return isHost ? 'Host (You)' : 'Player 1';
  } else {
    return isHost ? 'Guest (You)' : 'Player 2';
  }
};
