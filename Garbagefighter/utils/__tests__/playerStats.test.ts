/**
 * Tests for player stats utility functions
 */

import {
  loadStats,
  saveStats,
  PlayerStats,
  DEFAULT_STATS,
} from '../playerStats';
import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('@react-native-async-storage/async-storage');

describe('playerStats utils', () => {
  const mockStats: PlayerStats = {
    totalMatches: 10,
    wins: 6,
    losses: 4,
    bestStreak: 3,
    currentStreak: 1,
    favoriteMove: 'light',
    totalPlayTimeMinutes: 150,
    last10Games: [1, 1, 0, 1, 1, 1, 0, 0, 1, 0],
    attackDistribution: { light: 80, heavy: 20, parry: 15 },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('loadStats', () => {
    it('should return stored stats when available', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(mockStats));

      const stats = await loadStats();

      expect(AsyncStorage.getItem).toHaveBeenCalledWith('gf_player_stats');
      expect(stats).toEqual({ ...DEFAULT_STATS, ...mockStats });
    });

    it('should return default stats when no data stored', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);

      const stats = await loadStats();

      expect(stats).toEqual(DEFAULT_STATS);
    });

    it('should return default stats when JSON parse fails', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue('invalid json');

      const stats = await loadStats();

      expect(stats).toEqual(DEFAULT_STATS);
    });
  });

  describe('saveStats', () => {
    it('should save stats to AsyncStorage', async () => {
      await saveStats(mockStats);

      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        'gf_player_stats',
        JSON.stringify(mockStats)
      );
    });

    it('should handle save errors gracefully', async () => {
      (AsyncStorage.setItem as jest.Mock).mockRejectedValue(new Error('Save failed'));

      // saveStats doesn't throw, it logs a warning
      await saveStats(mockStats);
      // Just verify it was called
      expect(AsyncStorage.setItem).toHaveBeenCalled();
    });
  });

  describe('integration', () => {
    it('should load and save stats correctly', async () => {
      // Save stats
      await saveStats(mockStats);
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        'gf_player_stats',
        JSON.stringify(mockStats)
      );

      // Load stats
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(JSON.stringify(mockStats));
      const loaded = await loadStats();
      expect(loaded).toEqual({ ...DEFAULT_STATS, ...mockStats });
    });
  });
});
