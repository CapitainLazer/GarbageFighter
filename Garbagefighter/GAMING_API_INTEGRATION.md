# Gaming API Integration - Garbage Fighter

## Vue d'ensemble

Garbage Fighter intègre maintenant un système complet d'authentification et de trophées via l'API Gaming.

## Configuration

### Variables d'environnement

Dans `.env`:
```env
GAMING_API_URL=https://gaming-api.example.com
GAMING_API_KEY=TOTO
```

### Fichiers ajoutés

1. **utils/gamingApi.ts** - Service API principal
   - Authentification (register, login, logout)
   - Gestion des scores
   - Gestion des trophées
   - Leaderboards

2. **utils/trophyManager.ts** - Gestionnaire de trophées
   - Vérification automatique des conditions
   - Synchronisation avec l'API
   - Cache local
   - Progression en temps réel

3. **screens/AuthScreen.tsx** - Écran de connexion/inscription
   - Formulaire de connexion
   - Formulaire d'inscription
   - Validation des champs
   - Gestion des erreurs

4. **components/TrophyList.tsx** - Liste des trophées
   - Affichage des trophées débloqués/verrouillés
   - Barres de progression
   - Points totaux

## Trophées disponibles

| Icône | Nom | Description | Points | Condition |
|-------|-----|-------------|--------|-----------|
| 🏆 | First Victory | Win your first battle | 10 | 1 victoire |
| ⚔️ | Warrior | Win 5 battles | 25 | 5 victoires |
| 👑 | Champion | Win 10 battles | 50 | 10 victoires |
| 🌟 | Legend | Win 25 battles | 100 | 25 victoires |
| 💎 | Perfect Fighter | Win without taking damage | 75 | 1 victoire parfaite |
| 🔥 | Comeback King | Win from critical health | 50 | 1 comeback |
| ⚡ | Speedster | Win in under 30 seconds | 40 | 1 victoire rapide |

## Fonctionnement

### Authentification

1. **Au démarrage**: L'app vérifie si un token est sauvegardé
2. **Si non connecté**: Affiche `AuthScreen`
3. **Après connexion**: 
   - Token sauvegardé dans AsyncStorage
   - Initialisation du système de trophées
   - Accès à l'application

### Synchronisation des stats

Lors de chaque victoire (`playerStats.saveStats`):
1. Sauvegarde locale des stats
2. Envoi du score à l'API
3. Vérification des conditions de trophées
4. Mise à jour de la progression
5. Notification si nouveau trophée débloqué

### Gestion des trophées

```typescript
// Dans game.tsx après une victoire
await saveStats({
  ...stats,
  wins: stats.wins + 1,
  perfectWins: noDamageTaken ? stats.perfectWins + 1 : stats.perfectWins,
  // etc...
});

// Le système vérifie automatiquement:
// - Nombre de victoires → First Victory, Warrior, Champion, Legend
// - Victoires parfaites → Perfect Fighter
// - Comebacks → Comeback King
// - Vitesse → Speedster
```

## API Endpoints utilisés

### Authentification
- `POST /users/register` - Inscription
- `POST /users/login` - Connexion

### Scores
- `POST /scores/` - Soumettre un score
- `GET /scores/user/{user_id}` - Récupérer les scores
- `GET /scores/leaderboard/{game_id}` - Classement

### Trophées
- `GET /trophies/game/{game_id}` - Liste des trophées du jeu
- `GET /user-trophies/user/{user_id}` - Trophées de l'utilisateur
- `POST /user-trophies/` - Débloquer un trophée
- `PUT /user-trophies/{id}` - Mettre à jour la progression

## Déconnexion

Bouton dans l'onglet Stats:
- Supprime le token local
- Réinitialise l'API
- Demande de redémarrer l'app

## Extensions possibles

1. **Profiles** - Création de profils de joueur personnalisés
2. **Amis** - Système d'amis et de défis
3. **Saisons** - Classements par saison
4. **Achievements** - Plus de trophées (combos, techniques spéciales, etc.)
5. **Notifications** - Push notifications pour nouveaux trophées

## Sécurité

- ✅ Token JWT stocké localement
- ✅ API Key dans les variables d'environnement
- ✅ Gestion des erreurs réseau
- ✅ Fallback sur le cache local si l'API est indisponible
- ⚠️ Pour la production: ajouter SSL pinning et obfuscation

## Tests

Pour tester sans serveur:
1. L'app fonctionne en mode offline
2. Les stats sont sauvegardées localement
3. Les trophées peuvent être simulés localement
4. La synchronisation se fera automatiquement une fois connecté
