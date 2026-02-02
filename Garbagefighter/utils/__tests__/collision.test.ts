/**
 * Tests for collision utility functions
 */

import {
  calculateDistance,
  isInRange,
  canAttack,
  ATTACK_CONFIGS,
} from '../collision';
import { PlayerState, AttackType } from '../../types/game.types';

describe('collision utils', () => {
  describe('calculateDistance', () => {
    it('should calculate distance between two players', () => {
      const player1: PlayerState = { x: 100, y: 0, hits: 0, isAttacking: false, isParrying: false, cooldown: false, isStunned: false, facingRight: true };
      const player2: PlayerState = { x: 200, y: 0, hits: 0, isAttacking: false, isParrying: false, cooldown: false, isStunned: false, facingRight: false };
      
      expect(calculateDistance(player1, player2)).toBe(100);
    });

    it('should return positive distance regardless of order', () => {
      const player1: PlayerState = { x: 200, y: 0, hits: 0, isAttacking: false, isParrying: false, cooldown: false, isStunned: false, facingRight: false };
      const player2: PlayerState = { x: 100, y: 0, hits: 0, isAttacking: false, isParrying: false, cooldown: false, isStunned: false, facingRight: true };
      
      expect(calculateDistance(player1, player2)).toBe(100);
    });

    it('should return 0 when players are at the same position', () => {
      const player1: PlayerState = { x: 100, y: 0, hits: 0, isAttacking: false, isParrying: false, cooldown: false, isStunned: false, facingRight: true };
      const player2: PlayerState = { x: 100, y: 0, hits: 0, isAttacking: false, isParrying: false, cooldown: false, isStunned: false, facingRight: false };
      
      expect(calculateDistance(player1, player2)).toBe(0);
    });
  });

  describe('isInRange', () => {
    it('should return true when defender is within light attack range', () => {
      const attacker: PlayerState = { x: 100, y: 0, hits: 0, isAttacking: false, isParrying: false, cooldown: false, isStunned: false, facingRight: true };
      const defender: PlayerState = { x: 170, y: 0, hits: 0, isAttacking: false, isParrying: false, cooldown: false, isStunned: false, facingRight: false };
      
      expect(isInRange(attacker, defender, 'light')).toBe(true);
    });

    it('should return false when defender is out of light attack range', () => {
      const attacker: PlayerState = { x: 100, y: 0, hits: 0, isAttacking: false, isParrying: false, cooldown: false, isStunned: false, facingRight: true };
      const defender: PlayerState = { x: 190, y: 0, hits: 0, isAttacking: false, isParrying: false, cooldown: false, isStunned: false, facingRight: false };
      
      expect(isInRange(attacker, defender, 'light')).toBe(false);
    });

    it('should return true when defender is within heavy attack range', () => {
      const attacker: PlayerState = { x: 100, y: 0, hits: 0, isAttacking: false, isParrying: false, cooldown: false, isStunned: false, facingRight: true };
      const defender: PlayerState = { x: 190, y: 0, hits: 0, isAttacking: false, isParrying: false, cooldown: false, isStunned: false, facingRight: false };
      
      expect(isInRange(attacker, defender, 'heavy')).toBe(true);
    });

    it('should return false when defender is out of heavy attack range', () => {
      const attacker: PlayerState = { x: 100, y: 0, hits: 0, isAttacking: false, isParrying: false, cooldown: false, isStunned: false, facingRight: true };
      const defender: PlayerState = { x: 210, y: 0, hits: 0, isAttacking: false, isParrying: false, cooldown: false, isStunned: false, facingRight: false };
      
      expect(isInRange(attacker, defender, 'heavy')).toBe(false);
    });
  });

  describe('canAttack', () => {
    it('should return true when player can attack', () => {
      const player: PlayerState = {
        x: 100,
        y: 0,
        hits: 0,
        isAttacking: false,
        isParrying: false,
        cooldown: false,
        isStunned: false,
        facingRight: true,
      };
      
      expect(canAttack(player)).toBe(true);
    });

    it('should return false when player is on cooldown', () => {
      const player: PlayerState = {
        x: 100,
        y: 0,
        hits: 0,
        isAttacking: false,
        isParrying: false,
        cooldown: true,
        isStunned: false,
        facingRight: true,
      };
      
      expect(canAttack(player)).toBe(false);
    });

    it('should return false when player is attacking', () => {
      const player: PlayerState = {
        x: 100,
        y: 0,
        hits: 0,
        isAttacking: true,
        isParrying: false,
        cooldown: false,
        isStunned: false,
        facingRight: true,
      };
      
      expect(canAttack(player)).toBe(false);
    });

    it('should return false when player is stunned', () => {
      const player: PlayerState = {
        x: 100,
        y: 0,
        hits: 0,
        isAttacking: false,
        isParrying: false,
        cooldown: false,
        isStunned: true,
        facingRight: true,
      };
      
      expect(canAttack(player)).toBe(false);
    });
  });

  describe('ATTACK_CONFIGS', () => {
    it('should have correct light attack config', () => {
      expect(ATTACK_CONFIGS.light).toEqual({
        damage: 1,
        range: 80,
        cooldown: 1000,
      });
    });

    it('should have correct heavy attack config', () => {
      expect(ATTACK_CONFIGS.heavy).toEqual({
        damage: 2,
        range: 100,
        cooldown: 5000,
      });
    });

    it('heavy attack should have longer range than light', () => {
      expect(ATTACK_CONFIGS.heavy.range).toBeGreaterThan(ATTACK_CONFIGS.light.range);
    });

    it('heavy attack should have longer cooldown than light', () => {
      expect(ATTACK_CONFIGS.heavy.cooldown).toBeGreaterThan(ATTACK_CONFIGS.light.cooldown);
    });

    it('heavy attack should deal more damage than light', () => {
      expect(ATTACK_CONFIGS.heavy.damage).toBeGreaterThan(ATTACK_CONFIGS.light.damage);
    });
  });
});
