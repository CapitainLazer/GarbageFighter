#!/usr/bin/env node

/**
 * Script de vérification de santé du projet
 * Vérifie que toutes les dépendances et configurations sont correctes
 */

const fs = require('fs');
const path = require('path');

// Couleurs pour le terminal
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
};

function log(message, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

function checkFile(filePath, description) {
  let exists = fs.existsSync(filePath);
  
  // Si le fichier n'existe pas, chercher dans le dossier parent
  if (!exists && !filePath.startsWith('../')) {
    const parentPath = path.join('..', filePath);
    exists = fs.existsSync(parentPath);
    if (exists) {
      log(`✅ ${description} (in parent directory)`, colors.green);
      return true;
    }
  }
  
  if (exists) {
    log(`✅ ${description}`, colors.green);
    return true;
  } else {
    log(`❌ ${description} - NOT FOUND: ${filePath}`, colors.red);
    return false;
  }
}

function checkEnvVariable(envContent, varName) {
  const regex = new RegExp(`^${varName}=.+$`, 'm');
  const exists = regex.test(envContent);
  if (exists) {
    const match = envContent.match(regex);
    const value = match[0].split('=')[1];
    if (value && value !== 'your_key_here' && !value.includes('example')) {
      log(`✅ ${varName} is configured`, colors.green);
      return true;
    } else {
      log(`⚠️  ${varName} has default/placeholder value`, colors.yellow);
      return false;
    }
  } else {
    log(`❌ ${varName} is missing`, colors.red);
    return false;
  }
}

async function main() {
  log('\n🏥 Garbage Fighter - Health Check\n', colors.blue);
  
  let allGood = true;
  
  // 1. Vérifier les fichiers essentiels
  log('📁 Checking essential files...', colors.blue);
  allGood &= checkFile('package.json', 'package.json exists');
  allGood &= checkFile('app.config.js', 'app.config.js exists');
  allGood &= checkFile('tsconfig.json', 'tsconfig.json exists');
  allGood &= checkFile('app/_layout.tsx', 'Root layout exists');
  
  // 2. Vérifier les fichiers de configuration
  log('\n⚙️  Checking configuration files...', colors.blue);
  allGood &= checkFile('.gitignore', '.gitignore exists');
  
  const envExists = checkFile('.env', '.env file exists');
  if (!envExists) {
    log('ℹ️  Tip: Copy .env.example to .env and configure your keys', colors.yellow);
  }
  
  const envExampleExists = checkFile('.env.example', '.env.example exists');
  if (envExists && envExampleExists) {
    const envContent = fs.readFileSync('.env', 'utf-8');
    log('\n🔑 Checking environment variables...', colors.blue);
    checkEnvVariable(envContent, 'SUPABASE_URL');
    checkEnvVariable(envContent, 'SUPABASE_ANON_KEY');
    checkEnvVariable(envContent, 'GAMING_API_URL');
    checkEnvVariable(envContent, 'GAMING_API_KEY');
  }
  
  // 3. Vérifier node_modules
  log('\n📦 Checking dependencies...', colors.blue);
  const nodeModulesExists = checkFile('node_modules', 'node_modules exists');
  if (!nodeModulesExists) {
    log('ℹ️  Run: npm install', colors.yellow);
    allGood = false;
  }
  
  // 4. Vérifier les fichiers critiques
  log('\n🎮 Checking critical game files...', colors.blue);
  allGood &= checkFile('app/(tabs)/game.tsx', 'Game screen exists');
  allGood &= checkFile('utils/playerStats.ts', 'Player stats utility exists');
  allGood &= checkFile('utils/gamingApi.ts', 'Gaming API utility exists');
  allGood &= checkFile('utils/trophyManager.ts', 'Trophy manager exists');
  allGood &= checkFile('utils/collision.ts', 'Collision utility exists');
  
  // 5. Vérifier les tests
  log('\n🧪 Checking tests...', colors.blue);
  const testsExist = checkFile('app/(tabs)/__tests__', 'Tests directory exists');
  if (testsExist) {
    checkFile('app/(tabs)/__tests__/online.integration.test.ts', 'Integration tests exist');
  }
  
  // 6. Vérifier la documentation
  log('\n📚 Checking documentation...', colors.blue);
  checkFile('README.md', 'README exists');
  checkFile('GITLAB_CI_SETUP.md', 'GitLab CI setup guide exists');
  
  // 7. Résumé final
  log('\n' + '='.repeat(50), colors.blue);
  if (allGood) {
    log('✅ All checks passed! Project is healthy.', colors.green);
    log('ℹ️  You can run: npm start', colors.blue);
  } else {
    log('⚠️  Some checks failed. Please review the errors above.', colors.yellow);
    log('ℹ️  Common fixes:', colors.blue);
    log('  - Run: npm install', colors.blue);
    log('  - Copy .env.example to .env and configure', colors.blue);
    log('  - Check GITLAB_CI_SETUP.md for setup instructions', colors.blue);
  }
  log('='.repeat(50) + '\n', colors.blue);
  
  process.exit(allGood ? 0 : 1);
}

main().catch(error => {
  log(`\n❌ Health check failed: ${error.message}`, colors.red);
  process.exit(1);
});
