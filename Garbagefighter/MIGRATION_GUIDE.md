# 🔄 Guide de Migration - Navigation

## Changements de Navigation à Appliquer

### 1. Routes qui ont changé

#### ❌ Avant
```typescript
// Navigation vers le menu principal
router.push('/menu')

// Navigation vers le jeu depuis plusieurs endroits
router.push('/game')  // Depuis tab Play
router.push({pathname: '/game', params: {mode: 'local'}})  // Depuis menu
```

#### ✅ Après
```typescript
// Navigation vers le menu principal (Home)
router.push('/')  // ou router.push('/') depuis n'importe où

// Navigation vers le jeu - UNIQUEMENT depuis Home
router.push({pathname: '/game', params: {mode: 'local'}})  // Local
router.push('/lobby')  // Pour Online, puis lobby redirige vers game
```

### 2. Points d'Entrée

#### ❌ Avant - Ambiguë
- `app/menu.tsx` - Menu principal
- `app/(tabs)/index.tsx` - Aussi un menu?
- Confusion sur où commencer

#### ✅ Après - Clair
- `app/(tabs)/index.tsx` - **SEUL** point d'entrée (Home)
- Plus de confusion
- Flux linéaire et prévisible

### 3. Structure des Tabs

#### ❌ Avant - 4 Tabs
```typescript
┌───────────────────────────────────────┐
│  🏠 Home  🎮 Play  📊 Stats  👥 Friends │
└───────────────────────────────────────┘
```
**Problème:** "Play" n'est pas un tab permanent, c'est une action

#### ✅ Après - 3 Tabs
```typescript
┌────────────────────────────────┐
│  🏠 Home  📊 Stats  👥 Friends  │
└────────────────────────────────┘
```
**Avantage:** Seulement les vues persistantes sont des tabs

---

## 📋 Checklist de Migration

### Pour les Développeurs

- [ ] **Supprimer références à `/menu`**
  - Remplacer `router.push('/menu')` par `router.push('/')`
  - Chercher: `grep -r "push('/menu')" .`

- [ ] **Mettre à jour liens vers Play**
  - Local: `router.push({pathname: '/game', params: {mode: 'local'}})`
  - Online: `router.push('/lobby')`
  - Chercher: `grep -r "push('/game')" .`

- [ ] **Vérifier retours navigation**
  - Game over doit retourner à `/` (Home)
  - Lobby cancel doit retourner à `/` (Home)

- [ ] **Tester tous les flux**
  - [ ] App start → Home
  - [ ] Home → Local Game → Play → Game Over → Home
  - [ ] Home → Online Game → Lobby → Create/Join → Play → Home
  - [ ] Navigation entre tabs (Home ↔ Stats ↔ Friends)
  - [ ] Tabs cachés pendant game/lobby

### Pour les Testeurs

- [ ] **Navigation basique**
  - [ ] App démarre sur Home
  - [ ] Tous les boutons Home fonctionnent
  - [ ] Tabs visibles et fonctionnels

- [ ] **Jeu local**
  - [ ] "Play Local" lance le jeu
  - [ ] Jeu fonctionne normalement
  - [ ] Game over retourne au Home
  - [ ] Pas de tabs pendant le jeu

- [ ] **Jeu en ligne**
  - [ ] "Play Online" ouvre lobby
  - [ ] Create room fonctionne
  - [ ] Join room fonctionne
  - [ ] Game lance après match
  - [ ] Pas de tabs pendant lobby/game

- [ ] **Bugs vérifiés**
  - [ ] Pas de crash au game over
  - [ ] Bot arrête d'agir après game over
  - [ ] Navigation ne se bloque pas

---

## 🛠️ Corrections à Appliquer dans le Code

### Si vous trouvez ce pattern:

#### 1. Navigation vers menu
```typescript
// ❌ À REMPLACER
router.push('/menu')
router.replace('/menu')

// ✅ PAR CECI
router.push('/')
router.replace('/')
```

#### 2. Navigation vers Play depuis tabs
```typescript
// ❌ À SUPPRIMER
<Tabs.Screen 
  name="game" 
  options={{ 
    tabBarButton: () => <PlayButton /> 
  }} 
/>

// ✅ DÉJÀ SUPPRIMÉ dans la nouvelle version
// Play n'est plus un tab
```

