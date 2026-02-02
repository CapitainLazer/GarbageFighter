/**
 * Configuration centralisée du projet
 * Gère les variables d'environnement avec des valeurs par défaut sûres
 */

import Constants from 'expo-constants';

export interface AppConfig {
  supabase: {
    url: string;
    anonKey: string;
  };
  gamingApi: {
    url: string;
    key: string;
  };
  isDevelopment: boolean;
  isProduction: boolean;
}

// Fonction utilitaire pour obtenir une variable d'environnement
function getEnvVar(key: string, defaultValue: string = ''): string {
  return Constants.expoConfig?.extra?.[key] || process.env[key] || defaultValue;
}

// Validation de la configuration
function validateConfig(): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  const supabaseUrl = getEnvVar('supabaseUrl');
  const supabaseKey = getEnvVar('supabaseAnonKey');
  const gamingApiUrl = getEnvVar('gamingApiUrl');
  const gamingApiKey = getEnvVar('gamingApiKey');

  if (!supabaseUrl || supabaseUrl.includes('example.com')) {
    errors.push('SUPABASE_URL not configured or invalid');
  }

  if (!supabaseKey) {
    errors.push('SUPABASE_ANON_KEY not configured');
  }

  if (!gamingApiUrl || gamingApiUrl.includes('example.com')) {
    errors.push('GAMING_API_URL not configured or invalid');
  }

  if (!gamingApiKey || gamingApiKey === 'TOTO') {
    errors.push('GAMING_API_KEY not configured or using default value');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

// Configuration de l'application
export const config: AppConfig = {
  supabase: {
    url: getEnvVar('supabaseUrl', 'https://placeholder.supabase.co'),
    anonKey: getEnvVar('supabaseAnonKey', ''),
  },
  gamingApi: {
    url: getEnvVar('gamingApiUrl', 'https://mobile-hackathon.aubin-riout.fr'),
    key: getEnvVar('gamingApiKey', ''),
  },
  isDevelopment: __DEV__,
  isProduction: !__DEV__,
};

// Valider la configuration au démarrage
const validation = validateConfig();
if (!validation.isValid && config.isProduction) {
  console.error('⚠️  Configuration Errors:');
  validation.errors.forEach(error => console.error(`  - ${error}`));
  console.error('\n❌ Please configure environment variables before deploying to production.');
}

// Exporter les fonctions utilitaires
export function isConfigValid(): boolean {
  return validateConfig().isValid;
}

export function getConfigErrors(): string[] {
  return validateConfig().errors;
}

export function logConfig(): void {
  console.log('📋 App Configuration:');
  console.log(`  Environment: ${config.isDevelopment ? 'Development' : 'Production'}`);
  console.log(`  Supabase URL: ${config.supabase.url}`);
  console.log(`  Gaming API URL: ${config.gamingApi.url}`);
  console.log(`  Config Valid: ${isConfigValid() ? '✅' : '❌'}`);
  
  const errors = getConfigErrors();
  if (errors.length > 0) {
    console.log('  Errors:');
    errors.forEach(error => console.log(`    - ${error}`));
  }
}
