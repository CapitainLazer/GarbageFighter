const fs = require('fs');
const path = require('path');

const configPath = path.join(__dirname, '..', 'app.config.js');
const packagePath = path.join(__dirname, '..', 'package.json');

// Lire le fichier app.config.js
let configContent = fs.readFileSync(configPath, 'utf8');

// Extraire la version actuelle via regex
const versionMatch = configContent.match(/version:\s*["']([^"']+)["']/);
const versionCodeMatch = configContent.match(/versionCode:\s*(\d+)/);

if (!versionMatch) {
  console.error('❌ Version non trouvée dans app.config.js');
  process.exit(1);
}

const currentVersion = versionMatch[1];
const currentVersionCode = versionCodeMatch ? parseInt(versionCodeMatch[1]) : 1;

// Type de bump (major, minor, patch)
const type = process.argv[2] || 'patch';

const [major, minor, patch] = currentVersion.split('.').map(Number);

let newVersion;
switch (type) {
  case 'major':
    newVersion = `${major + 1}.0.0`;
    break;
  case 'minor':
    newVersion = `${major}.${minor + 1}.0`;
    break;
  case 'patch':
  default:
    newVersion = `${major}.${minor}.${patch + 1}`;
    break;
}

const newVersionCode = currentVersionCode + 1;

// Remplacer dans le fichier
configContent = configContent.replace(
  /version:\s*["'][^"']+["']/,
  `version: "${newVersion}"`
);

configContent = configContent.replace(
  /versionCode:\s*\d+/,
  `versionCode: ${newVersionCode}`
);

// Sauvegarder app.config.js
fs.writeFileSync(configPath, configContent);

// Mettre à jour package.json aussi
const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
packageJson.version = newVersion;
fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2) + '\n');

console.log('✅ Version mise à jour avec succès !');
console.log(`📱 Nouvelle version: ${newVersion}`);
console.log(`🔢 Nouveau versionCode: ${newVersionCode}`);
console.log('');
console.log('Fichiers mis à jour:');
console.log('  ✓ app.config.js');
console.log('  ✓ package.json');
console.log('');
console.log('Prochaines étapes :');
console.log('  git add app.config.js package.json');
console.log(`  git commit -m "chore: bump version to ${newVersion}"`);
console.log('  git push origin main');