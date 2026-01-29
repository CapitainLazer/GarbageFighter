import { PlayerState, AttackType } from '../types/game.types';

export const ATTACK_CONFIGS = {
  light: { damage: 1, range: 80, cooldown: 1000 },
  heavy: { damage: 2, range: 100, cooldown: 5000 },
};

export const calculateDistance = (p1: PlayerState, p2: PlayerState): number => {
  return Math.abs(p1.x - p2.x);
};

export const isInRange = (
  attacker: PlayerState,
  defender: PlayerState,
  attackType: AttackType
): boolean => {
  const distance = calculateDistance(attacker, defender);
  const config = ATTACK_CONFIGS[attackType];
  return distance < config.range;
};

export const canAttack = (player: PlayerState): boolean => {
  return !player.cooldown && !player.isAttacking && !player.isStunned;
};