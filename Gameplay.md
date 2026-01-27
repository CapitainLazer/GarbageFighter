# Documentation du Gameplay - Garbagefighter

## Introduction
Garbagefighter est un jeu de combat en 2D où deux joueurs s'affrontent dans une arène. Chaque joueur contrôle un personnage avec des capacités spécifiques, et le but est de vaincre l'adversaire en réduisant ses points de vie à zéro.

---

## Mécaniques de Jeu

### 1. **Joueurs**
Chaque joueur est représenté par un état (`PlayerState`) défini dans [game.types.ts](Garbagefighter/types/game.types.ts) :

```typescript
export interface PlayerState {
  x: number; // Position horizontale du joueur
  hits: number; // Points de vie restants
  isAttacking: boolean; // Indique si le joueur attaque
  isParrying: boolean; // Indique si le joueur pare
  cooldown: boolean; // Empêche les actions répétées trop rapidement
  isStunned: boolean; // Indique si le joueur est étourdi
  facingRight: boolean; // Orientation du joueur
}
```

- **Position (x)** : La position horizontale du joueur sur l'écran.
- **Points de vie (hits)** : Commence à 5 et diminue lorsqu'un joueur est touché.
- **Attaques et Défenses** :
  - `isAttacking` : Indique si le joueur est en train d'attaquer.
  - `isParrying` : Indique si le joueur est en train de parer.
- **Cooldown** : Empêche les actions répétées trop rapidement.
- **Stun** : Indique si le joueur est étourdi.
- **Orientation (facingRight)** : Détermine si le joueur regarde vers la droite ou la gauche.

### 2. **Attaques**
Deux types d'attaques sont disponibles, définis dans [collision.ts](Garbagefighter/utils/collision.ts) :

```typescript
export const ATTACK_CONFIGS = {
  light: { damage: 1, range: 80, cooldown: 300 },
  heavy: { damage: 2, range: 100, cooldown: 800 },
};
```

- **Attaque légère** :
  - Dégâts : 1
  - Portée : 80 pixels
  - Cooldown : 300 ms
- **Attaque lourde** :
  - Dégâts : 2
  - Portée : 100 pixels
  - Cooldown : 800 ms

Les attaques sont possibles si :
- Le joueur n'est pas en cooldown.
- Le joueur n'est pas étourdi.
- Le joueur n'est pas déjà en train d'attaquer.

### 3. **Détection de collision**
Les collisions entre joueurs sont gérées par des fonctions utilitaires dans [collision.ts](Garbagefighter/utils/collision.ts) :

```typescript
export const calculateDistance = (p1: PlayerState, p2: PlayerState): number => {
  return Math.abs(p1.x - p2.x);
};

export const isInRange = (
  attacker: PlayerState,
  defender: PlayerState,
  attackType: AttackType
): boolean => {
  const distance = calculateDistance(attacker, defender);
  const config = ATTACK_CONFIGS[attackType];
  return distance < config.range;
};

export const canAttack = (player: PlayerState): boolean => {
  return !player.cooldown && !player.isAttacking && !player.isStunned;
};
```

- `calculateDistance` : Calcule la distance entre deux joueurs.
- `isInRange` : Vérifie si un joueur est à portée pour attaquer.
- `canAttack` : Vérifie si un joueur peut effectuer une attaque.

### 4. **État du Jeu**
L'état global du jeu (`GameState`) est défini dans [game.types.ts](Garbagefighter/types/game.types.ts) :

```typescript
export interface GameState {
  player1: PlayerState;
  player2: PlayerState;
  gameOver: boolean;
  winner: 1 | 2 | null;
}
```

- **player1** et **player2** : Les états des deux joueurs.
- **gameOver** : Indique si la partie est terminée.
- **winner** : Le gagnant (1, 2 ou `null` si la partie est en cours).

---

## Interface Utilisateur

### 1. **Écran de Jeu**
L'écran de jeu est géré par le composant `GameScreen` dans [game.tsx](Garbagefighter/app/(tabs)/game.tsx). Il inclut :
- Les joueurs, affichés avec des animations pour les actions comme les attaques ou les dégâts.
- Les contrôles pour déplacer et attaquer.

Extrait de code pour le mouvement du joueur 1 :

```tsx
const movePlayer1 = useCallback((direction: 'left' | 'right') => {
  setGameState((prev) => {
    if (prev.gameOver || prev.player1.isStunned) return prev;

    const newX =
      direction === 'left'
        ? Math.max(0, prev.player1.x - MOVE_SPEED)
        : Math.min(SCREEN_WIDTH - PLAYER_WIDTH, prev.player1.x + MOVE_SPEED);

    return {
      ...prev,
      player1: {
        ...prev.player1,
        x: newX,
      },
    };
  });
}, []);
```

### 2. **Animations**
Les animations des joueurs sont définies dans [Player.tsx](Garbagefighter/components/Player.tsx) :

```tsx
useEffect(() => {
  if (player.hits < 5) {
    Animated.parallel([
      Animated.sequence([
        Animated.timing(flashAnim, {
          toValue: 0.3,
          duration: 80,
          useNativeDriver: true,
        }),
        Animated.timing(flashAnim, {
          toValue: 1,
          duration: 80,
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.timing(shakeAnim, {
          toValue: 10,
          duration: 40,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: -10,
          duration: 40,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 0,
          duration: 40,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }
}, [player.hits]);
```

- **Flash** : Indique qu'un joueur a été touché.
- **Shake** : Simule un effet de secousse lors d'un impact.
- **Bounce** : Ajoute un effet visuel dynamique.

---

## Contrôles

### 1. **Déplacement**
- **Gauche/Droite** : Permet de déplacer le joueur horizontalement dans l'arène.

### 2. **Attaques**
- **Attaque légère** : Rapide mais avec moins de dégâts.
- **Attaque lourde** : Plus lente mais inflige plus de dégâts.

---

## Conditions de Victoire
La partie se termine lorsque :
- Les points de vie (`hits`) d'un joueur atteignent zéro.
- Le gagnant est alors déclaré (`winner`).

---

Pour toute question ou amélioration, n'hésitez pas à demander !