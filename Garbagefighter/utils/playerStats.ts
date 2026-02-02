import AsyncStorage from '@react-native-async-storage/async-storage';
import { gamingAPI } from './gamingApi';
import { trophyManager } from './trophyManager';

export interface PlayerStats {
  totalMatches: number;
  wins: number;
  losses: number;
  bestStreak: number;
  currentStreak: number;
  favoriteMove: string;
  totalPlayTimeMinutes: number;
  last10Games: (0 | 1)[];
  attackDistribution: { light: number; heavy: number; parry: number };
  perfectWins: number;
  comebackWins: number;
  speedWins: number;
}

export const DEFAULT_STATS: PlayerStats = {
  totalMatches: 0,
  wins: 0,
  losses: 0,
  bestStreak: 0,
  currentStreak: 0,
  favoriteMove: '-',
  totalPlayTimeMinutes: 0,
  last10Games: [],
  attackDistribution: { light: 0, heavy: 0, parry: 0 },
  perfectWins: 0,
  comebackWins: 0,
  speedWins: 0,
};

const STORAGE_KEY = 'gf_player_stats';

type Listener = (s: PlayerStats) => void;
const listeners = new Set<Listener>();

export async function loadStats(): Promise<PlayerStats> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATS };
    const parsed = JSON.parse(raw) as PlayerStats;
    return { ...DEFAULT_STATS, ...parsed };
  } catch (err) {
    console.warn('playerStats.loadStats error', err);
    return { ...DEFAULT_STATS };
  }
}

export async function saveStats(next: PlayerStats): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    
    // Synchroniser avec l'API gaming si l'utilisateur est connecté
    const currentUser = gamingAPI.getCurrentUser();
    if (currentUser) {
      try {
        // Soumettre le score total
        await gamingAPI.submitScore(next.wins, {
          totalMatches: next.totalMatches,
          winRate: next.totalMatches > 0 ? (next.wins / next.totalMatches) * 100 : 0,
          bestStreak: next.bestStreak,
        });
        
        // Vérifier et débloquer les trophées
        const newTrophies = await trophyManager.checkAndUnlockTrophies({
          wins: next.wins,
          perfectWins: next.perfectWins,
          comebackWins: next.comebackWins,
          speedWins: next.speedWins,
        });
        
        // Notifier l'utilisateur des nouveaux trophées
        if (newTrophies.length > 0) {
          console.log('🏆 New trophies unlocked:', newTrophies.map(t => t.name).join(', '));
        }
      } catch (apiError) {
        console.log('API sync failed, stats saved locally:', apiError);
      }
    }
  } catch (err) {
    console.warn('playerStats.saveStats error', err);
  }

  // notify listeners (sync)
  listeners.forEach(cb => {
    try { cb(next); } catch (e) { console.warn('playerStats listener error', e); }
  });
}

export function subscribe(cb: Listener): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function notify() {
  // explicit reload notifier: load and broadcast
  loadStats().then(s => listeners.forEach(cb => {
    try { cb(s); } catch (e) { console.warn('playerStats notify listener error', e); }
  })).catch(e => console.warn('playerStats.notify error', e));
}
