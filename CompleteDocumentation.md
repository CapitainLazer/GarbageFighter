# Documentation Complète - Garbagefighter

## Introduction
Garbagefighter est un jeu de combat en 2D où deux joueurs s'affrontent dans une arène. Le jeu propose des mécaniques de combat dynamiques, des animations immersives, et des contrôles intuitifs. Il est développé avec React Native et Expo.


 **Compatibilité Multi-Dispositifs** : Un design réactif fonctionne bien sur téléphones et tablettes.
 
 ---
 
 ## Mises à jour récentes (29 janvier 2026)
 
 ### Résumé des changements importants
 - **Version** : `package.json` a été mis à jour (bump de version, ex. → 1.1.0).
 - **EAS / CI** : Le pipeline GitLab CI a été adapté pour utiliser `eas` (Expo Application Services) pour les mises à jour OTA et les builds natives. Les scripts CI exigent désormais une variable protégée `EAS_TOKEN` (ou `EXPO_TOKEN`).
 - **app.config.js** : `android.package` et `android.versionCode` ont été ajoutés dans `Garbagefighter/app.config.js` pour corriger l'erreur de build EAS : "android.package is not defined".
 - **Workflow Git** : Un revert sur `main` a été tenté mais la branche `main` est protégée ; une branche corrective `fix/revert-ci-changes` a été créée et poussée plutôt que d'utiliser un force-push.
 
 ### Actions requises (CI / déploiement)
 - Dans GitLab, ajoutez la variable protégée `EAS_TOKEN` (ou `EXPO_TOKEN`) aux variables du projet. Sans cette variable, les jobs `eas update` et `eas build` échoueront avec : "An Expo user account is required..."
 - Si vous voulez l'auto-submit sur Google Play, configurez le compte de service Google et les secrets EAS correspondants (service account JSON) dans les variables protégées.
 
 ### Fichiers et emplacements clés
 - `Garbagefighter/app.config.js` : contient maintenant `android.package` et `android.versionCode`.
 - `.gitlab-ci.yml` (à la racine) : pipeline pour `eas update` (OTA) et `eas build` (Android/iOS). Vérifiez que la version dans `package.json` est correcte avant de lancer une release.
 
 ### Commandes utiles
 Pour finaliser et pousser la mise à jour locale du fichier de config/documentation :
 
 ```bash
 git add Garbagefighter/app.config.js CompleteDocumentation.md
 git commit -m "chore: doc + add android.package for EAS builds"
 git push origin main
 ```
 
 Si `main` est protégé ou si vous préférez créer une branche :
 
 ```bash
 git checkout -b fix/docs-and-config-android
 git add Garbagefighter/app.config.js CompleteDocumentation.md
 git commit -m "chore: update docs and add android.package"
 git push origin fix/docs-and-config-android
 ```
 
 ### Remarques finales
 - N'utilisez pas `git push --force` sur `main` si la branche est protégée. Préférez créer une branche et ouvrir une MR (merge request).
 - Après avoir ajouté `EAS_TOKEN` dans GitLab, déclenchez ou relancez le pipeline pour vérifier que `eas whoami`, `eas update` et `eas build` fonctionnent correctement.
 
 ---

### Objectif
Le but du jeu est de réduire les points de vie de l'adversaire à zéro en utilisant des attaques et des parades stratégiques.

### Mécaniques
- **Déplacement** : Les joueurs peuvent se déplacer à gauche ou à droite dans l'arène.
- **Attaques** :
  - Attaque légère : Rapide mais inflige peu de dégâts.
  - Attaque lourde : Plus lente mais inflige des dégâts importants.
- **Parade** : Permet de bloquer les attaques adverses.
- **État du joueur** : Chaque joueur a des points de vie, un état de cooldown, et peut être étourdi.

### Conditions de Victoire
- La partie se termine lorsque les points de vie d'un joueur atteignent zéro.
- Le gagnant est déclaré à la fin de la partie.

---

## Architecture du Code

