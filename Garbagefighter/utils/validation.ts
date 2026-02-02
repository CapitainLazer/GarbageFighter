/**
 * Input validation utilities
 */

/**
 * Validates a room code format (6 uppercase alphanumeric characters)
 */
export const validateRoomCode = (code: string): { valid: boolean; error?: string } => {
  if (!code || code.trim().length === 0) {
    return { valid: false, error: 'Room code cannot be empty' };
  }

  const trimmedCode = code.trim().toUpperCase();

  if (trimmedCode.length !== 6) {
    return { valid: false, error: 'Room code must be 6 characters' };
  }

  if (!/^[A-Z0-9]{6}$/.test(trimmedCode)) {
    return { valid: false, error: 'Room code must contain only letters and numbers' };
  }

  return { valid: true };
};

/**
 * Validates player name
 */
export const validatePlayerName = (name: string): { valid: boolean; error?: string } => {
  if (!name || name.trim().length === 0) {
    return { valid: false, error: 'Player name cannot be empty' };
  }

  const trimmedName = name.trim();

  if (trimmedName.length < 2) {
    return { valid: false, error: 'Player name must be at least 2 characters' };
  }

  if (trimmedName.length > 20) {
    return { valid: false, error: 'Player name must be 20 characters or less' };
  }

  if (!/^[a-zA-Z0-9_\s]+$/.test(trimmedName)) {
    return { valid: false, error: 'Player name can only contain letters, numbers, spaces, and underscores' };
  }

  return { valid: true };
};

/**
 * Sanitizes a room code by trimming and uppercasing
 */
export const sanitizeRoomCode = (code: string): string => {
  return code.trim().toUpperCase().slice(0, 6);
};

/**
 * Sanitizes a player name by trimming
 */
export const sanitizePlayerName = (name: string): string => {
  return name.trim().slice(0, 20);
};

/**
 * Generates a random room code
 */
export const generateRoomCode = (): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};
