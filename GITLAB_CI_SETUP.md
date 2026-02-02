# Configuration des Variables CI/CD GitLab

## 📋 Variables à configurer

Pour que le pipeline GitLab CI/CD fonctionne correctement, vous devez configurer les variables suivantes dans les paramètres de votre projet GitLab.

### 🔧 Étapes de configuration

1. Accédez aux paramètres du projet GitLab :
   - Allez dans **Settings** → **CI/CD** → **Variables**
   - Cliquez sur **Add variable** pour chaque variable ci-dessous

### 🔑 Variables requises

#### **EXPO_TOKEN** (Required - Critique)
- **Type** : Variable
- **Key** : `EXPO_TOKEN`
- **Value** : Votre token d'authentification Expo
- **Flags** : 
  - ✅ Protect variable (recommandé pour la production)
  - ✅ Mask variable (cache la valeur dans les logs)
- **Comment l'obtenir** :
  1. Connectez-vous sur https://expo.dev
  2. Allez dans **Account Settings** → **Access Tokens**
  3. Cliquez sur **Create Token**
  4. Copiez le token généré (vous ne pourrez le voir qu'une fois !)
- **Note** : Sans cette variable, les commandes `eas update` et `eas build` échoueront avec l'erreur "An Expo user account is required"

#### **GAMING_API_KEY** (Required)
- **Type** : Variable
- **Key** : `GAMING_API_KEY`
- **Value** : Votre clé d'API Gaming (par exemple : `TOTO`)
- **Flags** : 
  - ✅ Protect variable (recommandé pour la production)
  - ✅ Mask variable (cache la valeur dans les logs)

#### **GAMING_API_URL** (Optional)
- **Type** : Variable
- **Key** : `GAMING_API_URL`
- **Value** : `https://mobile-hackathon.aubin-riout.fr`
- **Flags** : 
  - ✅ Protect variable (recommandé)
  - ❌ Mask variable (pas nécessaire pour une URL)
- **Note** : Si non définie, la valeur par défaut `https://mobile-hackathon.aubin-riout.fr` sera utilisée

#### **SUPABASE_URL** (Required)
- **Type** : Variable
- **Key** : `SUPABASE_URL`
- **Value** : Votre URL Supabase (ex: `https://xxxxx.supabase.co`)
- **Flags** : 
  - ✅ Protect variable (recommandé)
  - ❌ Mask variable

#### **SUPABASE_ANON_KEY** (Required)
- **Type** : Variable
- **Key** : `SUPABASE_ANON_KEY`
- **Value** : Votre clé anonyme Supabase
- **Flags** : 
  - ✅ Protect variable (recommandé)
  - ✅ Mask variable (cache la valeur dans les logs)

### 🔒 Sécurité

- **Protect variable** : Limite l'utilisation de la variable aux branches protégées (main, production)
- **Mask variable** : Masque la valeur dans les logs du pipeline pour éviter les fuites de données sensibles

### 📝 Notes importantes

1. **Branches protégées** : Si vous activez "Protect variable", assurez-vous que votre branche principale (`main`) est configurée comme protégée dans **Settings** → **Repository** → **Protected branches**

2. **Valeurs par défaut** : Le fichier `app.config.js` contient des valeurs par défaut pour le développement local :
   ```javascript
   gamingApiUrl: process.env.GAMING_API_URL || 'https://gaming-api.example.com',
   gamingApiKey: process.env.GAMING_API_KEY || 'TOTO',
   ```

3. **Développement local** : Pour le développement local, créez un fichier `.env` dans le dossier `Garbagefighter/` :
   ```env
   GAMING_API_URL=https://mobile-hackathon.aubin-riout.fr
   GAMING_API_KEY=TOTO
   SUPABASE_URL=https://xxxxx.supabase.co
   SUPABASE_ANON_KEY=your_anon_key
   ```

### ✅ Vérification

Une fois les variables configurées, le pipeline GitLab devrait :
1. ✅ Installer les dépendances
2. ✅ Exécuter les tests
3. ✅ Déployer les mises à jour OTA avec les bonnes clés d'API
4. ✅ Construire l'APK avec les configurations correctes

### 🐛 Dépannage

Si le pipeline échoue avec des erreurs d'API :
- Vérifiez que toutes les variables sont bien définies
- Vérifiez que les valeurs ne contiennent pas d'espaces superflus
- Vérifiez que les variables sont accessibles sur la branche concernée (si "Protect variable" est activé)
- Consultez les logs du pipeline pour voir si les variables sont bien exportées (les valeurs masquées apparaîtront comme `[masked]`)