### Structure des Dossiers
- **app/** : Contient les écrans principaux du jeu.
- **components/** : Composants réutilisables pour l'interface utilisateur.
- **hooks/** : Hooks personnalisés pour la logique du jeu.
- **utils/** : Fonctions utilitaires pour les calculs et la logique.
- **types/** : Définitions des types TypeScript utilisés dans le projet.
- **assets/** : Ressources graphiques et multimédia.

### Fichiers Clés
- `app/(tabs)/game.tsx` : Écran principal du jeu.
- `components/Player.tsx` : Composant représentant un joueur.
- `utils/collision.ts` : Gestion des collisions et des attaques.
- `types/game.types.ts` : Définitions des types pour les états du jeu.

---

## Composants Clés

### `Player`
Fichier : [Player.tsx](Garbagefighter/components/Player.tsx)

Ce composant représente un joueur dans l'arène. Il inclut des animations pour les attaques, les dégâts, et les parades.

#### Propriétés :
- `player` : État du joueur.
- `playerNumber` : Numéro du joueur (1 ou 2).
- `isBot` : Indique si le joueur est contrôlé par l'IA.

### `Controls`
Fichier : [Controls.tsx](Garbagefighter/components/Controls.tsx)

Ce composant gère les contrôles du joueur, y compris les mouvements et les attaques.

#### Propriétés :
- `onMoveLeft` : Fonction appelée pour déplacer le joueur à gauche.
- `onMoveRight` : Fonction appelée pour déplacer le joueur à droite.
- `onLightAttack` : Fonction appelée pour effectuer une attaque légère.
- `onHeavyAttack` : Fonction appelée pour effectuer une attaque lourde.
- `onParryStart` : Fonction appelée pour commencer une parade.
- `onParryEnd` : Fonction appelée pour terminer une parade.
- `disabled` : Désactive les contrôles si `true`.

#### Exemple de code :
```tsx
<Controls
  onMoveLeft={() => console.log('Gauche')}
  onMoveRight={() => console.log('Droite')}
  onLightAttack={() => console.log('Attaque légère')}
  onHeavyAttack={() => console.log('Attaque lourde')}
  onParryStart={() => console.log('Parade')}
  onParryEnd={() => console.log('Fin parade')}
/>
```

---

## Hooks

### `useBot`
Fichier : [useBot.ts](Garbagefighter/hooks/useBot.ts)

Ce hook gère le comportement d'un joueur contrôlé par l'IA. Il utilise des références pour éviter les re-renders inutiles et calcule les actions du bot en fonction de l'état du jeu.

#### Propriétés :
- `botState` : État du bot.
- `playerState` : État du joueur adverse.
- `onMove` : Fonction pour déplacer le bot.
- `onAttack` : Fonction pour attaquer.
- `onParryStart` : Fonction pour commencer une parade.
- `onParryEnd` : Fonction pour terminer une parade.
- `gameOver` : Indique si la partie est terminée.
- `disabled` : Désactive le bot si `true`.

#### Exemple d'utilisation :
```typescript
useBot({
  botState: bot,
  playerState: player,
  onMove: (dir) => console.log(`Déplacement : ${dir}`),
  onAttack: (type) => console.log(`Attaque : ${type}`),
  onParryStart: () => console.log('Parade'),
  onParryEnd: () => console.log('Fin parade'),
  gameOver: false,
});
```

---

## Types et Utilitaires

### Types
Fichier : [game.types.ts](Garbagefighter/types/game.types.ts)

- `PlayerState` : Définit l'état d'un joueur.
- `GameState` : Définit l'état global du jeu.
- `AttackType` : Types d'attaques disponibles (légère ou lourde).

#### Exemple :
```typescript
export interface PlayerState {
  x: number;
  hits: number;
  isAttacking: boolean;
  isParrying: boolean;
  cooldown: boolean;
  isStunned: boolean;
  facingRight: boolean;
}
```

### Utilitaires
Fichier : [collision.ts](Garbagefighter/utils/collision.ts)

- `calculateDistance` : Calcule la distance entre deux joueurs.
- `isInRange` : Vérifie si un joueur est à portée pour attaquer.
- `canAttack` : Vérifie si un joueur peut effectuer une attaque.

#### Exemple de code :
```typescript
const distance = calculateDistance(player1, player2);
if (isInRange(player1, player2, 'light')) {
  console.log('Attaque possible');
}
```

---

## Instructions pour les Développeurs

### Installation
1. Clonez le dépôt :
   ```bash
   git clone <url-du-repo>
   ```
2. Installez les dépendances :
   ```bash
   npm install
   ```

### Exécution
1. Démarrez le serveur Expo :
   ```bash
   npm start
   ```
2. Scannez le QR code avec l'application Expo Go.

### Tests
- Les tests peuvent être ajoutés pour vérifier les fonctionnalités principales.

---

## Fonctionnalités en Ligne et Chat

### Mode en Ligne
Le mode en ligne permet aux joueurs de s'affronter à distance via une connexion Internet. Les fonctionnalités incluent :
- **Matchmaking** : Trouve automatiquement un adversaire disponible.
- **Multijoueur** : Permet à deux joueurs de s'affronter en temps réel.
- **Synchronisation** : Assure une expérience fluide avec une synchronisation des états de jeu entre les joueurs.

### Chat en Jeu
Le chat intégré permet aux joueurs de communiquer pendant les parties. Les fonctionnalités incluent :
- **Messages en Temps Réel** : Envoi et réception instantanés de messages.
- **Interface Intuitive** : Une interface simple et accessible pour taper et lire les messages.
- **Modération** : Filtrage des mots inappropriés pour une expérience conviviale.

---

## ✅ Améliorations Récentes

### 🎮 Instructions Améliorées
- **Section "COMMENT JOUER"** :
  - Ajout de sections organisées (Déplacement, Attaques, Défense, Objectif).
  - Descriptions plus claires et meilleure hiérarchie visuelle.
  - Lisibilité améliorée grâce à un formatage structuré.

### ✨ Transitions Fluides
- **Animations de Fondu** : Ajout d'animations de fondu pour l'écran principal.
- **Écran de Chargement** : Mise en place d'un écran de chargement avec une barre de progression animée.
- **Effets de Glissement** : Transitions fluides pour une meilleure expérience visuelle.

### 🎯 Meilleur Feedback Visuel
- **Animations de Boutons** : Amélioration des animations de pression des boutons dans `PlayerControls` avec des animations de ressort.
- **Effets de Particules** : Ajout d'effets de particules (✨💫⚡) pour les animations d'attaque dans le composant `Player`.
- **Réactivité des Boutons** : Amélioration de la réactivité avec un retour tactile.

### ♿ Fonctionnalités d'Accessibilité
- **Labels Accessibles** : Ajout de labels et d'indices pour tous les éléments interactifs.
- **Rôles Accessibles** : Inclusion de rôles d'accessibilité pour les boutons et contrôles.
- **Support des Lecteurs d'Écran** : Amélioration du support des lecteurs d'écran dans toute l'application.

### ⏳ États de Chargement
- **Écran de Chargement Animé** : Création d'un écran de chargement animé pour les transitions de jeu.
- **Texte Pulsant** : Ajout de texte pulsant et d'animations de barre de progression.
- **Performance Perçue** : Amélioration de la performance perçue grâce à des retours visuels.

### 📱 Réactivité Améliorée
- **Mises en Page pour Tablettes** : Amélioration des mises en page pour les tablettes avec un redimensionnement approprié.
- **Tailles de Police** : Ajustement des tailles de police et des espacements pour différents écrans.
- **Compatibilité Multi-Dispositifs** : Maintien d'une expérience optimale sur téléphones et tablettes.

---

## 🎯 Principaux Avantages
- **Meilleur Onboarding** : Des instructions claires et organisées aident les nouveaux joueurs à comprendre rapidement le jeu.
- **Engagement Amélioré** : Les animations fluides et les effets de particules rendent les interactions plus satisfaisantes.
- **Accessibilité Améliorée** : Le support des lecteurs d'écran et un meilleur contraste assurent une utilisation plus large.
- **Finition Professionnelle** : Les états de chargement et les transitions créent une expérience d'application plus aboutie.
- **Compatibilité Multi-Dispositifs** : Un design réactif fonctionne bien sur téléphones et tablettes.