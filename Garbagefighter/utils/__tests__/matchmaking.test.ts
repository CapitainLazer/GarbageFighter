/**
 * Tests for matchmaking utility functions
 */

import { findMatch, MatchResult } from '../matchmaking';
import { supabase } from '../supabase';

// Mock supabase
jest.mock('../supabase');

// Helper to create chainable mock
const createChainableMock = (finalResult: any) => {
  let eqCalled = false;
  
  const mock: any = {
    select: jest.fn(),
    is: jest.fn(),
    order: jest.fn(),
    limit: jest.fn(),
    update: jest.fn(),
    eq: jest.fn(),
    insert: jest.fn(),
    delete: jest.fn(),
    lt: jest.fn(),
  };
  
  // Chain methods return this
  mock.select.mockReturnValue(mock);
  mock.order.mockReturnValue(mock);
  mock.update.mockReturnValue(mock);
  mock.delete.mockReturnValue(mock);
  
  // Track when eq() is called
  mock.eq.mockImplementation(() => {
    eqCalled = true;
    return mock;
  });
  
  // is() behavior depends on context:
  // - After select(): return this for chaining
  // - After eq() in update chain: resolve with result
  mock.is.mockImplementation(() => {
    // If eq was called, this is the final is() in update chain
    if (eqCalled && finalResult.isResolves) {
      return Promise.resolve(finalResult.isResolves);
    }
    // Otherwise, continue chaining
    return mock;
  });
  
  // Set final results
  mock.limit.mockResolvedValue(finalResult.limit || { data: null, error: null });
  mock.insert.mockResolvedValue(finalResult.insert || { error: null });
  mock.lt.mockResolvedValue(finalResult.lt || { error: null });
  
  return mock;
};

describe('matchmaking utils', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findMatch', () => {
    it('should join existing room when available', async () => {
      const mockRoom = { id: 'room-123', created_at: new Date().toISOString(), last_heartbeat: new Date().toISOString() };
      
      const mockSupabase = supabase as jest.Mocked<typeof supabase>;
      (mockSupabase.from as jest.Mock).mockImplementation(() => createChainableMock({
        limit: { data: [mockRoom], error: null },
        isResolves: { error: null },
        lt: { error: null },
      }));

      const result = await findMatch();

      expect(result).toHaveProperty('roomId', 'room-123');
      expect(result).toHaveProperty('playerId');
      expect(typeof result.playerId).toBe('string');
      expect(result.playerId.length).toBeGreaterThan(0);
    });

    it('should create new room when no rooms available', async () => {
      const mockSupabase = supabase as jest.Mocked<typeof supabase>;
      (mockSupabase.from as jest.Mock).mockImplementation(() => createChainableMock({
        limit: { data: [], error: null },
        insert: { error: null },
        lt: { error: null },
      }));

      const result = await findMatch();

      expect(result).toHaveProperty('roomId');
      expect(result).toHaveProperty('playerId');
      expect(typeof result.roomId).toBe('string');
      expect(typeof result.playerId).toBe('string');
    });

    it('should throw error when select query fails', async () => {
      const mockSupabase = supabase as jest.Mocked<typeof supabase>;
      (mockSupabase.from as jest.Mock).mockImplementation(() => createChainableMock({
        limit: { data: null, error: { message: 'Database error' } },
        lt: { error: null },
      }));

      await expect(findMatch()).rejects.toThrow('Failed to query rooms');
    });

    it('should throw error when update fails', async () => {
      const mockRoom = { id: 'room-123', created_at: new Date().toISOString(), last_heartbeat: new Date().toISOString() };
      
      const mockSupabase = supabase as jest.Mocked<typeof supabase>;
      (mockSupabase.from as jest.Mock).mockImplementation(() => createChainableMock({
        limit: { data: [mockRoom], error: null },
        isResolves: { error: { message: 'Update failed' } },
        lt: { error: null },
      }));

      await expect(findMatch()).rejects.toThrow('Failed to join room');
    });

    it('should throw error when insert fails', async () => {
      const mockSupabase = supabase as jest.Mocked<typeof supabase>;
      (mockSupabase.from as jest.Mock).mockImplementation(() => createChainableMock({
        limit: { data: [], error: null },
        insert: { error: { message: 'Insert failed' } },
        lt: { error: null },
      }));

      await expect(findMatch()).rejects.toThrow('Failed to create room');
    });

    it('should generate unique player IDs', async () => {
      const mockSupabase = supabase as jest.Mocked<typeof supabase>;
      (mockSupabase.from as jest.Mock).mockImplementation(() => createChainableMock({
        limit: { data: [], error: null },
        insert: { error: null },
        lt: { error: null },
      }));

      const result1 = await findMatch();
      const result2 = await findMatch();

      expect(result1.playerId).not.toBe(result2.playerId);
    });
  });
});
