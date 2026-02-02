/**
 * Tests for matchmaking utility functions
 */

import { findMatch, MatchResult } from '../matchmaking';
import { supabase } from '../supabase';

// Mock supabase
jest.mock('../supabase');

describe('matchmaking utils', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findMatch', () => {
    it('should join existing room when available', async () => {
      const mockRoom = { id: 'room-123' };
      
      // Mock select query to return available room
      const mockSupabase = supabase as jest.Mocked<typeof supabase>;
      mockSupabase.from = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnThis(),
        is: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue({
          data: [mockRoom],
          error: null,
        }),
        update: jest.fn().mockReturnThis(),
        eq: jest.fn().mockResolvedValue({
          error: null,
        }),
      });

      const result = await findMatch();

      expect(result).toHaveProperty('roomId', 'room-123');
      expect(result).toHaveProperty('playerId');
      expect(typeof result.playerId).toBe('string');
      expect(result.playerId.length).toBeGreaterThan(0);
    });

    it('should create new room when no rooms available', async () => {
      // Mock select query to return no rooms
      const mockSupabase = supabase as jest.Mocked<typeof supabase>;
      mockSupabase.from = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnThis(),
        is: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue({
          data: [],
          error: null,
        }),
        insert: jest.fn().mockResolvedValue({
          error: null,
        }),
      });

      const result = await findMatch();

      expect(result).toHaveProperty('roomId');
      expect(result).toHaveProperty('playerId');
      expect(typeof result.roomId).toBe('string');
      expect(typeof result.playerId).toBe('string');
    });

    it('should throw error when select query fails', async () => {
      const mockSupabase = supabase as jest.Mocked<typeof supabase>;
      mockSupabase.from = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnThis(),
        is: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue({
          data: null,
          error: { message: 'Database error' },
        }),
      });

      await expect(findMatch()).rejects.toThrow('Failed to query rooms');
    });

    it('should throw error when update fails', async () => {
      const mockRoom = { id: 'room-123' };
      
      const mockSupabase = supabase as jest.Mocked<typeof supabase>;
      mockSupabase.from = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnThis(),
        is: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue({
          data: [mockRoom],
          error: null,
        }),
        update: jest.fn().mockReturnThis(),
        eq: jest.fn().mockResolvedValue({
          error: { message: 'Update failed' },
        }),
      });

      await expect(findMatch()).rejects.toThrow('Failed to join room');
    });

    it('should throw error when insert fails', async () => {
      const mockSupabase = supabase as jest.Mocked<typeof supabase>;
      mockSupabase.from = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnThis(),
        is: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue({
          data: [],
          error: null,
        }),
        insert: jest.fn().mockResolvedValue({
          error: { message: 'Insert failed' },
        }),
      });

      await expect(findMatch()).rejects.toThrow('Failed to create room');
    });

    it('should generate unique player IDs', async () => {
      const mockSupabase = supabase as jest.Mocked<typeof supabase>;
      mockSupabase.from = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnThis(),
        is: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue({
          data: [],
          error: null,
        }),
        insert: jest.fn().mockResolvedValue({
          error: null,
        }),
      });

      const result1 = await findMatch();
      const result2 = await findMatch();

      expect(result1.playerId).not.toBe(result2.playerId);
    });
  });
});
