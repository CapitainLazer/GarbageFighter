export interface PlayerState {
  x: number;
  y?: number;
  hits: number;
  isAttacking: boolean;
  isParrying: boolean;
  cooldown: boolean;
  cooldownUntil?: number;
  isStunned: boolean;
  facingRight: boolean;
}

export interface GameState {
  player1: PlayerState;
  player2: PlayerState;
  gameOver: boolean;
  winner: 1 | 2 | number | null;
}

export type AttackType = 'light' | 'heavy';

export interface AttackConfig {
  damage: number;
  range: number;
  cooldown: number;
}