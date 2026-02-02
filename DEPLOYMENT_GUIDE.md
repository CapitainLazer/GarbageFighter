# 🛡️ Guide de Robustesse et Déploiement - Garbage Fighter

Ce guide assure le bon fonctionnement du projet en toutes circonstances.

## 🏥 Vérification de Santé du Projet

### Quick Check
```bash
npm run health-check
```

Ce script vérifie automatiquement :
- ✅ Présence de tous les fichiers essentiels
- ✅ Configuration des variables d'environnement
- ✅ Installation des dépendances
- ✅ Fichiers de jeu critiques
- ✅ Tests disponibles
- ✅ Documentation

### Validation Complète
```bash
npm run validate
```

Exécute :
1. Linting (ESLint)
2. Tests (Jest)
3. Health check

## 🔒 Configuration Robuste

### 1. Variables d'Environnement

#### Développement Local
Copiez `.env.example` vers `.env` :
```bash
cp .env.example .env
```

Puis configurez vos clés :
```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_key_here
GAMING_API_URL=https://mobile-hackathon.aubin-riout.fr
GAMING_API_KEY=your_key_here
```

#### Production (GitLab CI/CD)
Configurez ces variables dans **Settings → CI/CD → Variables** :

| Variable | Description | Masquée ? | Protégée ? |
|----------|-------------|-----------|------------|
| `EXPO_TOKEN` | Token d'authentification Expo | ✅ | ✅ |
| `GAMING_API_KEY` | Clé d'API Gaming | ✅ | ✅ |
| `GAMING_API_URL` | URL de l'API Gaming | ❌ | ✅ |
| `SUPABASE_URL` | URL Supabase | ❌ | ✅ |
| `SUPABASE_ANON_KEY` | Clé anonyme Supabase | ✅ | ✅ |

Voir [GITLAB_CI_SETUP.md](../GITLAB_CI_SETUP.md) pour plus de détails.

## 🚀 Déploiement

### Développement
```bash
npm start
```

### Tests
```bash
# Tous les tests
npm test

# Tests en mode watch
npm run test:watch

# Tests avec couverture
npm run test:coverage
```

### Production via GitLab CI/CD

Le pipeline s'exécute automatiquement sur `main` :

1. **Install** : Installation des dépendances
2. **Test** : Exécution des tests (71 tests)
3. **Deploy OTA** : Mise à jour over-the-air automatique
4. **Build APK** : Construction de l'APK (manuel)
5. **Release** : Création de la release GitLab (manuel)

## 🛡️ Protections Intégrées

### 1. Gestion d'Erreur Gracieuse

Le projet inclut un système de gestion d'erreur robuste :

```typescript
import { handleError, safeAsync, retryAsync } from '@/utils/errorHandler';

// Gestion automatique des erreurs
const result = await safeAsync(
  () => gamingAPI.submitScore(100),
  null, // fallback
  'submit score' // context
);

// Retry automatique
const data = await retryAsync(
  () => fetch(url),
  3, // max retries
  1000, // delay ms
  'fetch data'
);
```

### 2. Mode Hors Ligne

L'application fonctionne même si l'API Gaming est indisponible :
- Les stats sont sauvegardées localement
- Les trophées sont mis en cache
- Synchronisation automatique lors de la reconnexion

### 3. Timeout et Validation

Toutes les requêtes API ont :
- Timeout de 10 secondes
- Validation de la configuration
- Messages d'erreur utilisateur clairs

### 4. Configuration Centralisée

```typescript
import { config, isConfigValid, logConfig } from '@/utils/config';

// Vérifier la configuration
if (!isConfigValid()) {
  console.error('Configuration invalide');
  logConfig(); // Affiche les erreurs
}
```

## 🐛 Dépannage

### Le serveur ne démarre pas
```bash
# Nettoyer le cache
rm -rf node_modules .expo
npm install
npm start -- --clear
```

### Les tests échouent
```bash
# Réinstaller les dépendances
npm ci --legacy-peer-deps
npm test
```

### L'API ne répond pas
- Vérifiez votre connexion internet
- Vérifiez les variables d'environnement : `npm run health-check`
- L'app fonctionne en mode hors ligne, les données sont sauvegardées localement

### Pipeline GitLab échoue

#### Erreur : "EXPO_TOKEN not found"
→ Ajoutez `EXPO_TOKEN` dans GitLab CI/CD Variables

#### Erreur : "Gaming API not configured"
→ Ajoutez `GAMING_API_KEY` et `GAMING_API_URL` dans GitLab CI/CD Variables

#### Erreur : npm peer dependencies
→ Le pipeline utilise `--legacy-peer-deps`, vérifiez `.gitlab-ci.yml`

### Clés exposées dans Git
Si vous avez accidentellement commité des clés :

1. **Régénérez les clés** immédiatement sur les services concernés
2. Supprimez du git :
```bash
git rm --cached .env
git commit -m "Remove exposed keys"
git push
```
3. Mettez à jour `.env` local et GitLab CI/CD Variables

## 📊 Monitoring

### Logs d'Application
En développement, tous les logs sont visibles dans la console Metro.

En production (via GitLab CI/CD) :
- Les erreurs API sont loggées mais n'empêchent pas l'app de fonctionner
- Les opérations critiques ont des fallbacks

### Tests Automatiques
71 tests s'exécutent automatiquement dans le pipeline :
- 18 tests d'intégration pour la page online
- Tests unitaires pour les utilitaires (collision, matchmaking, etc.)

### Couverture de Code
```bash
npm run test:coverage
```

Vérifiez `coverage/lcov-report/index.html` pour le rapport détaillé.

## 🔐 Sécurité

### Checklist de Sécurité

- ✅ `.env` est dans `.gitignore`
- ✅ Les clés sensibles sont masquées dans GitLab CI/CD
- ✅ Les tokens sont stockés avec AsyncStorage
- ✅ Les requêtes API utilisent HTTPS
- ✅ Les clés API sont validées avant utilisation
- ✅ Timeout sur toutes les requêtes réseau

### Régénération de Clés

Si une clé est compromise :

1. **Supabase** : Dashboard → Settings → API → Generate new key
2. **Gaming API** : Contactez l'administrateur
3. **Expo** : https://expo.dev → Account Settings → Access Tokens → Revoke

## 📈 Performance

### Optimisations Intégrées

- ✅ Cache des trophées en local
- ✅ Synchronisation API en arrière-plan (non-bloquante)
- ✅ Lazy loading des images
- ✅ Mémoization des composants React
- ✅ Optimisation des rendus avec React.memo

### Monitoring des Performances

```typescript
// Dans le code
console.time('operation');
// ... code ...
console.timeEnd('operation');
```

## 🎯 Checklist Avant Déploiement

- [ ] `npm run health-check` passe
- [ ] `npm test` tous les tests passent
- [ ] Variables GitLab CI/CD configurées
- [ ] `.env` n'est pas dans git
- [ ] Version mise à jour dans `app.config.js`
- [ ] README et documentation à jour
- [ ] Tests d'intégration validés
- [ ] Configuration Expo (EAS) vérifiée

## 📞 Support

En cas de problème :
1. Consultez les logs : `npm start -- --clear`
2. Vérifiez la configuration : `npm run health-check`
3. Vérifiez les issues GitLab
4. Consultez la documentation complète : [CompleteDocumentation.md](../CompleteDocumentation.md)

---

✅ **Projet configuré pour fonctionner en toutes circonstances** ✅
