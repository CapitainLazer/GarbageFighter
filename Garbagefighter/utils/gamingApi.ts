import Constants from 'expo-constants';

// Configuration de l'API Gaming
const GAMING_API_URL = Constants.expoConfig?.extra?.gamingApiUrl || 'https://mobile-hackathon.aubin-riout.fr';
const GAMING_API_KEY = Constants.expoConfig?.extra?.gamingApiKey || '';
const GAME_ID = 'garbagefighter';

// Types
export interface User {
  id: string;
  username: string;
  email: string;
  created_at: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
}

export interface LoginData {
  username: string;
  password: string;
}

export interface Score {
  id: string;
  user_id: string;
  game_id: string;
  score: number;
  metadata?: Record<string, any>;
  created_at: string;
}

export interface Trophy {
  id: string;
  game_id: string;
  name: string;
  description: string;
  icon?: string;
  points: number;
  requirement: number;
}

export interface UserTrophy {
  id: string;
  user_id: string;
  trophy_id: string;
  progress: number;
  unlocked_at?: string;
  trophy?: Trophy;
}

// Classe principale pour l'API Gaming
class GamingAPI {
  private token: string | null = null;
  private currentUser: User | null = null;

  private async fetch<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    // Vérifier que l'URL et la clé API sont configurées
    if (!GAMING_API_URL || GAMING_API_URL.includes('example.com')) {
      throw new Error('Gaming API URL not configured. Please set GAMING_API_URL environment variable.');
    }
    if (!GAMING_API_KEY) {
      throw new Error('Gaming API Key not configured. Please set GAMING_API_KEY environment variable.');
    }

    const headers: Record<string, string> = {
      'X-API-Key': GAMING_API_KEY,
      ...(options.headers as Record<string, string>),
    };

    // Ajouter Content-Type seulement si non spécifié
    if (!headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    // Timeout de 10 secondes
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(`${GAMING_API_URL}${endpoint}`, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
        throw new Error(error.detail || `HTTP ${response.status}`);
      }

      return response.json();
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new Error('Request timeout - Gaming API not responding');
        }
        throw error;
      }
      throw new Error('Network error occurred');
    }
  }

  // Authentification
  async register(data: RegisterData): Promise<User> {
    const user = await this.fetch<User>('/users/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return user;
  }

  async login(data: LoginData): Promise<LoginResponse> {
    const formData = new URLSearchParams();
    formData.append('username', data.username);
    formData.append('password', data.password);

    const response = await this.fetch<LoginResponse>('/users/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData.toString(),
    });

    this.token = response.access_token;
    this.currentUser = response.user;
    return response;
  }

  logout() {
    this.token = null;
    this.currentUser = null;
  }

  setToken(token: string) {
    this.token = token;
  }

  setCurrentUser(user: User) {
    this.currentUser = user;
  }

  getCurrentUser(): User | null {
    return this.currentUser;
  }

  // Scores
  async submitScore(score: number, metadata?: Record<string, any>): Promise<Score> {
    if (!this.currentUser) throw new Error('User not logged in');

    return this.fetch<Score>('/scores/', {
      method: 'POST',
      body: JSON.stringify({
        user_id: this.currentUser.id,
        game_id: GAME_ID,
        score,
        metadata,
      }),
    });
  }

  async getUserScores(userId?: string): Promise<Score[]> {
    const targetUserId = userId || this.currentUser?.id;
    if (!targetUserId) throw new Error('User not specified');

    return this.fetch<Score[]>(`/scores/user/${targetUserId}`);
  }

  async getLeaderboard(limit: number = 10): Promise<Score[]> {
    return this.fetch<Score[]>(`/scores/leaderboard/${GAME_ID}?limit=${limit}`);
  }

  // Trophées
  async getTrophies(): Promise<Trophy[]> {
    return this.fetch<Trophy[]>(`/trophies/game/${GAME_ID}`);
  }

  async getUserTrophies(userId?: string): Promise<UserTrophy[]> {
    const targetUserId = userId || this.currentUser?.id;
    if (!targetUserId) throw new Error('User not specified');

    return this.fetch<UserTrophy[]>(`/user-trophies/user/${targetUserId}`);
  }

  async unlockTrophy(trophyId: string, progress: number = 100): Promise<UserTrophy> {
    if (!this.currentUser) throw new Error('User not logged in');

    return this.fetch<UserTrophy>('/user-trophies/', {
      method: 'POST',
      body: JSON.stringify({
        user_id: this.currentUser.id,
        trophy_id: trophyId,
        progress,
      }),
    });
  }

  async updateTrophyProgress(
    userTrophyId: string,
    progress: number
  ): Promise<UserTrophy> {
    return this.fetch<UserTrophy>(`/user-trophies/${userTrophyId}`, {
      method: 'PUT',
      body: JSON.stringify({ progress }),
    });
  }

  // Jeu (vérifier/créer le jeu)
  async ensureGameExists(): Promise<void> {
    try {
      await this.fetch(`/games/${GAME_ID}`);
    } catch (error) {
      // Si le jeu n'existe pas, le créer
      await this.fetch('/games/', {
        method: 'POST',
        body: JSON.stringify({
          id: GAME_ID,
          name: 'Garbage Fighter',
          description: 'Fighting game where you battle as garbage collectors',
        }),
      });
    }
  }
}

// Instance singleton
export const gamingAPI = new GamingAPI();
