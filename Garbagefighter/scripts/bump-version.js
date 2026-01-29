const fs = require('fs');
const path = require('path');

const appJsonPath = path.join(__dirname, '..', 'app.json');
const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));

// Récupérer l'argument (major, minor, patch)
const type = process.argv[2] || 'patch';

const [major, minor, patch] = appJson.expo.version.split('.').map(Number);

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

// Mettre à jour
appJson.expo.version = newVersion;
appJson.expo.android.versionCode = (appJson.expo.android.versionCode || 1) + 1;

fs.writeFileSync(appJsonPath, JSON.stringify(appJson, null, 2) + '\n');

console.log(`✅ Version mise à jour: ${newVersion}`);
console.log(`📱 Version Code Android: ${appJson.expo.android.versionCode}`);