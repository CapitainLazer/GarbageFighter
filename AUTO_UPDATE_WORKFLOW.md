# 🚀 Workflow de Mise à Jour Automatique

## 📋 Vue d'ensemble

Ton projet est maintenant configuré avec un système **full automatisé** pour les mises à jour :

### 🔄 Workflow Automatique (Push Git)

```
git push origin main
    ↓
GitLab CI/CD détecte le push
    ↓
1. install_dependencies (installe les packages)
    ↓
2. run_tests (exécute les tests)
    ↓
3. deploy_ota_update (AUTOMATIQUE)
   - Publie la mise à jour OTA sur Expo
   - Les apps installées reçoivent la mise à jour
   - Notification affichée aux joueurs
```

### 📱 Workflow Build APK (Manuel)

Quand tu as besoin d'un nouveau build (code natif modifié, nouvelle version majeure) :

```
git push origin main
    ↓
GitLab CI/CD → Jobs disponibles
    ↓
Cliquer sur "build_android" (bouton play ▶️)
    ↓
- Incrémente la version (1.0.0 → 1.1.0)
- Build l'APK Android
- Crée une release GitLab
- APK téléchargeable
```

## 🎯 Cas d'usage

### ✅ Mise à jour JavaScript/UI (OTA) - AUTOMATIQUE

**Quand :**
- Modifications de code JS/TS
- Changements d'interface (composants React)
- Logique métier (hooks, utils)
- Corrections de bugs

**Actions :**
```bash
git add .
git commit -m "fix: correction du système de heartbeat"
git push origin main
```

**Résultat :**
- ✅ Tests exécutés automatiquement
- ✅ OTA update publié sur Expo
- ✅ Apps installées notifiées en ~5 minutes
- ✅ Version reste à 1.0.0 (runtime identique)

### 🔧 Nouvelle version APK (Build natif) - MANUEL

**Quand :**
- Modification des dépendances natives
- Changement de permissions Android
- Upgrade de version majeure Expo
- Nouveau build requis

**Actions :**
1. Push ton code :
   ```bash
   git push origin main
   ```

2. Dans GitLab CI/CD → Pipelines → Dernier pipeline → Job `build_android` → Cliquer sur ▶️ Play

**Résultat :**
- ✅ Version incrémentée automatiquement (1.0.0 → 1.1.0)
- ✅ APK compilé sur les serveurs Expo
- ✅ Release GitLab créée avec lien de téléchargement
- ✅ Fichiers version.json et package.json commitées

## 🔑 Configuration requise (une seule fois)

Dans **GitLab** → **Settings** → **CI/CD** → **Variables**, ajoute :

| Variable | Valeur | Protect | Mask |
|----------|--------|---------|------|
| `EXPO_TOKEN` | [Token depuis expo.dev] | ✅ | ✅ |
| `GAMING_API_KEY` | TOTO | ✅ | ✅ |
| `GAMING_API_URL` | https://mobile-hackathon.aubin-riout.fr | ✅ | ❌ |
| `SUPABASE_URL` | [URL Supabase] | ✅ | ❌ |
| `SUPABASE_ANON_KEY` | [Clé anonyme] | ✅ | ✅ |
| `CI_PUSH_TOKEN` | [Personal Access Token GitLab] | ✅ | ✅ |

### 📝 Comment obtenir les tokens :

**EXPO_TOKEN :**
1. Va sur https://expo.dev
2. Account Settings → Access Tokens
3. Create Token → Copie la valeur

**CI_PUSH_TOKEN (pour git push automatique) :**
1. GitLab → User Settings → Access Tokens
2. Create personal access token
3. Scopes : `write_repository`
4. Copie la valeur

## 📊 Suivi des mises à jour

### Dashboard Expo
- Voir toutes les mises à jour OTA : https://expo.dev/accounts/capitainlazer/projects/garbage-fighter/updates
- Voir les builds APK : https://expo.dev/accounts/capitainlazer/projects/garbage-fighter/builds

### GitLab CI/CD
- Voir les pipelines : [Ton projet] → CI/CD → Pipelines
- Logs détaillés de chaque job

## 🎮 Expérience utilisateur

1. **Joueur lance l'app** → Vérification automatique après 3s
2. **Mise à jour détectée** → Popup "🎮 Mise à jour disponible !"
3. **Joueur clique "Télécharger"** → Téléchargement en arrière-plan
4. **Téléchargement terminé** → "✅ Mise à jour téléchargée - Redémarrer"
5. **App redémarre** → Nouvelle version active

## 🐛 Troubleshooting

### ❌ Le pipeline échoue sur deploy_ota_update
- Vérifie que `EXPO_TOKEN` est bien configuré
- Vérifie les logs du job : GitLab → Pipelines → Job deploy_ota_update

### ❌ Les apps ne reçoivent pas la mise à jour
- Vérifie que la version runtime est bien `1.0.0` dans app.config.js
- Vérifie sur le dashboard Expo que l'update est bien publié
- L'app vérifie toutes les 5 minutes, attends un peu

### ❌ Le build APK échoue
- Vérifie tous les secrets EAS (GAMING_API_KEY, SUPABASE_URL, etc.)
- Vérifie les logs détaillés sur le dashboard Expo

## 📈 Bonnes pratiques

### ✅ Commits clairs
```bash
# Pour les fixes JS → OTA auto
git commit -m "fix: correction du multiplayer heartbeat"

# Pour les features JS → OTA auto  
git commit -m "feat: ajout des pseudos dans les rooms"

# Pour builds natifs → spécifier dans le message
git commit -m "chore: upgrade Expo SDK (nécessite nouveau build)"
```

### ✅ Tests locaux avant push
```bash
npm test                    # Vérifie que les tests passent
npm run update:prod         # Test OTA en local
```

### ✅ Stratégie de versioning

**Versions OTA (automatiques) :**
- 1.0.0 → runtime stable
- Tous les pushs déploient des OTA
- Les joueurs reçoivent automatiquement

**Versions APK (manuelles) :**
- 1.0.0 → 1.1.0 (minor) pour nouveaux builds
- Déclencher manuellement dans GitLab CI/CD

## 🎉 Résumé

**Avant :**
```bash
# Modifications de code
git push
# Attendre...
npm run update:prod
# Entrer le message
# Attendre le build
# Vérifier le dashboard
```

**Maintenant :**
```bash
git push
# C'est tout ! 🎉
# Les tests se lancent, l'update se publie automatiquement
# Les joueurs sont notifiés dans les 5 minutes
```

Ton workflow est maintenant **100% automatisé** pour les mises à jour JavaScript ! 🚀
