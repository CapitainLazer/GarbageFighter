import { gamingAPI, type Trophy, type UserTrophy } from './gamingApi';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Définition des trophées pour Garbage Fighter
export const GAME_TROPHIES = [
  {
    name: 'First Victory',
    description: 'Win your first battle',
    icon: '🏆',
    points: 10,
    requirement: 1,
    type: 'wins' as const,
  },
  {
    name: 'Warrior',
    description: 'Win 5 battles',
    icon: '⚔️',
    points: 25,
    requirement: 5,
    type: 'wins' as const,
  },
  {
    name: 'Champion',
    description: 'Win 10 battles',
    icon: '👑',
    points: 50,
    requirement: 10,
    type: 'wins' as const,
  },
  {
    name: 'Legend',
    description: 'Win 25 battles',
    icon: '🌟',
    points: 100,
    requirement: 25,
    type: 'wins' as const,
  },
  {
    name: 'Perfect Fighter',
    description: 'Win a battle without taking damage',
    icon: '💎',
    points: 75,
    requirement: 1,
    type: 'perfect' as const,
  },
  {
    name: 'Comeback King',
    description: 'Win from critical health (below 20%)',
    icon: '🔥',
    points: 50,
    requirement: 1,
    type: 'comeback' as const,
  },
  {
    name: 'Speedster',
    description: 'Win a battle in under 30 seconds',
    icon: '⚡',
    points: 40,
    requirement: 1,
    type: 'speed' as const,
  },
];

const TROPHY_CACHE_KEY = '@garbagefighter:trophies';
const USER_TROPHIES_CACHE_KEY = '@garbagefighter:user_trophies';

export class TrophyManager {
  private trophies: Trophy[] = [];
  private userTrophies: Map<string, UserTrophy> = new Map();
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      // Charger depuis le cache local
      const cachedTrophies = await AsyncStorage.getItem(TROPHY_CACHE_KEY);
      const cachedUserTrophies = await AsyncStorage.getItem(USER_TROPHIES_CACHE_KEY);

      if (cachedTrophies) {
        this.trophies = JSON.parse(cachedTrophies);
      }

      if (cachedUserTrophies) {
        const userTrophiesArray: UserTrophy[] = JSON.parse(cachedUserTrophies);
        userTrophiesArray.forEach(ut => {
          this.userTrophies.set(ut.trophy_id, ut);
        });
      }

      // Synchroniser avec l'API
      await this.syncWithAPI();
      this.initialized = true;
    } catch (error) {
      console.error('Trophy initialization error:', error);
    }
  }

  private async syncWithAPI(): Promise<void> {
    try {
      // Récupérer les trophées du jeu
      this.trophies = await gamingAPI.getTrophies();
      await AsyncStorage.setItem(TROPHY_CACHE_KEY, JSON.stringify(this.trophies));

      // Récupérer les trophées de l'utilisateur
      const userTrophies = await gamingAPI.getUserTrophies();
      this.userTrophies.clear();
      userTrophies.forEach(ut => {
        this.userTrophies.set(ut.trophy_id, ut);
      });
      await AsyncStorage.setItem(USER_TROPHIES_CACHE_KEY, JSON.stringify(userTrophies));
    } catch (error) {
      console.log('Sync with API failed, using cache:', error);
    }
  }

  async checkAndUnlockTrophies(stats: {
    wins: number;
    perfectWins: number;
    comebackWins: number;
    speedWins: number;
  }): Promise<Trophy[]> {
    const newlyUnlocked: Trophy[] = [];

    for (const trophy of this.trophies) {
      const userTrophy = this.userTrophies.get(trophy.id);
      
      // Si déjà débloqué, ignorer
      if (userTrophy?.unlocked_at) continue;

      // Vérifier les conditions
      let progress = 0;
      const trophyDef = GAME_TROPHIES.find(t => t.name === trophy.name);
      
      if (!trophyDef) continue;

      switch (trophyDef.type) {
        case 'wins':
          progress = Math.min((stats.wins / trophy.requirement) * 100, 100);
          break;
        case 'perfect':
          progress = stats.perfectWins >= trophy.requirement ? 100 : 0;
          break;
        case 'comeback':
          progress = stats.comebackWins >= trophy.requirement ? 100 : 0;
          break;
        case 'speed':
          progress = stats.speedWins >= trophy.requirement ? 100 : 0;
          break;
      }

      // Mettre à jour ou créer le trophée utilisateur
      // UNIQUEMENT si l'utilisateur est connecté
      const currentUser = gamingAPI.getCurrentUser();
      if (currentUser) {
        try {
          if (userTrophy) {
            // Mettre à jour la progression
            if (progress > userTrophy.progress) {
              const updated = await gamingAPI.updateTrophyProgress(userTrophy.id, progress);
              this.userTrophies.set(trophy.id, updated);
              
              if (progress === 100 && !userTrophy.unlocked_at) {
                newlyUnlocked.push(trophy);
              }
            }
          } else if (progress > 0) {
            // Créer le trophée utilisateur
            const created = await gamingAPI.unlockTrophy(trophy.id, progress);
            this.userTrophies.set(trophy.id, created);
            
            if (progress === 100) {
              newlyUnlocked.push(trophy);
            }
          }
        } catch (error) {
          console.error('Error updating trophy:', error);
        }
      } else {
        // Mode hors ligne : marquer le trophée comme débloqué localement
        if (progress === 100) {
          newlyUnlocked.push(trophy);
        }
      }
    }

    // Sauvegarder le cache
    await AsyncStorage.setItem(
      USER_TROPHIES_CACHE_KEY,
      JSON.stringify(Array.from(this.userTrophies.values()))
    );

    return newlyUnlocked;
  }

  getTrophies(): Trophy[] {
    return this.trophies;
  }

  getUserTrophies(): UserTrophy[] {
    return Array.from(this.userTrophies.values());
  }

  getTrophyProgress(trophyId: string): number {
    return this.userTrophies.get(trophyId)?.progress || 0;
  }

  isTrophyUnlocked(trophyId: string): boolean {
    return !!this.userTrophies.get(trophyId)?.unlocked_at;
  }

  getTotalPoints(): number {
    return Array.from(this.userTrophies.values())
      .filter(ut => ut.unlocked_at)
      .reduce((sum, ut) => {
        const trophy = this.trophies.find(t => t.id === ut.trophy_id);
        return sum + (trophy?.points || 0);
      }, 0);
  }

  getUnlockedCount(): number {
    return Array.from(this.userTrophies.values()).filter(ut => ut.unlocked_at).length;
  }
}

// Instance singleton
export const trophyManager = new TrophyManager();
