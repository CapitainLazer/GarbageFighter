/**
 * Gestionnaire d'erreurs global pour l'application
 * Capture les erreurs et fournit des messages utilisateur appropriés
 */

import { Alert } from 'react-native';

export enum ErrorSeverity {
  LOW = 'LOW',       // L'utilisateur peut continuer
  MEDIUM = 'MEDIUM', // Certaines fonctionnalités sont limitées
  HIGH = 'HIGH',     // Erreur critique, action requise
}

export interface AppError {
  code: string;
  message: string;
  userMessage: string;
  severity: ErrorSeverity;
  originalError?: Error;
}

// Catégories d'erreurs
export const ErrorCodes = {
  // Erreurs réseau
  NETWORK_ERROR: 'NETWORK_ERROR',
  NETWORK_TIMEOUT: 'NETWORK_TIMEOUT',
  
  // Erreurs API
  API_UNAVAILABLE: 'API_UNAVAILABLE',
  API_AUTH_FAILED: 'API_AUTH_FAILED',
  API_INVALID_RESPONSE: 'API_INVALID_RESPONSE',
  
  // Erreurs de configuration
  CONFIG_MISSING: 'CONFIG_MISSING',
  CONFIG_INVALID: 'CONFIG_INVALID',
  
  // Erreurs de stockage
  STORAGE_ERROR: 'STORAGE_ERROR',
  
  // Erreurs génériques
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
};

/**
 * Convertit une erreur en AppError structurée
 */
export function normalizeError(error: unknown, context?: string): AppError {
  if (error instanceof Error) {
    // Erreurs réseau
    if (error.message.includes('timeout') || error.message.includes('Request timeout')) {
      return {
        code: ErrorCodes.NETWORK_TIMEOUT,
        message: `Network timeout${context ? ` in ${context}` : ''}`,
        userMessage: 'La connexion a pris trop de temps. Veuillez réessayer.',
        severity: ErrorSeverity.MEDIUM,
        originalError: error,
      };
    }
    
    if (error.message.includes('Network') || error.message.includes('fetch')) {
      return {
        code: ErrorCodes.NETWORK_ERROR,
        message: `Network error${context ? ` in ${context}` : ''}`,
        userMessage: 'Erreur de connexion. Vérifiez votre connexion internet.',
        severity: ErrorSeverity.MEDIUM,
        originalError: error,
      };
    }
    
    // Erreurs API
    if (error.message.includes('API') || error.message.includes('not responding')) {
      return {
        code: ErrorCodes.API_UNAVAILABLE,
        message: `API unavailable${context ? ` in ${context}` : ''}`,
        userMessage: 'Le serveur est temporairement indisponible. Mode hors ligne activé.',
        severity: ErrorSeverity.LOW,
        originalError: error,
      };
    }
    
    // Erreur d'authentification
    if (error.message.includes('auth') || error.message.includes('unauthorized')) {
      return {
        code: ErrorCodes.API_AUTH_FAILED,
        message: `Authentication failed${context ? ` in ${context}` : ''}`,
        userMessage: 'Votre session a expiré. Veuillez vous reconnecter.',
        severity: ErrorSeverity.HIGH,
        originalError: error,
      };
    }
    
    // Erreurs de configuration
    if (error.message.includes('not configured') || error.message.includes('CONFIG')) {
      return {
        code: ErrorCodes.CONFIG_MISSING,
        message: error.message,
        userMessage: 'Configuration incomplète. Contactez le support.',
        severity: ErrorSeverity.HIGH,
        originalError: error,
      };
    }
    
    return {
      code: ErrorCodes.UNKNOWN_ERROR,
      message: error.message,
      userMessage: 'Une erreur inattendue s\'est produite.',
      severity: ErrorSeverity.MEDIUM,
      originalError: error,
    };
  }
  
  return {
    code: ErrorCodes.UNKNOWN_ERROR,
    message: String(error),
    userMessage: 'Une erreur inattendue s\'est produite.',
    severity: ErrorSeverity.MEDIUM,
  };
}

/**
 * Gère une erreur et affiche un message approprié à l'utilisateur
 */
export function handleError(error: unknown, context?: string, silent: boolean = false): AppError {
  const appError = normalizeError(error, context);
  
  // Logger l'erreur
  if (__DEV__) {
    console.error(`[${appError.code}] ${appError.message}`, appError.originalError);
  } else {
    console.error(`[${appError.code}] ${appError.message}`);
  }
  
  // Afficher une alerte selon la sévérité
  if (!silent) {
    if (appError.severity === ErrorSeverity.HIGH) {
      Alert.alert('Erreur', appError.userMessage, [{ text: 'OK' }]);
    } else if (appError.severity === ErrorSeverity.MEDIUM && __DEV__) {
      Alert.alert('Attention', appError.userMessage, [{ text: 'OK' }]);
    }
    // Les erreurs LOW ne sont pas affichées à l'utilisateur
  }
  
  return appError;
}

/**
 * Wrapper pour les fonctions async avec gestion d'erreur
 */
export async function safeAsync<T>(
  fn: () => Promise<T>,
  fallback: T,
  context?: string,
  silent: boolean = false
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    handleError(error, context, silent);
    return fallback;
  }
}

/**
 * Retry logic pour les opérations réseau
 */
export async function retryAsync<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  delayMs: number = 1000,
  context?: string
): Promise<T> {
  let lastError: unknown;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      if (attempt < maxRetries) {
        console.log(`Retry ${attempt}/${maxRetries} for ${context || 'operation'}`);
        await new Promise(resolve => setTimeout(resolve, delayMs * attempt));
      }
    }
  }
  
  throw lastError;
}
