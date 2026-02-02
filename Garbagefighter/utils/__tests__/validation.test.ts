/**
 * Tests for validation utilities
 */

import {
  validateRoomCode,
  validatePlayerName,
  sanitizeRoomCode,
  sanitizePlayerName,
  generateRoomCode,
} from '../validation';

describe('validation utils', () => {
  describe('validateRoomCode', () => {
    it('should accept valid 6-character alphanumeric codes', () => {
      expect(validateRoomCode('ABC123')).toEqual({ valid: true });
      expect(validateRoomCode('XYZ789')).toEqual({ valid: true });
      expect(validateRoomCode('000000')).toEqual({ valid: true });
      expect(validateRoomCode('AAAAAA')).toEqual({ valid: true });
    });

    it('should reject empty codes', () => {
      const result = validateRoomCode('');
      expect(result.valid).toBe(false);
      expect(result.error).toBeTruthy();
    });

    it('should reject codes that are too short', () => {
      const result = validateRoomCode('ABC12');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('6 characters');
    });

    it('should reject codes that are too long', () => {
      const result = validateRoomCode('ABC1234');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('6 characters');
    });

    it('should reject codes with special characters', () => {
      const result = validateRoomCode('ABC-12');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('letters and numbers');
    });

    it('should accept lowercase codes (will be uppercased)', () => {
      const result = validateRoomCode('abc123');
      expect(result.valid).toBe(true);
    });
  });

  describe('validatePlayerName', () => {
    it('should accept valid names', () => {
      expect(validatePlayerName('Player1')).toEqual({ valid: true });
      expect(validatePlayerName('Cool_Gamer')).toEqual({ valid: true });
      expect(validatePlayerName('John Doe')).toEqual({ valid: true });
    });

    it('should reject empty names', () => {
      const result = validatePlayerName('');
      expect(result.valid).toBe(false);
      expect(result.error).toBeTruthy();
    });

    it('should reject names that are too short', () => {
      const result = validatePlayerName('A');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('at least 2 characters');
    });

    it('should reject names that are too long', () => {
      const result = validatePlayerName('ThisIsAVeryLongPlayerNameThatExceedsTheLimit');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('20 characters');
    });

    it('should reject names with special characters', () => {
      const result = validatePlayerName('Player@123');
      expect(result.valid).toBe(false);
      expect(result.error).toBeTruthy();
    });
  });

  describe('sanitizeRoomCode', () => {
    it('should uppercase and trim codes', () => {
      expect(sanitizeRoomCode('  abc123  ')).toBe('ABC123');
    });

    it('should truncate codes longer than 6 characters', () => {
      expect(sanitizeRoomCode('ABCDEFGH')).toBe('ABCDEF');
    });
  });

  describe('sanitizePlayerName', () => {
    it('should trim names', () => {
      expect(sanitizePlayerName('  Player1  ')).toBe('Player1');
    });

    it('should truncate names longer than 20 characters', () => {
      const longName = 'ThisIsAVeryLongPlayerName';
      expect(sanitizePlayerName(longName).length).toBeLessThanOrEqual(20);
    });
  });

  describe('generateRoomCode', () => {
    it('should generate a 6-character code', () => {
      const code = generateRoomCode();
      expect(code.length).toBe(6);
    });

    it('should generate codes with only alphanumeric characters', () => {
      const code = generateRoomCode();
      expect(/^[A-Z0-9]{6}$/.test(code)).toBe(true);
    });

    it('should generate different codes', () => {
      const code1 = generateRoomCode();
      const code2 = generateRoomCode();
      const code3 = generateRoomCode();
      
      // Very unlikely all three are the same
      expect(code1 === code2 && code2 === code3).toBe(false);
    });

    it('should generate codes that pass validation', () => {
      const code = generateRoomCode();
      expect(validateRoomCode(code)).toEqual({ valid: true });
    });
  });
});