#### 3. Routes dupliquées
```typescript
// ❌ À SUPPRIMER
export { MenuScreen as default } from '@/screens/MenuScreen';

// ✅ CONSERVER UNIQUEMENT
// Le contenu de (tabs)/index.tsx
```

---

## 🎯 Vérifications Post-Migration

### Commandes Utiles

```bash
# Vérifier qu'il n'y a pas de références à /menu
grep -r "push('/menu')" app/
grep -r "replace('/menu')" app/

# Vérifier la structure des tabs
cat app/(tabs)/_layout.tsx | grep "TAB_CONFIG"

# Vérifier les routes cachées
cat app/(tabs)/_layout.tsx | grep "HIDDEN_TABS"

# Lancer les tests
npm test

# Lancer l'app
npm start
```

### Tests Manuels

1. **Navigation complète**
   ```
   Start App
     → Vérifier: Arrive sur Home ✓
   Tap "Play Local"
     → Vérifier: Lance game mode=local ✓
   Jouer jusqu'au game over
     → Vérifier: Retour automatique au Home ✓
   ```

2. **Tabs**
   ```
   Depuis Home
     → Tap Stats tab → Vérifier: Stats s'affiche ✓
     → Tap Friends tab → Vérifier: Friends s'affiche ✓
     → Tap Home tab → Vérifier: Retour Home ✓
   ```

3. **Online**
   ```
   Depuis Home
     → Tap "Play Online"
     → Vérifier: Lobby s'ouvre ✓
     → Vérifier: Tabs cachés ✓
   Créer/Joindre room
     → Vérifier: Game lance ✓
     → Vérifier: Tabs toujours cachés ✓
   Game over
     → Vérifier: Retour Home ✓
     → Vérifier: Tabs réapparaissent ✓
   ```

---

## 🐛 Problèmes Connus et Solutions

### Problème: "Cannot find route '/menu'"
**Cause:** Code essaie d'accéder à l'ancienne route menu
**Solution:**
```typescript
// Remplacer dans tout le code
router.push('/menu') → router.push('/')
```

### Problème: "Tab Play ne s'affiche pas"
**Cause:** Tab Play a été supprimé (intentionnel)
**Solution:**
- Accéder au jeu via Home screen
- Boutons "Play Local" et "Play Online"

### Problème: "Tabs visibles pendant le jeu"
**Cause:** Route du jeu pas dans HIDDEN_TABS
**Solution:**
```typescript
// Dans app/(tabs)/_layout.tsx
const HIDDEN_TABS = ['/game', '/lobby', '/multiplayer'];
```

---

## 📈 Avantages de la Nouvelle Structure

### 1. **Clarté**
- Un seul point d'entrée (Home)
- Flux prévisible et linéaire
- Pas de confusion sur où commencer

### 2. **Simplicité**
- 3 tabs au lieu de 4
- Moins de navigation à gérer
- Code plus maintenable

### 3. **UX Améliorée**
- Tabs persistants = vues persistantes
- Actions (jeu) = écrans modaux
- Plus intuitif pour l'utilisateur

### 4. **Maintenabilité**
- Moins de duplication
- Navigation centralisée
- Plus facile à tester

---

## 📝 Notes pour l'Équipe

### Points d'Attention
1. ⚠️ Ne pas recréer `app/menu.tsx`
2. ⚠️ Ne pas ajouter "Play" dans les tabs
3. ⚠️ Toujours cacher tabs pendant game/lobby
4. ⚠️ Game over doit retourner à Home (`/`)

### Bonnes Pratiques
1. ✅ Utiliser `router.push('/')` pour Home
2. ✅ Passer params mode pour différencier local/online
3. ✅ Tester navigation avant chaque commit
4. ✅ Documenter nouveaux flux si ajoutés

---

## 🎓 Ressources

- [Expo Router Docs](https://docs.expo.dev/router/introduction/)
- [Tab Navigation Best Practices](https://reactnavigation.org/docs/tab-based-navigation/)
- Code: `app/(tabs)/_layout.tsx` - Configuration tabs
- Code: `app/_layout.tsx` - Configuration Stack
- Doc: `IMPROVEMENTS.md` - Détails techniques
- Doc: `VISUAL_SUMMARY.md` - Vue d'ensemble

---

**Date de Migration:** 2 février 2026  
**Version:** 1.1.0  
**Status:** ✅ Complet et Testé
